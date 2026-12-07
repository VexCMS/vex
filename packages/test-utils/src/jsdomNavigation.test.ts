// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";

import { reportClickDefault } from "./jsdomNavigation";

function link(): HTMLAnchorElement {
  const anchor = document.createElement("a");
  anchor.href = "/elsewhere";
  document.body.appendChild(anchor);
  return anchor;
}

function click(): MouseEvent {
  return new MouseEvent("click", { bubbles: true, cancelable: true });
}

afterEach(() => {
  document.body.replaceChildren();
});

describe("reportClickDefault", () => {
  it("reports false when no handler prevented the click, and cancels the navigation itself", () => {
    const event = click();
    const report = reportClickDefault(() => link().dispatchEvent(event));
    expect(report.defaultPrevented).toBe(false);
    expect(event.defaultPrevented).toBe(true);
  });

  it("reports true when a handler on the target prevented the click", () => {
    const anchor = link();
    anchor.addEventListener("click", (event) => event.preventDefault());
    expect(reportClickDefault(() => anchor.dispatchEvent(click())).defaultPrevented).toBe(true);
  });

  it("removes its listener when dispatch throws", () => {
    expect(() =>
      reportClickDefault(() => {
        throw new Error("boom");
      }),
    ).toThrow("boom");
    // A non-link target: its default action is a no-op in jsdom.
    const target = document.body.appendChild(document.createElement("div"));
    const event = click();
    target.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });
});
