import { Tabs, TabsContent, TabsList, TabsTrigger } from "@vexcms/react"
import { Fragment } from "react"

import type { CodegenShowcaseBlock } from "~/vex.types"

import { CodePane } from "~/components/CodePane"

/** `select` stores an array; `[0]` with a literal fallback survives both. */
function readTone(value: string | string[] | undefined): "authored" | "generated" {
  const raw = Array.isArray(value) ? value[0] : value
  return raw === "authored" ? "authored" : "generated"
}

/**
 * Two panes share one frame with a single seam so the pairing reads as one
 * artefact; three or more become a tab set inside the same frame. Moved
 * here unchanged from the now-deleted generic `CodeShowcase` block — this
 * is its only remaining consumer.
 */
export function CodeShowcaseStatic(props: { panes: CodegenShowcaseBlock["panes"] }) {
  const items = props.panes
  if (items.length === 0) return null

  return items.length > 2 ? (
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
          <CodePane code={pane.code} filename={pane.filename} language={pane.language} tone={readTone(pane.authored)} />
        </TabsContent>
      ))}
    </Tabs>
  ) : (
    <div className="grid items-stretch overflow-hidden rounded-md border border-border xl:grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)]">
      {items.map((pane, index) => (
        <Fragment key={`${pane.label}-${index}`}>
          {index > 0 ? <div aria-hidden className="bg-border max-xl:h-px xl:w-px" /> : null}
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
  )
}
