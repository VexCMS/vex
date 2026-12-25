# Pre-launch review — feedback

# vexcms.dev

## 1/180 · https://vexcms.dev/

- [x] reviewed
- https://vexcms.dev/

> pre-applied: homepage copy feedback + humanizer pass — VW-017–VW-023, AP-036 — apps/www/convex/seed.ts, blocks/*/config.ts (+ apps/test, marketing-site template). Not applied: buttons, package-manager dropdown, inline-code richtext, redesign prompt, "1 command" options. Needs `seed:reinit`.

### Feedback

header block subtext: 'define collections in TS, Vex (not VexCMS) generates the convex schema and collection types. The server functions in the core package provide full typesafety while handling data. You and your clients get a real-time admin panel. No API layer. No second database'
i want to refer to the project as Vex generally though the official name is VexCMS so that it gives some idea of what the product is from the name alone, but the docs and site will refer to it as simply 'vex' where the official name is not required.

i may want to come up with something better than 1 command to a running CMS but its fine for now. maybe show me some options.
0 api layers to maintain: '...no REST or GraphQL layer (replace 'tier') in between'

'One config. Your entire backend'
'`vex.config.ts` is the only place you write your content model. Vex maintains the convex tables, Zod validators, admin forms, and Typescript types from your config'

'`vex dev` watches your config files' it would be nice to have commands and code snippets highlighted or formatted in some way like with an inline codeblock or something. maybe we need to turn these blocks into richtext to make this work, which is fine.
'access control that runs in the query' for this description we need a better way to say that these things are enforced in hte server functions provided by the core package. we need a name for these api functions. does convex have a name we can use? payload calls them the local api, we could use that name as well but we need to come up with a term to refer to them by so it can be used here.

'built on convex' this section incorrectly shows code importing the find function directly from the core/server location, when in reality it would be imported from the projects convex/vex file where the createServerApi function would be called to create and export the server functions for use in the users project that are typesafe to the users project. these functions dont require the config to be passed in so the config would not need to be imported here either. 'Vex (replace VexCMS) is built for Convex and nothing else. In return, none of the guarantees... They are from Convex, arriving by default. See (convex.dev)[https://convex.dev] for more.' linking to a features page here would be nice as well.

'From nothing to a live deployment in four simple steps' we dont need to say CMS here, its the users project, they are not thinking of it like a CMS, to them, it is whatever their project is, the wording here could be better, the point is that they can build what they want as well as the tools behind it for them to manage it very quickly.

'questions we keep getting' 'What is VexCMS?' 'a headless content management system that runs... and write functions, giving you and your team a real-time data management solution'
'how is this different form other headless...' 'If you are building on convex, all other solutions require a second database to house your content, meaning you forfeit the realtime and scaling benefits of convex when interacting with this content. Vex keeps your content with your application data. Convex is the database and your schema is code. Every read...'
'does it generate my queries?' 'No....' this needs some rewording, should maybe mention the only time it interferes with queries is with access control enabled. so it only returns results permitted by access control based on the user calling the function.
'i already use payload...' needs better wording, a payload user would switch for the scaling benefits of convex. we can lean fully into convex marketing here on scalability and real-time, etc. convex is more than just a database, it is a backend platform that scales with users demands. it can also mention the similar config but that is a footnote as to why someone would switch.
'is it production ready' this answer needs updating. the answer is still no, but many of these things are already done, and this answer will need to be changed when we actually release 0.1.0
'what frameworks...' 'A tanstack start adapter is on the roadmap. add your vote in the github feature discussion to bump it higher up the list of priorities'
'who builds VexCMS?' the last sentence doesnt read well, update it to be consistent with the other chagnes listed here

'scaffold it and see' add another note in the subtext telling them they can explore the admin panel on this same site, and add a button to the admin panel. remove the get started button, show the command copy with dropdown again for hte package manager that is synced with the other one on the top

i also feel like some of these sections of the homepage are a bit redundant, the site is also very rudimentary in terms of spacing, layout, and design. i want to build something that looks much better with my design agent, so i need a prompt to send to my design agent for a redesign, i want it to be on the level of the convex.dev site or the vercel marketing site or somethign like posthog, though it doesnt need to be on the level of posthog, they have a very intricate site, but it should not look like generic slop in the way is does now. the site should be very cool in interesting to look at. and invoke some feeling of what is possible with the tool itself, since this is built on vexcms, we should make it look as nice as possible so it completes the high end nature of the brand and puts trust in the idea of this being a top quality product. additionally analyze and get familiar with how i gave feedback, quoting sections as i go down the page. i will be doing this on all pages going forward

## 2/180 · https://vexcms.dev/features

- [ ] reviewed
- https://vexcms.dev/features

### Feedback

## 3/180 · https://vexcms.dev/roadmap

- [ ] reviewed
- https://vexcms.dev/roadmap

### Feedback

## 4/180 · https://vexcms.dev/founding

- [ ] reviewed
- https://vexcms.dev/founding

### Feedback

## 5/180 · https://vexcms.dev/services

- [ ] reviewed
- https://vexcms.dev/services

### Feedback

## 6/180 · https://vexcms.dev/tour

- [ ] reviewed
- https://vexcms.dev/tour

### Feedback

the media image here looks all weird and doesnt show a media collection

## 7/180 · https://vexcms.dev/admin

- [ ] reviewed
- https://vexcms.dev/admin

### Feedback

## 8/180 · https://vexcms.dev/admin/collections/footers

- [ ] reviewed
- https://vexcms.dev/admin/collections/footers

### Feedback

## 9/180 · https://vexcms.dev/admin/collections/headers

- [ ] reviewed
- https://vexcms.dev/admin/collections/headers

### Feedback

## 10/180 · https://vexcms.dev/admin/collections/images

- [ ] reviewed
- https://vexcms.dev/admin/collections/images

### Feedback

## 11/180 · https://vexcms.dev/admin/collections/leads

- [ ] reviewed
- https://vexcms.dev/admin/collections/leads

### Feedback

## 12/180 · https://vexcms.dev/admin/collections/pages

- [ ] reviewed
- https://vexcms.dev/admin/collections/pages

### Feedback

## 13/180 · https://vexcms.dev/admin/collections/policies

- [ ] reviewed
- https://vexcms.dev/admin/collections/policies

### Feedback

## 14/180 · https://vexcms.dev/admin/collections/posts

- [ ] reviewed
- https://vexcms.dev/admin/collections/posts

### Feedback

## 15/180 · https://vexcms.dev/admin/collections/products

- [ ] reviewed
- https://vexcms.dev/admin/collections/products

### Feedback

## 16/180 · https://vexcms.dev/admin/collections/testimonials

- [ ] reviewed
- https://vexcms.dev/admin/collections/testimonials

### Feedback

## 17/180 · https://vexcms.dev/admin/collections/themes

- [ ] reviewed
- https://vexcms.dev/admin/collections/themes

### Feedback

## 18/180 · https://vexcms.dev/admin/collections/user

- [ ] reviewed
- https://vexcms.dev/admin/collections/user

### Feedback

## 19/180 · https://vexcms.dev/admin/globals/siteSettings

- [ ] reviewed
- https://vexcms.dev/admin/globals/siteSettings

### Feedback

## 20/180 · https://vexcms.dev/brand

- [ ] reviewed
- https://vexcms.dev/brand

### Feedback

## 21/180 · https://vexcms.dev/accessibility

- [ ] reviewed
- https://vexcms.dev/accessibility

### Feedback

## 22/180 · https://vexcms.dev/founding — the policy modal variant

- [ ] reviewed
- https://vexcms.dev/founding

### Feedback

there is layout shifting on this page when the inputs pop in after hydration. they should already be there but disabled on first paint to prevent the footer from shifting down after hydration

## 23/180 · https://vexcms.dev/terms

- [ ] reviewed
- https://vexcms.dev/terms

### Feedback

## 24/180 · https://vexcms.dev/refunds

- [ ] reviewed
- https://vexcms.dev/refunds

### Feedback

## 25/180 · https://vexcms.dev/privacy

- [ ] reviewed
- https://vexcms.dev/privacy

### Feedback

## 26/180 · https://vexcms.dev/auth/sign-in

- [ ] reviewed
- https://vexcms.dev/auth/sign-in

### Feedback

## 27/180 · https://vexcms.dev/auth/sign-up

- [ ] reviewed
- https://vexcms.dev/auth/sign-up

### Feedback

## 28/180 · https://vexcms.dev/auth/forgot-password

- [ ] reviewed
- https://vexcms.dev/auth/forgot-password

### Feedback

## 29/180 · https://vexcms.dev/unauthorized

- [ ] reviewed
- https://vexcms.dev/unauthorized

### Feedback

## 30/180 · 404 (https://vexcms.dev/a-page-that-does-not-exist)

- [ ] reviewed
- 404 (https://vexcms.dev/a-page-that-does-not-exist)

### Feedback

when navigating to this page from any other page the entire page flashes for some reason, even when using browser nav buttons for going forward and backwards

## 31/180 · https://vexcms.dev/sitemap.xml + robots.txt

- [ ] reviewed
- https://vexcms.dev/sitemap.xml + robots.txt

### Feedback

## 32/180 · https://vexcms.dev/ — header and footer (every page)

- [ ] reviewed
- https://vexcms.dev/

### Feedback

# docs.vexcms.dev

## 33/180 · https://docs.vexcms.dev/

- [ ] reviewed
- https://docs.vexcms.dev/

### Feedback

'Define your content in code. Vex generates your convex schema, a typed query/mutation local api, and renders a typed admin panel. Your schema and types never drift apart. Content lives in your app's backend, real-time updates, scaling, and transactions inherited through Convex'

## 34/180 · https://docs.vexcms.dev/guides/quickstart/

- [ ] reviewed
- https://docs.vexcms.dev/guides/quickstart/

### Feedback

'regressions there don't block releases'

'pass --use-npm...' is this not outdated? since there are already tags for selecting the package manager to use while installing the packages?

why does the stand up your deployment section say to run convex dev --once? why doesnt it just run vex dev? this runs convex dev and will force the user to setup their convex project so that it starts properly. users should never have to run convex dev. the cli also ships with commands like secret:create to create secrets for use as the better auth secret value

for the run the dev servers step are the commands not pnpm vex dev and pnpm dev for pnpm? does the pnpm convex login command need to be run first before any of these? the run dev servers could be combined with teh step before it potentially

## 35/180 · https://docs.vexcms.dev/guides/deployment/

- [ ] reviewed
- https://docs.vexcms.dev/guides/deployment/

### Feedback

'Deploy your Next.js app to production (Vercel)'
'Build command (Vercel)'
across all commands, can we have the commands just use the vex cli instead of defaulting to the command scripts in the package json of the create cli projects? there should be a note about this in the cli page or something wehre the flags are but i dont thing these vex:deploy and vex:* commands make sense over pnpm/npm/yarn vex dev/deploy/*

## 36/180 · https://docs.vexcms.dev/guides/caching-and-seo/

- [ ] reviewed
- https://docs.vexcms.dev/guides/caching-and-seo/

### Feedback

'why public pages can't prerender at all' i dont understand this section, is it relevant information to know at all? why is it even here?
'it's the whole render tree, not just the page' terrible obviously llm generated sentence. i expected to see these things already fixed when i ran hte humanize skill on all of hte docs from earlier. i dont really understand this section either. how is this differnt from the section that is right before it. also the docs in general do not scan well, and are terrible to read with long paragraphs with code words throughout. paragraphs are ok and often necessary, especially in docs, but the sentences and phrases in these two sections are horrible to read and need rewording and possibly a better reformat to better convey the necessary information across. i think we need to do a full pass on all of the docs pages after this, for each section, the general gist needs to be understood, then reiterated in a clear, concise, and humanized way that will give developers everything they need to understand about how what configs they set impact their project's data underneath. the sections following are not properly numbered to match the summary of the steps where they were listed in the sections earlier explaining how these steps will setup everything on the page.

## 37/180 · https://docs.vexcms.dev/roadmap/

- [ ] reviewed
- https://docs.vexcms.dev/roadmap/

### Feedback

## 38/180 · https://docs.vexcms.dev/compare/

- [ ] reviewed
- https://docs.vexcms.dev/compare/

### Feedback

'paid add-ons for vexcms will arrive later...' 'Free tier capability table' -> 'Vs Payload CMS'

## 39/180 · https://docs.vexcms.dev/accessibility/

- [ ] reviewed
- https://docs.vexcms.dev/accessibility/

### Feedback

'with no date promised.' remove this wording

## 40/180 · https://docs.vexcms.dev/guides/access-control/

- [ ] reviewed
- https://docs.vexcms.dev/guides/access-control/

### Feedback

the code in the withindex section and other sections needs more line breaks so there are no scrollbars necessary. the functions can have more line breaks and dont all need to be on the same line for the withIndex config examples
publish is a bad example for a custom mutation action in the custom actions and resources section because enabling drafts will make this option available for mutations. this section should also be moved higher up the page since there are other sections that are built on custom actions and resources, so it should come before those

## 41/180 · https://docs.vexcms.dev/guides/add-to-existing-app/

- [ ] reviewed
- https://docs.vexcms.dev/guides/add-to-existing-app/

### Feedback

im seeing things here about a pnpm workspace.yml, this is only for pnpm monorepos, not for single projects, most projects will just use a package.json file. we also need to have another review over the code in the project vs these guides in the docs. is this convex schema.ts file up to date with how everything currently works? we also need to review all guides after this and ensure they are up to date with how things in the code work currently. why are the account tables along with the team members and other aquth tables manually defined inthe convex schema file instead of coming from the vex.schema.ts file like the users and organizations table? this is even in the www app as well, but i would have expected all of them to come from the vex.schema.ts file instead of being manually defined in the convex schema file. explain this and what would need to be done to remove them for ones in the vex.schema.ts file instead, along wit hthe rest of the guides review to make sure they are up to date and humanized
i also want to update all of the example projects and docs to use src/vex/* instead of src/vexcms/* for everything, including www and test and any docs with example code as well, anything.
we should also remove all of these ridiculous comments from all of the code examples. the code should ideally not have any comments at all since the code should speak for itself very plainly. seeing so many comments is exhausting and I never read them, it just spreads the code further apart. this should go for code in www and test as well
why is there a src/vexcms/api.ts file exporting the vexServerApi and then later a convex/vex file exporting the collectionsApi? are these things different? one is the convex functions and the other is teh server functions for the next server api / tanstack server functions, right?

## 42/180 · https://docs.vexcms.dev/guides/admin-cookies/

- [ ] reviewed
- https://docs.vexcms.dev/guides/admin-cookies/

### Feedback

## 43/180 · https://docs.vexcms.dev/guides/admin-customization/

- [ ] reviewed
- https://docs.vexcms.dev/guides/admin-customization/

### Feedback

'Two slot variants' the word slot also needs to be mentioned in the paragpraphs before it shows up in this header
remove the not covered yet section entirely

## 44/180 · https://docs.vexcms.dev/guides/adopt-existing-tables/

- [ ] reviewed
- https://docs.vexcms.dev/guides/adopt-existing-tables/

### Feedback

## 45/180 · https://docs.vexcms.dev/guides/agent-skills/

- [ ] reviewed
- https://docs.vexcms.dev/guides/agent-skills/

### Feedback

can we include a link to the project init skill on this page so people can read the full contents from here? what about all the other skills? i expected the skills to be all listed on this page

## 46/180 · https://docs.vexcms.dev/guides/auth/

- [ ] reviewed
- https://docs.vexcms.dev/guides/auth/

### Feedback

## 47/180 · https://docs.vexcms.dev/guides/config-errors/

- [ ] reviewed
- https://docs.vexcms.dev/guides/config-errors/

### Feedback

## 48/180 · https://docs.vexcms.dev/guides/conditional-fields-and-masks/

- [ ] reviewed
- https://docs.vexcms.dev/guides/conditional-fields-and-masks/

### Feedback

## 49/180 · https://docs.vexcms.dev/guides/custom-auth-adapter/

- [ ] reviewed
- https://docs.vexcms.dev/guides/custom-auth-adapter/

### Feedback

im confused by this page. its showing examples in the code of how the auth adapter is being used, but not showing the contents of hte actual functions being called so i dont get how this is showing the internals of the better auth package so users can figure out how to build their own auth adapters

## 50/180 · https://docs.vexcms.dev/guides/custom-storage-adapter/

- [ ] reviewed
- https://docs.vexcms.dev/guides/custom-storage-adapter/

### Feedback

this should show an example copy/paste client file that exports a defineMediaCollection file that will work with the storage adatper so that files will upload to s3 properly if it was fully set up like the convex file storage adapter was setup

## 51/180 · https://docs.vexcms.dev/guides/framework-adapters/

- [ ] reviewed
- https://docs.vexcms.dev/guides/framework-adapters/

### Feedback

## 52/180 · https://docs.vexcms.dev/guides/globals/

- [ ] reviewed
- https://docs.vexcms.dev/guides/globals/

### Feedback

## 53/180 · https://docs.vexcms.dev/guides/lifecycle-hooks/

- [ ] reviewed
- https://docs.vexcms.dev/guides/lifecycle-hooks/

### Feedback

this page needs sections for each hook that gives a table of all props that that function gets and the section should also explain when the function runs

## 54/180 · https://docs.vexcms.dev/guides/list-views/

- [ ] reviewed
- https://docs.vexcms.dev/guides/list-views/

### Feedback

the examples for the access config for the testimonials resource for the contributor role the createView function is redundant since this code could only be run for contributor role users so it can be a boolean like the rest of them.
remove hte part about hte keyboard shortcuts not being shipped. i want to remove all notes on individual pages about things not being shipped since all of that is in the roadmap and it wastes context for agents reading the docs sites and wastes time for the user to read telling them useless information

## 55/180 · https://docs.vexcms.dev/guides/live-preview/

- [ ] reviewed
- https://docs.vexcms.dev/guides/live-preview/

### Feedback

## 56/180 · https://docs.vexcms.dev/guides/local-api/

- [ ] reviewed
- https://docs.vexcms.dev/guides/local-api/

### Feedback

this page also needs sections for each function with explanations for each possible prop, they can link to the convex page about these things if necessary, or they can just explain how each param controls each convex primitive when it comes to ctx.db.* operations. the relationship between this localapi and hte convex api should be very clear so users understand that it is a light wrapper with some additional TS work to make things work with vex better

## 57/180 · https://docs.vexcms.dev/guides/migrate-convex-better-auth/

- [ ] reviewed
- https://docs.vexcms.dev/guides/migrate-convex-better-auth/

### Feedback

## 58/180 · https://docs.vexcms.dev/guides/pagination/

- [ ] reviewed
- https://docs.vexcms.dev/guides/pagination/

### Feedback

why is there a vexConvexApi constant here in the examples? this wouldnt be used in the users project, they would call something from their own convex folder like normal, which uses the local api in the convex query. this needs to be removed or updated. i thought we went through and made sure all docs pages were up to date with the code in the repo?

## 59/180 · https://docs.vexcms.dev/guides/telemetry/

- [ ] reviewed
- https://docs.vexcms.dev/guides/telemetry/

### Feedback

config payload should be within a dropdown or accordion component or something so users can open it to see it since the rest of the content has to be scrolled very far to be seen with it all visible

## 60/180 · https://docs.vexcms.dev/guides/testing/

- [ ] reviewed
- https://docs.vexcms.dev/guides/testing/

### Feedback

## 61/180 · https://docs.vexcms.dev/guides/theming/

- [ ] reviewed
- https://docs.vexcms.dev/guides/theming/

### Feedback

## 62/180 · https://docs.vexcms.dev/guides/versioning-and-drafts/

- [ ] reviewed
- https://docs.vexcms.dev/guides/versioning-and-drafts/

### Feedback

## 63/180 · https://docs.vexcms.dev/fields/array/

- [ ] reviewed
- https://docs.vexcms.dev/fields/array/

### Feedback

there is not example code with an array of groups. also each admin ui section needs pictures taken from the browser showing some of the example code options rendered out. you can make the options in the www app temporarily and then screenshot them in the ardia browser. the image should appear under the usage section page for each field that shows the example code then we should be able to remove the admin ui section. there is no point having a paraphraph section describing what it looks like. we need to remove completely useless nad pointless information from these docs since they waste time and context for agents reading the docs

## 64/180 · https://docs.vexcms.dev/fields/blocks/

- [ ] reviewed
- https://docs.vexcms.dev/fields/blocks/

### Feedback

## 65/180 · https://docs.vexcms.dev/fields/bytes/

- [ ] reviewed
- https://docs.vexcms.dev/fields/bytes/

### Feedback

## 66/180 · https://docs.vexcms.dev/fields/checkbox/

- [ ] reviewed
- https://docs.vexcms.dev/fields/checkbox/

### Feedback

## 67/180 · https://docs.vexcms.dev/fields/collapsible/

- [ ] reviewed
- https://docs.vexcms.dev/fields/collapsible/

### Feedback

## 68/180 · https://docs.vexcms.dev/fields/color/

- [ ] reviewed
- https://docs.vexcms.dev/fields/color/

### Feedback

## 69/180 · https://docs.vexcms.dev/fields/date/

- [ ] reviewed
- https://docs.vexcms.dev/fields/date/

### Feedback

## 70/180 · https://docs.vexcms.dev/fields/email/

- [ ] reviewed
- https://docs.vexcms.dev/fields/email/

### Feedback

## 71/180 · https://docs.vexcms.dev/fields/group/

- [ ] reviewed
- https://docs.vexcms.dev/fields/group/

### Feedback

## 72/180 · https://docs.vexcms.dev/fields/json/

- [ ] reviewed
- https://docs.vexcms.dev/fields/json/

### Feedback

## 73/180 · https://docs.vexcms.dev/fields/key-value/

- [ ] reviewed
- https://docs.vexcms.dev/fields/key-value/

### Feedback

## 74/180 · https://docs.vexcms.dev/fields/number/

- [ ] reviewed
- https://docs.vexcms.dev/fields/number/

### Feedback

## 75/180 · https://docs.vexcms.dev/fields/relationship/

- [ ] reviewed
- https://docs.vexcms.dev/fields/relationship/

### Feedback

## 76/180 · https://docs.vexcms.dev/fields/richtext/

- [ ] reviewed
- https://docs.vexcms.dev/fields/richtext/

### Feedback

## 77/180 · https://docs.vexcms.dev/fields/row/

- [ ] reviewed
- https://docs.vexcms.dev/fields/row/

### Feedback

## 78/180 · https://docs.vexcms.dev/fields/select/

- [ ] reviewed
- https://docs.vexcms.dev/fields/select/

### Feedback

## 79/180 · https://docs.vexcms.dev/fields/tabs/

- [ ] reviewed
- https://docs.vexcms.dev/fields/tabs/

### Feedback

## 80/180 · https://docs.vexcms.dev/fields/text/

- [ ] reviewed
- https://docs.vexcms.dev/fields/text/

### Feedback

## 81/180 · https://docs.vexcms.dev/fields/textarea/

- [ ] reviewed
- https://docs.vexcms.dev/fields/textarea/

### Feedback

## 82/180 · https://docs.vexcms.dev/fields/ui/

- [ ] reviewed
- https://docs.vexcms.dev/fields/ui/

### Feedback

## 83/180 · https://docs.vexcms.dev/fields/upload/

- [ ] reviewed
- https://docs.vexcms.dev/fields/upload/

### Feedback

## 84/180 · https://docs.vexcms.dev/fields/url/

- [ ] reviewed
- https://docs.vexcms.dev/fields/url/

### Feedback

## 85/180 · https://docs.vexcms.dev/fields/variant/

- [ ] reviewed
- https://docs.vexcms.dev/fields/variant/

### Feedback

## 86/180 · https://docs.vexcms.dev/dev/adding-a-field-type/

- [ ] reviewed
- https://docs.vexcms.dev/dev/adding-a-field-type/

### Feedback

## 87/180 · https://docs.vexcms.dev/dev/contributing/

- [ ] reviewed
- https://docs.vexcms.dev/dev/contributing/

### Feedback

## 88/180 · https://docs.vexcms.dev/dev/naming-conventions/

- [ ] reviewed
- https://docs.vexcms.dev/dev/naming-conventions/

### Feedback

## 89/180 · https://docs.vexcms.dev/dev/package-layout/

- [ ] reviewed
- https://docs.vexcms.dev/dev/package-layout/

### Feedback

## 90/180 · https://docs.vexcms.dev/dev/project-structure/

- [ ] reviewed
- https://docs.vexcms.dev/dev/project-structure/

### Feedback

## 91/180 · https://docs.vexcms.dev/dev/testing-and-code-style/

- [ ] reviewed
- https://docs.vexcms.dev/dev/testing-and-code-style/

### Feedback

## 92/180 · https://docs.vexcms.dev/llms.txt

- [ ] reviewed
- https://docs.vexcms.dev/llms.txt

### Feedback

## 93/180 · https://docs.vexcms.dev/llms-full.txt

- [ ] reviewed
- https://docs.vexcms.dev/llms-full.txt

### Feedback

## 94/180 · https://docs.vexcms.dev/llms-small.txt

- [ ] reviewed
- https://docs.vexcms.dev/llms-small.txt

### Feedback

## 95/180 · apps/docs/src/content/docs/agent-setup.md (served as /agent-setup.md)

- [ ] reviewed
- apps/docs/src/content/docs/agent-setup.md (served as /agent-setup.md)

### Feedback

## 96/180 · https://docs.vexcms.dev/a-page-that-does-not-exist/ (404 page)

- [ ] reviewed
- https://docs.vexcms.dev/a-page-that-does-not-exist/ (404 page)

### Feedback

## 97/180 · https://docs.vexcms.dev/robots.txt (missing — 404)

- [ ] reviewed
- https://docs.vexcms.dev/robots.txt (missing

### Feedback

## 98/180 · https://docs.vexcms.dev/ — header and sidebar (every page)

- [ ] reviewed
- https://docs.vexcms.dev/

### Feedback

# GitHub

## 99/180 · https://github.com/VexCMS/vex

- [ ] reviewed
- https://github.com/VexCMS/vex

### Feedback

## 100/180 · https://github.com/VexCMS/vex — About, topics, social preview

- [ ] reviewed
- https://github.com/VexCMS/vex

### Feedback

## 101/180 · https://github.com/VexCMS/vex/blob/master/CONTRIBUTING.md

- [ ] reviewed
- https://github.com/VexCMS/vex/blob/master/CONTRIBUTING.md

### Feedback

## 102/180 · https://github.com/VexCMS/vex/blob/master/CODE_OF_CONDUCT.md

- [ ] reviewed
- https://github.com/VexCMS/vex/blob/master/CODE_OF_CONDUCT.md

### Feedback

## 103/180 · https://github.com/VexCMS/vex/blob/master/SECURITY.md

- [ ] reviewed
- https://github.com/VexCMS/vex/blob/master/SECURITY.md

### Feedback

## 104/180 · https://github.com/VexCMS/vex/blob/master/LICENSE and NOTICE

- [ ] reviewed
- https://github.com/VexCMS/vex/blob/master/LICENSE and NOTICE

### Feedback

## 105/180 · https://github.com/VexCMS/vex/issues/new/choose

- [ ] reviewed
- https://github.com/VexCMS/vex/issues/new/choose

### Feedback

## 106/180 · https://github.com/VexCMS/vex/issues/new?template=1-bug_report.yml

- [ ] reviewed
- https://github.com/VexCMS/vex/issues/new?template=1-bug_report.yml

### Feedback

## 107/180 · https://github.com/VexCMS/vex/issues/new?template=2-docs_issue.yml

- [ ] reviewed
- https://github.com/VexCMS/vex/issues/new?template=2-docs_issue.yml

### Feedback

## 108/180 · https://github.com/VexCMS/vex/blob/master/.github/PULL_REQUEST_TEMPLATE.md

- [ ] reviewed
- https://github.com/VexCMS/vex/blob/master/.github/PULL_REQUEST_TEMPLATE.md

### Feedback

## 109/180 · https://github.com/VexCMS/vex (FUNDING.yml — Sponsor button)

- [ ] reviewed
- https://github.com/VexCMS/vex (FUNDING.yml

### Feedback

## 110/180 · https://github.com/VexCMS/vex/discussions

- [ ] reviewed
- https://github.com/VexCMS/vex/discussions

### Feedback

## 111/180 · https://github.com/VexCMS/vex/discussions/66

- [ ] reviewed
- https://github.com/VexCMS/vex/discussions/66

### Feedback

## 112/180 · https://github.com/VexCMS/vex/discussions/97

- [ ] reviewed
- https://github.com/VexCMS/vex/discussions/97

### Feedback

## 113/180 · https://github.com/VexCMS/vex/issues?q=label%3A%22good+first+issue%22

- [ ] reviewed
- https://github.com/VexCMS/vex/issues?q=label%3A%22good+first+issue%22

### Feedback

## 114/180 · https://github.com/VexCMS/vex/labels

- [ ] reviewed
- https://github.com/VexCMS/vex/labels

### Feedback

## 115/180 · https://github.com/VexCMS/vex/security/advisories/new

- [ ] reviewed
- https://github.com/VexCMS/vex/security/advisories/new

### Feedback

## 116/180 · https://github.com/sponsors/ianyimi

- [ ] reviewed
- https://github.com/sponsors/ianyimi

### Feedback

## 117/180 · https://buymeacoffee.com/zaye

- [ ] reviewed
- https://buymeacoffee.com/zaye

### Feedback

## 118/180 · https://buttondown.com/vexcms

- [ ] reviewed
- https://buttondown.com/vexcms

### Feedback

## 119/180 · https://raw.githubusercontent.com/VexCMS/vex/master/skills/README.md

- [ ] reviewed
- https://raw.githubusercontent.com/VexCMS/vex/master/skills/README.md

### Feedback

## 120/180 · https://raw.githubusercontent.com/VexCMS/vex/master/skills/vexcms-project-init/SKILL.md

- [ ] reviewed
- https://raw.githubusercontent.com/VexCMS/vex/master/skills/vexcms-project-init/SKILL.md

### Feedback

## 121/180 · https://raw.githubusercontent.com/VexCMS/vex/master/skills/vexcms-project-init/references/content-model.md

- [ ] reviewed
- https://raw.githubusercontent.com/VexCMS/vex/master/skills/vexcms-project-init/references/content-model.md

### Feedback

## 122/180 · https://raw.githubusercontent.com/VexCMS/vex/master/skills/vexcms-project-init/references/existing-app.md

- [ ] reviewed
- https://raw.githubusercontent.com/VexCMS/vex/master/skills/vexcms-project-init/references/existing-app.md

### Feedback

# npmjs.com

## 123/180 · https://www.npmjs.com/package/@vexcms/core

- [ ] reviewed
- https://www.npmjs.com/package/@vexcms/core

### Feedback

## 124/180 · https://www.npmjs.com/package/@vexcms/react

- [ ] reviewed
- https://www.npmjs.com/package/@vexcms/react

### Feedback

## 125/180 · https://www.npmjs.com/package/@vexcms/next

- [ ] reviewed
- https://www.npmjs.com/package/@vexcms/next

### Feedback

## 126/180 · https://www.npmjs.com/package/@vexcms/cli

- [ ] reviewed
- https://www.npmjs.com/package/@vexcms/cli

### Feedback

## 127/180 · https://www.npmjs.com/package/@vexcms/better-auth

- [ ] reviewed
- https://www.npmjs.com/package/@vexcms/better-auth

### Feedback

## 128/180 · https://www.npmjs.com/package/@vexcms/file-storage-convex

- [ ] reviewed
- https://www.npmjs.com/package/@vexcms/file-storage-convex

### Feedback

## 129/180 · https://www.npmjs.com/package/@vexcms/richtext-plate

- [ ] reviewed
- https://www.npmjs.com/package/@vexcms/richtext-plate

### Feedback

## 130/180 · https://www.npmjs.com/package/create-vexcms

- [ ] reviewed
- https://www.npmjs.com/package/create-vexcms

### Feedback

# create-vexcms output

## 131/180 · my-app/README.md (base-nextjs & marketing-site, shared)

- [ ] reviewed
- my-app/README.md (base-nextjs & marketing-site, shared)

### Feedback

## 132/180 · create-vexcms/README.md (npm package page)

- [ ] reviewed
- create-vexcms/README.md (npm package page)

### Feedback

## 133/180 · create-vexcms CLI transcript — prompts, flags, next-steps message (base-nextjs & marketing-site)

- [ ] reviewed
- create-vexcms CLI transcript

### Feedback

## 134/180 · my-app/.env.example (base-nextjs & marketing-site, shared)

- [ ] reviewed
- my-app/.env.example (base-nextjs & marketing-site, shared)

### Feedback

## 135/180 · my-app/package.json (base-nextjs)

- [ ] reviewed
- my-app/package.json (base-nextjs)

### Feedback

## 136/180 · my-app/src/vex.config.ts (base-nextjs, as a new user opens it)

- [ ] reviewed
- my-app/src/vex.config.ts (base-nextjs, as a new user opens it)

### Feedback

## 137/180 · my-app/src/vex.config.server.ts (base-nextjs & marketing-site, shared)

- [ ] reviewed
- my-app/src/vex.config.server.ts (base-nextjs & marketing-site, shared)

### Feedback

## 138/180 · my-app `vex dev` first-run console output (base-nextjs & marketing-site, shared)

- [ ] reviewed
- my-app `vex dev` first-run console output (base-nextjs & marketing-site, shared)

### Feedback

## 139/180 · http://localhost:3010/ — first run, no admin yet (base-nextjs)

- [ ] reviewed
- http://localhost:3010/

### Feedback

## 140/180 · http://localhost:3010/auth/sign-up — first user becomes admin (base-nextjs)

- [ ] reviewed
- http://localhost:3010/auth/sign-up

### Feedback

## 141/180 · http://localhost:3010/admin — dashboard after first sign-up (base-nextjs)

- [ ] reviewed
- http://localhost:3010/admin

### Feedback

## 142/180 · http://localhost:3010/admin/collections/posts — example posts collection (base-nextjs)

- [ ] reviewed
- http://localhost:3010/admin/collections/posts

### Feedback

## 143/180 · my-app/package.json (marketing-site delta)

- [ ] reviewed
- my-app/package.json (marketing-site delta)

### Feedback

## 144/180 · http://localhost:3010/ — first run, seeded home page (marketing-site)

- [ ] reviewed
- http://localhost:3010/

### Feedback

## 145/180 · http://localhost:3010/ — header, footer and FAQ (marketing-site, every page)

- [ ] reviewed
- http://localhost:3010/

### Feedback

## 146/180 · http://localhost:3010/features — seeded page (marketing-site)

- [ ] reviewed
- http://localhost:3010/features

### Feedback

## 147/180 · http://localhost:3010/roadmap — seeded page (marketing-site)

- [ ] reviewed
- http://localhost:3010/roadmap

### Feedback

## 148/180 · http://localhost:3010/auth/sign-up — lands on `/`, not `/admin` (marketing-site)

- [ ] reviewed
- http://localhost:3010/auth/sign-up

### Feedback

## 149/180 · http://localhost:3010/admin — dashboard after first sign-up (marketing-site)

- [ ] reviewed
- http://localhost:3010/admin

### Feedback

## 150/180 · my-app `pnpm seed` output (marketing-site)

- [ ] reviewed
- my-app `pnpm seed` output (marketing-site)

### Feedback

# Template and site code

## 151/180 · apps/www · config and collections

- [ ] reviewed
- apps/www · config and collections

### Feedback

## 152/180 · apps/www · convex functions

- [ ] reviewed
- apps/www · convex functions

### Feedback

## 153/180 · apps/www · app routes

- [ ] reviewed
- apps/www · app routes

### Feedback

## 154/180 · apps/www · components

- [ ] reviewed
- apps/www · components

### Feedback

## 155/180 · apps/www · lib

- [ ] reviewed
- apps/www · lib

### Feedback

## 156/180 · apps/www · blocks (`src/vexcms/blocks/*`)

- [ ] reviewed
- apps/www · blocks (`src/vexcms/blocks/*`)

### Feedback

## 157/180 · apps/www · tests

- [ ] reviewed
- apps/www · tests

### Feedback

## 158/180 · apps/www · other

- [ ] reviewed
- apps/www · other

### Feedback

## 159/180 · apps/test · config and collections

- [ ] reviewed
- apps/test · config and collections

### Feedback

## 160/180 · apps/test · convex functions

- [ ] reviewed
- apps/test · convex functions

### Feedback

## 161/180 · apps/test · app routes

- [ ] reviewed
- apps/test · app routes

### Feedback

## 162/180 · apps/test · components

- [ ] reviewed
- apps/test · components

### Feedback

## 163/180 · apps/test · lib

- [ ] reviewed
- apps/test · lib

### Feedback

## 164/180 · apps/test · tests

- [ ] reviewed
- apps/test · tests

### Feedback

## 165/180 · apps/test · other

- [ ] reviewed
- apps/test · other

### Feedback

## 166/180 · packages/create-vexcms/templates/base-nextjs · config and collections

- [ ] reviewed
- packages/create-vexcms/templates/base-nextjs · config and collections

### Feedback

## 167/180 · packages/create-vexcms/templates/base-nextjs · convex functions

- [ ] reviewed
- packages/create-vexcms/templates/base-nextjs · convex functions

### Feedback

## 168/180 · packages/create-vexcms/templates/base-nextjs · app routes

- [ ] reviewed
- packages/create-vexcms/templates/base-nextjs · app routes

### Feedback

## 169/180 · packages/create-vexcms/templates/base-nextjs · components

- [ ] reviewed
- packages/create-vexcms/templates/base-nextjs · components

### Feedback

## 170/180 · packages/create-vexcms/templates/base-nextjs · lib

- [ ] reviewed
- packages/create-vexcms/templates/base-nextjs · lib

### Feedback

## 171/180 · packages/create-vexcms/templates/marketing-site · config and collections

- [ ] reviewed
- packages/create-vexcms/templates/marketing-site · config and collections

### Feedback

## 172/180 · packages/create-vexcms/templates/marketing-site · convex functions

- [ ] reviewed
- packages/create-vexcms/templates/marketing-site · convex functions

### Feedback

## 173/180 · packages/create-vexcms/templates/marketing-site · app routes

- [ ] reviewed
- packages/create-vexcms/templates/marketing-site · app routes

### Feedback

## 174/180 · packages/create-vexcms/templates/marketing-site · components

- [ ] reviewed
- packages/create-vexcms/templates/marketing-site · components

### Feedback

## 175/180 · packages/create-vexcms/templates/marketing-site · lib

- [ ] reviewed
- packages/create-vexcms/templates/marketing-site · lib

### Feedback

# Release notes

## 176/180 · .agent/docs/specs/2026-11-06-public-presence/release-notes.md § Title and intro

- [ ] reviewed
- .agent/docs/specs/2026-11-06-public-presence/release-notes.md § Title and intro

### Feedback

## 177/180 · .agent/docs/specs/2026-11-06-public-presence/release-notes.md § Highlights

- [ ] reviewed
- .agent/docs/specs/2026-11-06-public-presence/release-notes.md § Highlights

### Feedback

## 178/180 · .agent/docs/specs/2026-11-06-public-presence/release-notes.md § Breaking changes since the alphas

- [ ] reviewed
- .agent/docs/specs/2026-11-06-public-presence/release-notes.md § Breaking changes since the alphas

### Feedback

## 179/180 · .agent/docs/specs/2026-11-06-public-presence/release-notes.md § Upgrade notes

- [ ] reviewed
- .agent/docs/specs/2026-11-06-public-presence/release-notes.md § Upgrade notes

### Feedback

## 180/180 · .agent/docs/specs/2026-11-06-public-presence/release-notes.md § Full changelog

- [ ] reviewed
- .agent/docs/specs/2026-11-06-public-presence/release-notes.md § Full changelog

### Feedback
