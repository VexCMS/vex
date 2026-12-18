"use client"

import type { BlockComponentProps } from "@vexcms/react"
import type { FunctionReturnType } from "convex/server"
import type { FormEvent } from "react"

import { api } from "@convex/_generated/api"
import { openPaddleCheckout } from "@vexcms/paddle/client"
import {
  buildFoundingCheckoutData,
  FOUNDING_CHECKOUT_DATA_KEYS,
  isValidGithubUsername,
  LISTING_DISPLAY_NAME_MAX_LENGTH,
  normalizeGithubUsername,
} from "@vexcms/paddle/collections"
import { buttonVariants } from "@vexcms/react"
import { useConvexAuth, useMutation, useQuery } from "convex/react"
import { ConvexError } from "convex/values"
import { LoaderCircle } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useId, useRef, useState } from "react"

import type { FoundingCheckoutBlock } from "~/vex.types"

import { ChannelTag } from "~/components/console/ChannelTag"
import { Led } from "~/components/console/Led"
import { Container } from "~/components/Container"
import { FaqAccordion } from "~/components/FaqAccordion"
import { SectionShell } from "~/components/SectionShell"
import { env } from "~/env.mjs"
import { MARKETING_BUTTON_SIZE } from "~/lib/marketingButton"
import { cn } from "~/lib/utils"

export { foundingCheckoutBlock } from "./config"

type CheckoutPhase =
  | { collected: boolean; kind: "completed"; transactionId: string }
  | { kind: "error" }
  | { kind: "idle" }
  | { kind: "opening" }

interface DetailsState {
  consent: boolean
  displayName: string
  githubUsername: string
}

type FoundingMember = NonNullable<Extract<Mine, { account: "user" }>["member"]>

type Mine = FunctionReturnType<typeof api.founding.membership.mine>

const EMPTY_DETAILS: DetailsState = { consent: false, displayName: "", githubUsername: "" }

const INPUT_CLASS =
  "h-10 w-full max-w-sm rounded-sm border border-input bg-background px-3 text-[15px] text-foreground outline-none focus-visible:border-ring focus-visible:focus-ring aria-invalid:border-destructive disabled:cursor-not-allowed disabled:opacity-50"
/** `SeatMeter`'s loading-state grid size — matches the live `FOUNDING_SEAT_CAP`
 *  (30) so the skeleton and the settled card render the same shape. */
const LOADING_SEAT_PLACEHOLDER_COUNT = 30

/**
 * The `.fc` section of `/founding`: a bordered offer card (price, live
 * seat meter, what a member gets, the optional details and the buy
 * button) on the left, the founding FAQ on the right. Buying founding
 * membership requires a vexcms.dev account: a signed-out or guest visitor
 * sees the form disabled with a sign-in button; a signed-in user's
 * GitHub username, when their account carries one, is read-only; a user
 * who already holds a seat sees `FoundingMemberPanel` in the form's
 * place. The details (GitHub username, README listing) travel with the
 * checkout as Paddle `customData` alongside the buyer's user ID, so a
 * webhook sale links to its buyer with no further action. Paddle.js is
 * requested only when the buyer submits (or arrives on a Paddle payment
 * link, `?_ptxn=`), which keeps the privacy notice's promise. The
 * sold-out, unavailable and member-panel states take the form's place in
 * the same grid cell, with the form kept invisible underneath, so the
 * card keeps its height whichever state settles on. After
 * `checkout.completed` the card becomes the success panel; a
 * payment-link checkout, which carried no details, offers them there.
 */
