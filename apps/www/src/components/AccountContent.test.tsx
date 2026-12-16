import { cleanup, fireEvent, render, screen } from "@testing-library/react"

import { AccountContent } from "./AccountContent"

type Account = {
  email: string
  githubUsername: string | null
  hasGithub: boolean
  hasPassword: boolean
  membershipStatus: null
  name: string
}

const mocks = vi.hoisted(() => ({
  account: undefined as Account | undefined,
  deleteUser: vi.fn(async () => ({ error: null })),
  locationAssign: vi.fn(),
}))

const realLocation = window.location
Object.defineProperty(window, "location", {
  configurable: true,
  value: new Proxy(
    {},
    {
      get(_target, prop: keyof Location) {
        if (prop === "assign") {
          return mocks.locationAssign
        }
        const value = realLocation[prop]
        return typeof value === "function" ? value.bind(realLocation) : value
      },
    },
  ),
})

vi.mock("convex/react", () => ({
  usePreloadedQuery: () => mocks.account ?? null,
}))
vi.mock("~/auth/client", () => ({
  authClient: { deleteUser: (...args: unknown[]) => mocks.deleteUser(...args) },
}))

const preloaded = {} as never

afterEach(() => {
  cleanup()
  mocks.deleteUser.mockClear()
  mocks.locationAssign.mockClear()
})

describe("AccountContent", () => {
  it("renders name, email and the GitHub sign-in method", () => {
    mocks.account = {
      email: "ada@example.com",
      githubUsername: "octocat",
      hasGithub: true,
      hasPassword: false,
      membershipStatus: null,
      name: "Ada Lovelace",
    }
    render(<AccountContent preloaded={preloaded} />)

    expect(screen.getByText("Ada Lovelace")).toBeInTheDocument()
    expect(screen.getByText("ada@example.com")).toBeInTheDocument()
    expect(screen.getByText("GitHub @octocat")).toBeInTheDocument()
  })

  it("disables delete until the checkbox is ticked, and for a password account until the password is filled", () => {
    mocks.account = {
      email: "ada@example.com",
      githubUsername: null,
      hasGithub: false,
      hasPassword: true,
      membershipStatus: null,
      name: "Ada Lovelace",
    }
    render(<AccountContent preloaded={preloaded} />)
    fireEvent.click(screen.getByRole("button", { name: "Delete account" }))

    const deleteButton = screen.getByRole("button", { name: "Delete account permanently" })
    expect(deleteButton).toBeDisabled()

    fireEvent.click(screen.getByRole("checkbox"))
    expect(deleteButton).toBeDisabled()

    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "hunter2" } })
    expect(deleteButton).not.toBeDisabled()
  })

  it("clears the checkbox, password and error after a cancel and reopen", () => {
    mocks.account = {
      email: "ada@example.com",
      githubUsername: null,
      hasGithub: false,
      hasPassword: true,
      membershipStatus: null,
      name: "Ada Lovelace",
    }
    render(<AccountContent preloaded={preloaded} />)
    fireEvent.click(screen.getByRole("button", { name: "Delete account" }))
    fireEvent.click(screen.getByRole("checkbox"))
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "hunter2" } })
    expect(screen.getByRole("checkbox")).toBeChecked()

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }))
    fireEvent.click(screen.getByRole("button", { name: "Delete account" }))

    expect(screen.getByRole("checkbox")).not.toBeChecked()
    expect(screen.getByLabelText("Password")).toHaveValue("")
  })

  it("shows the IRREVERSIBLE confirmation text", () => {
    mocks.account = {
      email: "ada@example.com",
      githubUsername: null,
      hasGithub: false,
      hasPassword: false,
      membershipStatus: null,
      name: "Ada Lovelace",
    }
    render(<AccountContent preloaded={preloaded} />)
    fireEvent.click(screen.getByRole("button", { name: "Delete account" }))

    expect(screen.getByText(/IRREVERSIBLE/)).toBeInTheDocument()
  })

  it("redirects to / once deleteUser resolves", async () => {
    mocks.account = {
      email: "ada@example.com",
      githubUsername: null,
      hasGithub: false,
      hasPassword: false,
      membershipStatus: null,
      name: "Ada Lovelace",
    }
    mocks.deleteUser.mockResolvedValueOnce({ error: null })
    render(<AccountContent preloaded={preloaded} />)
    fireEvent.click(screen.getByRole("button", { name: "Delete account" }))
    fireEvent.click(screen.getByRole("checkbox"))
    fireEvent.click(screen.getByRole("button", { name: "Delete account permanently" }))

    await screen.findByText("Delete account permanently")
    expect(mocks.locationAssign).toHaveBeenCalledWith("/")
  })

  it("shows a sign-in-again link when deleteUser rejects with SESSION_EXPIRED", async () => {
    mocks.account = {
      email: "ada@example.com",
      githubUsername: null,
      hasGithub: false,
      hasPassword: false,
      membershipStatus: null,
      name: "Ada Lovelace",
    }
    mocks.deleteUser.mockResolvedValueOnce({ error: { code: "SESSION_EXPIRED", message: "Session expired" } })
    render(<AccountContent preloaded={preloaded} />)
    fireEvent.click(screen.getByRole("button", { name: "Delete account" }))
    fireEvent.click(screen.getByRole("checkbox"))
    fireEvent.click(screen.getByRole("button", { name: "Delete account permanently" }))

    const link = await screen.findByRole("link", { name: "Sign in again, then delete" })
    expect(link).toHaveAttribute("href", "/auth/sign-in?redirectTo=/account")
    expect(mocks.locationAssign).not.toHaveBeenCalled()
  })
})
