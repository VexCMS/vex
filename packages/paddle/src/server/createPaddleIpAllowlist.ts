import * as z from "zod";

import type { PaddleEnvironment } from "./createPaddleApiClient";

import { PADDLE_API_BASE_URLS } from "./createPaddleApiClient";

/** How long a fetched IP list is trusted before the next check refetches it. */
export const PADDLE_IPS_REFRESH_MS = 60 * 60 * 1000;

/**
 * Once a list is held, at most one refetch runs per this window, so an
 * address outside the list can't drive the fetch rate.
 */
export const PADDLE_IPS_MISS_REFETCH_MS = 5 * 60 * 1000;

const ipsResponseSchema = z.object({ data: z.object({ ipv4_cidrs: z.array(z.string()) }) });

/** One IPv4 range as an integer base and a prefix length. */
interface Ipv4Range {
  base: number;
  bits: number;
}

/** Decides whether a request came from Paddle's webhook servers. */
export interface PaddleIpAllowlist {
  /**
   * Checks one request's source address against the list.
   *
   * @param ip - The request's source address, `null` when unknown.
   * @returns Whether `ip` is in Paddle's current list for the environment.
   * @throws When the list can't be fetched and no earlier copy exists.
   */
  allows: (ip: string | null) => Promise<boolean>;
}

/**
 * Parses a dotted IPv4 address (an IPv4-mapped IPv6 `::ffff:a.b.c.d` too).
 *
 * @param ip - The address.
 * @returns Its 32-bit value, or `null` when it isn't IPv4.
 */
function parseIpv4(ip: string): null | number {
  const parts = ip.replace(/^::ffff:/i, "").split(".");
  if (parts.length !== 4) {
    return null;
  }
  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part) || Number(part) > 255) {
      return null;
    }
    value = value * 256 + Number(part);
  }
  return value;
}

/**
 * Parses `a.b.c.d/n`; a bare address counts as `/32`.
 *
 * @param cidr - The range.
 * @returns The range, or `null` when malformed.
 */
function parseCidr(cidr: string): Ipv4Range | null {
  const [address = "", prefix = "32"] = cidr.split("/");
  const base = parseIpv4(address);
  const bits = /^\d{1,2}$/.test(prefix) ? Number(prefix) : Number.NaN;
  return base === null || !(bits >= 0 && bits <= 32) ? null : { base, bits };
}

/**
 * Whether `ip` shares the range's first `bits` bits (integer division, since JS bitwise ops are signed 32-bit).
 *
 * @param ip - The address as a 32-bit value.
 * @param range - The range.
 * @returns Whether the address is inside it.
 */
function inRange(ip: number, range: Ipv4Range): boolean {
  const size = 2 ** (32 - range.bits);
  return Math.floor(ip / size) === Math.floor(range.base / size);
}

/**
 * Builds an allowlist of Paddle's webhook source addresses, read from the
 * public `GET /ips` endpoint (`data.ipv4_cidrs`) of the environment's API and
 * never hard-coded: Paddle may change them. The list is refetched once it is
 * {@link PADDLE_IPS_REFRESH_MS} old, and an address outside it triggers a
 * refetch before it is refused; either way at most one fetch runs per
 * {@link PADDLE_IPS_MISS_REFETCH_MS} once a list is held. A failed fetch keeps
 * using the last good list.
 *
 * @param props.environment - `sandbox` or `production`; each has its own addresses.
 * @param props.fetch - Injected for tests; defaults to the global `fetch`.
 * @param props.now - Injected for tests; defaults to `Date.now`.
 * @returns The allowlist; keep one per environment so its cache is reused.
 */
export function createPaddleIpAllowlist(props: {
  environment: PaddleEnvironment;
  fetch?: typeof fetch;
  now?: () => number;
}): PaddleIpAllowlist {
  const doFetch = props.fetch ?? fetch;
  const now = props.now ?? Date.now;
  const url = `${PADDLE_API_BASE_URLS[props.environment]}/ips`;
  let cached: Ipv4Range[] | undefined;
  let fetchedAt = 0;
  let attemptedAt = 0;
  let inFlight: Promise<Ipv4Range[]> | undefined;

  async function fetchRanges(): Promise<Ipv4Range[]> {
    const response = await doFetch(url);
    if (!response.ok) {
      throw new Error(`Paddle IP list ${response.status}`);
    }
    const ranges = ipsResponseSchema
      .parse(await response.json())
      .data.ipv4_cidrs.map(parseCidr)
      .filter((range) => range !== null);
    if (ranges.length === 0) {
      throw new Error("Paddle IP list is empty");
    }
    cached = ranges;
    fetchedAt = now();
    return ranges;
  }

  async function refresh(): Promise<Ipv4Range[]> {
    attemptedAt = now();
    inFlight ??= fetchRanges().finally(() => {
      inFlight = undefined;
    });
    try {
      return await inFlight;
    } catch (error) {
      if (!cached) {
        throw error;
      }
      console.error(`paddle webhook: keeping the cached IP list (${error instanceof Error ? error.message : String(error)})`);
      return cached;
    }
  }

  return {
    allows: async (ip) => {
      const address = ip === null ? null : parseIpv4(ip);
      if (address === null) {
        return false;
      }
      const stale = now() - fetchedAt >= PADDLE_IPS_REFRESH_MS && now() - attemptedAt >= PADDLE_IPS_MISS_REFETCH_MS;
      const ranges = !cached || stale ? await refresh() : cached;
      if (ranges.some((range) => inRange(address, range))) {
        return true;
      }
      if (now() - attemptedAt < PADDLE_IPS_MISS_REFETCH_MS) {
        return false;
      }
      return (await refresh()).some((range) => inRange(address, range));
    },
  };
}