export default function FoundingCheckoutBlockRenderer({ block }: BlockComponentProps<FoundingCheckoutBlock>) {
  const fields = block
  const { isLoading } = useConvexAuth()
  const mine = useQuery(api.founding.membership.mine, isLoading ? "skip" : {})
  const availability = useQuery(api.founding.checkout.availability)
  const offer = useQuery(api.founding.checkout.offerStatus)
  const claimTransaction = useMutation(api.founding.checkout.claimTransaction)
  const [phase, setPhase] = useState<CheckoutPhase>({ kind: "idle" })
  const [claimError, setClaimError] = useState<null | string>(null)
  const form = useFoundingDetails()
  const collectedRef = useRef(false)
  const ptxnHandledRef = useRef(false)
  const router = useRouter()
  const token = env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN
  const environment = env.NEXT_PUBLIC_PADDLE_ENV

  const handlers = {
    onClosed: () => setPhase((current) => (current.kind === "completed" ? current : { kind: "idle" })),
    onCompleted: (transactionId: string) => {
      const url = new URL(window.location.href)
      url.searchParams.delete("_ptxn")
      window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`)
      setPhase({ collected: collectedRef.current, kind: "completed", transactionId })
    },
    onError: () => setPhase({ kind: "error" }),
  }
  const theme = () => (document.documentElement.classList.contains("dark") ? "dark" : "light")

  useEffect(() => {
    if (!mine || ptxnHandledRef.current) {
      return
    }
    const transactionId = new URLSearchParams(window.location.search).get("_ptxn")
    if (!transactionId) {
      ptxnHandledRef.current = true
      return
    }
    ptxnHandledRef.current = true
    if (mine.account === "signedOut" || mine.account === "guest") {
      window.location.assign(`/auth/sign-in?redirectTo=${encodeURIComponent(`${window.location.pathname}${window.location.search}`)}`)
      return
    }
    if (mine.member?.status === "active" || mine.member?.status === "disputed" || !token || !environment) {
      return
    }
    collectedRef.current = false
    void claimTransaction({ transactionId })
      .then(() => openPaddleCheckout({ environment, handlers, theme: theme(), token, transactionId }))
      .catch((caught: unknown) => {
        setClaimError(caught instanceof ConvexError && typeof caught.data === "string" ? caught.data : fields.errorLabel)
        setPhase({ kind: "error" })
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mine])

  const configured = Boolean(token && environment)
  const isVisitor = !mine || mine.account === "signedOut" || mine.account === "guest"
  const member = mine?.account === "user" ? mine.member : null
  const hasSeat = member?.status === "active" || member?.status === "disputed"
  const unavailable = !configured || availability?.status === "unavailable"
  const soldOut = availability?.status === "soldOut"
  const noSeatClosed = Boolean(mine) && !hasSeat && (unavailable || soldOut)
  const overlay = hasSeat || noSeatClosed
  const fieldsDisabled = !mine || isVisitor || overlay
  const buyerGithubUsername = mine?.account === "user" ? mine.githubUsername : null
  const isSignedInUser = mine?.account === "user"
  const { details } = form

  function startCheckout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setClaimError(null)
    if (!mine) {
      return
    }
    if (mine.account !== "user") {
      router.push("/auth/sign-in?redirectTo=%2Ffounding&modal=1")
      return
    }
    if (!form.validate() || !token || !environment || availability?.status !== "open" || !availability.priceId) {
      return
    }
    const customData = buildFoundingCheckoutData({
      githubUsername: mine.githubUsername ? "" : details.githubUsername,
      listingConsent: details.consent,
      listingName: details.displayName,
      userId: mine.userId,
    })
    collectedRef.current =
      FOUNDING_CHECKOUT_DATA_KEYS.githubUsername in customData || FOUNDING_CHECKOUT_DATA_KEYS.listingName in customData
    setPhase({ kind: "opening" })
    void openPaddleCheckout({
      customData,
      environment,
      handlers,
      priceId: availability.priceId,
      theme: theme(),
      token,
    })
  }

  return (
    <SectionShell
      anchorId={fields.anchorId}
      blockId={block.id}
      className="last:!pt-8 last:!pb-8"
      joinPrevious={fields.joinPrevious}
      procLabel={fields.procLabel}
      tone={fields.tone}
    >
      <Container>
        <div className="grid gap-8 xl:grid-cols-[5fr_7fr] xl:items-start xl:gap-16">
          {phase.kind === "completed" ? (
            <FoundingSuccess collected={phase.collected} fields={fields} mine={mine} transactionId={phase.transactionId} />
          ) : (
            <div className="relative overflow-hidden rounded-xl border border-border bg-card">
              <div className="relative flex flex-col gap-4 p-6 md:p-7 xl:gap-3 xl:p-5">
                <div className="flex flex-col gap-3 border-b border-border pb-5 xl:gap-2 xl:pb-3">
                  {fields.channel ? <ChannelTag value={fields.channel} /> : null}
                  <div className="flex items-baseline gap-2.5">
                    <span className="text-[40px] leading-none font-semibold tracking-[-0.03em] text-foreground tabular-nums xl:text-[32px]">
                      {fields.price}
                    </span>
                    {fields.priceNote ? <span className="font-mono text-[12.5px] text-muted-foreground">{fields.priceNote}</span> : null}
                  </div>
                  <SeatMeter fields={fields} seatCap={offer?.seatCap} seatsTaken={offer?.seatsTaken} />
                  {fields.subheading ? (
                    <p className="text-[15px] leading-[1.5] text-pretty text-foreground xl:text-[13.5px] xl:leading-[1.4]">
                      {fields.subheading}
                    </p>
                  ) : null}
                </div>
                <div className="grid">
                  <form
                    className={cn("col-start-1 row-start-1 flex flex-col items-start gap-3", overlay && "invisible")}
                    inert={overlay}
                    noValidate
                    onSubmit={startCheckout}
                  >
                    {isSignedInUser ? (
                      <FoundingDetailsFields
                        details={{ ...details, githubUsername: buyerGithubUsername ?? details.githubUsername }}
                        fields={fields}
                        fieldsDisabled={fieldsDisabled}
                        githubReadOnly={Boolean(buyerGithubUsername)}
                        onChange={form.update}
                        showGithubError={form.showGithubError}
                      />
                    ) : null}
                    <div className="flex flex-col items-start gap-2">
                      <button
                        aria-busy={phase.kind === "opening" || !mine || (!isVisitor && availability === undefined)}
                        className={cn(buttonVariants({ size: "lg" }), MARKETING_BUTTON_SIZE, "active:translate-y-px")}
                        disabled={
                          !mine ||
                          phase.kind === "opening" ||
                          (!isVisitor && (availability === undefined || (details.consent && details.displayName.trim().length === 0)))
                        }
                        type="submit"
                      >
                        {phase.kind === "opening" ? (
                          <LoaderCircle aria-hidden="true" className="size-4 shrink-0 animate-spin motion-reduce:animate-none" />
                        ) : null}
                        {isVisitor ? fields.signInButtonLabel : fields.buttonLabel}
                      </button>
                      {(isVisitor ? fields.signInNote : fields.note) ? (
                        <p className="text-sm text-pretty text-muted-foreground">{isVisitor ? fields.signInNote : fields.note}</p>
                      ) : null}
                    </div>
                  </form>
                  {hasSeat && member ? (
                    <div className="col-start-1 row-start-1">
                      <FoundingMemberPanel accountGithubUsername={buyerGithubUsername} fields={fields} member={member} />
                    </div>
                  ) : noSeatClosed ? (
                    <p className="col-start-1 row-start-1 flex items-start gap-2 text-[17px] leading-[1.6] font-medium text-foreground">
                      <Led className="mt-1.5 shrink-0" />
                      <span>{soldOut ? fields.soldOutLabel : fields.unavailableLabel}</span>
                    </p>
                  ) : null}
                </div>
                <p className="min-h-5 text-sm text-destructive" role="alert">
                  {phase.kind === "error" ? (claimError ?? fields.errorLabel) : null}
                </p>
              </div>
            </div>
          )}

          <div>
            <span className="type-label mb-2 block text-muted-foreground xl:hidden">FAQ</span>
            <h2 className="text-2xl leading-tight font-bold tracking-[-0.02em] text-balance text-foreground md:text-3xl xl:text-sm xl:font-semibold xl:tracking-normal">
              Questions about founding membership
            </h2>
            <div className="mt-5 xl:mt-1.5">
              <FaqAccordion items={fields.items} />
            </div>
          </div>
        </div>
      </Container>
    </SectionShell>
  )
}

/**
 * The optional founding details: a GitHub username, and a README listing
 * under a display name. The name field is always shown, so ticking the
 * consent box enables it in place instead of moving the button. The
 * username field is read-only, pre-filled from the signed-in account, for a
 * buyer whose account already carries a GitHub username.
 */
function FoundingDetailsFields(props: {
  details: DetailsState
  fields: FoundingCheckoutBlock
  fieldsDisabled?: boolean
  githubReadOnly?: boolean
  onChange: (details: DetailsState) => void
  showGithubError: boolean
}) {
  const githubId = useId()
  const githubHintId = useId()
  const githubErrorId = useId()
  const consentId = useId()
  const nameId = useId()
  const { details, fields } = props

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-foreground" htmlFor={githubId}>
          {fields.githubUsernameLabel}
        </label>
        <input
          aria-describedby={props.showGithubError ? `${githubHintId} ${githubErrorId}` : githubHintId}
          aria-invalid={props.showGithubError || undefined}
          autoCapitalize="none"
          autoComplete="username"
          className={INPUT_CLASS}
          disabled={props.fieldsDisabled}
          id={githubId}
          maxLength={60}
          onChange={(event) => !props.githubReadOnly && props.onChange({ ...details, githubUsername: event.target.value })}
          readOnly={props.githubReadOnly}
          spellCheck={false}
          value={details.githubUsername}
        />
        {props.githubReadOnly ? (
          <p className="text-sm text-pretty text-muted-foreground" id={githubHintId}>
            {fields.githubFromAccountHint}
          </p>
        ) : fields.githubUsernameHint ? (
          <p className="text-sm text-pretty text-muted-foreground" id={githubHintId}>
            {fields.githubUsernameHint}
          </p>
        ) : null}
        {props.showGithubError ? (
          <p className="text-sm text-destructive" id={githubErrorId}>
            {fields.githubUsernameError}
          </p>
        ) : null}
      </div>
      <div className="flex items-start gap-2">
        <input
          checked={details.consent}
          className="mt-1 size-4 accent-primary"
          disabled={props.fieldsDisabled}
          id={consentId}
          onChange={(event) => props.onChange({ ...details, consent: event.target.checked })}
          type="checkbox"
        />
        <label className="text-[15px] leading-[1.5] text-foreground" htmlFor={consentId}>
          {fields.consentLabel}
        </label>
      </div>
      <div className="flex flex-col gap-1.5">
        <label className={cn("text-sm font-medium text-foreground", !details.consent && "opacity-50")} htmlFor={nameId}>
          {fields.displayNameLabel}
        </label>
        <input
          autoComplete="nickname"
          className={INPUT_CLASS}
          disabled={(props.fieldsDisabled ?? false) || !details.consent}
          id={nameId}
          maxLength={LISTING_DISPLAY_NAME_MAX_LENGTH}
          onChange={(event) => props.onChange({ ...details, displayName: event.target.value })}
          required={details.consent}
          value={details.displayName}
        />
      </div>
    </div>
  )
}

/**
 * The member panel shown in the form's place once the signed-in caller
 * holds a seat: the status line (active/disputed), the same details fields
 * prefilled from the member row (the GitHub field read-only when the
 * member's account carries one), a Save button and, once a listing exists,
 * a Remove button beside it. Both act on the caller's own seat-holding
 * membership, never a transaction ID; both are disabled unless the status
 * is `active`.
 */
function FoundingMemberPanel(props: { accountGithubUsername: null | string; fields: FoundingCheckoutBlock; member: FoundingMember }) {
  const saveDetails = useMutation(api.founding.listing.saveDetails)
  const removeListing = useMutation(api.founding.listing.removeListing)
  const form = useFoundingDetails({
    consent: Boolean(props.member.listingName),
    displayName: props.member.listingName ?? "",
    githubUsername: props.member.githubUsername ?? "",
  })
  const [saved, setSaved] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<null | string>(null)
  const [hasListing, setHasListing] = useState(Boolean(props.member.listingName))
  const active = props.member.status === "active"
  const githubReadOnly = Boolean(props.accountGithubUsername)
  const { details } = form

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!form.validate()) {
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      if (hasListing && !details.consent) {
        await removeListing({})
        setHasListing(false)
      }
      const hasUsername = details.githubUsername.trim().length > 0 || Boolean(props.accountGithubUsername)
      const clearedUsername = Boolean(props.member.githubUsername) && !props.accountGithubUsername && details.githubUsername.trim().length === 0
      if (hasUsername || clearedUsername || (details.consent && details.displayName.trim().length > 0)) {
        await saveDetails({
          displayName: details.consent ? details.displayName : undefined,
          githubUsername: details.githubUsername,
        })
        if (details.consent && details.displayName.trim().length > 0) {
          setHasListing(true)
        }
      }
      setSaved(true)
    } catch (caught) {
      setError(caught instanceof ConvexError && typeof caught.data === "string" ? caught.data : props.fields.errorLabel)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleRemove() {
    setSubmitting(true)
    setError(null)
    try {
      await removeListing({})
      setHasListing(false)
      form.update({ ...details, consent: false, displayName: "" })
      setSaved(false)
    } catch (caught) {
      setError(caught instanceof ConvexError && typeof caught.data === "string" ? caught.data : props.fields.errorLabel)
    } finally {
      setSubmitting(false)
    }
  }

  const statusText =
    error ?? (saved ? props.fields.savedBody : props.member.status === "disputed" ? props.fields.memberDisputedLabel : props.fields.memberActiveLabel)

  return (
    <form className="flex w-full flex-col gap-5" inert={!active} noValidate onSubmit={(event) => void submit(event)}>
      <FoundingDetailsFields
        details={details}
        fields={props.fields}
        fieldsDisabled={!active}
        githubReadOnly={githubReadOnly}
        onChange={form.update}
        showGithubError={form.showGithubError}
      />
      <div className="flex flex-col items-start gap-3">
        <div className="flex items-center gap-3">
          <button
            className={cn(buttonVariants({ size: "lg" }), MARKETING_BUTTON_SIZE)}
            disabled={!active || submitting || (details.consent && details.displayName.trim().length === 0)}
            type="submit"
          >
            {props.fields.memberSaveLabel}
          </button>
          {hasListing ? (
            <button
              className={cn(buttonVariants({ size: "lg", variant: "outline" }), MARKETING_BUTTON_SIZE)}
              disabled={!active || submitting}
              onClick={() => void handleRemove()}
              type="button"
            >
              {props.fields.listingRemoveLabel}
            </button>
          ) : null}
        </div>
        <p className="flex min-h-5 items-center gap-2 text-sm text-pretty text-foreground" role="status">
          {error ? null : <Led on={active} />}
          {statusText}
        </p>
      </div>
    </form>
  )
}

/**
 * The post-checkout panel: thanks, the receipt note, where the membership
 * stands and the GitHub username saved for it, read from `membership.mine`.
 * It stays `pending` until `mine.member?.transactionId` equals the
 * completed transaction. When the checkout carried the details (`collected`)
 * it only reports; otherwise (a payment-link checkout) it offers the same
 * details form, saved through the session-keyed `saveDetails`.
 */
function FoundingSuccess(props: { collected: boolean; fields: FoundingCheckoutBlock; mine: Mine | undefined; transactionId: string }) {
  const saveDetails = useMutation(api.founding.listing.saveDetails)
  const accountGithubUsername = props.mine?.account === "user" ? props.mine.githubUsername : null
  const form = useFoundingDetails({ consent: false, displayName: "", githubUsername: accountGithubUsername ?? "" })
  const [saved, setSaved] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<null | string>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  const member = props.mine?.account === "user" ? props.mine.member : null
  const pending = member?.transactionId !== props.transactionId

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!form.validate()) {
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      await saveDetails({
        displayName: form.details.consent ? form.details.displayName : undefined,
        githubUsername: form.details.githubUsername,
      })
      setSaved(true)
    } catch (caught) {
      setError(caught instanceof ConvexError && typeof caught.data === "string" ? caught.data : props.fields.errorLabel)
    } finally {
      setSubmitting(false)
    }
  }

  const { details } = form
  const hasDetails = details.githubUsername.trim().length > 0 || (details.consent && details.displayName.trim().length > 0)
  const statusText = pending
    ? props.fields.pendingLabel
    : member?.status === "overCap"
      ? props.fields.overCapBody
      : member?.listingName
        ? props.fields.listedBody
        : saved
          ? props.fields.savedBody
          : null

  return (
    <div className="flex flex-col gap-4 rounded-md border border-border bg-card p-6 md:p-8">
      <h2 className="text-2xl font-bold tracking-[-0.02em] text-foreground outline-none" ref={headingRef} tabIndex={-1}>
        {props.fields.successHeading}
      </h2>
      <p className="text-[17px] leading-[1.6] text-muted-foreground">{props.fields.successBody}</p>
      <div role="status">
        <p
          className={cn(
            "flex min-h-8 items-center gap-2 py-2 text-[15px] leading-[1.6]",
            pending ? "justify-center text-muted-foreground" : "text-foreground",
          )}
        >
          {pending ? (
            <LoaderCircle aria-hidden="true" className="size-4 shrink-0 animate-spin motion-reduce:animate-none" />
          ) : statusText ? (
            <Led on />
          ) : null}
          {statusText}
        </p>
        {member?.githubUsername ? (
          <p className="mt-2 text-[15px] leading-[1.6] text-foreground">
            {props.fields.githubSavedLabel.replace("{username}", member.githubUsername)}
          </p>
        ) : null}
      </div>

      {props.collected || saved || pending || member?.status !== "active" || member?.listingName ? null : (
        <form className="flex flex-col gap-4 border-t border-border pt-5" noValidate onSubmit={(event) => void submit(event)}>
          <h3 className="text-lg font-semibold text-foreground">{props.fields.optInHeading}</h3>
          <p className="text-[15px] leading-[1.6] text-muted-foreground">{props.fields.optInBody}</p>
          <FoundingDetailsFields
            details={{ ...details, githubUsername: accountGithubUsername ?? details.githubUsername }}
            fields={props.fields}
            githubReadOnly={Boolean(accountGithubUsername)}
            onChange={form.update}
            showGithubError={form.showGithubError}
          />
          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
          <div>
            <button className={cn(buttonVariants({ variant: "outline" }), MARKETING_BUTTON_SIZE)} disabled={!hasDetails || submitting} type="submit">
              {props.fields.optInButtonLabel}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

/** Whether the GitHub field is empty or holds a username GitHub would accept. */
function githubUsernameIsUsable(value: string): boolean {
  const username = normalizeGithubUsername(value)
  return username.length === 0 || isValidGithubUsername(username)
}

/**
 * The founding offer card's seat meter: one cell per seat, filled for
 * seats taken, reserving a fixed row height by `seatCap` so the card never
 * resizes once the live query settles. `seatCap: undefined` (loading) or
 * `null` (unconfigured) renders an unfilled placeholder row of the same
 * height instead of counting any cells, and `fields.seatsLabel` is left
 * blank rather than interpolating an unknown total.
 */
function SeatMeter(props: { fields: FoundingCheckoutBlock; seatCap: null | number | undefined; seatsTaken: number | undefined }) {
  const total = props.seatCap ?? null
  const taken = props.seatsTaken ?? 0
  // Still loading (seatCap undefined, not yet null/unconfigured): render the
  // same grid shape the live cap settles to today (30), all unfilled, so the
  // first paint and the settled card are pixel-identical instead of a flat
  // bar growing into a grid once the query resolves.
  const cellCount = total ?? (props.seatCap === undefined ? LOADING_SEAT_PLACEHOLDER_COUNT : 0)
  const cells = cellCount > 0 ? Array.from({ length: cellCount }, (_, index) => total !== null && index < taken) : []

  return (
    <div className="flex min-h-9 flex-col gap-1.5">
      <div aria-hidden="true" className="grid w-max grid-cols-[repeat(15,8px)] gap-[3px]">
        {cells.length > 0 ? (
          cells.map((filled, index) => <span className={cn("size-2 rounded-[1px]", filled ? "bg-primary" : "bg-border")} key={index} />)
        ) : (
          <span className="h-2 w-full rounded-[1px] bg-border" />
        )}
      </div>
      <p className="font-mono text-[11.5px] text-muted-foreground tabular-nums" role="status">
        {/* A bare `\u00A0` (not `null`) while the total is unknown reserves
            this line's height from first paint, so it doesn't pop in and
            shift the card once the live query resolves. */}
        {total ? props.fields.seatsLabel.replace("{taken}", String(taken)).replace("{total}", String(total)) : "\u00A0"}
      </p>
    </div>
  )
}

/**
 * State for the founding details form (GitHub username, README consent and
 * display name), shared by the pre-checkout form, the member panel and the
 * payment-link fallback. `validate` flags an invalid username; editing it
 * to a usable one clears the flag. `initial` seeds the state once, on
 * mount, so a later re-render with different `initial` values (the member
 * row changing under a live query) never overwrites what the caller is
 * mid-typing.
 */
function useFoundingDetails(initial: DetailsState = EMPTY_DETAILS) {
  const [details, setDetails] = useState<DetailsState>(initial)
  const [showGithubError, setShowGithubError] = useState(false)
  return {
    details,
    showGithubError,
    update(next: DetailsState) {
      setDetails(next)
      if (githubUsernameIsUsable(next.githubUsername)) {
        setShowGithubError(false)
      }
    },
    validate(): boolean {
      const usable = githubUsernameIsUsable(details.githubUsername)
      setShowGithubError(!usable)
      return usable
    },
  }
}
