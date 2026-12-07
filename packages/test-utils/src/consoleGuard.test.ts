import { describe, expect, it } from "vitest";

import { evaluateConsoleCalls, expectConsole, formatConsoleArgs, type ConsoleExpectation } from "./consoleGuard";

const warnExpectation = (pattern: RegExp | string, min = 1, max = Infinity): ConsoleExpectation => ({
  level: "warn",
  pattern,
  min,
  max,
});

describe("formatConsoleArgs", () => {
  it("substitutes format tokens and appends the remaining arguments", () => {
    expect(formatConsoleArgs(["An update to %s inside a test", "ScrollAreaRoot", { a: 1 }])).toBe(
      'An update to ScrollAreaRoot inside a test {"a":1}',
    );
  });

  it("drops %c styling arguments and keeps literal %%", () => {
    expect(formatConsoleArgs(["%cstyled 100%%", "color:red"])).toBe("styled 100%");
  });

  it("joins non-string leading arguments", () => {
    expect(formatConsoleArgs([42, null])).toBe("42 null");
  });
});

describe("evaluateConsoleCalls", () => {
  it("reports an undeclared call", () => {
    expect(evaluateConsoleCalls({ calls: [{ level: "error", message: "boom" }], expectations: [] })).toEqual([
      "unexpected console.error: boom",
    ]);
  });

  it("absorbs matching calls and reports an unmet declaration", () => {
    expect(
      evaluateConsoleCalls({
        calls: [{ level: "warn", message: "[vexcms] deprecated" }],
        expectations: [warnExpectation("deprecated"), warnExpectation(/never logged/)],
      }),
    ).toEqual(["expected console.warn matching /never logged/ (at least 1×), saw 0"]);
  });

  it("does not let a warn declaration absorb an error call", () => {
    expect(
      evaluateConsoleCalls({ calls: [{ level: "error", message: "x" }], expectations: [warnExpectation("x")] }),
    ).toEqual(["unexpected console.error: x", "expected console.warn matching x (at least 1×), saw 0"]);
  });

  it("reports calls beyond a declaration's max as unexpected", () => {
    expect(
      evaluateConsoleCalls({
        calls: [
          { level: "warn", message: "w" },
          { level: "warn", message: "w" },
        ],
        expectations: [warnExpectation("w", 1, 1)],
      }),
    ).toEqual(["unexpected console.warn: w"]);
  });

  it("is stable for global RegExp patterns", () => {
    const calls = [
      { level: "warn" as const, message: "a" },
      { level: "warn" as const, message: "a" },
    ];
    expect(evaluateConsoleCalls({ calls, expectations: [warnExpectation(/a/g, 2, 2)] })).toEqual([]);
  });
});

describe("guard wiring", () => {
  it("lets a declared warning through without printing it", () => {
    expectConsole("warn", "declared on purpose");
    console.warn("declared on purpose");
  });

  it("accepts React's doubled act() warning under the default range", () => {
    expectConsole("error", /not wrapped in act/);
    console.error("An update to %s inside a test was not wrapped in act(...).", "X");
    console.error("An update to %s inside a test was not wrapped in act(...).", "X");
  });
});
