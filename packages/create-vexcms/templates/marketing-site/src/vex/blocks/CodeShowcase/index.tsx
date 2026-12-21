import type { BlockComponentProps } from "@vexcms/react"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@vexcms/react"
import { Fragment } from "react"

import type { CodeShowcaseBlock } from "~/vex.types"

import { CodePane } from "~/components/CodePane"
import { Container } from "~/components/Container"
import { SectionHeader } from "~/components/SectionHeader"

export { codeShowcaseBlock } from "./config"



/** CodeShowcase — the config, and the file it wrote. Zero panes render nothing. */
export default function CodeShowcaseBlock({ block }: BlockComponentProps<CodeShowcaseBlock>) {
  const { heading, panes, subheading } = block
  const items = panes ?? []

  if (items.length === 0) {return null}

  const hasCaption = items.some((pane) => Boolean(pane.caption))

  return (
    <section className="py-14 md:py-20 xl:py-28">
      <Container>
        <SectionHeader heading={heading} subheading={subheading} />

        {items.length > 2 ? (
          <Tabs className="overflow-hidden rounded-md border border-border" defaultValue="0">
            <TabsList className="h-10 w-full justify-start rounded-none border-b border-border bg-card px-2">
              {items.map((pane, index) => (
                <TabsTrigger
                  className="rounded-sm px-3 py-[5px] text-[13px] font-medium"
                  key={`${pane.label}-${index}`}
                  value={String(index)}
                >
                  {pane.label}
                </TabsTrigger>
              ))}
            </TabsList>
            {items.map((pane, index) => (
              <TabsContent key={`${pane.label}-panel-${index}`} value={String(index)}>
                <CodePane
                  code={pane.code}
                  filename={pane.filename}
                  language={pane.language}
                  tone={readTone(pane.authored)}
                />
              </TabsContent>
            ))}
          </Tabs>
        ) : (
          <div className="grid items-stretch overflow-hidden rounded-md border border-border xl:grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)]">
            {items.map((pane, index) => (
              <Fragment key={`${pane.label}-${index}`}>
                {index > 0 ? (
                  <div aria-hidden className="bg-border max-xl:h-px xl:w-px" />
                ) : null}
                <CodePane
                  code={pane.code}
                  filename={pane.filename}
                  label={pane.label}
                  language={pane.language}
                  tone={readTone(pane.authored)}
                />
              </Fragment>
            ))}
          </div>
        )}

        {hasCaption ? (
          <div className="mt-3 grid gap-3 xl:grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)]">
            {items.map((pane, index) => (
              <Fragment key={`caption-${pane.label}-${index}`}>
                {index > 0 ? <div aria-hidden /> : null}
                <p className="text-[13px] leading-[1.55] text-muted-foreground">
                  {pane.caption ?? ""}
                </p>
              </Fragment>
            ))}
          </div>
        ) : null}
      </Container>
    </section>
  )
}

/** `select` stores an array; `[0]` with a literal fallback survives both. */
function readTone(value: string | string[] | undefined): "authored" | "generated" {
  const raw = Array.isArray(value) ? value[0] : value
  return raw === "authored" ? "authored" : "generated"
}
