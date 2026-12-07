/** Console methods the guard watches. `log`/`info` stay unguarded on purpose. */
export type GuardedConsoleLevel = "error" | "warn";

/** How many matching calls an expectation accepts; a number means exactly that many. */
export type ConsoleExpectationTimes = number | { min?: number; max?: number };

/** One `expectConsole` declaration, normalized to a count range. */
export interface ConsoleExpectation {
  /** The console method the expected output goes through. */
  level: GuardedConsoleLevel;
  /** Substring (string) or pattern (RegExp) the formatted message must match. */
  pattern: RegExp | string;
  /** Fewest matching calls that satisfy the expectation. */
  min: number;
  /** Most matching calls the expectation absorbs; extra matches are reported. */
  max: number;
}

/** One console call the guard captured during a test. */
export interface CapturedConsoleCall {
  /** The console method that was called. */
  level: GuardedConsoleLevel;
  /** The call's arguments, formatted the way the console would print them. */
  message: string;
}

const pendingExpectations: ConsoleExpectation[] = [];

/**
 * Declares console output the current test triggers on purpose. The guard
 * stops it from failing the test AND asserts it happened: an unmet
 * declaration fails the test just like unexpected output does.
 *
 * @param level - `"error"` or `"warn"`.
 * @param pattern - Substring or RegExp matched against the formatted message.
 * @param options - `times`: exact count, or `{ min, max }` (default `{ min: 1, max: Infinity }`).
 * @example
 * ```ts
 * expectConsole("warn", /returns a field not declared on "posts": "vex_status"/);
 * ```
 */
export function expectConsole(
  level: GuardedConsoleLevel,
  pattern: RegExp | string,
  options?: { times?: ConsoleExpectationTimes },
): void {
  const times = options?.times;
  const [min, max] =
    times === undefined ? [1, Infinity] : typeof times === "number" ? [times, times] : [times.min ?? 1, times.max ?? Infinity];
  pendingExpectations.push({ level, pattern, min, max });
}

/**
 * Removes and returns every declaration made since the last call. Used by the
 * guard's lifecycle hooks; tests call {@link expectConsole} instead.
 *
 * @returns The declarations, in declaration order.
 */
export function takeConsoleExpectations(): ConsoleExpectation[] {
  return pendingExpectations.splice(0);
}

function stringifyArg(arg: unknown): string {
  if (typeof arg === "string") return arg;
  if (arg instanceof Error) return arg.stack ?? `${arg.name}: ${arg.message}`;
  if (typeof arg === "object" && arg !== null) {
    try {
      return JSON.stringify(arg);
    } catch {
      return String(arg);
    }
  }
  return String(arg);
}

/**
 * Formats console arguments roughly like the console does: `%s`/`%d`/`%i`/`%f`/
 * `%o`/`%O`/`%j` substitutions in a leading string, `%c` dropped, remaining
 * arguments joined with spaces. Dependency-free so it runs in every vitest
 * environment, `edge-runtime` included.
 *
 * @param args - The arguments passed to `console.error`/`console.warn`.
 * @returns The single-line message expectations match against.
 */
export function formatConsoleArgs(args: unknown[]): string {
  const [first, ...rest] = args;
  if (typeof first !== "string") return args.map(stringifyArg).join(" ");
  const remaining = [...rest];
  const head = first.replace(/%([sdifoOjc%])/g, (token, spec: string) => {
    if (spec === "%") return "%";
    if (spec === "c") {
      remaining.shift();
      return "";
    }
    if (remaining.length === 0) return token;
    return stringifyArg(remaining.shift());
  });
  return [head, ...remaining.map(stringifyArg)].join(" ");
}

function matches(call: CapturedConsoleCall, expectation: ConsoleExpectation): boolean {
  if (call.level !== expectation.level) return false;
  if (typeof expectation.pattern === "string") return call.message.includes(expectation.pattern);
  expectation.pattern.lastIndex = 0;
  return expectation.pattern.test(call.message);
}

function describeExpectation(expectation: ConsoleExpectation): string {
  const range =
    expectation.min === expectation.max
      ? `exactly ${expectation.min}×`
      : expectation.max === Infinity
        ? `at least ${expectation.min}×`
        : `${expectation.min}–${expectation.max}×`;
  return `console.${expectation.level} matching ${String(expectation.pattern)} (${range})`;
}

/**
 * Compares a test's captured console calls with its declarations. Each call
 * is absorbed by the first declaration that matches it and still has room
 * (`count < max`).
 *
 * @param props.calls - Calls captured during the test, in order.
 * @param props.expectations - The test's {@link expectConsole} declarations.
 * @returns One human-readable problem per unexpected call or unmet declaration; empty when clean.
 */
export function evaluateConsoleCalls(props: {
  calls: CapturedConsoleCall[];
  expectations: ConsoleExpectation[];
}): string[] {
  const counts = props.expectations.map(() => 0);
  const problems: string[] = [];
  for (const call of props.calls) {
    const index = props.expectations.findIndex(
      (expectation, i) => matches(call, expectation) && counts[i]! < expectation.max,
    );
    if (index === -1) {
      problems.push(`unexpected console.${call.level}: ${call.message.slice(0, 500)}`);
    } else {
      counts[index]! += 1;
    }
  }
  props.expectations.forEach((expectation, i) => {
    if (counts[i]! < expectation.min) {
      problems.push(`expected ${describeExpectation(expectation)}, saw ${counts[i]}`);
    }
  });
  return problems;
}
