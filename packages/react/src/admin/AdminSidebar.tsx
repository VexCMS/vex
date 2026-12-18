"use client";

import { CRUD_ACTIONS, PERMISSION_SCOPES } from "@vexcms/core";
import { adminHref } from "./adminHref";
import { useVexConfig } from "../config/VexConfigContext";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  VexLink,
  ThemeToggle,
  Icon,
} from "../ui";
import { AdminUser } from "./AdminLayout";
import { Activity, useEffect } from "react";
import { usePermission } from "../access";
import { writeSidebarSectionCountsCookie } from "./writeSidebarSectionCountsCookie";

/**
 * Props for the `AppSidebar` component.
 */
export interface AppSidebarProps {
  /**
   * The slug of the currently active collection.
   * Used to set `isActive` on the matching `SidebarMenuButton`.
   */
  activeSlug?: string;
  /**
   * The docID of the currently active document.
   * Sometimes refers to a global slug.
   * Used to set `isActive` on the matching `SidebarMenuButton`.
   */
  activeDocID?: string;
  user?: AdminUser;
}

/**
 * Admin panel sidebar component.
 *
 * Renders the VexCMS admin navigation using shadcn `Sidebar` primitives.
 * Displays a nav group per registered collection with links to `/admin/:slug`.
 * The active collection's menu button is highlighted via the `isActive` prop.
 *
 * Navigation links are rendered via `VexLink`, which reads `FrameworkComponentsContext`
 * to use the configured framework `Link` component (e.g. Next.js `NextLink`) or falls
 * back to a native `<a>`. `VexLink` is passed via the Base UI `render` prop on
 * `SidebarMenuButton` — Base UI's `useRender` merges the button's styles and state
 * attributes into the rendered link element.
 *
 * Must be rendered inside a `SidebarProvider` — `AdminLayout` provides this.
 *
 * @param props - Sidebar props
 * @param props.activeSlug - Slug of the currently active collection
 * @returns <AppSidebar activeSlug="posts" />
 *
 * @example
 * ```tsx
 * // Used inside AdminLayout — SidebarProvider and FrameworkComponentsContext are in scope
 * <AppSidebar activeSlug="posts" />
 * ```
 */
