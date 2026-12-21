import type { BlockComponentProps } from "@vexcms/react"

import { buttonVariants } from "@vexcms/react"
import Link from "next/link"

import type { ServicesPackageBlock } from "~/vex.types"

import { ChannelTag } from "~/components/console/ChannelTag"
import { Checklist } from "~/components/console/Checklist"
import { Container } from "~/components/Container"
import { SectionShell } from "~/components/SectionShell"
import { MARKETING_BUTTON_SIZE } from "~/lib/marketingButton"
import { readSelect } from "~/lib/readSelect"
import { cn } from "~/lib/utils"
import { LUCIDE_CHECKLIST_ICONS } from "~/vex/fields/console"

export { servicesPackageBlock } from "./config"

/**
 * Services Package — the fixed-price starting point: a three-column card
 * (price + what's included + payment/sign-off steps), then a flat list of
 * everything else that's quoted after a conversation. Single hardcoded
 * package, not an array — the services page sells exactly one fixed-price
 * product today.
 */
export default function ServicesPackageBlockRenderer({ block }: BlockComponentProps<ServicesPackageBlock>) {
  const {
    actions,
    also,
    alsoHeading,
    channel,
    heading,
    id,
    included,
    includedHeading,
    note,
    packageEyebrow,
    paymentHeading,
    paymentSteps,
    price,
    priceUnit,
    procLabel,
    procLabelRight,
    tone,
    joinPrevious,
    anchorId,
  } = block

  const items = actions ?? []
  const includedItems = included ?? []
  const steps = paymentSteps ?? []
  const alsoItems = also ?? []

  return (
    <SectionShell anchorId={anchorId} blockId={id} joinPrevious={joinPrevious} procLabel={procLabel} procMeta={procLabelRight} tone={tone}>
      <Container>
        <div className="mb-10 max-w-[760px]">
          <h2 className="text-foreground type-h2">{heading}</h2>
        </div>

        <div className="grid overflow-hidden rounded-lg border border-border bg-card lg:grid-cols-3">
          <div className="grid content-start gap-3.5 border-b border-border p-6 lg:border-r lg:border-b-0">
            <div className="flex items-center gap-2.5">
              {channel ? <ChannelTag value={channel} /> : null}
              {packageEyebrow ? (
                <span className="type-label text-muted-foreground">{packageEyebrow}</span>
              ) : null}
            </div>
            <div className="flex items-baseline gap-2.5">
              <b className="font-sans text-5xl font-semibold tracking-[-0.05em] tabular-nums">{price}</b>
              {priceUnit ? <span className="font-mono text-[12.5px] text-muted-foreground">{priceUnit}</span> : null}
            </div>
            {note ? <p className="m-0 type-small">{note}</p> : null}
            {items.length > 0 ? (
              <div className="flex flex-col gap-3">
                {items.map((action, index) => (
                  <Link
                    className={cn(
                      buttonVariants({ size: "lg", variant: index === 0 ? "default" : "outline" }),
                      MARKETING_BUTTON_SIZE,
                      "justify-self-start active:translate-y-px"
                    )}
                    href={action.href}
                    key={`${action.label}-${index}`}
                  >
                    {action.label}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>

          <div className="border-b border-border p-6 lg:border-r lg:border-b-0">
            {includedHeading ? (
              <h3 className="text-foreground type-h3" style={{ marginBottom: "14px" }}>
                {includedHeading}
              </h3>
            ) : null}
            <Checklist
              className="mt-0 border-b-0"
              rows={includedItems.map((item) => ({
                description: "",
                icon: readSelect({ fallback: "Check", options: LUCIDE_CHECKLIST_ICONS, value: item.icon }),
                title: item.label,
              }))}
            />
          </div>

          <div className="p-6">
            {paymentHeading ? <h3 className="text-foreground type-h3">{paymentHeading}</h3> : null}
            <div className="grid">
              {steps.map((step, index) => (
                <div
                  className="grid grid-cols-[36px_1fr] gap-2.5 border-b border-border py-2.5 text-[14px] leading-[1.6] last:border-b-0"
                  key={`step-${index}`}
                >
                  <span aria-hidden className="font-mono text-xs leading-[1.7] font-medium text-primary">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span>{step.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {alsoHeading ? (
          <h3 className="mt-14 text-foreground type-h3" style={{ marginBottom: "4px" }}>
            {alsoHeading}
          </h3>
        ) : null}
        {alsoItems.length > 0 ? (
          <div className="mt-2 grid border-t border-border @container/also md:grid-cols-2 md:gap-x-8">
            {alsoItems.map((item, index) => (
              <div
                className="flex items-center justify-between gap-3 border-b border-border py-3.5 text-[14px] leading-[1.6]"
                key={`${item.label}-${index}`}
              >
                <span>{item.label}</span>
                <span className="font-mono text-xs whitespace-nowrap text-muted-foreground">{item.tag}</span>
              </div>
            ))}
          </div>
        ) : null}
      </Container>
    </SectionShell>
  )
}
