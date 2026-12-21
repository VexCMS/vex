import type { BlockComponentProps } from "@vexcms/react"

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  buttonVariants,
  cn,
} from "@vexcms/react"
import { ArrowRight } from "lucide-react"
import Link from "next/link"

import type { FaqBlock } from "~/vex.types"

import { Container } from "~/components/Container"
import { RichTextContent } from "~/components/RichTextContent"

export { faqBlock } from "./config"

/** FAQ — question left, answer under it. Two columns; items are rules, not cards. */
export default function FAQBlockRenderer({ block }: BlockComponentProps<FaqBlock>) {
  const { heading, items, subheading, supportLink } = block
  const faqs = items ?? []

  if (faqs.length === 0) {return null}

  return (
    <section className="py-14 md:py-20 xl:py-28">
      <Container>
        <div className="grid gap-8 xl:grid-cols-[4fr_7fr] xl:items-start xl:gap-14">
          <div>
            <h2 className="text-[26px] leading-[1.18] font-bold tracking-[-0.025em] text-balance text-foreground md:text-3xl xl:text-4xl">
              {heading}
            </h2>
            {subheading ? (
              <p className="mt-4 text-[17px] leading-[1.6] text-pretty text-muted-foreground">
                {subheading}
              </p>
            ) : null}
            {supportLink ? (
              <Link
                className={cn(
                  buttonVariants({ variant: "link" }),
                  "mt-5 h-auto gap-1.5 p-0 text-[15px] font-medium text-primary no-underline hover:underline"
                )}
                href={supportLink}
              >
                Open an issue
                <ArrowRight className="size-4" />
              </Link>
            ) : null}
          </div>

          <Accordion className="border-t border-border" defaultValue={["faq-0"]}>
            {faqs.map((faq, index) => (
              <AccordionItem
                className="border-b border-border"
                key={`${faq.question}-${index}`}
                value={`faq-${index}`}
              >
                <AccordionTrigger className="flex min-h-[52px] w-full items-start justify-between gap-6 py-[18px] text-left text-base font-medium text-foreground">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="max-w-[68ch] pt-3 pb-[18px]">
                  <RichTextContent
                    className="text-[15px] leading-[1.65] text-muted-foreground"
                    content={faq.answer}
                  />
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </Container>
    </section>
  )
}
