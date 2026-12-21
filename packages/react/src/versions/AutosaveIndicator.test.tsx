import { act, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { toast } from "sonner";
import { AutosaveIndicator, useAutosaveIndicatorPhase } from "./AutosaveIndicator";

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe("useAutosaveIndicatorPhase", () => {
  it("goes saving -> saved -> idle, fading the 'saved' checkmark after savedLabelMs", () => {
    const { result, rerender } = renderHook(
      (props: { status: "idle" | "saving" | "saved" | "error"; lastSavedAt: number | null }) =>
        useAutosaveIndicatorPhase({ ...props, savedLabelMs: 1000 }),
      { initialProps: { status: "idle", lastSavedAt: null } },
    );
    expect(result.current).toBe("idle");

    rerender({ status: "saving", lastSavedAt: null });
    expect(result.current).toBe("saving");

    rerender({ status: "saved", lastSavedAt: 1000 });
    expect(result.current).toBe("saved");

    act(() => {
      vi.advanceTimersByTime(999);
    });
    expect(result.current).toBe("saved");

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toBe("idle");
  });

  it("re-enters 'saved' on a new lastSavedAt even if the previous fade already finished", () => {
    const { result, rerender } = renderHook(
      (props: { status: "idle" | "saving" | "saved" | "error"; lastSavedAt: number | null }) =>
        useAutosaveIndicatorPhase({ ...props, savedLabelMs: 1000 }),
      { initialProps: { status: "saved", lastSavedAt: 1000 } },
    );
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current).toBe("idle");

    rerender({ status: "saved", lastSavedAt: 2000 });
    expect(result.current).toBe("saved");
  });

  it("leaves the phase untouched on 'error' — a failed autosave does not blank out the last 'saved' state", () => {
    const { result, rerender } = renderHook(
      (props: { status: "idle" | "saving" | "saved" | "error"; lastSavedAt: number | null }) =>
        useAutosaveIndicatorPhase({ ...props, savedLabelMs: 1000 }),
      { initialProps: { status: "saved", lastSavedAt: 1000 } },
    );
    expect(result.current).toBe("saved");

    rerender({ status: "error", lastSavedAt: 1000 });
    expect(result.current).toBe("saved");
  });
});

describe("AutosaveIndicator", () => {
  it("renders nothing before the first autosave", () => {
    const { container } = render(<AutosaveIndicator status="idle" lastSavedAt={null} isMobile={false} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows 'Saving…' while a save is in flight", () => {
    render(<AutosaveIndicator status="saving" lastSavedAt={null} isMobile={false} />);
    expect(screen.getByText("Saving…")).toBeInTheDocument();
  });

  it("shows a checkmarked 'Saved' right after a successful save, then fades to a persistent relative-time label", () => {
    const now = Date.now();
    vi.setSystemTime(now);
    const { rerender } = render(<AutosaveIndicator status="saving" lastSavedAt={null} isMobile={false} />);

    rerender(<AutosaveIndicator status="saved" lastSavedAt={now} isMobile={false} />);
    expect(screen.getByText("Saved")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.queryByText("Saved")).not.toBeInTheDocument();
    expect(screen.getByText(/^Autosaved .+ ago$/)).toBeInTheDocument();
  });

  it("renders no inline text on mobile, even mid-save", () => {
    const { container } = render(<AutosaveIndicator status="saving" lastSavedAt={null} isMobile />);
    expect(container).toBeEmptyDOMElement();
  });

  it("toasts 'Changes autosaved' on mobile after a successful save", () => {
    const now = Date.now();
    vi.setSystemTime(now);
    const { rerender } = render(<AutosaveIndicator status="saving" lastSavedAt={null} isMobile />);

    rerender(<AutosaveIndicator status="saved" lastSavedAt={now} isMobile />);
    expect(toast).toHaveBeenCalledTimes(1);
    expect(toast).toHaveBeenCalledWith("Changes autosaved");
  });

  it("throttles the mobile toast — a second autosave within the throttle window does not toast again", () => {
    let now = Date.now();
    vi.setSystemTime(now);
    const { rerender } = render(<AutosaveIndicator status="saved" lastSavedAt={now} isMobile />);
    expect(toast).toHaveBeenCalledTimes(1);

    now += 30_000; // well inside the 2-minute throttle window
    vi.setSystemTime(now);
    rerender(<AutosaveIndicator status="saved" lastSavedAt={now} isMobile />);
    expect(toast).toHaveBeenCalledTimes(1);

    now += 2 * 60 * 1000 + 1; // past the throttle window
    vi.setSystemTime(now);
    rerender(<AutosaveIndicator status="saved" lastSavedAt={now} isMobile />);
    expect(toast).toHaveBeenCalledTimes(2);
  });
});
