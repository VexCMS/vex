/**
 * Vitest `setupFiles` entry: fails any test that writes an undeclared
 * `console.error`/`console.warn`. Declare intended output with
 * `expectConsole` from `@vexcms/test-utils/consoleGuard`.
 *
 * The check runs in `onTestFinished`, which fires after EVERY `afterEach`.
 * An `afterEach` that throws stops the hooks queued after it (vitest runs
 * them LIFO), which skipped Testing Library's auto-`cleanup` and leaked the
 * DOM into the next test. Checking last also catches output logged during
 * unmount.
 */
import { beforeEach, onTestFinished, vi, type MockInstance } from "vitest";

import {
  evaluateConsoleCalls,
  formatConsoleArgs,
  takeConsoleExpectations,
  type CapturedConsoleCall,
  type GuardedConsoleLevel,
} from "./consoleGuard";

const LEVELS: readonly GuardedConsoleLevel[] = ["error", "warn"];

beforeEach(() => {
  const calls: CapturedConsoleCall[] = [];
  takeConsoleExpectations();
  const installed = LEVELS.map((level) => {
    const capture = (...args: unknown[]): void => {
      calls.push({ level, message: formatConsoleArgs(args) });
    };
    const spy: MockInstance = vi.spyOn(console, level).mockImplementation(capture);
    return { level, capture, spy };
  });

  onTestFinished(() => {
    const tampered = installed
      .filter(
        ({ level, spy, capture }) =>
          (console[level] as unknown) !== spy || spy.getMockImplementation() !== capture,
      )
      .map(
        ({ level }) =>
          `console.${level} was replaced, re-mocked or restored inside this test. Declare expected output with expectConsole() from @vexcms/test-utils/consoleGuard instead of spying on console.`,
      );
    for (const { spy } of installed) spy.mockRestore();
    const problems = [...tampered, ...evaluateConsoleCalls({ calls, expectations: takeConsoleExpectations() })];
    if (problems.length > 0) {
      throw new Error(`Console guard:\n- ${problems.join("\n- ")}`);
    }
  });
});
