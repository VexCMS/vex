import type { RichTextDocument } from "@vexcms/core"

import { ChevronDown } from "lucide-react"

import { RichTextContent } from "~/components/RichTextContent"

/** One question and its richtext answer, as both FAQ-style blocks store them. */
export interface FaqAccordionItem {
  answer: RichTextDocument
  question: string
}

/**
 * The FAQ list: plain `<details>`/`<summary>` at every width, closed by
 * default — no JS accordion, so the answer is in the server-rendered HTML
 * whether or not the reader ever opens it. Questions are rules (no radius,
 * background or shadow, so it reads the same in both themes); `<summary>`
 * wraps an `h3` and keeps a 48px tap target.
 *
 * @param props.items - The questions, in display order.
 */
export function FaqAccordion(props: { items: FaqAccordionItem[] }) {
  return (
    <div className="border-t border-border">
      {props.items.map((faq, index) => (
        <details className="group border-b border-border" key={`${faq.question}-${index}`}>
          <summary className="flex min-h-[48px] w-full cursor-pointer list-none items-center justify-between gap-3 py-4 text-left marker:content-none [&::-webkit-details-marker]:hidden">
            <h3 className="text-[16px] leading-[1.4] font-medium text-foreground">{faq.question}</h3>
            <ChevronDown
              aria-hidden
              className="size-[14px] shrink-0 text-muted-foreground transition-transform duration-[var(--duration-signal)] ease-[var(--ease-io)] group-open:rotate-180"
            />
          </summary>
          <div className="max-w-[68ch] pt-1 pb-[18px]">
            <RichTextContent className="text-[15px] leading-[1.65] text-muted-foreground" content={faq.answer} />
          </div>
        </details>
      ))}
    </div>
  )
}