export function AppSidebar(props: AppSidebarProps) {
  const config = useVexConfig();

  // `scope: "any"` — the sidebar asks "may they read at least one document in
  // this collection?", so a per-document check resolves optimistically and the
  // section stays visible; row-level filtering happens in `find`/`get`.
  const collections = config.collections.filter((c) => {
    const ok = usePermission({
      resource: c.slug,
      action: CRUD_ACTIONS.read,
      scope: PERMISSION_SCOPES.any,
    });
    return !c.admin.hidden && ok;
  });
  const globals = config.globals.filter((g) =>
    usePermission({
      resource: g.slug,
      action: CRUD_ACTIONS.read,
      scope: PERMISSION_SCOPES.any,
    }),
  );
  const mediaCollections = config.mediaCollections.filter((mc) =>
    usePermission({
      resource: mc.slug,
      action: CRUD_ACTIONS.read,
      scope: PERMISSION_SCOPES.any,
    }),
  );

  // Persists each section's own settled, permission-filtered item count so the NEXT
  // server render's `<Suspense>` fallback (`AdminSidebarSkeleton`) can reproduce this
  // exact header/row shape on first paint instead of a generic placeholder count — the
  // sidebar's own version of `writeListViewSkeletonRowCountCookie`. One effect per
  // section (not a single combined write) so a section whose own permission check
  // resolves independently of the others still persists as soon as ITS length settles.
  useEffect(() => {
    writeSidebarSectionCountsCookie({
      basePath: config.basePath,
      section: "collections",
      count: collections.length,
    });
  }, [config.basePath, collections.length]);
  useEffect(() => {
    writeSidebarSectionCountsCookie({
      basePath: config.basePath,
      section: "globals",
      count: globals.length,
    });
  }, [config.basePath, globals.length]);
  useEffect(() => {
    writeSidebarSectionCountsCookie({
      basePath: config.basePath,
      section: "media",
      count: mediaCollections.length,
    });
  }, [config.basePath, mediaCollections.length]);

  return (
    <Sidebar
      aria-label="Admin navigation"
      collapsible={config.admin.sidebar.collapsible}
      role="navigation"
      side={config.admin.sidebar.side}
    >
      <SidebarHeader className="flex min-h-[67px] justify-center border-b px-4">
        <div className="flex items-center justify-between">
          <svg
            aria-label="VexCMS"
            className="hidden size-4 shrink-0 group-data-[collapsible=icon]:block"
            role="img"
            viewBox="0 0 16 16"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M0 3 5.392 3 8 10.582 10.608 3 16 3 16 5.5 12.392 5.5 9.468 14 6.532 14 3.608 5.5 0 5.5Z"
              fill="var(--primary)"
            />
          </svg>
          <span className="flex items-center gap-2 group-data-[collapsible=icon]:hidden">
            <svg
              aria-label="VexCMS"
              height="22"
              role="img"
              viewBox="0 -921.977 4103.35 933.977"
              width={22 * (4103.35 / 933.977)}
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M0 -914.06 L448.05 -914.06 L664.77 -284.05 L881.49 -914.06 L1329.54 -914.06 L1329.54 -706.32 L1029.72 -706.32 L786.75 0 L542.79 0 L299.82 -706.32 L0 -706.32Z"
                fill="var(--primary)"
              />
              <path
                d="M1395.84 12Q1292.84 12 1216.84 -17.5Q1140.84 -47 1099.34 -108Q1057.84 -169 1057.84 -264Q1057.84 -357 1098.84 -418Q1139.84 -479 1213.34 -509.5Q1286.84 -540 1385.84 -540Q1488.84 -540 1561.84 -510.5Q1634.84 -481 1673.84 -420.5Q1712.84 -360 1712.84 -265V-228H1264.84Q1265.84 -190 1280.34 -164Q1294.84 -138 1323.34 -125Q1351.84 -112 1394.84 -112Q1422.84 -112 1444.34 -118Q1465.84 -124 1480.34 -134.5Q1494.84 -145 1501.84 -159Q1508.84 -173 1508.84 -189H1711.84Q1711.84 -141 1689.34 -103.5Q1666.84 -66 1624.84 -40.5Q1582.84 -15 1524.84 -1.5Q1466.84 12 1395.84 12ZM1265.84 -325H1501.84Q1501.84 -346 1494.34 -362.5Q1486.84 -379 1472.84 -391Q1458.84 -403 1438.84 -409.5Q1418.84 -416 1393.84 -416Q1354.84 -416 1327.84 -404.5Q1300.84 -393 1285.84 -372.5Q1270.84 -352 1265.84 -325ZM1737.32 0 1967.32 -279 1758.32 -528H2006.32L2108.32 -389H2113.32L2215.32 -528H2448.32L2236.32 -275L2461.32 0H2215.32L2096.32 -165H2091.32L1971.32 0Z"
                fill="var(--foreground)"
              />
              <path
                d="M2781.92 -519.21Q2707.25 -519.21 2657.47 -541.84Q2607.69 -564.47 2582.52 -609.44Q2557.34 -654.41 2557.34 -720.59Q2557.34 -819.02 2614.76 -870.5Q2672.18 -921.98 2782.48 -921.98Q2844.14 -921.98 2890.53 -902.18Q2936.92 -882.38 2963.22 -845.33Q2989.52 -808.27 2989.52 -756.8H2867.34Q2867.34 -778.86 2856.87 -795.26Q2846.41 -811.67 2827.17 -820.72Q2807.94 -829.77 2781.35 -829.77Q2748.54 -829.77 2727.61 -817.33Q2706.68 -804.88 2696.78 -783.1Q2686.88 -761.32 2686.88 -732.47V-708.72Q2686.88 -681 2697.07 -658.65Q2707.25 -636.31 2727.61 -623.58Q2747.98 -610.85 2779.66 -610.85Q2809.07 -610.85 2829.44 -619.62Q2849.8 -628.39 2860.55 -644.51Q2871.3 -660.63 2871.3 -682.69H2989.52Q2989.52 -632.35 2964.63 -595.58Q2939.74 -558.81 2893.36 -539.01Q2846.97 -519.21 2781.92 -519.21ZM3086.26 -526V-915.19H3275.19L3321.01 -767.55Q3324.41 -757.93 3328.65 -741.81Q3332.89 -725.69 3337.7 -708.15Q3342.51 -690.61 3345.9 -677.04H3349.86Q3352.69 -688.35 3356.93 -704.19Q3361.18 -720.03 3365.98 -737Q3370.79 -753.97 3374.75 -767.55L3420.57 -915.19H3603.29V-526H3479.4V-687.78Q3479.4 -706.45 3479.69 -726.82Q3479.97 -747.18 3480.25 -765.57Q3480.54 -783.95 3480.54 -796.4H3476.01Q3473.18 -784.52 3468.94 -768.68Q3464.7 -752.84 3460.45 -737Q3456.21 -721.16 3452.25 -709.28L3392.85 -526H3288.2L3228.81 -709.28Q3224.28 -723.42 3219.47 -739.83Q3214.67 -756.23 3210.99 -771.22Q3207.31 -786.21 3204.48 -795.83H3199.96Q3200.52 -784.52 3201.09 -766.41Q3201.65 -748.31 3201.94 -727.95Q3202.22 -707.58 3202.22 -687.78V-526ZM3912.15 -519.21Q3867.46 -519.21 3828.99 -525.15Q3790.53 -531.09 3761.4 -545.52Q3732.26 -559.94 3715.58 -585.4Q3698.89 -610.85 3698.89 -649.32Q3698.89 -651.02 3698.89 -653Q3698.89 -654.98 3699.45 -657.24H3821.08Q3820.51 -654.98 3820.51 -652.71Q3820.51 -650.45 3820.51 -648.75Q3820.51 -631.78 3830.69 -622.45Q3840.87 -613.11 3858.98 -609.44Q3877.08 -605.76 3900.84 -605.76Q3910.45 -605.76 3920.64 -606.33Q3930.82 -606.89 3940.43 -608.59Q3950.05 -610.29 3957.69 -613.4Q3965.32 -616.51 3969.57 -621.6Q3973.81 -626.69 3973.81 -634.05Q3973.81 -645.36 3962.78 -651.58Q3951.75 -657.8 3932.51 -662.05Q3913.28 -666.29 3889.52 -669.97Q3865.76 -673.64 3840.03 -678.45Q3814.29 -683.26 3790.53 -691.74Q3766.77 -700.23 3747.54 -713.81Q3728.3 -727.38 3717.27 -748.31Q3706.24 -769.24 3706.24 -799.22Q3706.24 -832.03 3721.8 -855.51Q3737.35 -878.99 3764.51 -893.69Q3791.66 -908.4 3826.73 -915.19Q3861.8 -921.98 3900.84 -921.98Q3940.43 -921.98 3974.94 -915.19Q4009.45 -908.4 4035.47 -893.98Q4061.49 -879.55 4076.48 -856.92Q4091.47 -834.3 4091.47 -802.62V-795.83H3970.98V-798.66Q3970.98 -809.97 3964.19 -819.02Q3957.4 -828.07 3942.98 -833.73Q3928.55 -839.39 3905.36 -839.39Q3882.17 -839.39 3866.61 -835.71Q3851.06 -832.03 3843.42 -825.81Q3835.78 -819.59 3835.78 -812.23Q3835.78 -800.92 3846.81 -794.42Q3857.84 -787.91 3877.08 -783.95Q3896.31 -779.99 3920.07 -776.6Q3943.83 -773.2 3969.57 -768.39Q3995.31 -763.59 4019.06 -755.67Q4042.82 -747.75 4062.06 -734.74Q4081.29 -721.73 4092.32 -701.93Q4103.35 -682.13 4103.35 -653.28Q4103.35 -605.76 4078.46 -576.06Q4053.57 -546.36 4010.3 -532.79Q3967.02 -519.21 3912.15 -519.21Z"
                fill="var(--primary)"
              />
            </svg>
            <span className="rounded-sm border px-1 py-0.5 font-mono text-[10px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
              Admin
            </span>
          </span>
          <ThemeToggle size="icon-lg" />
        </div>
      </SidebarHeader>
      <SidebarContent>
        <Activity mode={collections.length > 0 ? "visible" : "hidden"}>
          <SidebarGroup>
            <SidebarGroupLabel>Collections</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {collections.map((collection) => (
                  <SidebarMenuItem key={collection.slug}>
                    <SidebarMenuButton
                      render={
                        <VexLink
                          href={adminHref(
                            { type: "collection", slug: collection.slug },
                            config.basePath,
                          )}
                        />
                      }
                      isActive={props.activeSlug === collection.slug}
                    >
                      {collection.admin.icon && (
                        <div>
                          <Icon name={collection.admin.icon} size={12} />
                        </div>
                      )}
                      {collection.labels.plural}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </Activity>
        <Activity mode={globals.length > 0 ? "visible" : "hidden"}>
          <SidebarGroup>
            <SidebarGroupLabel>Globals</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {globals.map((global) => (
                  <SidebarMenuItem key={global.slug}>
                    <SidebarMenuButton
                      render={
                        <VexLink
                          href={adminHref(
                            { type: "global", slug: global.slug },
                            config.basePath,
                          )}
                        />
                      }
                      isActive={props.activeDocID === global.slug}
                    >
                      {global.admin.icon && (
                        <div>
                          <Icon name={global.admin.icon} size={12} />
                        </div>
                      )}
                      {global.label}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </Activity>
        <Activity mode={mediaCollections.length > 0 ? "visible" : "hidden"}>
          <SidebarGroup>
            <SidebarGroupLabel>Media</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {mediaCollections.map((mediaCollection) => (
                  <SidebarMenuItem key={mediaCollection.slug}>
                    <SidebarMenuButton
                      render={
                        <VexLink
                          href={adminHref(
                            { type: "collection", slug: mediaCollection.slug },
                            config.basePath,
                          )}
                        />
                      }
                      isActive={props.activeSlug === mediaCollection.slug}
                    >
                      {mediaCollection.admin.icon && (
                        <div>
                          <Icon name={mediaCollection.admin.icon} size={12} />
                        </div>
                      )}
                      {mediaCollection.labels.plural}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </Activity>
      </SidebarContent>
    </Sidebar>
  );
}
