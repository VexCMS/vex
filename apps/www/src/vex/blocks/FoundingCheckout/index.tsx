"use client"

import type { BlockComponentProps } from "@vexcms/react"
import type { FunctionReturnType } from "convex/server"
import type { FormEvent, ReactNode } from "react"

import { api } from "@convex/_generated/api"
import {
  buildFoundingCheckoutData,
  FOUNDING_CHECKOUT_DATA_KEYS,
  isValidGithubUsername,
  LISTING_DISPLAY_NAME_MAX_LENGTH,
  normalizeGithubUsername,
} from "@vexcms/stripe/collections"
import { buttonVariants } from "@vexcms/react"
import { useConvexAuth, useAction, useMutation, useQuery } from "convex/react"
import { ConvexError } from "convex/values"
import { LoaderCircle } from "lucide-react"
import { useRouter, useSearchParams } from "next/navigation"
import { Suspense, useEffect, useId, useRef, useState } from "react"

import type { FoundingCheckoutBlock } from "~/vex.types"

import { ChannelTag } from "~/components/console/ChannelTag"
import { Led } from "~/components/console/Led"
import { Container } from "~/components/Container"
import { FaqAccordion } from "~/components/FaqAccordion"
import { SectionShell } from "~/components/SectionShell"
import { MARKETING_BUTTON_SIZE } from "~/lib/marketingButton"
import { cn } from "~/lib/utils"

export { foundingCheckoutBlock } from "./config"

type CheckoutPhase = { kind: "error" } | { kind: "idle" } | { kind: "redirecting" }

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
 * The `.fc` section of `/founding`: a bordered offer card (price, live seat
 * meter, what a member gets, the optional details and the buy button) on
 * the left, the founding FAQ on the right. A signed-in user who already
 * holds a seat sees `FoundingMemberPanel` in the form's place; after
 * `checkout.completed` the card becomes the success panel. Details (GitHub
 * username, README listing) travel with the checkout as Stripe session metadata
 * so a webhook sale links to its buyer with no further action. The
 * sold-out, unavailable and member-panel states take the form's place in
 * the same grid cell so the card keeps its height whichever state settles on.
 */
