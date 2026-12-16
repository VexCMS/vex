import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { hydrateRoot } from "react-dom/client"
import { renderToString } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { PACKAGE_MANAGER_STORAGE_KEY, usePackageManager, type PackageManager } from "./usePackageManager"

function Probe({ id, initial }: { id: string; initial: PackageManager }) {
  const { manager, setManager } = usePackageManager({ initial })
  return (
    <div>
      <span data-testid={`manager-${id}`}>{manager}</span>
      <button onClick={() => setManager("bun")} type="button">
        set-{id}-bun
      </button>
    </div>
  )
}

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

describe("usePackageManager", () => {
  it("renders props.initial as the server snapshot, regardless of any stored value", () => {
    window.localStorage.setItem(PACKAGE_MANAGER_STORAGE_KEY, "bun")
    const html = renderToString(<Probe id="ssr" initial="pnpm" />)
    expect(html).toMatch(/<span data-testid="manager-ssr">pnpm<\/span>/)
  })

  it("applies a valid stored manager once the client hydrates", async () => {
    window.localStorage.setItem(PACKAGE_MANAGER_STORAGE_KEY, "bun")
    const container = document.createElement("div")
    container.innerHTML = renderToString(<Probe id="hydrate" initial="pnpm" />)
    document.body.append(container)
    const onRecoverableError = vi.fn()
    await act(async () => {
      hydrateRoot(container, <Probe id="hydrate" initial="pnpm" />, { onRecoverableError })
    })
    expect(onRecoverableError).not.toHaveBeenCalled()
    expect(container.querySelector('[data-testid="manager-hydrate"]')?.textContent).toBe("bun")
    container.remove()
  })

  it("ignores an invalid stored value and keeps props.initial", () => {
    window.localStorage.setItem(PACKAGE_MANAGER_STORAGE_KEY, "cargo")
    render(<Probe id="invalid" initial="pnpm" />)
    expect(screen.getByTestId("manager-invalid").textContent).toBe("pnpm")
  })

  it("switches every consumer together when one sets a new manager", () => {
    render(
      <>
        <Probe id="a" initial="npm" />
        <Probe id="b" initial="npm" />
      </>
    )
    expect(screen.getByTestId("manager-a").textContent).toBe("npm")
    expect(screen.getByTestId("manager-b").textContent).toBe("npm")

    fireEvent.click(screen.getByRole("button", { name: "set-a-bun" }))

    expect(screen.getByTestId("manager-a").textContent).toBe("bun")
    expect(screen.getByTestId("manager-b").textContent).toBe("bun")
  })
})
