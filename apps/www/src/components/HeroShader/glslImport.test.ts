import { describe, expect, it } from "vitest"

import fragmentSource from "./fragment.glsl"

describe("glsl import", () => {
  it("imports the fragment shader as a non-empty string containing a main function", () => {
    expect(typeof fragmentSource).toBe("string")
    expect(fragmentSource.length).toBeGreaterThan(0)
    expect(fragmentSource).toContain("void main")
  })
})
