import { describe, expect, it, vi } from "vitest";
import { expectConsole } from "@vexcms/test-utils/consoleGuard";

import { createPaddleIpAllowlist, PADDLE_IPS_MISS_REFETCH_MS, PADDLE_IPS_REFRESH_MS } from "./createPaddleIpAllowlist";

function ipsResponse(cidrs: string[]): Response {
  return new Response(JSON.stringify({ data: { ipv4_cidrs: cidrs }, meta: { request_id: "req_1" } }), { status: 200 });
}

function setup(responses: Array<Response | Error>) {
  const clock = { now: 1_000_000 };
  const fetchMock = vi.fn(async (_url: string) => {
    const next = responses.shift();
    if (!next || next instanceof Error) {
      throw next ?? new Error("no response queued");
    }
    return next;
  });
  const allowlist = createPaddleIpAllowlist({ environment: "production", fetch: fetchMock as unknown as typeof fetch, now: () => clock.now });
  return { allowlist, clock, fetchMock };
}

describe("createPaddleIpAllowlist", () => {
  it("allows only addresses in the environment's list, fetched from its /ips endpoint", async () => {
    const { allowlist, fetchMock } = setup([ipsResponse(["34.237.3.244/32", "10.20.0.0/16"])]);

    await expect(allowlist.allows("34.237.3.244")).resolves.toBe(true);
    await expect(allowlist.allows("10.20.255.1")).resolves.toBe(true);
    await expect(allowlist.allows("::ffff:34.237.3.244")).resolves.toBe(true);
    await expect(allowlist.allows("34.237.3.245")).resolves.toBe(false);
    expect(fetchMock).toHaveBeenCalledWith("https://api.paddle.com/ips");
  });

  it("reads the sandbox list from the sandbox API", async () => {
    const fetchMock = vi.fn(async () => ipsResponse(["3.208.120.145/32"]));
    const allowlist = createPaddleIpAllowlist({ environment: "sandbox", fetch: fetchMock as unknown as typeof fetch });

    await expect(allowlist.allows("3.208.120.145")).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledWith("https://sandbox-api.paddle.com/ips");
  });

  it("refuses unknown, IPv6 and malformed sources without fetching", async () => {
    const { allowlist, fetchMock } = setup([]);

    await expect(allowlist.allows(null)).resolves.toBe(false);
    await expect(allowlist.allows("2600:1f18::1")).resolves.toBe(false);
    await expect(allowlist.allows("34.237.3.256")).resolves.toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("picks up an address Paddle added, but refetches for misses at most once per window", async () => {
    const { allowlist, clock, fetchMock } = setup([ipsResponse(["34.237.3.244/32"]), ipsResponse(["34.237.3.244/32", "52.11.166.252/32"])]);

    await expect(allowlist.allows("52.11.166.252")).resolves.toBe(false);
    await expect(allowlist.allows("52.11.166.252")).resolves.toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    clock.now += PADDLE_IPS_MISS_REFETCH_MS;
    await expect(allowlist.allows("52.11.166.252")).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("drops an address Paddle removed once the list expires", async () => {
    const { allowlist, clock } = setup([ipsResponse(["34.237.3.244/32"]), ipsResponse(["52.11.166.252/32"])]);

    await expect(allowlist.allows("34.237.3.244")).resolves.toBe(true);
    clock.now += PADDLE_IPS_REFRESH_MS;
    await expect(allowlist.allows("34.237.3.244")).resolves.toBe(false);
  });

  it("keeps the last good list when a refetch fails", async () => {
    expectConsole("error", "paddle webhook: keeping the cached IP list (Paddle IP list 502)");
    const { allowlist, clock } = setup([ipsResponse(["34.237.3.244/32"]), new Response(null, { status: 502 })]);

    await expect(allowlist.allows("34.237.3.244")).resolves.toBe(true);
    clock.now += PADDLE_IPS_REFRESH_MS;
    await expect(allowlist.allows("34.237.3.244")).resolves.toBe(true);
  });

  it("throws when no list was ever fetched, and retries on the next request", async () => {
    const { allowlist } = setup([new Error("network down"), ipsResponse(["34.237.3.244/32"])]);

    await expect(allowlist.allows("34.237.3.244")).rejects.toThrow("network down");
    await expect(allowlist.allows("34.237.3.244")).resolves.toBe(true);
  });

  it("treats a list with no usable ranges as a failed fetch", async () => {
    const { allowlist } = setup([ipsResponse(["not-an-ip"])]);

    await expect(allowlist.allows("34.237.3.244")).rejects.toThrow("Paddle IP list is empty");
  });
});
