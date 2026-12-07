import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ScrollArea } from "./scroll-area";

describe("ScrollArea", () => {
  it("names its focusable viewport 'Scrollable content' by default", async () => {
    render(
      <ScrollArea>
        <div>Body</div>
      </ScrollArea>,
    );
    await act(async () => {});
    expect(screen.getByLabelText("Scrollable content")).toBeInTheDocument();
  });

  it("uses a caller-supplied aria-label on the viewport instead of the default", async () => {
    render(
      <ScrollArea aria-label="Change log">
        <div>Body</div>
      </ScrollArea>,
    );
    await act(async () => {});
    expect(screen.getByLabelText("Change log")).toBeInTheDocument();
    expect(screen.queryByLabelText("Scrollable content")).not.toBeInTheDocument();
  });

  it("uses role=region, not Base UI's own default role=presentation, so aria-label is HTML-valid (F-101: Nu rejects aria-label on role=presentation)", async () => {
    const { container } = render(
      <ScrollArea>
        <div>Body</div>
      </ScrollArea>,
    );
    await act(async () => {});
    const viewport = container.querySelector('[data-slot="scroll-area-viewport"]');
    expect(viewport).toHaveAttribute("role", "region");
  });
});
