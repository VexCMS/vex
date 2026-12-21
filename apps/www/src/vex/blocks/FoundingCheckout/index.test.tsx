import type { api } from "@convex/_generated/api"
import type { FunctionReference, FunctionReturnType } from "convex/server"

import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import { getFunctionName } from "convex/server"

import type { FoundingCheckoutBlock } from "~/vex.types"

import FoundingCheckoutBlockRenderer from "."

type Mine = FunctionReturnType<typeof api.founding.membership.mine>

const mocks = vi.hoisted(() => ({
  availability: undefined as undefined | { priceId: null | string; status: "open" | "soldOut" | "unavailable" },
  claimTransaction: vi.fn(async () => undefined),
  env: { NEXT_PUBLIC_PADDLE_CLIENT_TOKEN: "test_token" as string | undefined, NEXT_PUBLIC_PADDLE_ENV: "sandbox" as string | undefined },
  locationAssign: vi.fn(),
  mine: undefined as Mine | undefined,
  offerStatus: undefined as undefined | { seatCap: null | number; seatsTaken: number; status: "open" | "soldOut" | "unavailable" },
  openPaddleCheckout: vi.fn(),
  push: vi.fn(),
  removeListing: vi.fn(async () => 0),
  saveDetails: vi.fn(async () => undefined),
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
  useConvexAuth: () => ({ isAuthenticated: mocks.mine?.account === "user", isLoading: mocks.mine === undefined }),
  useMutation: (reference: FunctionReference<"mutation">) => {
    const name = getFunctionName(reference)
    if (name === "founding/checkout:claimTransaction") {
      return mocks.claimTransaction
    }
    if (name === "founding/listing:removeListing") {
      return mocks.removeListing
    }
    return mocks.saveDetails
  },
  useQuery: (reference: FunctionReference<"query">) => {
    const name = getFunctionName(reference)
    if (name === "founding/checkout:availability") {
      return mocks.availability
    }
    if (name === "founding/checkout:offerStatus") {
      return mocks.offerStatus
    }
    return mocks.mine
  },
}))
vi.mock("@vexcms/paddle/client", () => ({ openPaddleCheckout: mocks.openPaddleCheckout }))
vi.mock("~/env.mjs", () => ({ env: mocks.env }))
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }))

const block: FoundingCheckoutBlock = {
  blockType: "founding_checkout",
  buttonLabel: "Back the project",
  consentLabel: "List me in the README.",
  displayNameLabel: "Display name",
  errorLabel: "The checkout couldn't open.",
  githubFromAccountHint: "From your GitHub sign-in.",
  githubUsernameError: "Not a GitHub username.",
  githubUsernameHint: "For bug-report priority.",
  githubSavedLabel: "Bug reports from @{username} get priority.",
  githubUsernameLabel: "GitHub username",
  procLabel: "Founding member",
  channel: "CH 09",
  id: "founding-checkout",
  items: [],
  listedBody: "You're on the list.",
  listingRemoveLabel: "Remove me from the list",
  memberActiveLabel: "You're a founding member. Thank you.",
  memberDisputedLabel: "Your payment is under review.",
  memberSaveLabel: "Save",
  note: "One-time payment.",
  optInBody: "Optional.",
  optInButtonLabel: "Save",
  optInHeading: "Your details",
  overCapBody: "We've refunded it in full.",
  pendingLabel: "Confirming purchase…",
  price: "$795",
  priceNote: "one time",
  savedBody: "Saved.",
  seatsLabel: "{taken} of {total} founding seats taken",
  signInButtonLabel: "Sign in to buy",
  signInNote: "Sign in or create an account, and you'll come back here.",
  soldOutLabel: "Every founding seat is taken.",
  successBody: "Paddle has emailed your receipt.",
  successHeading: "Thank you for backing VexCMS",
  unavailableLabel: "Checkout isn't open yet.",
}

async function completeCheckout(transactionId: string) {
  const { handlers } = mocks.openPaddleCheckout.mock.calls[0]?.[0] as { handlers: { onCompleted: (id: string) => void } }
  await act(async () => {
    handlers.onCompleted(transactionId)
  })
}

