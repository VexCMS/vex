import { FOUNDING_USER_ID_MAX_LENGTH, LISTING_DISPLAY_NAME_MAX_LENGTH, STRIPE_METADATA_VALUE_MAX_LENGTH } from "./constants";

/** Keys of the founding details the checkout action attaches as Stripe `metadata`. */
export const FOUNDING_CHECKOUT_DATA_KEYS = {
  githubUsername: "githubUsername",
  listingName: "listingName",
  userId: "userId",
} as const;

/** GitHub's username rule: 1–39 letters, digits or single inner hyphens. */
const GITHUB_USERNAME_PATTERN = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/;

/** The founding details a buyer gave before paying, each `null` when absent or invalid. */
export interface FoundingCheckoutData {
  githubUsername: string | null;
  listingName: string | null;
  userId: string | null;
}

/**
 * Normalizes what a buyer typed as their GitHub username: trims it and strips
 * a leading `@` or `github.com/` URL.
 *
 * @param input - The raw field value.
 * @returns The bare username, or `""` when nothing was entered.
 */
export function normalizeGithubUsername(input: string): string {
  return input
    .trim()
    .replace(/^https?:\/\/(www\.)?github\.com\//i, "")
    .replace(/^@/, "")
    .replace(/\/+$/, "");
}

/**
 * Whether a normalized username fits GitHub's rules.
 *
 * @param username - Output of {@link normalizeGithubUsername}.
 * @returns `true` for 1–39 letters, digits or single inner hyphens.
 */
export function isValidGithubUsername(username: string): boolean {
  return GITHUB_USERNAME_PATTERN.test(username);
}

/**
 * Normalizes a listing display name: trimmed, inner whitespace collapsed.
 *
 * @param input - The raw field value.
 * @returns The name, or `null` when empty or longer than {@link LISTING_DISPLAY_NAME_MAX_LENGTH}.
 */
export function normalizeListingName(input: string): string | null {
  const name = input.trim().replace(/\s+/g, " ");
  return name.length > 0 && name.length <= LISTING_DISPLAY_NAME_MAX_LENGTH ? name : null;
}

/**
 * Clamps a value to Stripe's hard 500-character-per-`metadata`-value limit. Every field
 * this module writes already fits under its own max length (39, 60 or 64 characters), so
 * this only guards against a future field whose own cap is raised past Stripe's ceiling.
 *
 * @param value - The value about to be written to `metadata`.
 * @returns `value`, truncated to {@link STRIPE_METADATA_VALUE_MAX_LENGTH} characters.
 */
export function clampToStripeMetadataLimit(value: string): string {
  return value.length > STRIPE_METADATA_VALUE_MAX_LENGTH ? value.slice(0, STRIPE_METADATA_VALUE_MAX_LENGTH) : value;
}

/**
 * Builds the `metadata` the checkout action attaches to a founding checkout session,
 * omitting empty values. The listing name is included only with the buyer's consent.
 *
 * @param props.githubUsername - The username field, raw.
 * @param props.listingName - The display name field, raw.
 * @param props.listingConsent - Whether the buyer ticked the listing checkbox.
 * @param props.userId - The signed-in buyer's host-app user ID, or `null` when signed out.
 * @returns The `metadata` object, with only the valid, consented values.
 */
export function buildFoundingCheckoutData(props: {
  githubUsername: string;
  listingConsent: boolean;
  listingName: string;
  userId: string | null;
}): Record<string, string> {
  const data: Record<string, string> = {};
  const githubUsername = normalizeGithubUsername(props.githubUsername);
  if (isValidGithubUsername(githubUsername)) {
    data[FOUNDING_CHECKOUT_DATA_KEYS.githubUsername] = clampToStripeMetadataLimit(githubUsername);
  }
  const listingName = props.listingConsent ? normalizeListingName(props.listingName) : null;
  if (listingName) {
    data[FOUNDING_CHECKOUT_DATA_KEYS.listingName] = clampToStripeMetadataLimit(listingName);
  }
  const userId = props.userId?.trim() ?? "";
  if (userId.length > 0 && userId.length <= FOUNDING_USER_ID_MAX_LENGTH) {
    data[FOUNDING_CHECKOUT_DATA_KEYS.userId] = clampToStripeMetadataLimit(userId);
  }
  return data;
}

/**
 * Reads the founding details back out of a completed checkout's `metadata`. The values
 * came from the buyer's browser, so each is re-validated and dropped when invalid.
 *
 * @param metadata - The checkout's string-valued metadata.
 * @returns The validated details, `null` where absent or invalid.
 */
export function readFoundingCheckoutData(metadata: Record<string, string>): FoundingCheckoutData {
  const rawUsername = metadata[FOUNDING_CHECKOUT_DATA_KEYS.githubUsername];
  const githubUsername = rawUsername === undefined ? "" : normalizeGithubUsername(rawUsername);
  const rawName = metadata[FOUNDING_CHECKOUT_DATA_KEYS.listingName];
  const rawUserId = metadata[FOUNDING_CHECKOUT_DATA_KEYS.userId];
  const userId = rawUserId?.trim() ?? "";
  return {
    githubUsername: isValidGithubUsername(githubUsername) ? githubUsername : null,
    listingName: rawName === undefined ? null : normalizeListingName(rawName),
    userId: userId.length > 0 && userId.length <= FOUNDING_USER_ID_MAX_LENGTH ? userId : null,
  };
}
