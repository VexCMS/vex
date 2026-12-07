import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { expectConsole } from "@vexcms/test-utils/consoleGuard";
import { ComponentErrorBoundary } from "./ComponentErrorBoundary";

function Throws(): never {
  throw new Error("boom");
}

describe("ComponentErrorBoundary", () => {
  it("renders children when nothing throws", () => {
    render(
      <ComponentErrorBoundary id="acme.safe">
        <span>ok</span>
      </ComponentErrorBoundary>,
    );
    expect(screen.getByText("ok")).toBeInTheDocument();
  });

  it("renders an inline error naming the id when a child throws, without propagating", () => {
    expectConsole("error", /boom/);
    render(
      <ComponentErrorBoundary id="acme.broken">
        <Throws />
      </ComponentErrorBoundary>,
    );
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("acme.broken");
    expect(alert).toHaveTextContent("boom");
  });

  it("renders fallback alongside the inline error when a child throws", () => {
    expectConsole("error", /boom/);
    render(
      <ComponentErrorBoundary id="acme.broken" fallback={<span>beneath</span>}>
        <Throws />
      </ComponentErrorBoundary>,
    );
    expect(screen.getByText("beneath")).toBeInTheDocument();
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("acme.broken");
  });
});