describe("FoundingCheckout block", () => {
  beforeEach(() => {
    mocks.availability = undefined
    mocks.claimTransaction.mockReset().mockResolvedValue(undefined)
    mocks.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN = "test_token"
    mocks.env.NEXT_PUBLIC_PADDLE_ENV = "sandbox"
    mocks.mine = undefined
    mocks.offerStatus = undefined
    mocks.openPaddleCheckout.mockReset()
    mocks.push.mockReset()
    mocks.removeListing.mockReset().mockResolvedValue(0)
    mocks.saveDetails.mockReset().mockResolvedValue(undefined)
    mocks.locationAssign.mockReset()
    window.history.replaceState(null, "", "/founding")
  })
  afterEach(cleanup)

  it("renders a disabled button while auth settles and never touches Paddle before a click", () => {
    mocks.availability = { priceId: "pri_founding", status: "open" }
    render(<FoundingCheckoutBlockRenderer block={block} />)

    // While `mine` is still loading, the button assumes the common case (a
    // signed-out visitor) so the first paint matches the settled state for
    // most visitors instead of flashing the signed-in label first.
    expect(screen.getByRole("button", { name: "Sign in to buy" })).toBeDisabled()
    expect(mocks.openPaddleCheckout).not.toHaveBeenCalled()
  })

  it("signed out: sign-in button text, disabled details fields, pushes to sign-in on click", () => {
    mocks.mine = { account: "signedOut" }
    mocks.availability = { priceId: "pri_founding", status: "open" }
    render(<FoundingCheckoutBlockRenderer block={block} />)

    expect(screen.getByLabelText("GitHub username")).toBeDisabled()
    fireEvent.click(screen.getByRole("button", { name: "Sign in to buy" }))

    expect(mocks.push).toHaveBeenCalledWith("/auth/sign-in?redirectTo=%2Ffounding&modal=1")
    expect(mocks.openPaddleCheckout).not.toHaveBeenCalled()
  })

  it("guest: same gate as signed out", () => {
    mocks.mine = { account: "guest" }
    mocks.availability = { priceId: "pri_founding", status: "open" }
    render(<FoundingCheckoutBlockRenderer block={block} />)

    fireEvent.click(screen.getByRole("button", { name: "Sign in to buy" }))

    expect(mocks.push).toHaveBeenCalledWith("/auth/sign-in?redirectTo=%2Ffounding&modal=1")
    expect(mocks.openPaddleCheckout).not.toHaveBeenCalled()
  })

  it("user: submit calls openPaddleCheckout with customData containing userId", () => {
    mocks.mine = { account: "user", githubUsername: null, member: null, userId: "user_1" }
    mocks.availability = { priceId: "pri_founding", status: "open" }
    render(<FoundingCheckoutBlockRenderer block={block} />)

    fireEvent.click(screen.getByRole("button", { name: "Back the project" }))

    expect(mocks.openPaddleCheckout).toHaveBeenCalledWith(
      expect.objectContaining({ customData: expect.objectContaining({ userId: "user_1" }) }),
    )
  })

  it("GitHub user: the username input is read-only with the account's value, and customData has no githubUsername", () => {
    mocks.mine = { account: "user", githubUsername: "octocat", member: null, userId: "user_1" }
    mocks.availability = { priceId: "pri_founding", status: "open" }
    render(<FoundingCheckoutBlockRenderer block={block} />)

    expect(screen.getByLabelText("GitHub username")).toHaveValue("octocat")
    expect(screen.getByLabelText("GitHub username")).toHaveAttribute("readonly")
    fireEvent.click(screen.getByRole("button", { name: "Back the project" }))

    expect(mocks.openPaddleCheckout).toHaveBeenCalledWith(
      expect.objectContaining({ customData: expect.not.objectContaining({ githubUsername: expect.anything() }) }),
    )
  })

  it("member (active): the panel's memberActiveLabel is shown and the form is inert", () => {
    mocks.mine = {
      account: "user",
      githubUsername: null,
      member: { githubUsername: null, listingName: null, status: "active", transactionId: "txn_1" },
      userId: "user_1",
    }
    mocks.availability = { priceId: "pri_founding", status: "open" }
    render(<FoundingCheckoutBlockRenderer block={block} />)

    expect(screen.getByText("You're a founding member. Thank you.")).toBeInTheDocument()
    expect(screen.getByRole("button", { hidden: true, name: "Back the project" }).closest("form")).toHaveAttribute("inert")
  })

  it("member panel: clearing the display name field leaves it empty, not reverted to the saved name", () => {
    mocks.mine = {
      account: "user",
      githubUsername: null,
      member: { githubUsername: null, listingName: "Ada", status: "active", transactionId: "txn_1" },
      userId: "user_1",
    }
    mocks.availability = { priceId: "pri_founding", status: "open" }
    render(<FoundingCheckoutBlockRenderer block={block} />)
    const panel = screen.getByRole("button", { name: "Save" }).closest("form") as HTMLElement
    const nameInput = within(panel).getByLabelText("Display name")
    expect(nameInput).toHaveValue("Ada")

    fireEvent.change(nameInput, { target: { value: "" } })

    expect(nameInput).toHaveValue("")
  })

  it("member panel: a password-account member's typed username is editable with no GitHub hint", () => {
    mocks.mine = {
      account: "user",
      githubUsername: null,
      member: { githubUsername: "typed-handle", listingName: null, status: "active", transactionId: "txn_1" },
      userId: "user_1",
    }
    mocks.availability = { priceId: "pri_founding", status: "open" }
    render(<FoundingCheckoutBlockRenderer block={block} />)
    const panel = screen.getByRole("button", { name: "Save" }).closest("form") as HTMLElement
    const githubInput = within(panel).getByLabelText("GitHub username")

    expect(githubInput).toHaveValue("typed-handle")
    expect(githubInput).not.toHaveAttribute("readonly")
    expect(screen.queryByText("From your GitHub sign-in.")).toBeNull()
  })

  it("signed out plus sold out: shows the sold-out label, keeping the sign-in form inert underneath", () => {
    mocks.mine = { account: "signedOut" }
    mocks.availability = { priceId: "pri_founding", status: "soldOut" }
    render(<FoundingCheckoutBlockRenderer block={block} />)

    expect(screen.getByText("Every founding seat is taken.")).toBeInTheDocument()
    expect(screen.getByRole("button", { hidden: true, name: "Sign in to buy" }).closest("form")).toHaveAttribute("inert")
  })

  it("member panel: unticking the README box and saving removes the listing", async () => {
    mocks.mine = {
      account: "user",
      githubUsername: null,
      member: { githubUsername: null, listingName: "Ada", status: "active", transactionId: "txn_1" },
      userId: "user_1",
    }
    mocks.availability = { priceId: "pri_founding", status: "open" }
    render(<FoundingCheckoutBlockRenderer block={block} />)
    const panel = screen.getByRole("button", { name: "Save" }).closest("form") as HTMLElement
    fireEvent.click(within(panel).getByRole("checkbox", { name: "List me in the README." }))

    await act(async () => {
      fireEvent.click(within(panel).getByRole("button", { name: "Save" }))
    })

    expect(mocks.removeListing).toHaveBeenCalledWith({})
    expect(mocks.saveDetails).not.toHaveBeenCalled()
  })

  it("member panel: saving a new listing shows Remove, and unticking afterwards removes it", async () => {
    mocks.mine = {
      account: "user",
      githubUsername: null,
      member: { githubUsername: null, listingName: null, status: "active", transactionId: "txn_1" },
      userId: "user_1",
    }
    mocks.availability = { priceId: "pri_founding", status: "open" }
    render(<FoundingCheckoutBlockRenderer block={block} />)
    const panel = screen.getByRole("button", { name: "Save" }).closest("form") as HTMLElement
    expect(within(panel).queryByRole("button", { name: "Remove me from the list" })).toBeNull()

    fireEvent.click(within(panel).getByRole("checkbox", { name: "List me in the README." }))
    fireEvent.change(within(panel).getByLabelText("Display name"), { target: { value: "Ada" } })
    await act(async () => {
      fireEvent.click(within(panel).getByRole("button", { name: "Save" }))
    })

    expect(within(panel).getByRole("button", { name: "Remove me from the list" })).toBeInTheDocument()

    fireEvent.click(within(panel).getByRole("checkbox", { name: "List me in the README." }))
    await act(async () => {
      fireEvent.click(within(panel).getByRole("button", { name: "Save" }))
    })

    expect(mocks.removeListing).toHaveBeenCalledWith({})
  })

  it("member panel: removing the listing resets consent, so a later Save with a new username doesn't recreate it", async () => {
    mocks.mine = {
      account: "user",
      githubUsername: null,
      member: { githubUsername: null, listingName: "Ada", status: "active", transactionId: "txn_1" },
      userId: "user_1",
    }
    mocks.availability = { priceId: "pri_founding", status: "open" }
    render(<FoundingCheckoutBlockRenderer block={block} />)
    const panel = screen.getByRole("button", { name: "Save" }).closest("form") as HTMLElement

    await act(async () => {
      fireEvent.click(within(panel).getByRole("button", { name: "Remove me from the list" }))
    })
    mocks.removeListing.mockClear()

    fireEvent.change(within(panel).getByLabelText("GitHub username"), { target: { value: "octocat" } })
    await act(async () => {
      fireEvent.click(within(panel).getByRole("button", { name: "Save" }))
    })

    expect(mocks.removeListing).not.toHaveBeenCalled()
    expect(mocks.saveDetails).toHaveBeenCalledWith({ displayName: undefined, githubUsername: "octocat" })
  })

  it("member panel: clearing a prefilled username calls saveDetails with an empty string", async () => {
    mocks.mine = {
      account: "user",
      githubUsername: null,
      member: { githubUsername: "octocat", listingName: null, status: "active", transactionId: "txn_1" },
      userId: "user_1",
    }
    mocks.availability = { priceId: "pri_founding", status: "open" }
    render(<FoundingCheckoutBlockRenderer block={block} />)
    const panel = screen.getByRole("button", { name: "Save" }).closest("form") as HTMLElement
    fireEvent.change(within(panel).getByLabelText("GitHub username"), { target: { value: "" } })

    await act(async () => {
      fireEvent.click(within(panel).getByRole("button", { name: "Save" }))
    })

    expect(mocks.saveDetails).toHaveBeenCalledWith(expect.objectContaining({ githubUsername: "" }))
  })

  it("member panel: Save is disabled when consent is ticked but the name is empty", () => {
    mocks.mine = {
      account: "user",
      githubUsername: null,
      member: { githubUsername: null, listingName: "Ada", status: "active", transactionId: "txn_1" },
      userId: "user_1",
    }
    mocks.availability = { priceId: "pri_founding", status: "open" }
    render(<FoundingCheckoutBlockRenderer block={block} />)
    const panel = screen.getByRole("button", { name: "Save" }).closest("form") as HTMLElement

    fireEvent.change(within(panel).getByLabelText("Display name"), { target: { value: "" } })

    expect(within(panel).getByRole("button", { name: "Save" })).toBeDisabled()
  })

  it("keeps the checkout closed and flags the field when the GitHub username is invalid", () => {
    mocks.mine = { account: "user", githubUsername: null, member: null, userId: "user_1" }
    mocks.availability = { priceId: "pri_founding", status: "open" }
    render(<FoundingCheckoutBlockRenderer block={block} />)

    fireEvent.change(screen.getByLabelText("GitHub username"), { target: { value: "not a username" } })
    fireEvent.click(screen.getByRole("button", { name: "Back the project" }))

    expect(mocks.openPaddleCheckout).not.toHaveBeenCalled()
    expect(screen.getByLabelText("GitHub username")).toHaveAttribute("aria-invalid", "true")
    expect(screen.getByLabelText("GitHub username")).toHaveAccessibleDescription(/Not a GitHub username\./)
  })

  it("swaps the form for the sold-out label in place, keeping the form inert underneath", () => {
    mocks.mine = { account: "user", githubUsername: null, member: null, userId: "user_1" }
    mocks.availability = { priceId: "pri_founding", status: "soldOut" }
    render(<FoundingCheckoutBlockRenderer block={block} />)

    expect(screen.getByText("Every founding seat is taken.")).toBeInTheDocument()
    expect(screen.getByRole("button", { hidden: true, name: "Back the project" }).closest("form")).toHaveAttribute("inert")
  })

  it("keeps the display-name field in place but disabled until the README box is ticked", () => {
    mocks.mine = { account: "user", githubUsername: null, member: null, userId: "user_1" }
    mocks.availability = { priceId: "pri_founding", status: "open" }
    render(<FoundingCheckoutBlockRenderer block={block} />)

    expect(screen.getByLabelText("Display name")).toBeDisabled()
    fireEvent.click(screen.getByRole("checkbox", { name: "List me in the README." }))
    expect(screen.getByLabelText("Display name")).toBeEnabled()
    expect(screen.getByRole("button", { name: "Back the project" })).toBeDisabled()
  })

  it("shows the unavailable label when this deployment has no client token", () => {
    mocks.mine = { account: "user", githubUsername: null, member: null, userId: "user_1" }
    mocks.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN = undefined
    mocks.availability = { priceId: "pri_founding", status: "open" }
    render(<FoundingCheckoutBlockRenderer block={block} />)

    expect(screen.getByText("Checkout isn't open yet.")).toBeInTheDocument()
  })

  it("`?_ptxn=` signed out redirects to sign-in with the full path encoded", () => {
    window.history.replaceState(null, "", "/founding?_ptxn=txn_1")
    mocks.mine = { account: "signedOut" }
    mocks.availability = { priceId: "pri_founding", status: "open" }
    render(<FoundingCheckoutBlockRenderer block={block} />)

    expect(mocks.locationAssign).toHaveBeenCalledWith("/auth/sign-in?redirectTo=%2Ffounding%3F_ptxn%3Dtxn_1")
  })

  it("`?_ptxn=` as a user claims the transaction before opening the checkout", async () => {
    window.history.replaceState(null, "", "/founding?_ptxn=txn_1")
    mocks.mine = { account: "user", githubUsername: null, member: null, userId: "user_1" }
    mocks.availability = { priceId: "pri_founding", status: "open" }
    render(<FoundingCheckoutBlockRenderer block={block} />)

    await vi.waitFor(() => expect(mocks.claimTransaction).toHaveBeenCalledWith({ transactionId: "txn_1" }))
    await vi.waitFor(() => expect(mocks.openPaddleCheckout).toHaveBeenCalledWith(expect.objectContaining({ transactionId: "txn_1" })))
  })

  it("asks nothing more after a checkout that carried the details, and shows the saved username", async () => {
    mocks.mine = { account: "user", githubUsername: null, member: null, userId: "user_1" }
    mocks.availability = { priceId: "pri_founding", status: "open" }
    render(<FoundingCheckoutBlockRenderer block={block} />)
    fireEvent.change(screen.getByLabelText("GitHub username"), { target: { value: "octocat" } })
    fireEvent.click(screen.getByRole("button", { name: "Back the project" }))
    await completeCheckout("txn_01")

    expect(screen.getByRole("heading", { name: "Thank you for backing VexCMS" })).toHaveFocus()
    expect(screen.getByRole("status")).toHaveTextContent("Confirming purchase…")
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull()

    mocks.mine = {
      account: "user",
      githubUsername: "octocat",
      member: { githubUsername: "octocat", listingName: null, status: "active", transactionId: "txn_01" },
      userId: "user_1",
    }
    cleanup()
    mocks.openPaddleCheckout.mockClear()
    render(<FoundingCheckoutBlockRenderer block={block} />)
    fireEvent.click(screen.getByRole("button", { name: "Back the project" }))
    expect(screen.getByText("You're a founding member. Thank you.")).toBeInTheDocument()
  })

  it("offers the details form after a direct checkout with no optional fields filled in", async () => {
    mocks.mine = { account: "user", githubUsername: null, member: null, userId: "user_1" }
    mocks.availability = { priceId: "pri_founding", status: "open" }
    render(<FoundingCheckoutBlockRenderer block={block} />)
    fireEvent.click(screen.getByRole("button", { name: "Back the project" }))
    await completeCheckout("txn_empty")

    mocks.mine = {
      account: "user",
      githubUsername: null,
      member: { githubUsername: null, listingName: null, status: "active", transactionId: "txn_empty" },
      userId: "user_1",
    }
    cleanup()
    mocks.openPaddleCheckout.mockClear()
    render(<FoundingCheckoutBlockRenderer block={block} />)
    fireEvent.click(screen.getByRole("button", { name: "Back the project" }))
    await completeCheckout("txn_empty")

    expect(screen.getByLabelText("GitHub username")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled()
  })

  it("GitHub buyer on a direct checkout with no details: the success panel's username field is read-only with the account's handle", async () => {
    mocks.mine = { account: "user", githubUsername: "octocat", member: null, userId: "user_1" }
    mocks.availability = { priceId: "pri_founding", status: "open" }
    render(<FoundingCheckoutBlockRenderer block={block} />)
    fireEvent.click(screen.getByRole("button", { name: "Back the project" }))
    await completeCheckout("txn_gh")

    mocks.mine = {
      account: "user",
      githubUsername: "octocat",
      member: { githubUsername: "octocat", listingName: null, status: "active", transactionId: "txn_gh" },
      userId: "user_1",
    }
    cleanup()
    mocks.openPaddleCheckout.mockClear()
    render(<FoundingCheckoutBlockRenderer block={block} />)
    fireEvent.click(screen.getByRole("button", { name: "Back the project" }))
    await completeCheckout("txn_gh")

    expect(screen.getByLabelText("GitHub username")).toHaveValue("octocat")
    expect(screen.getByLabelText("GitHub username")).toHaveAttribute("readonly")
    expect(screen.getByText("From your GitHub sign-in.")).toBeInTheDocument()
  })

  it("offers the details form after a payment-link checkout, which couldn't carry them", async () => {
    window.history.replaceState(null, "", "/founding?_ptxn=txn_link")
    mocks.mine = { account: "user", githubUsername: null, member: null, userId: "user_1" }
    mocks.availability = { priceId: "pri_founding", status: "open" }
    render(<FoundingCheckoutBlockRenderer block={block} />)
    await vi.waitFor(() => expect(mocks.openPaddleCheckout).toHaveBeenCalled())
    mocks.mine = {
      account: "user",
      githubUsername: null,
      member: { githubUsername: null, listingName: null, status: "active", transactionId: "txn_link" },
      userId: "user_1",
    }
    await completeCheckout("txn_link")

    expect(mocks.openPaddleCheckout).toHaveBeenCalledWith(expect.objectContaining({ transactionId: "txn_link" }))
    expect(screen.getByLabelText("GitHub username")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled()
    fireEvent.change(screen.getByLabelText("GitHub username"), { target: { value: "octocat" } })
    expect(screen.getByRole("button", { name: "Save" })).toBeEnabled()
  })

  it("removes _ptxn from the URL on completion so a reload doesn't reopen a paid transaction", async () => {
    window.history.replaceState(null, "", "/founding?_ptxn=txn_link&utm_source=newsletter")
    mocks.mine = { account: "user", githubUsername: null, member: null, userId: "user_1" }
    mocks.availability = { priceId: "pri_founding", status: "open" }
    render(<FoundingCheckoutBlockRenderer block={block} />)
    await vi.waitFor(() => expect(mocks.openPaddleCheckout).toHaveBeenCalled())
    await completeCheckout("txn_link")

    expect(window.location.search).toBe("?utm_source=newsletter")
  })

  it("tells a buyer over the seat cap about the refund", async () => {
    mocks.mine = {
      account: "user",
      githubUsername: null,
      member: { githubUsername: null, listingName: null, status: "overCap", transactionId: "txn_02" },
      userId: "user_1",
    }
    mocks.availability = { priceId: "pri_founding", status: "open" }
    render(<FoundingCheckoutBlockRenderer block={block} />)
    fireEvent.click(screen.getByRole("button", { name: "Back the project" }))
    await completeCheckout("txn_02")

    expect(screen.getByRole("status")).toHaveTextContent("We've refunded it in full.")
  })

  it("seat meter: fills the taken cells and interpolates the label from offerStatus", () => {
    mocks.availability = { priceId: "pri_founding", status: "open" }
    mocks.offerStatus = { seatCap: 30, seatsTaken: 13, status: "open" }
    render(<FoundingCheckoutBlockRenderer block={block} />)

    expect(screen.getByText("13 of 30 founding seats taken")).toBeInTheDocument()
  })

  it("seat meter: renders no count before offerStatus settles", () => {
    mocks.availability = { priceId: "pri_founding", status: "open" }
    render(<FoundingCheckoutBlockRenderer block={block} />)

    expect(screen.queryByText(/founding seats taken/)).toBeNull()
  })
})
