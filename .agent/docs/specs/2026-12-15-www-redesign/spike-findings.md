# Spike findings: admin form, fields and list on a public page

Throwaway vitest spike, run 2026-12-15 in `apps/www/src/__spike__/wwwFormHook.spike.test.tsx` (deleted afterwards, no package file edited).
Command: `cd apps/www && NODE_OPTIONS=--disable-warning=ExperimentalWarning pnpm exec vitest run --project app src/__spike__/wwwFormHook.spike.test.tsx`.
Result: 21/21 pass when each case runs alone (`-t`); 18/21 in one sequential file run. The three that flake together (`blocks renders`, `relationship`, `hero form`) leak async effects (date-picker timezone detection, dnd setup, CodeMirror's `React.lazy` chunk) into the next test's `act()` window. Real tests in this spec put each heavy leaf in its own `it()` and `await` the lazy chunk (`findBy*`) before asserting.

## Proven

| Claim | Verdict | Evidence |
| --- | --- | --- |
| An app can build its own TanStack app form from the public `@vexcms/react/form` entry | proven | `formContext.ts:20-22` exports `fieldContext`/`formContext`; `useAppForm.ts:32-54` is one `createFormHook` caller; a www `createFormHook({ fieldContext, formContext, fieldComponents })` rendered and drove the leaves |
| 16 leaf types need no Convex, no `VexConfigProvider`, no QueryClient | proven | text, textarea, email, url, number, checkbox, select, date, color, json, bytes, array, group, blocks, keyValue, variant; leaves read only `useFieldContext()`/`useFormContext()` + `BaseFormFieldProps` (`forms/types.ts:78-97`) |
| Interactions work | proven | typing (text), add row (array, keyValue), open select listbox (`role="combobox"` → `role="option"`), date trigger `aria-expanded` flips, colour swatch `aria-label="Pick a colour for {label}"` opens `role="dialog"`, Blocks "Add block" opens `role="dialog"` titled "Add block" |
| `GroupField` must render inside `form.AppField` | proven | `useFieldContext()` at `GroupField.tsx:45` throws outside a fieldComponent |
| JSON round-trip in jsdom | not testable | CodeMirror 6 contenteditable ignores synthetic keystrokes under jsdom; its Suspense fallback is a read-only textarea. Verify JSON editing in the browser (ardia), not vitest |
| Richtext without Convex | proven | `plateEditor().editorComponent` with `{ value, onChange, name, label }` renders a `role="textbox"`; all media props optional; no `convex` import in `packages/richtext-plate/src/editor` |
| Upload, relationship, commitTs have an app-form leaf | **disproven** | no `forms/` leaf. Convex-free pieces exist but are unexported: `fields/upload/EmptyInput.tsx:36-108` (`UploadEmpty`, button reads "Browse {plural}"), `fields/relationship/EmptyInput.tsx:28-66` (`RelationshipEmpty`, "Select {label}"), `fields/commitTs/utils.ts` (`formatCommitTsFieldValue`). Filled states and pickers fetch through `usePaginatedSearch` / `FilledInput` `useQuery` |
| Hero form (title, slug, featured, cover, tags, minutes) from the www app form | proven | all six render; cover used `UploadEmpty` through an internal path (to be replaced by the new `UploadField` leaf) |
| List view with sample rows | proven with caveats | `ListViewLayout` (`collections/listView/ListViewLayout.tsx:29-76`) is props-driven and the footer read "Showing 7 of 7", but it is not exported and always renders `SavedListViewTabs`, which calls `useConvex().url` (`savedListViews/useSavedListViews.ts:441`) |
| Edit header row reusable | disproven | inline JSX in the module-private `CollectionEditForm` (`CollectionEditView.tsx:619-624`) |

## Bundle boundary (`scripts/check-site-bundle.mjs` `SITE_DENY_LIST`)

- `ArrayField` and `BlocksField` import `ui/dnd` (`ArrayField.tsx:13`, `BlocksField.tsx:20`): deny-listed in a site route's initial JS.
- `ListViewLayout`/`DataTable`: deny-listed (`ui/data-table`, `collections/.*View`).
- Only `bootstrap`/`render_dependent` groups count; a `next/dynamic` / `import()` island is exempt. Every demo is therefore a dynamic island, and its server-rendered placeholder must not import these modules.

## Design impact (developer decisions, round 2)

- Add `UploadField`, `RelationshipField`, `CommitTsField` leaves to `@vexcms/react/form` (plain props); admin `fields/upload|relationship|commitTs` render them.
- Export `ListViewLayout` from `@vexcms/react/admin` with an optional `tabsSlot`.
- The hero demo's edit header is built in www from `Button`, inert.
