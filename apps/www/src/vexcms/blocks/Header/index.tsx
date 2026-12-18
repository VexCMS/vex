"use client"

import type { BlockComponentProps } from "@vexcms/react"

import {
  buttonVariants,
  cn,
  Separator,
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
  ThemeToggle,
} from "@vexcms/react"
import { Menu } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"

import type { HeaderBlock } from "~/vex.types"

import { AdminDemoButton } from "~/components/AdminDemoButton"
import { Container } from "~/components/Container"
import { MediaImage } from "~/components/MediaImage"
import { SessionButton } from "~/components/SessionButton"
import { Wordmark } from "~/components/Wordmark"

export { headerBlock } from "./config"

/**
 * Site header — a constant 60px bar with a hairline border and translucent
 * background, scrolled or not. `AdminDemoButton`, `SessionButton` and
 * `ThemeToggle` are components, not seeded copy: they render session/theme
 * state and a fixed route, never shift, and stay out of `actionButtons`.
 */
export default function HeaderBlockRenderer({ block }: BlockComponentProps<HeaderBlock>) {
  const { actionButtons, logoHref, logoImage, logoText, menuItems } = block

  const pathname = usePathname()

  const [isMenuOpen, setIsMenuOpen] = useState(false)

  const items = menuItems ?? []
  const actions = actionButtons ?? []
  // The whole bar switches at one breakpoint. Logo + nav links + session
  // control + action buttons + theme toggle + admin link already overflow a
  // 768px (`md`) bar with the seeded content (3 links, 2 actions), so the
  // full row only ever shows at `lg` (1024px) and up; below that it collapses
  // into the Sheet. The bar never wraps to two lines and never shrinks its type.
  const navClass = "hidden lg:flex"
  const triggerClass = "lg:hidden"

  return (
    <header className="sticky top-0 z-50 h-[60px] border-b border-border bg-background/90 backdrop-blur-md">
      <Container className="flex h-full items-center justify-between gap-6">
        <div className="flex items-center gap-10">
          <Link
            aria-label={logoText ?? "Home"}
            className="flex shrink-0 items-center gap-2 text-foreground"
            href={logoHref ?? "/"}
          >
            {logoImage?.length ? (
              <MediaImage
                alt={logoText ?? ""}
                className="h-5 w-auto"
                height={20}
                value={logoImage}
                width={96}
              />
            ) : (
              <Wordmark heightPx={22} />
            )}
          </Link>

          {items.length > 0 ? (
            <nav aria-label="Primary navigation" className={cn("items-center gap-1", navClass)}>
              {items.map((item) => {
                const isCurrent = pathname === item.href
                return (
                  <Link
                    aria-current={isCurrent ? "page" : undefined}
                    className={cn(
                      "rounded-sm px-2.5 py-1.5 text-sm transition-colors duration-[180ms] ease-[var(--ease-emphasized)] active:translate-y-px",
                      isCurrent
                        ? "bg-accent text-foreground"
                        : "text-muted-foreground hover:bg-accent hover:text-foreground"
                    )}
                    href={item.href}
                    key={`${item.label}-${item.href}`}
                  >
                    {item.label}
                  </Link>
                )
              })}
            </nav>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          {/* The session control leads the row and always occupies its slot
              (disabled → Sign in / Sign out), so the seeded actions after it
              never shift once `useSession` resolves. */}
          <div className={cn("items-center gap-2", navClass)}>
            <SessionButton />
            {actions.map((action) => (
              <Link
                className={cn(
                  buttonVariants({
                    size: "sm",
                    variant:
                      (action.variant?.[0]) ??
                      "default",
                  }),
                  "active:translate-y-px"
                )}
                href={action.href}
                key={`${action.label}-${action.href}`}
              >
                {action.label}
              </Link>
            ))}
          </div>

          {/* Template affordance, not part of the marketing design: a direct
              route into the panel even when the seeded nav does not list one.
              Visible to everyone — the panel itself is read-only for anyone
              without an admin role. */}
          <ThemeToggle className={navClass} size="icon-sm" />
          <AdminDemoButton className={navClass} />

          {items.length > 0 || actions.length > 0 ? (
            <Sheet onOpenChange={setIsMenuOpen} open={isMenuOpen}>
              <SheetTrigger
                aria-label="Open menu"
                className={cn(buttonVariants({ size: "icon-sm", variant: "ghost" }), triggerClass)}
              >
                <Menu className="size-5" />
              </SheetTrigger>
              <SheetContent className="rounded-lg border-border bg-background" side="top">
                <SheetTitle className="sr-only">Menu</SheetTitle>
                <nav aria-label="Primary navigation" className="flex flex-col px-2 pt-2">
                  {items.map((item) => (
                    <Link
                      aria-current={pathname === item.href ? "page" : undefined}
                      className={cn(
                        "flex min-h-11 items-center rounded-sm px-3 text-[15px] transition-colors duration-[180ms] active:translate-y-px",
                        pathname === item.href
                          ? "bg-accent text-foreground"
                          : "text-muted-foreground hover:bg-accent hover:text-foreground"
                      )}
                      href={item.href}
                      key={`sheet-${item.label}-${item.href}`}
                      onClick={() => setIsMenuOpen(false)}
                    >
                      {item.label}
                    </Link>
                  ))}
                </nav>

                {/* The separator is unconditional now: the admin affordance
                    below it always renders, so this row is never empty even
                    when the seeded header carries no action buttons. */}
                <Separator className="my-4" />
                <div className="flex flex-col gap-2 px-2 pb-2">
                  <SessionButton className="w-full" size="default" />
                  {actions.map((action) => (
                    <Link
                      className={cn(
                        buttonVariants({
                          size: "default",
                          variant: (action.variant?.[0]) ?? "default",
                        }),
                        "w-full"
                      )}
                      href={action.href}
                      key={`sheet-${action.label}-${action.href}`}
                      onClick={() => setIsMenuOpen(false)}
                    >
                      {action.label}
                    </Link>
                  ))}
                  <div className="flex min-w-0 items-center gap-2">
                    <ThemeToggle size="icon-sm" />
                    <AdminDemoButton className="min-w-0 flex-1" size="default" />
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          ) : null}
        </div>
      </Container>
    </header>
  )
}