export default function FoundingCheckoutBlockRenderer({ block }: BlockComponentProps<FoundingCheckoutBlock>) {
  const fields = block
  const { isLoading } = useConvexAuth()
  const mine = useQuery(api.founding.membership.mine, isLoading ? "skip" : {})
  const availability = useQuery(api.founding.checkout.availability)
  const offer = useQuery(api.founding.checkout.offerStatus)
  const createCheckoutSession = useAction(api.founding.checkout.createCheckoutSession)
  const [phase, setPhase] = useState<CheckoutPhase>({ kind: "idle" })
  const [redirectError, setRedirectError] = useState<null | string>(null)
  const form = useFoundingDetails()
  const router = useRouter()

  const configured = availability?.status !== "unavailable"
  const isVisitor = !mine || mine.account === "signedOut" || mine.account === "guest"
  const member = mine?.account === "user" ? mine.member : null
  const hasSeat = member?.status === "active" || member?.status === "disputed"
  const unavailable = availability?.status === "unavailable"
  const soldOut = availability?.status === "soldOut"
  const noSeatClosed = Boolean(mine) && !hasSeat && (unavailable || soldOut)
  const overlay = hasSeat || noSeatClosed
  const fieldsDisabled = !mine || isVisitor || overlay
  const buyerGithubUsername = mine?.account === "user" ? mine.githubUsername : null
  const { details } = form

  async function startCheckout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setRedirectError(null)
    if (!mine) {
      return
    }
    if (mine.account !== "user") {
      router.push("/auth/sign-in?redirectTo=%2Ffounding&modal=1")
      return
    }
    if (!form.validate() || !configured || availability?.status !== "open") {
      return
    }
    const customData = buildFoundingCheckoutData({
      githubUsername: mine.githubUsername ? "" : details.githubUsername,
      listingConsent: details.consent,
      listingName: details.displayName,
      userId: mine.userId,
    })
    setPhase({ kind: "redirecting" })
    try {
      const { url } = await createCheckoutSession({ customData })
      window.location.assign(url)
    } catch (caught) {
      setRedirectError(caught instanceof ConvexError && typeof caught.data === "string" ? caught.data : fields.errorLabel)
      setPhase({ kind: "error" })
    }
  }

  // The ordinary (non-return-URL) card: price, seat meter, details form and
  // buy button, or the member/sold-out/unavailable panel in the form's
  // place. Built once per render and handed to both the `Suspense` fallback
  // and `FoundingSessionGate` below so the statically prerendered shell (no
  // `?session_id=` at build time) and the real post-hydration render for a
  // visitor without that param are the exact same element — no layout shift.
  const offerCard = (
    <div className="relative overflow-hidden rounded-xl border border-border bg-card">
      <div className="relative flex flex-col gap-4 p-6 md:p-7 xl:gap-2 xl:p-3">
        <div className="flex flex-col gap-3 border-b border-border pb-5 xl:gap-1 xl:pb-2">
          {fields.channel ? <ChannelTag value={fields.channel} /> : null}
          <div className="flex items-baseline gap-2.5">
            <span className="text-[40px] leading-none font-semibold tracking-[-0.03em] text-foreground tabular-nums xl:text-[32px]">
              {fields.price}
            </span>
            {fields.priceNote ? <span className="font-mono text-[12.5px] text-muted-foreground">{fields.priceNote}</span> : null}
          </div>
          <SeatMeter fields={fields} highlightIndex={member?.mySeatIndex ?? null} seatCap={offer?.seatCap} seatsTaken={offer?.seatsTaken} />
          {fields.subheading ? (
            <p className="text-[15px] leading-[1.5] text-pretty text-foreground xl:text-[13.5px] xl:leading-[1.4]">{fields.subheading}</p>
          ) : null}
        </div>
        <div className="grid">
          <form
            className={cn("col-start-1 row-start-1 flex flex-col items-start gap-3 xl:gap-1.5", overlay && "invisible")}
            inert={overlay}
            noValidate
            onSubmit={(event) => void startCheckout(event)}
          >
            <FoundingDetailsFields
              details={{ ...details, githubUsername: buyerGithubUsername ?? details.githubUsername }}
              fields={fields}
              fieldsDisabled={fieldsDisabled}
              githubReadOnly={Boolean(buyerGithubUsername)}
              onChange={form.update}
              showGithubError={form.showGithubError}
            />
            <div className="flex flex-col items-start gap-2 xl:gap-1">
              <button
                aria-busy={phase.kind === "redirecting" || !mine || (!isVisitor && availability === undefined)}
                className={cn(buttonVariants({ size: "lg" }), MARKETING_BUTTON_SIZE, "active:translate-y-px")}
                disabled={
                  !mine ||
                  phase.kind === "redirecting" ||
                  (!isVisitor && (availability === undefined || (details.consent && details.displayName.trim().length === 0)))
                }
                type="submit"
              >
                {phase.kind === "redirecting" ? (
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
          {phase.kind === "error" ? (redirectError ?? fields.errorLabel) : null}
        </p>
      </div>
    </div>
  )

  return (
    <SectionShell
      anchorId={fields.anchorId}
      blockId={block.id}
      className="last:!pt-8 last:!pb-8 last:lg:!pt-4 last:lg:!pb-4 last:xl:!pt-3 last:xl:!pb-3 xl:flex xl:flex-col"
      joinPrevious={fields.joinPrevious}
      procHeaderClassName="xl:mb-1"
      procLabel={fields.procLabel}
      procMeta={fields.procLabelRight}
      tone={fields.tone}
    >
      {/* This section is `main`'s last child, so `main-fill-last` (globals.css)
          stretches it to the viewport's leftover height on a short page —
          otherwise blank, rail-less space would sit between it and the
          footer. `xl:flex-1 xl:items-center` on this `Container` spends that
          leftover height centering the card/FAQ row inside the section
          instead of leaving it all beneath the row: the PROC header above
          stays pinned at its own tight margin either way. */}
      <Container className="xl:flex xl:flex-1 xl:items-center">
        <div className="grid w-full gap-8 xl:grid-cols-[5fr_7fr] xl:items-start xl:gap-16">
          <Suspense fallback={offerCard}>
            <FoundingSessionGate fields={fields} mine={mine} offerCard={offerCard} />
          </Suspense>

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

// The only `useSearchParams()` reader in this block, isolated here so the
// `<Suspense>` boundary around it is the sole thing Next needs to statically
// prerender `/founding` (`useSearchParams` otherwise bails the whole page out
// of static generation). `offerCard` is the exact element the `Suspense`
// fallback renders, so swapping it in here for the no-session-id case keeps
// the prerendered shell and the real client render identical. It also owns
// `sessionStatus`, gated behind `useConvexAuth()`'s `isLoading` the same way
// `mine` already is above — skipping the query until the client's own auth
// token has attached avoids a transient read of "signed out" mid-resolution
// that would otherwise flash the signed-out ("foreign") state for the
// buyer's own return trip. Renders `offerCard` — never the success panel —
// for no `?session_id=`, a still-loading `sessionStatus`, or `"foreign"`
// (signed out, or signed in as someone other than the session's buyer): the
// success panel is reachable only once the caller is confirmed to be it.
function FoundingSessionGate(props: { fields: FoundingCheckoutBlock; mine: Mine | undefined; offerCard: ReactNode }) {
  const searchParams = useSearchParams()
  const sessionId = searchParams.get("session_id")
  const { isLoading } = useConvexAuth()
  const sessionStatus = useQuery(api.founding.checkout.sessionStatus, sessionId && !isLoading ? { sessionId } : "skip")
  if (!sessionId || sessionStatus === undefined || sessionStatus.status === "foreign") {
    return props.offerCard
  }
  return <FoundingSuccess fields={props.fields} mine={props.mine} sessionId={sessionId} sessionStatus={sessionStatus} />
}

// The optional founding details: GitHub username and a README listing under
// a display name. The name field is always shown; ticking consent enables
// it in place. The username field is read-only when prefilled from the account.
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
    <div className="flex w-full flex-col gap-3 xl:gap-2">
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

// The member panel shown once the signed-in caller holds a seat: status
// line, details fields prefilled from the member row, Save and (once a
// listing exists) Remove. Both act on the caller's own membership and are
// disabled unless the status is `active`.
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

// The post-checkout panel: thanks, receipt note, and where the membership
// stands. Only ever rendered by `FoundingSessionGate` once `sessionStatus`
// has confirmed the caller is the session's own buyer (never `"foreign"`);
// `sessionStatus.status === "pending"` still covers the pre-webhook window
// for that confirmed buyer. `mine`'s live `member` row is what flips the
// panel from "pending" to settled.
function FoundingSuccess(props: {
  fields: FoundingCheckoutBlock
  mine: Mine | undefined
  sessionId: string
  sessionStatus: { status: "pending" } | { collected: boolean; status: "resolved" }
}) {
  const offer = useQuery(api.founding.checkout.offerStatus)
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
  const pending = props.sessionStatus.status === "pending" || !member
  const collected = props.sessionStatus.status === "resolved" && props.sessionStatus.collected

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
      <SeatMeter fields={props.fields} highlightIndex={member?.mySeatIndex ?? null} seatCap={offer?.seatCap} seatsTaken={offer?.seatsTaken} />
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

      {collected || saved || pending || member?.status !== "active" || member?.listingName ? null : (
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

// The seat meter: one cell per seat, reserving a fixed row height by
// `seatCap` so the card never resizes once the live query settles.
// `undefined`/`null` renders an unfilled placeholder row instead. When
// `highlightIndex` (1-based) names one of the filled cells — the viewer's
// own seat, by purchase order — it gets a ring on top of the fill instead of
// a different hue: filled cells already carry the ember `bg-primary` state
// color, so the highlight stays in that same family (`ring-ring`, also
// ember) rather than introducing an unrelated accent.
function SeatMeter(props: {
  fields: FoundingCheckoutBlock
  highlightIndex?: null | number
  seatCap: null | number | undefined
  seatsTaken: number | undefined
}) {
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
          cells.map((filled, index) => (
            <span
              className={cn(
                "size-2 rounded-[1px]",
                filled ? "bg-primary" : "bg-border",
                props.highlightIndex === index + 1 && "ring-1 ring-ring ring-offset-1 ring-offset-card",
              )}
              data-mine={props.highlightIndex === index + 1 ? "" : undefined}
              key={index}
            />
          ))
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

// State for the founding details form, shared by the pre-checkout form, the
// member panel and the payment-link fallback. `initial` seeds the state
// once on mount so a later re-render never overwrites mid-typing edits.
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
