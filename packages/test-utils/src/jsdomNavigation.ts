/**
 * Runs `dispatch` (a click on a link) and reports whether the code under test
 * called `preventDefault()` on it, then cancels the click itself.
 *
 * jsdom cannot navigate: a click whose default action runs prints "Not
 * implemented: navigation" through jsdom's virtual console, outside the
 * `console` the guard checks. A `window` listener runs after every handler on
 * the target and its ancestors, so it reads the component's decision first and
 * only then cancels the default.
 * @param dispatch - Fires the click however the test needs (`fireEvent.click`,
 *   or `dispatchEvent` inside `act`).
 * @returns Whether a handler called `preventDefault()` before this one cancelled it.
 * @example
 * ```ts
 * const { defaultPrevented } = reportClickDefault(() => fireEvent.click(link));
 * ```
 */
export function reportClickDefault(dispatch: () => void): { defaultPrevented: boolean } {
  let defaultPrevented = false;
  const recordAndCancel = (event: Event): void => {
    defaultPrevented = event.defaultPrevented;
    event.preventDefault();
  };
  window.addEventListener("click", recordAndCancel);
  try {
    dispatch();
  } finally {
    window.removeEventListener("click", recordAndCancel);
  }
  return { defaultPrevented };
}
