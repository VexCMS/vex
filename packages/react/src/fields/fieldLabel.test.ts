import { describe, expect, it } from "vitest";

import { fieldLabel } from "./fieldLabel";

describe("fieldLabel", () => {
  it("prefers the configured label", () => {
    expect(fieldLabel({ label: "Full name", name: "teamMembers[0].name" })).toBe("Full name");
  });

  it("falls back to the field's own key, not its path", () => {
    expect(fieldLabel({ name: "title" })).toBe("title");
    expect(fieldLabel({ name: "seo.title" })).toBe("title");
    expect(fieldLabel({ name: "teamMembers[0].name" })).toBe("name");
    expect(fieldLabel({ name: "matrix[1]" })).toBe("matrix");
  });
});
