import type { GetGlobalReturn } from "@vexcms/core";

/**
 * Compile-time pin: a populated `relationship()` global field narrows to the
 * real target doc (`Theme`), not the widened `Record<string, unknown>[]`
 * fallback. `pnpm typecheck` IS the assertion.
 */

type ArrayItem<T> = T extends (infer Item)[] ? Item : never;
type RealDoc<T> = Exclude<T, { code: "ACCESS_DENIED" }>;

// ── explicit `populate` ──────────────────────────────────────────────────────
type PopulatedTheme = RealDoc<ArrayItem<NonNullable<GetGlobalReturn<"siteSettings", { activeTheme: true }, 0>>["activeTheme"]>>;

const populatedFontFamily: string | undefined = {} as PopulatedTheme["fontFamily"];
// @ts-expect-error — `notAThemeField` is not a field of `Theme`
type _PopulatedTypoCheck = PopulatedTheme["notAThemeField"];

// ── `depth` (same narrowing `GetGlobalReturn`'s depth branch now shares) ────
type DepthedTheme = RealDoc<ArrayItem<NonNullable<GetGlobalReturn<"siteSettings", Record<string, never>, 1>>["activeTheme"]>>;

const depthedFontFamily: string | undefined = {} as DepthedTheme["fontFamily"];
// @ts-expect-error — `notAThemeField` is not a field of `Theme`
type _DepthedTypoCheck = DepthedTheme["notAThemeField"];

// Consumed so no-unused-vars stays quiet; the assignments above are the assertions.
export const siteSettingsGlobalPopulateTypePins = [populatedFontFamily, depthedFontFamily] as const;
