// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import { ExpressiveCodeTheme } from '@astrojs/starlight/expressive-code';
import { readFileSync } from 'node:fs';
import starlightTypedoc, { typeDocSidebarGroup } from 'starlight-typedoc';
import starlightLlmsTxt from 'starlight-llms-txt';

// Starlight's default theme ships with this config (title, favicon). Colors
// come from `./src/styles/vexcms-theme.css`, matching apps/www's Control x
// Ember palette (`apps/www/src/app/globals.css`, `.agent/docs/product/brand.md`
// §4). Fonts are left at Starlight's defaults — the brand's Archivo/Martian
// Mono/Geist faces are vendored for Next's `next/font/local`, not this site.
// https://astro.build/config
export default defineConfig({
	site: 'https://docs.vexcms.dev',
	integrations: [
		starlight({
			title: 'VexCMS',
			logo: {
				light: './public/vexcms-logo-light.svg',
				dark: './public/vexcms-logo-dark.svg',
				replacesTitle: true,
			},
			components: { Head: './src/components/Head.astro' },
			customCss: ['./src/styles/vexcms-theme.css'],
			expressiveCode: {
				// Tokyo Night in dark mode, Tokyo Night Light (enkia's official light
				// variant, vendored in `src/code-themes/`) in light mode. Starlight
				// switches between them by each theme's `type`. apps/www's code panes
				// use the same pair (`apps/www/src/lib/highlight.ts`).
				themes: [
					'tokyo-night',
					ExpressiveCodeTheme.fromJSONString(
						readFileSync(new URL('./src/code-themes/tokyo-night-light.json', import.meta.url), 'utf8'),
					),
				],
				// Keeps the code-block window (title bar, tabs, border) on the
				// theme's own colours instead of Starlight re-skinning it with
				// `--sl-color-*` — otherwise the Control x Ember palette above
				// would repaint it too.
				useStarlightUiThemeColors: false,
			},
			social: [
				{ icon: 'github', label: 'GitHub', href: 'https://github.com/VexCMS/vex' },
				{ icon: 'heart', label: 'Sponsors', href: 'https://github.com/sponsors/ianyimi' },
				{ icon: 'email', label: 'Release emails', href: 'https://buttondown.com/vexcms' },
			],
			plugins: [
				starlightTypedoc({
					entryPoints: [
						'../../packages/core/src/index.ts',
						'../../packages/react/src/index.ts',
						'../../packages/next/src/index.ts',
						'../../packages/better-auth/src/index.ts',
						'../../packages/file-storage-convex/src/index.ts',
					],
					tsconfig: './tsconfig.typedoc.json',
					typeDoc: {
						// Keep the docs API reference warning-free: any broken {@link},
						// undocumented referenced type, or bad tag fails the build.
						treatWarningsAsErrors: true,
					},
				}),
				starlightLlmsTxt({
					description:
						'Type-safe headless CMS built on Convex — field system, generated schema/types, and a React/Next.js admin panel.',
					details: [
						'Important notes for interpreting these docs:',
						'',
						'- VexCMS ships as `0.1.0-alpha`; `/roadmap` lists what shipped in 0.1.0, what ships next (in order), and what is not planned.',
						'- Config is split in two: `vex.config.ts` is client-safe and imported by the browser, `vex.config.server.ts` layers on the auth adapter and storage adapters. Server-only values never appear on the client half.',
						'- The Convex schema and TypeScript types are GENERATED from the config by `vex dev` / `vex generate`; never hand-edit `convex/vex.schema.ts` or `src/vex.types.ts`.',
						'- `/api/**` pages are generated from source TSDoc by TypeDoc. They are the precise signatures; the guides and field pages carry the intent.',
						'- Coding agents setting up a new project: follow https://docs.vexcms.dev/agent-setup.md, which loads the `vexcms-project-init` agent skill. Installing the skills: https://docs.vexcms.dev/guides/agent-skills/.',
					].join('\n'),
					optionalLinks: [
						{
							label: 'Source repository',
							url: 'https://github.com/VexCMS/vex',
							description: 'Monorepo: packages, example apps, and the scaffolder templates.',
						},
					],
					customSets: [
						{
							label: 'Guides',
							paths: ['guides/**'],
							description: 'Task-oriented guides: setup, auth, access control, caching, theming, adapters.',
						},
						{
							label: 'Fields',
							paths: ['fields/**'],
							description: 'Reference for every field type, its options, and its admin behavior.',
						},
					],
					// The TypeDoc API tree is ~1.2 MB of generated signatures. Excluding it is
					// what makes `llms-small.txt` small (it is otherwise within 2% of
					// `llms-full.txt`); `demote` keeps it in the full set but after the prose,
					// so a truncated read gets the guides rather than half an interface.
					exclude: ['api/**'],
					demote: ['api/**'],
					promote: ['index*', 'guides/quickstart*', 'guides/agent-skills*', 'roadmap*'],
				}),
			],
			sidebar: [
				{ label: 'Introduction', slug: 'index' },
				{ label: 'Roadmap', slug: 'roadmap' },
				{ label: 'Compare', slug: 'compare' },
				{ label: 'Accessibility', slug: 'accessibility' },
				{
					label: 'Next.js',
					items: [
						{ label: 'Quickstart', slug: 'guides/quickstart' },
						{ label: 'Deployment', slug: 'guides/deployment' },
						{ label: 'Caching, sitemaps & revalidation', slug: 'guides/caching-and-seo' },
					],
				},
				{
					label: 'Guides',
					items: [{ autogenerate: { directory: 'guides' } }],
				},
				{
					label: 'Fields',
					items: [{ autogenerate: { directory: 'fields' } }],
				},
				{
					label: 'Development',
					items: [{ autogenerate: { directory: 'dev' } }],
				},
				typeDocSidebarGroup,
			],
		}),
	],
});
