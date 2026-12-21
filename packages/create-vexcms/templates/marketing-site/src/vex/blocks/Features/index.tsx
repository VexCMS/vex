import type { BlockComponentProps } from "@vexcms/react"

import { Icon, isIconName } from "@vexcms/react"

import type { FeaturesBlock } from "~/vex.types"

import { Container } from "~/components/Container"
import { SectionHeader } from "~/components/SectionHeader"

export { featuresBlock } from "./config"


/** Features — six cards, hairline-joined, as a 1px mesh over a bordered wrapper. */
export default function FeaturesBlock({ block }: BlockComponentProps<FeaturesBlock>) {
  const { features, heading, subheading } = block
  const items = features ?? []

  if (items.length === 0) {return null}

  return (
    <section className="py-14 md:py-20 xl:py-28">
      <Container>
        <SectionHeader heading={heading} subheading={subheading} />

        <div className="grid gap-px overflow-hidden rounded-md border border-border bg-border md:grid-cols-2 xl:grid-cols-3">
          {items.map((feature, index) => {
            const iconName = feature.icon
            return (
              <div className="bg-background p-6" key={`${feature.title}-${index}`}>
                {/* An unresolvable icon drops the frame entirely rather than
                    leaving an empty square; the title then starts the cell and
                    a mixed array still reads as intentional. */}
                {iconName && isIconName(iconName) ? (
                  <span className="mb-4 flex size-8 items-center justify-center rounded-sm border border-border">
                    <Icon name={iconName} className="size-4 text-primary" />
                  </span>
                ) : null}
                <h3 className="text-[17px] leading-[1.35] font-semibold tracking-[-0.01em] text-foreground xl:text-lg">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-[1.6] text-pretty text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            )
          })}
        </div>
      </Container>
    </section>
  )
}
