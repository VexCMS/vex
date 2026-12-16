import type { BlockComponentProps } from "@vexcms/react"

import type { AccessSplitBlock } from "~/vex.types"

import { CodePane } from "~/components/CodePane"
import { Container } from "~/components/Container"
import { Eyebrow } from "~/components/Eyebrow"
import { RichTextContent } from "~/components/RichTextContent"
import { SectionShell } from "~/components/SectionShell"

export { accessSplitBlock } from "./config"

/**
 * AccessSplit — the Features page's "Access control" section: the design's
 * `split rev` — code window left, copy right — but only from the `xl`
 * breakpoint the design's own container query applies at. Below it the DOM
 * order wins (copy first, code second), same as the design's mobile layout;
 * a hardcoded code-first DOM order would show the code window before the
 * copy on phones, which the design never does.
 */
export default function AccessSplitBlock({ block }: BlockComponentProps) {
  const { bullets, code, codeFilename, codeLanguage, eyebrow, heading, lead, ...section } =
    block as AccessSplitBlock
  const items = bullets ?? []

  const bulletList =
    items.length > 0 ? (
      <dl className="mt-8 divide-y divide-border border-t border-border">
        {items.map((bullet, index) => (
          <div
            className="flex flex-col gap-0.5 py-3.5 min-[480px]:flex-row min-[480px]:items-baseline min-[480px]:gap-4"
            key={`${bullet.label}-${index}`}
          >
            <dt className="shrink-0 font-mono text-xs font-medium text-foreground min-[480px]:w-[120px]">
              {bullet.label}
            </dt>
            <dd className="text-sm leading-[1.6] text-pretty text-muted-foreground">
              <RichTextContent content={bullet.text} inline />
            </dd>
          </div>
        ))}
      </dl>
    ) : null

  return (
    <SectionShell anchorId={section.anchorId} joinPrevious={section.joinPrevious} tone={section.tone}>
      <Container>
        <div className="grid items-center gap-10 xl:grid-cols-2 xl:gap-16">
          <div className="min-w-0 xl:order-2">
            {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
            <h2 className="text-foreground type-h2">{heading}</h2>
            <RichTextContent
              className="mt-[18px] type-lead"
              content={lead}
              inline
            />
            {bulletList}
          </div>
          <div className="min-w-0 xl:order-1">
            {code ? <CodePane code={code} filename={codeFilename} label="You write" language={codeLanguage} tone="authored" /> : null}
          </div>
        </div>
      </Container>
    </SectionShell>
  )
}
