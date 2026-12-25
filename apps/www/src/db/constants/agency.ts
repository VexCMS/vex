/**
 * The agency services page lives on its own host so `vexcms.dev`, the domain
 * Paddle reviews, carries only what Paddle sells (Paddle's domain review
 * flags sites that also sell products outside Paddle). `next.config.ts`
 * serves {@link AGENCY_PAGE_SLUG} at the root of {@link AGENCY_HOST},
 * redirects every other path there to {@link SITE_HOST}, and redirects
 * `SITE_HOST/services` to the agency host.
 */
export const AGENCY_HOST = "agency.vexcms.dev"

/** The CMS page served at the root of {@link AGENCY_HOST}. */
export const AGENCY_PAGE_SLUG = "services"

/** The production host of the main site. */
export const SITE_HOST = "vexcms.dev"
