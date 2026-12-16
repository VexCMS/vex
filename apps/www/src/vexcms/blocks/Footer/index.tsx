import type { BlockComponentProps } from "@vexcms/react"

import { buttonVariants, Icon, isIconName } from "@vexcms/react"
import Link from "next/link"

import type { FooterBlock } from "~/vex.types"

import { BrandMark } from "~/components/BrandMark"
import { Container } from "~/components/Container"
import { MediaImage } from "~/components/MediaImage"
import { PhoneDetails } from "~/components/PhoneDetails"
import { cn } from "~/lib/utils"

export { footerBlock } from "./config"

/**
 * Site footer — brand column, four link groups from 768px up.
 *
 * `groups[].links` is the primary shape; the flat `links` array (today's
 * only shape) is kept as the fallback a footer with no `groups` set — every
 * footer seeded by the unmodified create-vexcms template — still renders
 * from. Each group is a `PhoneDetails`: CSS-only closed dropdown under
 * 768px, plain inert-summary column at 768px+ (`globals.css`'s
 * `details[data-phone-closed]::details-content` rule, no JS involved).
 */
export default function FooterBlockRenderer({ block }: BlockComponentProps) {
  const { copyright, groups, links, logoImage, logoText, socialLinks, tagline } = block as FooterBlock

  const groupList = groups ?? []
  const items = links ?? []
  const socials = socialLinks ?? []

  return (
    <footer className="border-t border-border pt-12 pb-7">
      <Container>
        <div className="grid grid-cols-1 gap-x-4 gap-y-0 md:grid-cols-[1.6fr_repeat(4,1fr)] md:gap-y-7">
          <div className="mb-5 flex shrink-0 flex-col gap-3 md:mb-0">
            <div className="flex items-center gap-2 text-foreground">
              {logoImage?.length ? (
                <MediaImage alt={logoText ?? ""} className="h-5 w-auto" height={20} value={logoImage} width={96} />
              ) : (
                <>
                  <BrandMark className="size-4 text-primary" />
                  {logoText ? (
                    <span className="text-[15px] font-extrabold tracking-[-0.03em]">{logoText}</span>
                  ) : null}
                </>
              )}
            </div>
            {tagline ? <p className="max-w-[260px] text-sm text-muted-foreground">{tagline}</p> : null}
          </div>

          {groupList.length > 0 ? (
            groupList.map((group) => (
              <PhoneDetails
                className="py-4 md:py-0"
                key={group.title}
                summary={
                  <span className="block text-[13px] font-semibold text-foreground md:mb-2.5">{group.title}</span>
                }
              >
                <ul className="flex flex-col gap-1.5 pt-1 pb-3.5 md:pt-0 md:pb-0">
                  {(group.links ?? []).map((link) => (
                    <li key={`${link.label}-${link.href}`}>
                      <Link
                        className="text-sm text-muted-foreground transition-colors duration-[180ms] ease-[var(--ease-emphasized)] hover:text-foreground"
                        href={link.href}
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </PhoneDetails>
            ))
          ) : items.length > 0 ? (
            <ul className="col-span-full grid grid-cols-2 gap-x-7 gap-y-2 md:col-span-4 md:flex md:flex-wrap md:justify-end">
              {items.map((link) => (
                <li key={`${link.label}-${link.href}`}>
                  <Link
                    className="text-sm text-muted-foreground transition-colors duration-[180ms] ease-[var(--ease-emphasized)] hover:text-foreground"
                    href={link.href}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div
          className={cn(
            "flex flex-col items-start justify-between gap-5 pt-[18px] md:flex-row md:items-center",
            // The rule and the 40px gap above it only exist to separate the
            // links from the legal line.
            (groupList.length > 0 || items.length > 0) && "mt-10 border-t border-border"
          )}
        >
          {copyright ? (
            <p className="text-[13px] text-muted-foreground">
              © {new Date().getFullYear()} {copyright}
            </p>
          ) : null}

          {socials.length > 0 ? (
            <ul className="flex items-center gap-2">
              {socials.map((social) => {
                // An unresolvable lucide name must not render an empty square —
                // fall back to the platform name as a text link.
                const iconName = social.icon && isIconName(social.icon) ? social.icon : undefined
                return (
                  <li key={`${social.platform}-${social.href}`}>
                    <Link
                      aria-label={social.platform}
                      className={cn(
                        iconName
                          ? cn(
                              buttonVariants({ size: "icon-sm", variant: "ghost" }),
                              "border border-border"
                            )
                          : "text-[13px] text-muted-foreground hover:text-foreground",
                        "transition-colors duration-[180ms] ease-[var(--ease-emphasized)] active:translate-y-px"
                      )}
                      href={social.href}
                      rel="noreferrer"
                      target="_blank"
                    >
                      {iconName ? <Icon className="size-4" name={iconName} /> : social.platform}
                    </Link>
                  </li>
                )
              })}
            </ul>
          ) : null}
        </div>
      </Container>
    </footer>
  )
}
