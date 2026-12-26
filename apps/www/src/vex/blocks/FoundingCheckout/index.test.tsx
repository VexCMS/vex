import type { api } from "@convex/_generated/api"
import type { FunctionReference, FunctionReturnType } from "convex/server"

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { getFunctionName } from "convex/server"

import type { FoundingCheckoutBlock } from "~/vex.types"

import FoundingCheckoutBlockRenderer from "."

type Mine = FunctionReturnType<typeof api.founding.membership.mine>

const mocks = vi.hoisted(() => ({
  availability: undefined as undefined | { priceId: null | string; status: "open" | "soldOut" | "unavailable" },
  createCheckoutSession: vi.fn(async () => ({ url: "https://checkout.stripe.com/c/pay/cs_test_1" })),
  locationAssign: vi.fn(),
  mine: undefined as Mine | undefined,
  offerStatus: undefined as undefined | { seatCap: null | number; seatsTaken: number; status: "open" | "soldOut" | "unavailable" },
  push: vi.fn(),
  removeListing: vi.fn(async () => 0),
  saveDetails: vi.fn(async () => undefined),
  searchParams: new URLSearchParams(),
  sessionStatus: undefined as undefined | { status: "foreign" | "pending" } | { collected: boolean; status: "resolved" },
}))

const realLocation = window.location
Object.defineProperty(window, "location", {
  configurable: true,
  value: new Proxy(
    {},
    {
      get: (_target, prop: string) => (prop === "assign" ? mocks.locationAssign : Reflect.get(realLocation, prop)),
    },
  ),
})

vi.mock("convex/react", () => ({
  useConvexAuth: () => ({ isAuthenticated: mocks.mine?.account === "user", isLoading: mocks.mine === undefined }),
  useAction: (reference: FunctionReference<"action">) =>
    getFunctionName(reference) === "founding/checkout:createCheckoutSession" ? mocks.createCheckoutSession : vi.fn(),
  useMutation: (reference: FunctionReference<"mutation">) => {
    const name = getFunctionName(reference)
    if (name === "founding/listing:saveDetails") return mocks.saveDetails
    if (name === "founding/listing:removeListing") return mocks.removeListing
    throw new Error(`unexpected mutation: ${name}`)
  },
  useQuery: (reference: FunctionReference<"query">) => {
    const name = getFunctionName(reference)
    if (name === "founding/membership:mine") return mocks.mine
    if (name === "founding/checkout:availability") return mocks.availability
    if (name === "founding/checkout:offerStatus") return mocks.offerStatus
    if (name === "founding/checkout:sessionStatus") return mocks.sessionStatus
    throw new Error(`unexpected query: ${name}`)
  },
}))
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
  useSearchParams: () => mocks.searchParams,
}))

const block: FoundingCheckoutBlock = {
  anchorId: "",
  buttonLabel: "Become a founding member",
  channel: "",
  consentLabel: "List me on the README",
  displayNameLabel: "Display name",
  errorLabel: "Something went wrong.",
  githubFromAccountHint: "",
  githubSavedLabel: "GitHub: {username}",
  githubUsernameError: "Not a valid GitHub username.",
  githubUsernameHint: "",
  githubUsernameLabel: "GitHub username",
  id: "founding-checkout-1",
  items: [],
  joinPrevious: false,
  listedBody: "You're listed.",
  memberActiveLabel: "Active",
  memberDisputedLabel: "Disputed",
  memberSaveLabel: "Save",
  listingRemoveLabel: "Remove listing",
  note: "One-time payment. Checkout and receipt by Stripe.",
  optInBody: "",
  optInButtonLabel: "Save",
  optInHeading: "Want to be listed?",
  overCapBody: "Refunded: sold out before your payment settled.",
  pendingLabel: "Confirming your payment…",
  price: "$795",
  priceNote: "",
  procLabel: "",
  procLabelRight: "",
  savedBody: "Saved.",
  seatsLabel: "{taken} of {total} founding seats taken",
  signInButtonLabel: "Sign in to buy",
  signInNote: "",
  soldOutLabel: "Sold out.",
  subheading: "",
  successBody: "Thanks for backing VexCMS.",
  successHeading: "You're in",
  tone: "default",
  unavailableLabel: "Checkout isn't configured on this deployment.",
}

function signedInMine(member: null | NonNullable<Extract<Mine, { account: "user" }>["member"]> = null): Mine {
  return { account: "user", githubUsername: null, member, userId: "k570000000000000000000000001" as never }
}

afterEach(() => {
  cleanup()
  mocks.availability = undefined
  mocks.offerStatus = undefined
  mocks.mine = undefined
  mocks.sessionStatus = undefined
  mocks.searchParams = new URLSearchParams()
  mocks.createCheckoutSession.mockClear()
  mocks.locationAssign.mockClear()
  mocks.push.mockClear()
})

