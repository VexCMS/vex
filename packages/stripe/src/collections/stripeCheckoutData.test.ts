import { describe, expect, it } from "vitest";

import { buildFoundingCheckoutData, clampToStripeMetadataLimit, readFoundingCheckoutData } from "./stripeCheckoutData";

describe("founding checkout data", () => {
  it("normalizes a pasted @handle or profile URL and drops the listing name without consent", () => {
    expect(
      buildFoundingCheckoutData({ githubUsername: " @octo-cat ", listingConsent: false, listingName: "Octo", userId: null }),
    ).toEqual({
      githubUsername: "octo-cat",
    });
    expect(
      buildFoundingCheckoutData({
        githubUsername: "https://github.com/octocat/",
        listingConsent: true,
        listingName: "  Octo   Studio ",
        userId: null,
      }),
    ).toEqual({ githubUsername: "octocat", listingName: "Octo Studio" });
  });

  it("omits usernames GitHub would reject and empty fields", () => {
    for (const githubUsername of ["-octo", "octo-", "oc--to", "octo_cat", "a".repeat(40), ""]) {
      expect(buildFoundingCheckoutData({ githubUsername, listingConsent: true, listingName: " ", userId: null })).toEqual({});
    }
  });

  it("re-validates values read back from a checkout session, since the browser supplied them", () => {
    expect(readFoundingCheckoutData({ githubUsername: "bad name", listingName: "x".repeat(61) })).toEqual({
      githubUsername: null,
      listingName: null,
      userId: null,
    });
    expect(readFoundingCheckoutData({ githubUsername: "octocat", listingName: "Octo" })).toEqual({
      githubUsername: "octocat",
      listingName: "Octo",
      userId: null,
    });
    expect(readFoundingCheckoutData({})).toEqual({ githubUsername: null, listingName: null, userId: null });
  });

  it("carries the user ID through build and read", () => {
    const data = buildFoundingCheckoutData({ githubUsername: "", listingConsent: false, listingName: "", userId: "k57abc" });
    expect(data).toEqual({ userId: "k57abc" });
    expect(readFoundingCheckoutData(data)).toEqual({ githubUsername: null, listingName: null, userId: "k57abc" });
  });

  it("drops an empty or oversize user ID", () => {
    expect(buildFoundingCheckoutData({ githubUsername: "", listingConsent: false, listingName: "", userId: " " })).toEqual({});
    expect(readFoundingCheckoutData({ userId: "x".repeat(65) }).userId).toBeNull();
  });

  it("clamps a value longer than Stripe's 500-character metadata limit", () => {
    expect(clampToStripeMetadataLimit("x".repeat(501))).toBe("x".repeat(500));
    expect(clampToStripeMetadataLimit("short")).toBe("short");
  });
});