describe("FoundingCheckout block", () => {
  it("shows the unavailable label and never calls the action when checkout isn't configured", () => {
    mocks.mine = signedInMine()
    mocks.availability = { priceId: null, status: "unavailable" }
    mocks.offerStatus = { seatCap: 30, seatsTaken: 0, status: "unavailable" }
    render(<FoundingCheckoutBlockRenderer block={block} />)

    expect(screen.getByText(block.unavailableLabel)).toBeInTheDocument()
    expect(mocks.createCheckoutSession).not.toHaveBeenCalled()
  })

  it("redirects to the hosted Checkout URL on submit, without any network call before the click", async () => {
    mocks.mine = signedInMine()
    mocks.availability = { priceId: "price_founding", status: "open" }
    mocks.offerStatus = { seatCap: 30, seatsTaken: 1, status: "open" }
    render(<FoundingCheckoutBlockRenderer block={block} />)

    expect(mocks.createCheckoutSession).not.toHaveBeenCalled()

    await act(async () => {
      fireEvent.submit(screen.getByRole("button", { name: block.buttonLabel }).closest("form")!)
    })

    expect(mocks.createCheckoutSession).toHaveBeenCalledTimes(1)
    expect(mocks.locationAssign).toHaveBeenCalledWith("https://checkout.stripe.com/c/pay/cs_test_1")
  })

  it("shows the error row and never redirects when the action throws", async () => {
    mocks.mine = signedInMine()
    mocks.availability = { priceId: "price_founding", status: "open" }
    mocks.offerStatus = { seatCap: 30, seatsTaken: 1, status: "open" }
    mocks.createCheckoutSession.mockRejectedValueOnce(new Error("boom"))
    render(<FoundingCheckoutBlockRenderer block={block} />)

    await act(async () => {
      fireEvent.submit(screen.getByRole("button", { name: block.buttonLabel }).closest("form")!)
    })

    expect(screen.getByRole("alert")).toHaveTextContent(block.errorLabel)
    expect(mocks.locationAssign).not.toHaveBeenCalled()
  })

  it("renders the pending success panel on return, before the member row settles", () => {
    mocks.searchParams = new URLSearchParams("session_id=cs_test_1")
    mocks.mine = signedInMine(null)
    mocks.sessionStatus = { status: "pending" }
    render(<FoundingCheckoutBlockRenderer block={block} />)

    expect(screen.getByText(block.pendingLabel)).toBeInTheDocument()
    expect(screen.queryByText(block.unavailableLabel)).not.toBeInTheDocument()
  })

  it("shows the offer card, not the spinner, when a signed-out caller opens a return URL", () => {
    mocks.searchParams = new URLSearchParams("session_id=cs_test_1")
    mocks.mine = { account: "signedOut" }
    mocks.sessionStatus = { status: "foreign" }
    render(<FoundingCheckoutBlockRenderer block={block} />)

    expect(screen.getByRole("button", { name: block.signInButtonLabel })).toBeInTheDocument()
    expect(screen.queryByText(block.pendingLabel)).not.toBeInTheDocument()
  })

  it("shows the offer card, not the spinner, when a different signed-in user opens the session's return URL", () => {
    mocks.searchParams = new URLSearchParams("session_id=cs_test_1")
    mocks.mine = signedInMine(null)
    mocks.availability = { priceId: "price_founding", status: "open" }
    mocks.sessionStatus = { status: "foreign" }
    render(<FoundingCheckoutBlockRenderer block={block} />)

    expect(screen.getByRole("button", { name: block.buttonLabel })).toBeInTheDocument()
    expect(screen.queryByText(block.pendingLabel)).not.toBeInTheDocument()
  })

  it("flips the success panel to settled once the member row exists and the session resolved", () => {
    mocks.searchParams = new URLSearchParams("session_id=cs_test_1")
    mocks.sessionStatus = { collected: false, status: "resolved" }
    mocks.mine = signedInMine({
      githubUsername: null,
      listingName: null,
      mySeatIndex: 1,
      transactionId: "pi_1",
      status: "active",
    } as never)
    render(<FoundingCheckoutBlockRenderer block={block} />)

    expect(screen.queryByText(block.pendingLabel)).not.toBeInTheDocument()
    expect(screen.getByRole("heading", { name: block.optInHeading })).toBeInTheDocument()
  })

  it("shows the seat meter on the returning-member panel, with the buyer's own seat highlighted", () => {
    mocks.mine = signedInMine({
      githubUsername: null,
      listingName: null,
      mySeatIndex: 3,
      status: "active",
      transactionId: "txn_mine",
    } as never)
    mocks.availability = { priceId: "price_founding", status: "open" }
    mocks.offerStatus = { seatCap: 10, seatsTaken: 5, status: "open" }
    render(<FoundingCheckoutBlockRenderer block={block} />)

    expect(screen.getByText("5 of 10 founding seats taken")).toBeInTheDocument()
    const squares = document.querySelectorAll('[data-mine]')
    expect(squares).toHaveLength(1)
    expect(squares[0]).toHaveAttribute("data-mine", "")
  })

  it("shows the seat meter on the fresh session success panel, with the buyer's own seat highlighted", () => {
    mocks.searchParams = new URLSearchParams("session_id=cs_test_1")
    mocks.sessionStatus = { collected: true, status: "resolved" }
    mocks.offerStatus = { seatCap: 10, seatsTaken: 5, status: "open" }
    mocks.mine = signedInMine({
      githubUsername: null,
      listingName: null,
      mySeatIndex: 2,
      status: "active",
      transactionId: "pi_1",
    } as never)
    render(<FoundingCheckoutBlockRenderer block={block} />)

    expect(screen.getByText("5 of 10 founding seats taken")).toBeInTheDocument()
    const squares = document.querySelectorAll('[data-mine]')
    expect(squares).toHaveLength(1)
    expect(squares[0]).toHaveAttribute("data-mine", "")
  })
})
