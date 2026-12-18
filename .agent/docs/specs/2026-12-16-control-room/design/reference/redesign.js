/* VexCMS redesign — compositions + demos.
   Every composition is real markup with container queries, so the desktop and
   mobile artboards are the same blocks at two widths. Copy is the live site's. */
(function () {
  "use strict";

  /* ------------------------------------------------------------ helpers */
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  let uid = 0;
  const id = (p) => `${p}-${++uid}`;
  const KW = /^(export|const|import|from|async|await|return|default|function|true|false|as|type)$/;
  function hl(line) {
    const re = /(\/\/.*$)|("(?:[^"\\]|\\.)*")|([A-Za-z_$][\w$]*)(?=\s*\()|([A-Za-z_$][\w$]*)(?=\s*:)|([A-Za-z_$][\w$]*)|([{}()[\],.:;=<>|?!&]+)/g;
    let out = "", last = 0, m;
    while ((m = re.exec(line))) {
      out += esc(line.slice(last, m.index));
      const t = m[0];
      let c = "u";
      if (m[1]) c = "c"; else if (m[2]) c = "s"; else if (m[3]) c = KW.test(t) ? "k" : "f";
      else if (m[4]) c = "p"; else if (m[5]) c = KW.test(t) ? "k" : "f";
      out += `<span class="t${c}">${esc(t)}</span>`;
      last = re.lastIndex;
    }
    return out + esc(line.slice(last));
  }
  const codeBlock = (lines, attrs = () => "") =>
    `<pre class="code"><code>${lines.map((l, i) => {
      const [text, k] = Array.isArray(l) ? l : [l, null];
      return `<span class="ln"${k ? ` data-k="${k}"` : ""}${attrs(text, k, i)}><span class="in">${hl(text) || " "}</span></span>`;
    }).join("")}</code></pre>`;

  const LOGO = `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 8 L16 24 L28 8" stroke="var(--primary)" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`;
  const I = {
    copy: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="1"/><path d="M5 15V4a1 1 0 0 1 1-1h11"/></svg>`,
    pause: `<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5" y="4" width="5" height="16"/><rect x="14" y="4" width="5" height="16"/></svg>`,
    play: `<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4l14 8-14 8z"/></svg>`,
    pen: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>`,
    replay: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>`,
    menu: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>`,
    gh: `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2.2c-3.3.7-4-1.4-4-1.4-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2 0-.4-.5-1.6.2-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.3 4.7 18.3 5 18.3 5c.7 1.6.2 2.8.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .5z"/></svg>`,
    heart: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/></svg>`,
  };
    /* ------------------------------------------------------------ admin primitives
     Drawn from the live admin (vexcms.dev/admin, 2026-12-14) and the source; see
     FIELD-RENDERS.md in the bundle. */
  const SV = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${d}</svg>`;
  const IC = {
    dots: SV('<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>'),
    eyeoff: SV('<path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A10 10 0 0 1 12 5c5 0 9 4.5 10 7a13 13 0 0 1-3 4.1M6.1 6.1A13 13 0 0 0 2 12c1 2.5 5 7 10 7a10 10 0 0 0 4-.8"/>'),
    trash: SV('<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>'),
    copy: SV('<rect x="9" y="9" width="12" height="12" rx="1"/><path d="M5 15V4h11"/>'),
    up: SV('<path d="M12 19V5M5 12l7-7 7 7"/>'), down: SV('<path d="M12 5v14M5 12l7 7 7-7"/>'),
    chevUp: SV('<path d="M6 15l6-6 6 6"/>'), chevUD: SV('<path d="M8 9l4-4 4 4M8 15l4 4 4-4"/>'),
    cal: SV('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
    ext: SV('<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>'),
    plus: SV('<path d="M12 5v14M5 12h14"/>'), search: SV('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>'),
    x: SV('<path d="M6 6l12 12M18 6L6 18"/>'), upl: SV('<path d="M12 16V4M6 10l6-6 6 6M4 20h16"/>'),
    dl: SV('<path d="M12 4v12M6 10l6 6 6-6M4 20h16"/>'),
    link: SV('<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>'),
    cols: SV('<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M9 4v16M15 4v16"/>'), filter: SV('<path d="M4 6h16M7 12h10M10 18h4"/>'),
    refresh: SV('<path d="M20 11A8 8 0 0 0 6 6l-2 2M4 4v4h4M4 13a8 8 0 0 0 14 5l2-2M20 20v-4h-4"/>'),
    gear: SV('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>'),
  };
  const fld = (label, o, inner) => `<div class="afld"><div class="alab">${label}${o && o.req ? '<span class="req">*</span>' : ""}</div>${o && o.desc ? `<div class="adesc">${o.desc}</div>` : ""}${inner}</div>`;
  const ain = (v, cls = "") => `<div class="ain ${cls}">${v}</div>`;
  const rowActs = `<span class="acts">${IC.copy}${IC.up}${IC.down}${IC.trash}${IC.chevUp}</span>`;
  const st = (s) => `<span class="astate">${s}</span>`;
  const editHeader = (singular, title, status) => `<div class="adm-h"><span class="t">Edit ${singular} - <em>${title}</em></span><span class="abtn ic">${IC.dots}</span><span class="apill ${status === "Draft" ? "out" : ""}">${status}</span><span class="abtn">${IC.eyeoff}Preview</span><span class="abtn">Save Draft</span><span class="abtn pri">${status === "Draft" ? "Publish" : "Unpublish"}</span><span class="abtn">Cancel</span><span class="abtn del">${IC.trash}Delete</span></div>`;

  /* ------------------------------------------------------------ chrome */
  function header(active) {
    const a = (k) => (k === active ? ` aria-current="page"` : "");
    return `<header class="hdr"><div class="w">
      <a class="logo" href="#">${LOGO}VexCMS</a>
      <nav aria-label="Primary"><a href="#"${a("features")}>Features</a><a href="#"${a("roadmap")}>Roadmap</a><a href="#">Docs</a></nav>
      <div class="right"><a class="btn ghost sm hide-sm" href="#">Sign in</a><a class="btn ghost sm hide-sm" href="#">${I.gh}GitHub</a><a class="btn primary sm hide-sm" href="#">Get started</a><a class="btn sm hide-sm" href="#" title="Browse the admin read-only">${IC.gear}Admin</a><button class="menu" type="button" aria-label="Open menu" aria-expanded="false">${I.menu}</button></div>
    </div></header>`;
  }
  const FOOT = {
    Product: ["Features", "Roadmap", "Docs", "Quickstart", "Admin"],
    Community: ["Discussions", "Newsletter", "Sponsor", "Buy Me a Coffee"],
    Project: ["Services", "Founding", "Brand", "npm", "Convex"],
    Legal: ["Terms", "Refunds", "Privacy", "Accessibility", "Licence"],
  };
  function footer() {
    return `<footer class="ftr"><div class="w">
      <div class="cols">
        <div class="brandcol"><a class="logo" href="#">${LOGO}VexCMS</a><p class="small" style="margin:0;max-width:260px">The content backend for everything Convex.</p></div>
        ${Object.entries(FOOT).map(([h, ls]) => `<nav aria-label="${h}">${acc(`<h4>${h}</h4>`, `<ul>${ls.map((l) => `<li><a href="#">${l}</a></li>`).join("")}</ul>`, "grp-acc")}</nav>`).join("")}
      </div>
      <div class="bottom"><span>© 2026 VexCMS. Apache-2.0 licensed. Built on Convex.</span><span class="btns"><a class="btn sm" href="#" aria-label="Vex on GitHub">${I.gh}</a><a class="btn sm" href="#" aria-label="Sponsor Vex">${I.heart}</a></span></div>
    </div></footer>`;
  }
  // Same managers, order and commands as apps/www InstallCommand.tsx
  const PMS = { npm: "npm create vexcms@alpha", pnpm: "pnpm create vexcms@alpha", yarn: "yarn create vexcms@alpha", bun: "bun create vexcms@alpha", deno: "deno run -A npm:create-vexcms@alpha" };
  const CHEV = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>`;
  const install = () => { const sid = id("pm"); return `<div class="install" data-install><span class="pmsel"><select id="${sid}" aria-label="Package manager" data-pmsel>${Object.keys(PMS).map((p) => `<option value="${p}"${p === "pnpm" ? " selected" : ""}>${p}</option>`).join("")}</select>${CHEV}</span><span class="pr" aria-hidden="true">$</span><code class="inst"><span data-cmd>${PMS.pnpm}</span>${Object.values(PMS).map((c) => `<span class="ghost" aria-hidden="true">${c}</span>`).join("")}</code><button class="copy" type="button" aria-label="Copy install command">${I.copy}</button></div>`; };

  /* ------------------------------------------------------------ pipeline */
  /* ------------------------------------------------------------ hero demo
     config → schema → admin. The file compiles at every frame: it starts complete
     (closing braces included) and each field arrives as one whole line. vex dev only
     regenerates after a save, so the schema and the form change on save, never mid-line.
     No drafts on this collection, so the edit header is ⋮ · Save · Cancel · Delete. */
  const PL_HEAD = ["export const posts = defineCollection({", '  slug: "posts",', '  admin: { useAsTitle: "title" },', "  fields: {"];
  const PL_TAIL = ["  },", "})"];
  const PL_F = [
    ["title", '    title: text({ label: "Title", required: true }),', "  title: v.string(),"],
    ["slug", '    slug: text({ label: "Slug", index: "by_slug" }),', "  slug: v.optional(v.string()),"],
    ["featured", '    featured: checkbox({ label: "Featured" }),', "  featured: v.optional(v.boolean()),"],
    ["cover", '    cover: upload({ label: "Cover", to: "images" }),', '  cover: v.optional(v.array(v.id("images"))),'],
    ["tags", '    tags: array({ label: "Tags", items: text() }),', "  tags: v.optional(v.array(v.string())),"],
    ["minutes", '    minutes: number({ label: "Reading minutes" }),', "  minutes: v.optional(v.number()),"],
  ];
  const PL_KEYS = PL_F.map((f) => f[0]);
  const PL_TITLE = "Shipping the alpha";
  const SCH_HEAD = ["// ⚠️ AUTO-GENERATED BY VEX CMS — DO NOT EDIT ⚠️", "// Run 'vex dev' or 'vex generate' to update this file.", "", 'import { defineTable } from "convex/server"', 'import { v } from "convex/values"', ""];
  const plLine = (text, cls = "", n) => `<span class="ln${cls ? " " + cls : ""}"${n != null ? ` style="--n:${n}"` : ""}><span class="in">${hl(text) || " "}</span></span>`;
  function plConfig(keys, typing, fresh) {
    const body = PL_F.filter(([k]) => keys.includes(k)).map(([k, l]) => plLine(l, k === fresh ? "fld flash" : "fld"));
    const t = typing ? PL_F.find((f) => f[0] === typing)[1] : null;
    return [...PL_HEAD.map((l) => plLine(l)), ...body, ...(t ? [plLine(t, "typing", t.length)] : []), ...PL_TAIL.map((l) => plLine(l))].join("");
  }
  function plSchema(keys, fresh) {
    const f = PL_F.filter(([k]) => keys.includes(k));
    const fl = (text, k, x = "") => plLine(text, (k && k === fresh ? "flash " : "") + x);
    const body = f.length
      ? [fl("export const posts = defineTable({"), ...f.map(([k, , s]) => fl(s, k, "fld")), fl("})"), ...(keys.includes("slug") ? [fl('  .index("by_slug", ["slug"])', "slug", "fld")] : [])]
      : [fl("export const posts = defineTable({})")];
    return [...SCH_HEAD.map((l) => plLine(l)), ...body].join("");
  }
  const plHeader = (title) => `<div class="adm-h"><span class="t">Edit Post - <em data-title>${esc(title || "Untitled")}</em></span><span class="abtn ic" aria-hidden="true">${IC.dots}</span><span class="abtn pri" aria-hidden="true">Save</span><span class="abtn" aria-hidden="true">Cancel</span><span class="abtn del" aria-hidden="true">${IC.trash}Delete</span></div>`;
  const PL_ST0 = () => ({ title: PL_TITLE, slug: "shipping-the-alpha", featured: true, cover: true, tags: ["release", "convex"], minutes: "6" });
  function plField(k, st, u) {
    const i = `${u}-${k}`;
    if (k === "title") return `<div class="afld"><label class="alab" for="${i}">Title<span class="req" aria-hidden="true">*</span></label><input class="ain" id="${i}" data-f="title" value="${esc(st.title)}" required aria-required="true" aria-describedby="${i}-e" autocomplete="off"><p class="aerr" id="${i}-e"></p></div>`;
    if (k === "slug") return `<div class="afld"><label class="alab" for="${i}">Slug</label><input class="ain" id="${i}" data-f="slug" value="${esc(st.slug)}" autocomplete="off"></div>`;
    if (k === "featured") return `<label class="acheck"><input type="checkbox" data-f="featured"${st.featured ? " checked" : ""}><span class="alab">Featured</span></label>`;
    if (k === "cover") return `<div class="afld" role="group" aria-labelledby="${i}"><span class="alab" id="${i}">Cover</span>${st.cover
      ? `<div class="arow-item"><span class="athumb"></span><span>alpha-cover.png</span><span class="atag">alt</span><em class="amiss">Missing</em><span class="acts"><button type="button" class="abtn ic gh" data-a="uncover" aria-label="Remove cover">${IC.x}</button></span></div>`
      : `<div class="adrop">${IC.upl}<span>Drop files here or click to browse</span><button type="button" class="abtn" data-a="cover">Browse media library</button></div>`}</div>`;
    if (k === "tags") return `<fieldset class="afld aset"><legend class="alab">Tags</legend>${st.tags.map((t, n) => `<div class="arow"><span class="grip" aria-hidden="true">⋮⋮</span><input class="ain" aria-label="Tag ${n + 1}" data-f="tag" data-n="${n}" value="${esc(t)}" autocomplete="off"><button type="button" class="abtn ic gh" data-a="rmtag" data-n="${n}" aria-label="Remove tag ${n + 1}">${IC.x}</button></div>`).join("")}<button type="button" class="abtn" data-a="addtag" style="justify-self:start">${IC.plus}Add Tag</button></fieldset>`;
    if (k === "minutes") return `<div class="afld"><label class="alab" for="${i}">Reading minutes</label><input class="ain" id="${i}" type="number" data-f="minutes" value="${esc(st.minutes)}"></div>`;
    return "";
  }
  const plForm = (keys, st, u, fresh) => keys.map((k) => `<div class="pf${k === fresh ? " enter" : ""}" data-k="${k}">${plField(k, st, u)}</div>`).join("");
  function pipeline() {
    const cap = id("plcap"), u = id("plf");
    return `<figure class="pl is-live" data-demo="pipeline" data-tab="config" data-uid="${u}" aria-labelledby="${cap}">
      <figcaption id="${cap}" class="sr-only">Demo: a Posts collection is written one field at a time. After each save, vex dev regenerates the Convex schema and the admin form gains that field. It loops with a pause at the end. While it holds or is paused, the form is live and you can type into it. On wide screens the separators between panes resize them.</figcaption>
      <div class="pl-bar"><span class="live-dot"></span><span class="status"><b>vex dev</b> · <span data-status>regenerated in 38 ms · 6 fields</span></span>
        <span class="end"><button class="btn sm pl-tg" type="button" data-toggle aria-label="Pause the demo">${I.pause} Pause</button></span></div>
      <div class="pl-tabs" role="group" aria-label="Pane shown"><button type="button" aria-pressed="true" data-t="config">posts.ts</button><button type="button" aria-pressed="false" data-t="schema">vex.schema.ts</button><button type="button" aria-pressed="false" data-t="admin">Admin</button></div>
      <div class="pl-panes">
        <div class="pl-pane code-pane pane-config"><div class="win-h"><span class="lab auth">You write</span><span>src/vexcms/collections/posts.ts</span><span class="end"><span class="saved" data-saved aria-hidden="true">✓ Saved</span></span></div><pre class="code"><code data-cfg>${plConfig(PL_KEYS)}</code></pre></div>
        <div class="pl-split" role="separator" tabindex="0" aria-orientation="vertical" aria-label="Resize the config and schema panes" aria-valuemin="0" aria-valuemax="100" aria-valuenow="36" data-split="0"></div>
        <div class="pl-pane code-pane pane-schema"><div class="win-h"><span class="lab">Vex generates</span><span>convex/vex.schema.ts</span></div><pre class="code"><code data-sch>${plSchema(PL_KEYS)}</code></pre></div>
        <div class="pl-split" role="separator" tabindex="0" aria-orientation="vertical" aria-label="Resize the schema and admin panes" aria-valuemin="0" aria-valuemax="100" aria-valuenow="71" data-split="1"></div>
        <div class="pl-pane pane-admin adm"><div class="win-h"><span class="lab">Admin</span><span>Posts › <span data-crumb>${PL_TITLE}</span></span><span class="end"><span class="livechip">live form · try it</span></span></div>
          <div data-ahead>${plHeader(PL_TITLE)}</div>
          <div class="adm-scroll"><form class="aform" data-form onsubmit="return false" novalidate aria-label="Edit Post form (try it; nothing is saved)">${plForm(PL_KEYS, PL_ST0(), u)}</form></div></div>
      </div></figure>`;
  }

  /* ------------------------------------------------------------ live table */
  // The Pages list exactly as the live admin draws it; one row's Updated At changes
  // as you watch (a live subscription; no presence, no other editors).
  const PAGES = [["Services", "services"], ["Founding members", "founding"], ["Accessibility", "accessibility"], ["Brand", "brand"], ["Roadmap", "roadmap"], ["Features", "features"], ["Home", "home"]];
  function liveTable() {
    return `<div class="win adm alist" data-demo="table"><div class="win-h"><span class="lab auth">Admin</span><span>Pages</span><span class="end">live</span></div>
      <div class="alist-h"><span class="t">Pages</span><span class="abtn">${IC.refresh}Revalidate all</span><span class="abtn pri">${IC.plus}New Page</span></div>
      <div class="alist-tabs"><span class="on">All</span><span>+ Save view</span><span>⋮</span><span class="abtn">All views ${IC.chevUD}</span></div>
      <div class="alist-tools"><span class="abtn">${IC.cols}Columns</span><span class="abtn">${IC.filter}Filter</span><span class="sp"><span class="abtn gh ic">${IC.link}</span><span class="abtn">10 per load ⌄</span></span></div>
      <div class="atable-wrap"><table class="atable"><caption class="sr-only">Pages list view, updating live</caption><thead><tr><th class="ck" scope="col"><span class="cb"></span><span class="sr-only">Select</span></th><th scope="col">Status</th><th scope="col">Title</th><th scope="col">Slug</th><th scope="col">Updated At ⇅</th><th scope="col"><span class="sr-only">Row actions</span></th></tr></thead><tbody>
      ${PAGES.map(([t, sl]) => `<tr><td class="ck"><span class="cb"></span></td><td><span class="apill">Published</span></td><td class="ti">${t}</td><td>${sl}</td><td class="mu" data-u>Dec 14, 2026 6:39 PM</td><td aria-hidden="true">⋮</td></tr>`).join("")}
      </tbody></table></div><div class="alist-f"><span>Showing 7 of 7</span><span>That's everything</span></div></div>`;
  }

  /* ------------------------------------------------------------ field explorer */
  /* ------------------------------------------------------------ field explorer
     Interactive. In the live build each preview is the real @vexcms/react input; here
     each is a working stand-in that follows FIELD-RENDERS.md. State lives in the page
     only, nothing is saved, and Reset restores the sample. Popovers and dialogs open in
     an overlay layer over a fixed-height stage, so nothing below ever moves. */
  const DESC_T = "Horizon is a demo catalog entry seeded to exercise every field type.";
  const FXC = {
    text: 'name: text({\n  label: "Name",\n  required: true,\n  description: "Product name.",\n})',
    textarea: 'description: textarea({\n  label: "Description",\n  max: 500,\n})',
    number: 'price: number({\n  label: "Price",\n  description: "Monthly price in USD.",\n  min: 1,\n  max: 999,\n})',
    checkbox: 'archived: checkbox({\n  label: "Archived",\n  description: "Hidden from the Catalog and Pricing views.",\n})',
    select: 'status: select({\n  label: "Status",\n  required: true,\n  options: [\n    { label: "Draft", value: "draft" },\n    { label: "Active", value: "active" },\n    { label: "Archived", value: "archived" },\n  ],\n})',
    date: 'launchedOn: date({ label: "Launched On" })',
    url: 'website: url({ label: "Website" })',
    email: 'supportEmail: email({ label: "Support Email" })',
    color: 'brandColor: color({ label: "Brand Color" })',
    upload: 'cover: upload({ label: "Cover", to: "images" })',
    relationship: 'author: relationship({\n  label: "Author",\n  collection: { slug: "authors" },\n})',
    group: 'specs: group({\n  label: "Specs",\n  fields: {\n    sku: text({ label: "SKU" }),\n    weightGrams: number({ label: "Weight (g)" }),\n  },\n})',
    array: 'highlights: array({\n  label: "Highlights",\n  items: group({\n    label: "Highlight",\n    fields: {\n      title: text({ label: "Title", required: true }),\n      detail: text({ label: "Detail" }),\n    },\n  }),\n})',
    blocks: 'content: blocks({\n  label: "Content",\n  blocks: [heroBlock, faqBlock, ctaBlock],\n})',
    richtext: 'body: richtext({ label: "Body" })',
    json: 'metadata: json({ label: "Metadata" })',
    keyValue: 'scores: keyValue({\n  label: "Scores",\n  value: number({ required: true }),\n})',
    bytes: 'payload: bytes({ label: "Payload", maxSize: 65_536 })',
    variant: 'channel: variant({\n  label: "Notification channel",\n  discriminator: "kind",\n  variants: {\n    email: { label: "Email", fields: { address: text({ required: true }) } },\n    sms: { label: "SMS", fields: { phoneNumber: text({ required: true }) } },\n  },\n})',
    commitTs: 'publishedCommitTs: commitTs({ on: "publish" })',
  };
  // Sample data the block ships with (no write path): images, authors, block types.
  const FX_IMAGES = [["alpha-cover.png", "135deg, var(--primary), var(--chart-3)"], ["dashboard.png", "160deg, var(--chart-4), var(--chart-2)"], ["team.jpg", "120deg, var(--chart-3), var(--chart-5)"], ["logo-mark.svg", "200deg, var(--foreground), var(--chart-2)"]];
  const FX_AUTHORS = ["Sam Rivera", "Priya Natarajan", "Jonah Weiss", "Ana Duarte"];
  const FX_BLOCKS = [["hero", "Hero"], ["features", "Features"], ["faq", "FAQ"], ["cta", "Call to Action"], ["stats", "Stats"], ["split", "Split"]];
  const FX_TOKENS = [["primary", "--primary"], ["chart-3", "--chart-3"], ["chart-4", "--chart-4"], ["chart-2", "--chart-2"], ["foreground", "--foreground"], ["muted", "--muted-foreground"]];
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const FX0 = () => ({
    text: { v: "Horizon" }, textarea: { v: DESC_T }, number: { v: "109" }, checkbox: { on: false },
    select: { v: "draft", radio: "draft" }, date: { y: 2024, mo: 4, d: 21, h: "9", m: "00", ap: "AM", vy: 2024, vmo: 4 },
    url: { v: "https://products.vexcms.dev/horizon" }, email: { v: "support+horizon@vexcms.dev" }, color: { v: "oklch(78% 0.18 324)" },
    upload: { img: null }, relationship: { doc: null, q: "" },
    group: { open: true, sku: "SKU-1009", w: "550" },
    array: { rows: [{ title: "Fast setup", detail: "Horizon ships with sane defaults.", open: true }, { title: "Scales with you", detail: "Horizon grows from one team to many.", open: false }] },
    blocks: { rows: [["hero", "Hero"], ["faq", "FAQ"]], q: "" },
    richtext: { html: "<p><b>Bold</b>, <i>italic</i> and lists, with inline images from the media library.</p>" },
    json: { v: '{\n  "seedIndex": 9,\n  "tier": "draft"\n}' },
    keyValue: { rows: [["design", "8"], ["speed", "9"]] },
    bytes: { name: null, size: 0, url: null },
    variant: { open: true, kind: "email", address: "hello@vexcms.dev", phoneNumber: "" },
    commitTs: {},
  });
  const ferr = (id, msg) => `<p class="aerr" id="${id}-e">${msg || ""}</p>`;
  const fdesc = (id, d) => `<p class="adesc" id="${id}-d">${d}</p>`;
  const lab = (id, text, req) => `<label class="alab" for="${id}">${text}${req ? '<span class="req" aria-hidden="true">*</span>' : ""}</label>`;
  const rowBtns = (n, len, kind) => `<span class="acts">${[["dup", "Duplicate", IC.copy], ["up", "Move up", IC.up], ["down", "Move down", IC.down], ["del", "Remove", IC.trash]].map(([a, l, ic]) => `<button type="button" class="abtn ic gh" data-a="${kind}-${a}" data-n="${n}" aria-label="${l} row ${n + 1}"${(a === "up" && n === 0) || (a === "down" && n === len - 1) ? " disabled" : ""}>${ic}</button>`).join("")}</span>`;
  function dateLabel(s) { return `${MONTHS[s.mo].slice(0, 3)} ${s.d}, ${s.y}, ${s.h}:${s.m} ${s.ap}`; }
  const FXR = {
    text: (s, u) => `<div class="afld">${lab(u, "Name", true)}${fdesc(u, "Product name.")}<input class="ain" id="${u}" data-f="v" value="${esc(s.v)}" required aria-required="true" aria-describedby="${u}-d ${u}-e" autocomplete="off">${ferr(u)}</div>`,
    textarea: (s, u) => `<div class="afld">${lab(u, "Description")}<textarea class="ain area" id="${u}" data-f="v" rows="3" aria-describedby="${u}-c ${u}-e">${esc(s.v)}</textarea><div class="acount" id="${u}-c" data-count>${s.v.length}/500</div>${ferr(u)}</div>`,
    number: (s, u) => `<div class="afld">${lab(u, "Price")}${fdesc(u, "Monthly price in USD.")}<input class="ain" id="${u}" type="number" min="1" max="999" data-f="v" value="${esc(s.v)}" aria-describedby="${u}-d ${u}-e">${ferr(u)}</div>`,
    checkbox: (s, u) => `<label class="acheck" for="${u}"><input type="checkbox" id="${u}" data-f="on"${s.on ? " checked" : ""} aria-describedby="${u}-d"><span class="alab">Archived</span><span class="adesc" id="${u}-d">Hidden from the Catalog and Pricing views.</span></label>`,
    select: (s, u) => `<div class="fx-states"><span class="astate">Default · dropdown</span><div class="afld"><span class="alab" id="${u}-l">Status<span class="req" aria-hidden="true">*</span></span><button type="button" class="ain asel" data-pop="select" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="${u}-l ${u}-v"><span id="${u}-v">${{ draft: "Draft", active: "Active", archived: "Archived" }[s.v]}</span><span class="end">${IC.chevUD}</span></button></div>
      <span class="astate">admin: { display: "radio" }</span><fieldset class="afld aset"><legend class="alab">Status<span class="req" aria-hidden="true">*</span></legend><div class="aradio">${[["draft", "Draft"], ["active", "Active"], ["archived", "Archived"]].map(([v, l]) => `<label><input type="radio" name="${u}-r" value="${v}" data-f="radio"${s.radio === v ? " checked" : ""}> ${l}</label>`).join("")}</div></fieldset></div>`,
    date: (s, u) => `<div class="afld"><span class="alab" id="${u}-l">Launched On</span><button type="button" class="ain asel" data-pop="date" aria-haspopup="dialog" aria-expanded="false" aria-labelledby="${u}-l ${u}-v">${IC.cal}<span id="${u}-v">${dateLabel(s)}</span></button><p class="fx-note">Time picker on by default: hour and minute, 12-hour.</p></div>`,
    url: (s, u) => `<div class="afld">${lab(u, "Website")}<div class="arow"><input class="ain" id="${u}" type="url" data-f="v" value="${esc(s.v)}" aria-describedby="${u}-e" autocomplete="off"><a class="abtn ic" style="height:30px;width:30px" href="${esc(s.v)}" target="_blank" rel="noopener noreferrer" data-open aria-label="Open link in new tab">${IC.ext}</a></div>${ferr(u)}</div>`,
    email: (s, u) => `<div class="afld">${lab(u, "Support Email")}<input class="ain" id="${u}" type="email" data-f="v" value="${esc(s.v)}" aria-describedby="${u}-e" autocomplete="off">${ferr(u)}</div>`,
    color: (s, u) => `<div class="afld">${lab(u, "Brand Color")}<div class="arow"><button type="button" class="aswatch" data-pop="color" aria-haspopup="dialog" aria-expanded="false" aria-label="Open colour picker" style="background:${esc(s.v)}"></button><input class="ain mono" id="${u}" data-f="v" value="${esc(s.v)}" aria-describedby="${u}-e" autocomplete="off"></div>${ferr(u)}</div>`,
    upload: (s, u) => `<div class="afld" role="group" aria-labelledby="${u}-l"><span class="alab" id="${u}-l">Cover</span>${s.img
      ? `<div class="arow-item"><span class="athumb" style="background:linear-gradient(${FX_IMAGES.find((x) => x[0] === s.img)[1]})"></span><span>${s.img}</span><span class="atag">alt</span><em class="amiss">Missing</em><span class="acts"><button type="button" class="abtn ic gh" data-a="unimg" aria-label="Remove ${s.img}">${IC.x}</button></span></div>`
      : `<div class="adrop">${IC.upl}<span>Drop files here or click to browse</span><button type="button" class="abtn" data-pop="media" aria-haspopup="dialog" aria-expanded="false">Browse media library</button></div>`}</div>`,
    relationship: (s, u) => `<div class="afld" role="group" aria-labelledby="${u}-l"><span class="alab" id="${u}-l">Author</span>${s.doc
      ? `<div class="arow-item"><span class="grip" aria-hidden="true">⋮⋮</span><span>${s.doc}</span><span class="acts"><button type="button" class="abtn ic gh" data-a="undoc" aria-label="Remove ${s.doc}">${IC.x}</button></span></div>`
      : `<div class="adrop"><span>No author selected</span><span class="arow" style="justify-content:center"><button type="button" class="abtn" data-pop="docs" aria-haspopup="dialog" aria-expanded="false">${IC.search}Select Author</button><button type="button" class="abtn gh" aria-disabled="true" title="Creating documents is off in this demo">${IC.plus}Create Author</button></span></div>`}</div>`,
    group: (s, u) => `<div class="abox"><button type="button" class="abox-h abtnrow" data-a="gtoggle" aria-expanded="${s.open}" aria-controls="${u}-b">Specs <span class="n">2 fields</span><span class="acts">${s.open ? IC.chevUp : IC.down}</span></button><div class="abox-b" id="${u}-b"${s.open ? "" : " hidden"}><div class="afld">${lab(u + "-s", "SKU")}<input class="ain" id="${u}-s" data-f="sku" value="${esc(s.sku)}"></div><div class="afld">${lab(u + "-w", "Weight (g)")}<input class="ain" id="${u}-w" type="number" data-f="w" value="${esc(s.w)}"></div></div></div>`,
    array: (s, u) => `<div class="abox" role="group" aria-labelledby="${u}-l"><div class="abox-h"><span id="${u}-l">Highlights</span> <span class="n">${s.rows.length} Highlight${s.rows.length === 1 ? "" : "s"}</span><span class="acts"><button type="button" class="abtn gh" data-a="arr-collapse">Collapse all</button><button type="button" class="abtn gh" data-a="arr-expand">Expand all</button></span></div><div class="abox-b">${s.rows.map((r, n) => `<div class="abox arow-box"><div class="abox-h"><span class="grip" aria-hidden="true">⋮⋮</span><button type="button" class="abtnrow" data-a="arr-open" data-n="${n}" aria-expanded="${r.open}">[${n + 1}] - Highlight <span class="n">2 fields</span></button>${rowBtns(n, s.rows.length, "arr")}</div>${r.open ? `<div class="abox-b"><div class="afld">${lab(`${u}-t${n}`, "Title", true)}<input class="ain" id="${u}-t${n}" data-f="arr-title" data-n="${n}" value="${esc(r.title)}" required aria-required="true" aria-describedby="${u}-t${n}-e">${ferr(`${u}-t${n}`)}</div><div class="afld">${lab(`${u}-x${n}`, "Detail")}<input class="ain" id="${u}-x${n}" data-f="arr-detail" data-n="${n}" value="${esc(r.detail)}"></div></div>` : ""}</div>`).join("")}<button type="button" class="abtn" data-a="arr-add" style="justify-self:start">${IC.plus}Add Highlight</button></div></div>`,
    blocks: (s, u) => `<div class="abox" role="group" aria-labelledby="${u}-l"><div class="abox-h"><span id="${u}-l">Content</span> <span class="n">${s.rows.length} Block${s.rows.length === 1 ? "" : "s"}</span></div><div class="abox-b">${s.rows.map(([t, n0], n) => `<div class="arow-item"><span class="grip" aria-hidden="true">⋮⋮</span><span class="anum">${n + 1}</span><span class="atag">${t}</span><span>${n0}</span>${rowBtns(n, s.rows.length, "blk")}</div>`).join("")}<button type="button" class="abtn" data-pop="blocks" aria-haspopup="dialog" aria-expanded="false" style="justify-self:start">${IC.plus}Add block</button></div></div>`,
    richtext: (s, u) => `<div class="afld"><span class="alab" id="${u}-l">Body</span><div class="abox"><div class="abox-h atool" role="toolbar" aria-label="Formatting">${[["bold", "Bold", "<b>B</b>"], ["italic", "Italic", "<i>I</i>"], ["underline", "Underline", "<u>U</u>"], ["strikeThrough", "Strikethrough", "<s>S</s>"], ["insertUnorderedList", "Bulleted list", "•"], ["insertOrderedList", "Numbered list", "1."]].map(([c, l, g]) => `<button type="button" class="abtn ic gh" data-cmd="${c}" aria-label="${l}">${g}</button>`).join("")}</div><div class="arte" contenteditable="true" role="textbox" aria-multiline="true" aria-labelledby="${u}-l" data-f="html">${s.html}</div></div></div>`,
    json: (s, u) => { const n = s.v.split("\n").length; return `<div class="afld">${lab(u, "Metadata")}${fdesc(u, "Arbitrary integration metadata blob.")}<div class="acode2"><div class="agut" aria-hidden="true" data-gut>${Array.from({ length: n }, (_, i) => i + 1).join("<br>")}</div><textarea id="${u}" data-f="v" spellcheck="false" rows="${Math.max(4, n)}" aria-describedby="${u}-d ${u}-e">${esc(s.v)}</textarea></div>${ferr(u)}</div>`; },
    keyValue: (s, u) => `<fieldset class="afld aset"><legend class="alab">Scores</legend><div class="akv akv-h" aria-hidden="true"><span>Key</span><span>Value<span class="req">*</span></span><span></span></div>${s.rows.map(([k, v], n) => `<div class="akv"><input class="ain" aria-label="Key ${n + 1}" data-f="kv-k" data-n="${n}" value="${esc(k)}"><span><input class="ain" type="number" aria-label="Value ${n + 1}" data-f="kv-v" data-n="${n}" value="${esc(v)}" required aria-required="true" aria-describedby="${u}-${n}-e">${ferr(`${u}-${n}`)}</span><button type="button" class="abtn ic gh" data-a="kv-del" data-n="${n}" aria-label="Remove row ${n + 1}">${IC.trash}</button></div>`).join("")}<button type="button" class="abtn" data-a="kv-add" style="justify-self:start">${IC.plus}Add</button></fieldset>`,
    bytes: (s, u) => `<div class="afld" role="group" aria-labelledby="${u}-l"><span class="alab" id="${u}-l">Payload</span>${s.name
      ? `<div class="arow-item"><span>${esc(s.name)} · ${(s.size / 1024).toFixed(1)} KB</span><span class="acts"><a class="abtn ic gh" href="${s.url}" download="${esc(s.name)}" aria-label="Download ${esc(s.name)}">${IC.dl}</a><button type="button" class="abtn ic gh" data-a="bclear" aria-label="Clear the file">${IC.x}</button></span></div>`
      : `<label class="adrop" data-drop>${IC.upl}<span>Drop a file here, or click to browse</span><input type="file" class="sr-only" data-f="file"></label>`}${ferr(u)}</div>`,
    variant: (s, u) => `<div class="abox"><button type="button" class="abox-h abtnrow" data-a="vtoggle" aria-expanded="${s.open}" aria-controls="${u}-b">Notification channel<span class="acts">${s.open ? IC.chevUp : IC.down}</span></button><div class="abox-b" id="${u}-b"${s.open ? "" : " hidden"}><div class="afld">${lab(u + "-k", "Type", true)}<select class="ain" id="${u}-k" data-f="kind"><option value="email"${s.kind === "email" ? " selected" : ""}>Email</option><option value="sms"${s.kind === "sms" ? " selected" : ""}>SMS</option></select></div>${s.kind === "email"
      ? `<div class="afld">${lab(u + "-a", "address", true)}<input class="ain" id="${u}-a" data-f="address" value="${esc(s.address)}" required aria-required="true" aria-describedby="${u}-a-e">${ferr(u + "-a")}</div>`
      : `<div class="afld">${lab(u + "-p", "phoneNumber", true)}<input class="ain" id="${u}-p" data-f="phoneNumber" value="${esc(s.phoneNumber)}" required aria-required="true" aria-describedby="${u}-p-e">${ferr(u + "-p")}</div>`}</div></div><p class="fx-note"><code>admin: { display: "segmented" }</code> renders inline tabs instead.</p>`,
    commitTs: (s, u) => `<div class="afld"><span class="alab">publishedCommitTs</span><div class="ain mono" aria-readonly="true">—</div><p class="fx-note">Always read-only. The server stamps it on publish; there's nothing to fill in.</p></div>`,
  };
  const fxCode = (cfg) => cfg.split("\n").map((l) => `<span class="ln">${hl(l)}</span>`).join("");
  function fieldExplorer() {
    const k0 = "relationship", u = id("fx");
    return `<div class="fx" data-demo="fx" data-uid="${u}">
      <div><div class="fx-chips" role="group" aria-label="Field type">${Object.keys(FXC).map((k) => `<button type="button" aria-pressed="${k === k0}" data-k="${k}">${k}</button>`).join("")}</div>
        <p class="small" style="margin-top:16px">Plus <code>tabs</code>, <code>collapsible</code>, <code>row</code> and <code>ui</code> layout fields, and <code>admin.condition</code> for fields that come and go.</p></div>
      <div class="fx-out">
        <div class="win"><div class="win-h"><span class="lab auth">You write</span><span>src/vexcms/collections/products.ts</span></div><pre class="code fx-code"><code data-fx-code>${fxCode(FXC[k0])}</code></pre></div>
        <div class="win fx-stage"><div class="win-h"><span class="lab">Admin</span><span class="fx-try">Try it. Nothing here is saved.</span><span class="end"><button type="button" class="btn sm" data-fx-reset>Reset</button></span></div>
          <div class="prev adm" data-fx-prev>${FXR[k0](FX0()[k0], `${u}-${k0}`)}</div><div class="fx-layer" data-fx-layer></div></div>
      </div></div>`;
  }

  /* ------------------------------------------------------------ content */
  // Home "Your config" rows. Access is left to the FAQ and /features so it appears once.
  const VEX_ROWS = [
    ["The Local API", "<code>find</code>, <code>get</code>, <code>create</code>, <code>update</code> and <code>remove</code>, created once in <code>src/vexcms/api.ts</code> and called inside your own Convex functions.", 'import { find } from "~/vexcms/api"\nawait find({ ctx, collection: "posts" })', "Local API docs →"],
    ["Pages from typed blocks", "A <code>blocks</code> field is a discriminated union: one config and one renderer per block.", "PageBlock = Hero | LiveDemo | FAQ | CTA"],
    ["An admin you can hand over", "A route in your own app, behind your own auth.", "app/(vexcms)/admin/[[...path]]/page.tsx"],
    ["Drafts & live preview", "Publish promotes a draft. Autosave never touches what is live.", null],
  ];
  // Under the hood. Live queries, transactions and scaling are left to the FAQ answers
  // the owner approved, so each point appears once on the page.
  const CONVEX_ROWS = [
    ["Scheduling & crons", "Publish at a time, expire a banner, reindex overnight.", null],
    ["File storage", "The media library is Convex storage behind an <code>upload</code> field.", null],
    ["Full-text & vector search", "Over your content, from the backend that stores it.", null],
    ["Components", "Workflows, work pools and agents as drop-in building blocks, on the same backend.", null],
    ["Security & compliance", "Convex's security and compliance cover your content too.", null],
  ];
  const LEDGER_FEAT = [
    ["Content model", "", [
      ["Schema & type generation", "<code>vex generate</code> and <code>vex dev</code> write <code>convex/vex.schema.ts</code>, your collection types and Zod validators from <code>defineCollection</code>.", null],
      ["Globals", "<code>defineGlobal</code> singletons for site settings, headers, and footers. They use the same fields, forms, and access rules as a collection.", "defineGlobal({ slug: \"siteSettings\", … })"],
      ["Lifecycle hooks", "<code>beforeChange</code> and <code>afterChange</code>, plus an async <code>validate()</code> typed to your data model.", null],
    ]],
    ["Admin", "", [
      ["Media library", "A searchable, paginated picker over Convex file storage, anywhere a document takes an image.", null],
      ["Themes in Convex", "32 shadcn tokens per mode, stored as OKLCH and applied on first paint. Every open tab follows.", null],
      ["Versioning & drafts", "Reads return the published document; prior versions restore from the edit view.", null],
    ]],
    ["Delivery", "", [
      ["SEO & prerendering", "<code>vexMetadata</code>, <code>vexStaticParams</code>, <code>createVexSitemap</code> and <code>createVexRobots</code> for the public side.", null],
      ["Purge on save", "A revalidate route drops the cached page when an editor hits save.", null],
      ["A test kit", "<code>@vexcms/react/testing</code> exports the suites we run against every field input.", "import { runFieldInputContractSuite } from \"@vexcms/react/testing\""],
    ]],
  ];
  const FAQ_HOME = [
    ["What is VexCMS?", "A headless content management system that runs inside your Convex backend. You define collections in TypeScript and write your own functions; Vex generates the schema and types and gives you and your team a real-time data management solution."],
    ["How is this different from other headless CMS platforms?", "If you're building on Convex, every other option requires a separate backend to hold your content, forcing that content to give up Convex's real-time and scaling benefits. Vex keeps your content with your application data. Convex is the backend and your schema is code. Every read is a live subscription, not a request."],
    ["Does it generate my queries?", "No. You write your own Convex functions and call the Local API inside them. The only time Vex shapes a result is access control: when it's enabled, a call returns only what the calling user is permitted to see."],
    ["I already use Payload. Why would I switch?", "For Convex: a backend platform that scales with your users, with live queries and transactions and no server or cache to run. The familiar config is the footnote. Collections, globals, blocks and access rules carry over; see <a href=\"#\">the comparison</a> for more."],
    ["Is it production ready?", "Not yet, but close. Lifecycle hooks with server-side validation, live preview, versioning and drafts, the richtext, json, email and textarea fields, the edit- and list-view overhauls and the responsive pass have all landed. <a href=\"#\">Roadmap</a>"],
    ["Which frameworks does it support?", "The data layer works with any Convex client. The admin panel is Next.js today, through <code>@vexcms/next</code> and <code>@vexcms/react</code>. A TanStack Start adapter is on the roadmap. Vote for it in <a href=\"#\">the feature discussion</a> to move it up the list."],
    ["Who builds VexCMS?", "Vex is built and maintained by one developer, @ianyimi, in their free time. New issues are triaged within a week. Sponsorship buys more of that time, going to bug fixes first and then the roadmap."],
  ];
  const PLANNED = [
    ["1", "<code>vex init</code>", "One command adds Vex to an existing Next.js + Convex app. It never changes your existing Convex tables.", null],
    ["2", "Plugin launch", "The extension points 0.1.0 ships become a supported plugin API, with a marketplace and a free agent plugin.", null],
    ["3", "Form builder, SEO fields & localization", "Visitor forms with generated validation; meta, Open Graph, canonical and redirects; per-field locales.", null],
    ["4", "Brownfield adoption", "Add Vex to an existing Convex app table by table, without migrating the data it holds.", "Adoption guide"],
    ["5", "Scheduled publishing", "Publish and unpublish at a set time, on Convex's scheduler.", "Roadmap vote #97"],
    ["5", "TanStack Start adapter", "The admin panel and the caching helpers on a second framework.", null],
    ["5", "Outbound webhooks", "Notify other services when content changes.", null],
    ["5", "API keys & team management", "Invite people, assign roles, and issue scoped keys for reading content from outside.", null],
  ];
  const SHIPPED = [
    ["20 field types", "text to commitTs, blocks and richtext included"], ["Schema & type codegen", "No hand-written schema.ts to drift"],
    ["Real-time admin panel", "Live totals and bulk operations"], ["Globals", "Singletons for settings, headers, footers"],
    ["Media library", "Searchable, paginated picker"], ["Document & field-level RBAC", "Compiles to withIndex ranges"],
    ["Custom theme system", "32 tokens per mode, live in every tab"], ["Better Auth integration", "Email, password, OAuth; orgs and API keys"],
    ["SEO, prerendering & revalidation", "Purges the cached page on save"], ["CLI & scaffolder", "<code>vex dev</code>, <code>vex generate</code>, <code>create-vexcms</code>"],
    ["Data-table integrity & config honesty", "Every admin.view key has a consumer"], ["Public API honesty pass", "Nothing exported lies about what it does"],
    ["Lifecycle hooks & validation", "Enforced through the Local API too"], ["Live preview", "Unsaved changes stream onto your real page"],
    ["Versioning & drafts", "Autosave never touches what is live"], ["Richtext field", "Plate.js editor and renderer"],
    ["Field input consistency pass", "Empty, loading, error, read-only"], ["Edit-view overhaul", "Unsaved-changes guard, duplicate"],
    ["List-view overhaul", "Search, sort, columns, saved views"], ["Responsive & mobile pass", "Seven widths, 375 to 1536"],
    ["JSON, email & textarea fields", "CodeMirror-backed json()"], ["Conditional, tabs & layout fields", "Same rules on client and server"],
    ["Input masks & extension points", "Project-wide mask defaults"], ["Block clipboard", "Copy blocks across documents"],
    ["Stale-write guard", "A conflicting save is rejected and the field named"],
  ];

  /* ------------------------------------------------------------ section builders */
  const heroCompact = (eyebrow, h, sub, btns, extra = "") => `<section class="hero-c"><div class="w"><div class="inner">
      <p class="eyebrow" style="margin:0">${eyebrow}</p><h1 class="display">${h}</h1><p class="lead">${sub}</p>
      ${btns ? `<div class="btns">${btns}</div>` : ""}${extra}</div></div></section>`;
  const CHEV_S = `<svg class="chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>`;
  const acc = (summary, body, cls = "", mobOpen = false) => `<details class="acc ${cls}" open${mobOpen ? " data-mob-open" : ""}><summary>${summary}${CHEV_S}</summary><div class="acc-body">${body}</div></details>`;
  const ledger = (groups, cls) => {
    const rowsHtml = (rows) => `<ul>${rows.map(([t, d, c, l]) => `<li><span class="h3">${t}</span><p>${d}</p>${c ? `<code class="proof">${c.split("\n").map(hl).join("\n")}</code>` : ""}${l ? `<a class="more" href="#">${l}</a>` : ""}</li>`).join("")}</ul>`;
    const head = (h, tag) => `<h3 class="colh"><span>${h}</span><span>${tag}</span></h3>`;
    // multi-group ledgers become one accordion per group on phones
    return `<div class="ledger ${cls}">${groups.map(([h, tag, rows], i) => groups.length > 1 ? acc(head(h, tag), rowsHtml(rows), "grp-acc", i === 0) : `<div>${head(h, tag)}${rowsHtml(rows)}</div>`).join("")}</div>`;
  };
  const faq = (items, h, link, one) => `<div class="faq${one ? " one" : ""}"><div class="sechead" style="align-content:start"><p class="eyebrow" style="margin:0">FAQ</p><h2 class="h2">${h}</h2>${link ? `<a class="more" href="#">${link}</a>` : ""}</div>
      <div class="qas">${items.map(([q, a]) => `<details class="acc qa"><summary><h3 class="q">${q}</h3>${CHEV_S}</summary><div class="acc-body"><div class="a">${a}</div></div></details>`).join("")}</div></div>`;
  // CTA (home, features, roadmap): install row shares one persisted package-manager
  // selection with the hero; the terminal's first command follows it too.
  const TERM = () => `<div class="term"><div class="win-h"><span>~/my-app</span><span class="end">empty folder → your domain</span></div><ol>
      <li><span><span class="cmd" data-pm-cmd>pnpm create vexcms@alpha</span><br><span class="out">a Next.js app with Convex, Better Auth and the admin panel, wired</span></span></li>
      <li><span><span class="cmd">vex dev</span><br><span class="out">watching your collections · schema, types and validators as you type</span></span></li>
      <li><span><span class="note"># open /admin → Pages and build yours from typed blocks</span></span></li>
      <li><span><span class="cmd">npx convex deploy</span><br><span class="out">your schema and functions are live on Convex</span></span></li>
      <li><span><span class="cmd">npx vercel --prod</span><br><span class="out">your site is live on your domain, with the admin panel at /admin</span><br><span class="note"># any Next.js host works; give it your CONVEX_DEPLOY_KEY</span></span></li></ol></div>`;
  const CTA_LEAD = 'One command gives you a Next.js app, a Convex deployment, auth, the admin panel, and a marketing site like this one. Seeded, editable, and yours. Or explore <a class="lk" href="#">/admin</a> running this site. <a class="lk" href="#">Why Convex →</a>';
  const cta = () => `<section class="sec band"><div class="w"><div class="cta">
      <div class="sechead"><h2 class="h2">Scaffold it and see.</h2><p class="lead">${CTA_LEAD}</p>${install()}
        <div class="btns"><a class="btn primary" href="#">Explore the admin</a><a class="btn" href="#">${I.gh}View on GitHub</a></div></div>
      ${TERM()}</div></div></section>`;
  const ctaSimple = (h, sub, btns) => `<section class="sec band"><div class="w" style="display:grid;gap:22px;justify-items:start;max-width:1200px"><h2 class="h2" style="max-width:780px">${h}</h2><p class="lead" style="max-width:620px">${sub}</p><div class="btns">${btns}</div></div></section>`;
  const page = (active, main) => `<div class="vx"><div class="vxp"><div class="rails"></div>${header(active)}<main>${main}</main>${footer()}</div></div>`;

  // Hero: copy column left, shader stage right, recorded demo below. The shader is
  // masked away from the copy and the demo frame.
  const heroFull = (tag = "h1") => `<section class="hero"><div class="bg" aria-hidden="true"><canvas data-field="reactive"></canvas></div><div class="w">
      <div class="copy"><a class="pill" href="#"><span class="dot"></span>Public alpha — now on npm<span class="arr">→</span></a>
        <${tag} class="display">The content backend for everything Convex.</${tag}>
        <p class="lead">Define your collections in TypeScript. Vex generates the Convex schema and collection types. The Local API in the core package keeps every read and write fully typed. You and your clients get a real-time admin panel. No API layer. No separate backend.</p>
        <div class="btns"><a class="btn primary" href="#">Get started</a><a class="btn" href="#">${I.gh}View on GitHub</a></div>${install()}</div>
      <div class="hero-media">${pipeline()}</div>
      ${tag === "h1" ? `<div class="facts" style="margin-top:40px"><div><b>20</b><span>field types</span></div><div><b>8</b><span>npm packages</span></div><div><b>0</b><span>API layers to run</span></div><div><b>Apache-2.0</b><span>core licence</span></div></div>` : ""}
    </div></section>`;

  function home() {
    return page("home", `
      ${heroFull()}
      <section class="sec"><div class="w">
        <div class="sechead"><p class="eyebrow" style="margin:0">Your config</p><h2 class="h2">One config. Your entire backend.</h2>
          <p class="lead"><code>vex.config.ts</code> is the only place you write your content model. Vex maintains the Convex tables, Zod validators, admin forms, and TypeScript types from your config.</p></div>
        ${ledger([["What you call from your app", "@vexcms/core", VEX_ROWS]], "flat")}</div></section>
      <section class="sec band"><div class="w"><div class="split">
        <div><p class="eyebrow">Under the hood</p><h2 class="h2">What your project gets from Convex</h2>
          <p class="lead" style="margin-top:18px">Vex is built for Convex and nothing else. Everything below comes from Convex, and your project gets it by default. See <a href="#">convex.dev</a> for more.</p>
          <p style="margin:20px 0 0"><a class="more" href="#">See everything Vex adds →</a></p></div>
        <div>${ledger([["Convex, by default", "convex.dev", CONVEX_ROWS]], "flat one")}</div></div></div></section>
      <section class="sec"><div class="w">${faq(FAQ_HOME, "Questions we keep getting.", "Open a discussion →")}</div></section>
      ${cta()}`);
  }

  function features() {
    return page("features", `
      ${heroCompact("Features", "Everything you get from one config.", "The Convex tables, the collection types, the Zod validators, the admin forms, the access rules, and the Local API that enforces them. Written once, in TypeScript.", `<a class="btn primary" href="#">Get started</a><a class="btn" href="#">Read the docs</a>`)}
      <section class="sec"><div class="w"><div class="sechead"><p class="eyebrow" style="margin:0">Field types</p><h2 class="h2">Twenty field types, one helper each.</h2><p class="lead">Pick a type to see the config you write and the admin field it renders.</p></div>${fieldExplorer()}</div></section>
      <section class="sec band"><div class="w"><div class="split">
        <div><p class="eyebrow">Build tools for your clients</p><h2 class="h2">A panel you can hand to a client.</h2><p class="lead" style="margin-top:18px">The admin panel is a route in your own Next.js app, behind your own auth, on your own domain. Add a field and the form updates with no UI work.</p>
          <ul class="bullets"><li><b>Live lists</b><span>Every list view is a Convex subscription; rows and totals update while you watch.</span></li><li><b>Roles</b><span>Decide what each person can see and change, down to the field.</span></li><li><b>Themes</b><span>Themes live in the database, so you rebrand the panel from the admin.</span></li><li><b>One route</b><span class="mono" style="font-size:12px">app/(vexcms)/admin/[[...path]]/page.tsx</span></li></ul></div>
        <div>${liveTable()}</div></div></div></section>
      <section class="sec"><div class="w"><div class="sechead"><p class="eyebrow" style="margin:0">Everything else</p><h2 class="h2">What&rsquo;s included today</h2><p class="lead">Everything below is shipped in the published packages and running in this site's admin panel. Anything still in progress lives on the roadmap.</p></div>${ledger(LEDGER_FEAT, "c3")}</div></section>
      <section class="sec"><div class="w"><div class="sechead"><p class="eyebrow" style="margin:0">Codegen</p><h2 class="h2">A collection and the schema it generates</h2><p class="lead">A testimonials collection any marketing site would have, and the Convex table <code>vex dev</code> writes from it.</p></div>
        <div class="cs"><div class="win"><div class="win-h"><span class="lab auth">You write</span><span>src/vexcms/collections/testimonials.ts</span></div>${codeBlock([
          "export const testimonials = defineCollection({", '  slug: "testimonials",', '  admin: { useAsTitle: "author", icon: "Quote" },', "  fields: {",
          '    quote: text({ label: "Quote", required: true }),', '    author: text({ label: "Author", required: true }),', '    company: text({ label: "Company", index: "by_company" }),',
          '    avatar: upload({ to: "images", label: "Avatar" }),', '    featured: checkbox({ label: "Featured" }),', "  },", "})"])}</div>
        <div class="win"><div class="win-h"><span class="lab">Vex generates</span><span>convex/vex.schema.ts</span></div>${codeBlock([
          "// AUTO-GENERATED BY VEX CMS — DO NOT EDIT", "export const testimonials = defineTable({", "  quote: v.string(),", "  author: v.string(),",
          "  company: v.optional(v.string()),", '  avatar: v.optional(v.array(v.id("images"))),', "  featured: v.optional(v.boolean()),", '}).index("by_company", ["company"])'])}</div></div></div></section>
      <section class="sec"><div class="w"><div class="split rev">
        <div><p class="eyebrow">Access control</p><h2 class="h2">Every call returns only what the caller may see.</h2><p class="lead" style="margin-top:18px">Access rules live in your config. The Local API enforces them on every <code>find</code>, <code>get</code>, <code>create</code>, <code>update</code> and <code>remove</code>, so a caller only ever gets what they are allowed to see. Where a rule names an index range, the narrowing happens inside Convex too.</p>
          <ul class="bullets"><li><b>Granular</b><span>Per collection, operation, document and field.</span></li><li><b>Deny by default</b><span><code>"*": false</code> until a rule grants access.</span></li><li><b>Anonymous role</b><span><code>anonRole</code> lets public pages read without a session.</span></li><li><b>Read-only admin</b><span><code>adminPanel: { access: true }</code> lets a visitor browse the admin read-only, which is how this site's Admin button works.</span></li></ul></div>
        <div class="win"><div class="win-h"><span class="lab auth">You write</span><span>src/vexcms/access.ts</span></div>${codeBlock([
          "export const access = defineAccess({", '  roles: ["admin", "editor", "guest"] as const,', '  anonRole: "guest",', "  resources: [posts],", '  userCollectionSlug: "users",', '  userRolesField: "roles",', "  permissions: {", '    admin: { "*": true },', "    guest: {", '      "*": false,', "      posts: {", "        read: {", "          withIndex: {", '            name: "by_status",', '            range: (q) => q.eq("status", "published"),', "          },", "        },", "      },", "      adminPanel: { access: true },", "    },", "  },", "})"])}</div></div></div></section>
      <section class="sec"><div class="w"><div class="sechead"><p class="eyebrow" style="margin:0">Coming from Payload</p><h2 class="h2">A Payload-level DX</h2><p class="lead">Your content modelling carries over. What changes is the layer underneath.</p></div>
        <div class="cmp"><div class="row hdrow"><span>Payload</span><span>Vex</span></div>
          ${[["CollectionConfig · GlobalConfig", "defineCollection · defineGlobal", "Same shapes, typed field helpers."],
             ["Blocks field", "blocks", "A typed discriminated union; one renderer per block."],
             ["Access functions", "Access rules", "Enforced by the Local API on every call."],
             ["Upload collections", "upload field", "Over Convex file storage, with a searchable picker."],
             ["Auth collection", "Better Auth", "Email, password, OAuth; orgs and API keys as plugins."],
             ["Database adapter", "None", "Convex is the backend, the adapter and the cache."],
             ["Local API · payload.find()", "Local API · find · get · create · update · remove", "Created once in <code>src/vexcms/api.ts</code> with <code>vexServerApi()</code>, called inside your own Convex functions."],
             ["beforeChange · afterChange", "Same hook names", "Plus an async <code>validate()</code> with a typed ctx."]]
            .map(([f, t, n]) => acc(`<span class="from">${f}</span>`, `<span class="to"><b>${t}</b> <span>— ${n}</span></span>`, "row")).join("")}</div></div></section>
      ${cta()}`);
  }

  function roadmap() {
    return page("roadmap", `
      ${heroCompact("Roadmap", "What's shipped, and what's coming", "Vex is in public alpha, built in the open. This page is edited in the admin panel.", null, `<span class="chip" style="justify-self:start"><span class="live-dot"></span>Live · edited in the admin panel 3 days ago</span>`)}
      <section class="sec band" style="padding-top:40px;padding-bottom:40px"><div class="w"><div class="statband">
        <div><b>20</b><span class="l">field types</span><span class="small">From text and select to blocks, relationships and richtext</span></div>
        <div><b>8</b><span class="l">packages</span><span class="small mono" style="font-size:12px">core · react · next · cli · better-auth · file-storage-convex · richtext-plate · create-vexcms</span></div>
        <div><b>0.1.0-alpha</b><span class="l">on npm today</span><span class="small">0.1.0 tags when the launch checklist is done</span></div></div></div></section>
      <section class="sec"><div class="w"><div class="sechead"><h2 class="h2">Roadmap</h2><p class="lead">Shipped means it&rsquo;s in the published packages and running on this site. Phases 1–3 ship in order after 0.1.0. Phase 4 is brownfield adoption. Your votes order everything after that, and anything past phase 4 is an intention, not a promise.</p></div>
        <div class="rm-tools"><div class="seg" role="group" aria-label="Filter roadmap" data-rmf><button type="button" aria-pressed="true" data-f="all">All<span class="c">33</span></button><button type="button" aria-pressed="false" data-f="planned">Planned<span class="c">8</span></button><button type="button" aria-pressed="false" data-f="shipped">Shipped<span class="c">25</span></button></div><span class="small mono">Your votes order phase 5 onward</span></div>
        <div class="rm" data-f="all">
          <div class="rm-planned">${acc(`<h3 class="rmh">Next, in order</h3>`, `
            <ol class="tl">${PLANNED.filter(([p]) => +p <= 3).map(([p, t, d, l], i) => `<li data-p="${p}" class="${i === 0 ? "next" : ""}"><span class="ph">After 0.1.0 · ${["", "first", "second", "third"][+p]}</span><div class="h3">${t}</div><p>${d}</p>${l ? `<a href="#">${l} →</a>` : ""}</li>`).join("")}</ol>`, "grp-acc", true)}
            ${acc(`<h3 class="rmh">Later, in no particular order</h3>`, `<ul class="later">${PLANNED.filter(([p]) => +p > 3).map(([p, t, d]) => `<li><b>${t}${p === "4" ? ' <span class="chip" style="vertical-align:1px">phase 4</span>' : ""}</b><span>${d}</span></li>`).join("")}</ul>
            <a class="more" href="https://github.com/VexCMS/vex/discussions/97" style="display:inline-block;margin-top:16px">Vote on what ships first, or suggest something new, in GitHub Discussions →</a>`, "grp-acc")}</div>
          <div class="rm-shipped">${acc(`<h3 class="rmh">Shipped · 25</h3>`, `<ul class="shipped">${SHIPPED.map(([t, d]) => `<li><span><b>${t}</b><span>${d}</span></span></li>`).join("")}</ul>`, "grp-acc")}</div>
        </div></div></section>
      ${cta()}`);
  }

  /* ------------------------------------------------------------ founding
     Strings are the founding_checkout block's seeded fields (apps/www/convex/seed.ts),
     plus the signed-out copy from the round-4 brief. Legal answers are verbatim. */
  const FOUND_SUB = "Priority on your bug reports until Pro launches, extra weight on your roadmap votes for good, and Pro free for your own projects when it launches.";
  const PADDLE_NOTE = "One-time payment. Paddle, our merchant of record, runs the checkout and emails your receipt.";
  const FOUND_FAQ = [
    ["What do I get?", "<p>Until Pro launches, priority on your own bug reports: open them on GitHub as usual and we triage and fix them before others. Feature requests aren't bugs and get no priority — instead, your votes on roadmap and feature-request discussions carry extra weight, for as long as we hold those votes.</p><p>Both work through the GitHub username you can enter before paying. When Pro launches, bug-report priority ends, your extra vote weight stays, and you get Pro free for your own projects.</p><p>Founding member — $795, one time.</p><p>Prices go up as the project reaches milestones. Limited to the first 30 founding seats, expandable to 50 later.</p>"],
    ["Do I need an account?", "<p>Yes. Founding membership belongs to your vexcms.dev account. Sign in or create one, and you'll come back here.</p>"],
    ["What else comes with it?", "<p>Early access to Pro betas as they're built, and your name in the Founding members list in the VexCMS README if you opt in.</p><p>When Pro launches (planned for 2027), founding members get a free Pro licence for their own projects, as a thank-you on top of what you pay for. It doesn't cover client work under the Agency tier or an enterprise contract — those are priced and handled separately.</p>"],
    ["What are the terms?", "<ul><li>This is a one-time payment. You never pay for founding membership again.</li><li>Refund within 14 days of purchase, no questions asked.</li><li>Our order process is conducted by our online reseller Paddle.com. Paddle.com is the merchant of record for all our orders and provides all customer service inquiries. Paddle's buyer terms (and its own 14-day refund right) apply to your purchase.</li><li>This is not an investment. There's no profit share, no equity, no return beyond founding membership itself — you're backing a project you want to see built, the way you'd back a creator's work anywhere else.</li></ul><p>The full <a href=\"#\">terms</a> and <a href=\"#\">refund policy</a> apply.</p>"],
    ["Will my name be listed?", "<p>Only if you say yes. Tick the box above the button before paying and choose a display name — never your billing name — for the Founding members list in the VexCMS README. Change your mind any time: email <a href=\"#\">business@vexcms.dev</a> and the name comes off at the next README update. A refund removes it too.</p>"],
    ["Who do I contact?", "<p>Questions about founding membership: <a href=\"#\">business@vexcms.dev</a>.</p>"],
  ];
  const seatBar = (n) => `<div class="seats"><div class="bar" aria-hidden="true">${Array.from({ length: 30 }, (_, i) => `<i class="${i < n ? "t" : ""}"></i>`).join("")}</div><div class="meta"><span>${n} of 30 founding seats taken</span></div></div>`;
  const offerTop = (n = 13) => `<div class="top shader-still"><p class="eyebrow" style="margin:0">Founding member</p><div class="price"><b>$795</b><span>one time</span></div>${seatBar(n)}<p class="small" style="margin:0;color:var(--foreground);font-size:14px">${FOUND_SUB}</p></div>`;
  function buyForm({ prefill = "", button = "Back as a founding member — $795", note = PADDLE_NOTE, heading = "", body = "", disabled = false } = {}) {
    const gh = id("gh"), dn = id("dn"), ck = id("ck");
    return `<form class="form" onsubmit="return false">${heading ? `<h3 class="h3">${heading}</h3>` : ""}${body ? `<p class="hint" style="margin:0;font-size:13.5px">${body}</p>` : ""}
      <div><label for="${gh}">GitHub username (optional)</label><input type="text" id="${gh}" value="${prefill}" autocomplete="username" aria-describedby="${gh}-h"><p class="${prefill ? "prefill" : "hint"}" id="${gh}-h">${prefill ? "From your GitHub sign-in" : "So we can recognise your bug reports and count your roadmap votes as extra."}</p></div>
      <label class="check" for="${ck}"><input type="checkbox" id="${ck}" data-optin>List me as a founding member in the VexCMS README.</label>
      <div><label for="${dn}">Display name (not your billing name)</label><input type="text" id="${dn}" disabled data-dn></div>
      <button class="btn primary" type="submit"${disabled ? " disabled" : ""}>${button}</button>${note ? `<p class="hint" style="margin:0">${note}</p>` : ""}</form>`;
  }
  const msg = (inner) => `<div class="msg">${inner}</div>`;
  const STATES = {
    "Signed out": () => offerTop() + `<div class="form"><a class="btn primary" href="#">Sign in to buy</a><p class="hint" style="margin:0">Founding membership belongs to your vexcms.dev account. Sign in or create one, and you'll come back here.</p></div>`,
    "Signed in (GitHub)": () => offerTop() + buyForm({ prefill: "ianyimi" }),
    "Confirming": () => offerTop() + msg(`<p><span class="spin" aria-hidden="true"></span> Confirming purchase…</p>`),
    "Thank you": () => msg(`<h3>Thank you for backing Vex</h3><p class="small">Paddle has emailed your receipt. You can ask for a refund within 14 days, no questions asked.</p>`),
    "Post-purchase opt-in": () => buyForm({ prefill: "ianyimi", heading: "Your founding details", body: "Add your GitHub username so your bug reports get priority and your roadmap votes carry extra weight, and choose whether to be listed in the README. Both are optional; opt out of the listing any time by emailing business@vexcms.dev.", button: "Save", note: "" }),
    "Member active": () => msg(`<h3>You're a founding member. Thank you.</h3><p>Bug reports from @ianyimi get priority.</p><p class="small">You're on the list. Your name appears at the next README update.</p>`),
    "Sold out": () => offerTop(30) + msg(`<p>Every founding seat is taken. Thank you to everyone who backed the project.</p>`),
    "Checkout unavailable": () => offerTop() + msg(`<p>The founding checkout isn't open yet.</p>`),
    "Error": () => offerTop() + msg(`<p role="alert" style="color:var(--destructive)">The checkout couldn't open. Please try again, or email business@vexcms.dev.</p><a class="btn primary" href="#" style="justify-self:start">Back as a founding member — $795</a>`),
    "Over cap (refunded)": () => msg(`<p>The last founding seat sold just before your payment went through, so we've refunded it in full. Paddle emails you when the refund is processed.</p>`),
  };
  const offerCard = (state) => `<div class="offer">${STATES[state]()}</div>`;
  function foundingStates() {
    return `<div class="vx"><div class="vxp" style="padding:20px;background:var(--background)"><div class="state-grid">${Object.keys(STATES).map((k) => `<div class="state-card"><span class="lbl">${k}</span>${offerCard(k)}</div>`).join("")}</div></div></div>`;
  }

  function founding() {
    return page("founding", `
      ${heroCompact("Founding members", "Back the project.", "Vex is built and maintained by one developer. Founding membership is the way to back that work directly today.", null)}
      <section class="sec"><div class="w"><div class="fc">
        ${offerCard("Signed out")}
        ${faq(FOUND_FAQ, "Questions about founding membership", null, true)}
      </div></div></section>`);
  }

  function services() {
    return page("services", `
      ${heroCompact("Services", "Your app, built on Convex and Vex by the person who builds Vex.", "Internal tools or customer-facing products: I build the web application on Convex and Vex, then hand it over with an admin panel your team can run it from. The price depends on how complex the app is.", `<a class="btn primary" href="#">Email agency@vexcms.dev</a>`)}
      <section class="sec"><div class="w"><div class="sechead" style="margin-bottom:40px"><p class="eyebrow" style="margin:0">A fixed-price starting point</p><h2 class="h2">A marketing site at a fixed price</h2></div>
        <div class="pkg">
          <div style="display:grid;gap:14px;align-content:start"><p class="eyebrow" style="margin:0">Marketing site</p><div class="price"><b>$6,500</b><span>fixed</span></div><p class="small" style="margin:0">Fixed price, for about 30 hours of work. Work beyond that scope, such as extra pages, custom integrations or anything outside the template, is quoted at $150–175 an hour before it starts.</p><a class="btn primary" href="#" style="justify-self:start">Start a project</a></div>
          <div><h3 class="h3" style="margin-bottom:14px">What's in it</h3><ul><li>Schema design</li><li>Collections for pages, blocks and media</li><li>A themed Next.js frontend</li><li>Your content, seeded</li><li>Handed over to you</li></ul></div>
          <div><h3 class="h3" style="margin-bottom:8px">How do payment and sign-off work?</h3><div class="steps3"><div>50% when the agreement is signed, 50% on delivery.</div><div>After delivery you have 10 business days to sign off. If you haven't by then, the build counts as accepted.</div><div>Invoices come directly from VexCMS LLC through Stripe. Services aren't sold through Paddle and Paddle's terms don't apply to them; the agreement we sign governs the project.</div></div></div>
        </div>
        <h3 class="h3" style="margin:56px 0 4px">Everything else is quoted after a conversation</h3>
        <div class="also"><div>Internal tools<span>quoted</span></div><div>Migrations from Payload<span>quoted</span></div><div>Vex on an existing Convex app<span>quoted</span></div><div>Paid feature development<span>hourly</span></div></div>
      </div></section>
      <section class="sec"><div class="w">${faq([["Who owns the code?", "Code written specifically for your project is yours. General improvements to Vex that come out of the work land in the open-source core or a free plugin, so everyone gets them."]], "Questions about working together", null, true)}</div></section>
      ${ctaSimple("Start a project.", "Tell me what you're building and when you need it.", `<a class="btn primary" href="#">Email agency@vexcms.dev</a>`)}`);
  }

  /* concept crops */
  function conceptA() {
    return `<div class="vx"><div class="vxp"><div class="rails"></div>${header("home")}<main>${heroFull("h2")}</main></div></div>`;
  }
  function conceptB() {
    return `<div class="vx" data-theme="light"><div class="vxp cb">${header("home")}<main><section class="hero-b"><div class="w">
            <h2 class="bigt">One config.<br>Your entire backend.</h2>
      <div class="cols"><p class="margin">Fig. 1<br>Read left to right. Nothing on the right is written by hand.</p>
        <p class="lead" style="color:var(--foreground)">Vex is the content backend for everything Convex. You write a collection in <code>vex.config.ts</code>; Vex writes the schema, the collection types, the validators and the admin form.</p>
        <div style="display:grid;gap:14px;align-content:start"><div class="btns"><a class="btn primary" href="#">Get started</a><a class="btn" href="#">Read the manual</a></div>${install()}</div></div>
      <div class="plates">
        <div class="plate"><div><span class="num">§ 01</span><h4>Config</h4></div><pre>title: text({ required: true })\nslug: text({ index: "by_slug" })</pre></div>
        <div class="plate"><div><span class="num">§ 02</span><h4>Schema</h4></div><pre>title: v.string()\nslug: v.optional(v.string())</pre></div>
        <div class="plate"><div><span class="num">§ 03</span><h4>Admin</h4></div><div style="display:grid;gap:6px"><span class="fl">Title</span><div class="in-box">Shipping the alpha</div></div></div>
      </div></div></section></main></div></div>`;
  }
  function conceptC() {
    return `<div class="vx"><div class="vxp cc">${header("home")}<main><div class="stage">
      <div class="ed"><p class="eyebrow">You, in the admin</p>
        <div style="display:grid;gap:16px;margin-top:20px"><div><span class="fl" style="margin-bottom:6px">Hero heading</span><div class="in-box" style="height:auto;padding:10px;font-size:16px;border-color:var(--primary)">The content backend for everything Convex.|</div></div>
        <div><span class="fl" style="margin-bottom:6px">Subheading</span><div class="in-box" style="height:auto;padding:10px;white-space:normal;border-color:var(--chart-4)">Define your collections in TypeScript. Get a real-time admin panel.</div></div>
        <div class="row"><span class="btn primary sm">Publish</span><span class="small mono">rev 129</span></div></div>
</div>
      <div class="pv"><span class="chip" style="justify-self:start">vexcms.dev</span><h2 class="display" style="font-size:64px">The content backend for everything Convex.</h2><p class="lead">Define your collections in TypeScript. Get a real-time admin panel.</p><div class="btns"><a class="btn primary" href="#">Get started</a><a class="btn" href="#">Edit this heading →</a></div></div>
    </div></main></div></div>`;
  }

  /* ------------------------------------------------------------ mount */
  /* ------------------------------------------------------------ FIELD MANUAL + LIVE
     Concept B's editorial skin (light paper, numbered sections, heavy rules, huge
     type, margin notes, captioned figures) with Live Wire's working demos as its
     figures. Same tokens, same blocks, same copy rules. */
  const msec = (num, title, notes, body, cls = "") => `<section class="msec ${cls}"><div class="w"><div class="mgrid">
      <aside class="mmargin"><span class="mnum">§ ${num}</span><span class="mtitle">${title}</span>${notes.map((n) => `<p class="mnote">${n}</p>`).join("")}</aside>
      <div class="mbody">${body}</div></div></div></section>`;
  const fig = (n, caption, inner, live = true) => `<figure class="mfig">${inner}<figcaption class="figcap"><span><b>Fig. ${n}</b> ${caption}</span>${live ? `<span class="figlive"><span class="live-dot"></span>live</span>` : ""}</figcaption></figure>`;
  const spec = (prefix, rows) => `<ol class="mspec">${rows.map(([t, d, c, l], i) => `<li><span class="mspec-n">${prefix}.${i + 1}</span><div><span class="h3">${t}</span><p>${d}</p>${c ? `<code class="proof">${c.split("\n").map(hl).join("\n")}</code>` : ""}${l ? `<a class="more" href="#">${l}</a>` : ""}</div></li>`).join("")}</ol>`;
  const mpage = (active, main) => `<div class="vx"><div class="vxp fm"><div class="mpaper" aria-hidden="true"></div>${header(active)}<main>${main}</main>${footer()}</div></div>`;
  const mhero = (edition, heading, lead, extra) => `<section class="mhero"><div class="w">
      <div class="mrun"><span>Vex field manual</span><span>${edition}</span><span>vexcms.dev</span></div>
      <h1 class="bigt">${heading}</h1>
      <div class="mcols"><p class="mnote">${extra.note}</p><p class="lead">${lead}</p><div class="mact">${extra.actions}</div></div>
      ${extra.figure || ""}</div></section>`;
  const mcta = () => msec("∎", "Procedure", ["Five steps from an empty folder to your site on your own domain.", "Or explore <a class=\"lk\" href=\"#\">/admin</a> running this site."],
    `<h2 class="h2">Scaffold it and see.</h2><p class="lead" style="margin:16px 0 24px">${CTA_LEAD}</p>${install()}
     <div class="btns" style="margin:16px 0 32px"><a class="btn primary" href="#">Explore the admin</a><a class="btn" href="#">${I.gh}View on GitHub</a></div>
     ${fig("∎", "Empty folder → your own domain.", TERM(), false)}`, "mend");

  function fmHome() {
    return mpage("home", `
      ${mhero("Alpha edition · 0.1.0-alpha", "The content backend for everything Convex.",
        "Define your collections in TypeScript. Vex generates the Convex schema and collection types. The Local API in the core package keeps every read and write fully typed. You and your clients get a real-time admin panel. No API layer. No separate backend.",
        { note: "Read left to right. Nothing past the first plate is written by hand.",
          actions: `<div class="btns"><a class="btn primary" href="#">Get started</a><a class="btn" href="#">${I.gh}View on GitHub</a></div>${install()}`,
          figure: fig("1", "You write the config (§01). <code>vex dev</code> writes the schema (§02). Your editors get the form (§03).", pipeline()) })}
      <section class="mfacts"><div class="w"><dl>
        <div><dt>Field types</dt><dd>20</dd></div><div><dt>npm packages</dt><dd>8</dd></div><div><dt>API layers to run</dt><dd>0</dd></div><div><dt>Core licence</dt><dd>Apache-2.0</dd></div></dl></div></section>
      ${msec("01", "Your config", ["Fig. 1 shows this section running.", "Everything here ships in <code>@vexcms/core</code>."],
        `<h2 class="h2">One config. Your entire backend.</h2><p class="lead" style="margin-top:16px"><code>vex.config.ts</code> is the only place you write your content model. Vex maintains the Convex tables, Zod validators, admin forms, and TypeScript types from your config.</p>${spec("1", VEX_ROWS)}`)}
      ${msec("02", "Under the hood", ["Convex provides each of these.", "See convex.dev for each guarantee."],
        `<h2 class="h2">What your project gets from Convex</h2><p class="lead" style="margin-top:16px">Vex is built for Convex and nothing else. Everything below comes from Convex, and your project gets it by default. See <a href="#">convex.dev</a> for more.</p>${spec("2", CONVEX_ROWS)}<p style="margin:20px 0 0"><a class="more" href="#">See everything Vex adds →</a></p>`, "mband")}
      ${msec("03", "Questions", ["Seven questions we keep getting.", "Missing one? <a href=\"#\">Open a discussion →</a>"],
        `<div class="mfaq">${faq(FAQ_HOME, "Questions we keep getting.", null, true)}</div>`)}
      ${mcta()}`);
  }

  function fmFeatures() {
    const cmp = [["CollectionConfig · GlobalConfig", "defineCollection · defineGlobal", "Same shapes, typed field helpers."], ["Blocks field", "blocks", "A typed discriminated union; one renderer per block."], ["Access functions", "Access rules", "Enforced by the Local API on every call."], ["Upload collections", "upload field", "Over Convex file storage, with a searchable picker."], ["Auth collection", "Better Auth", "Email, password, OAuth; orgs and API keys as plugins."], ["Database adapter", "None", "Convex is the backend, the adapter and the cache."], ["Local API · payload.find()", "Local API · find · get · create · update · remove", "Created once in <code>src/vexcms/api.ts</code> with <code>vexServerApi()</code>, called inside your own Convex functions."], ["beforeChange · afterChange", "Same hook names", "Plus an async <code>validate()</code> with a typed ctx."]];
    return mpage("features", `
      ${mhero("Features · what ships today", "Everything you get from one config.",
        "The Convex tables, the collection types, the Zod validators, the admin forms, the access rules, and the Local API that enforces them. Written once, in TypeScript.",
        { note: "Each section is one part of the config. Each figure runs.", actions: `<div class="btns"><a class="btn primary" href="#">Get started</a><a class="btn" href="#">Read the docs</a></div>` })}
      ${msec("01", "Field types", ["Twenty types, plus layout fields.", "Pick a chip: config on top, admin input below."],
        `<h2 class="h2">Twenty field types, one helper each.</h2><p class="lead" style="margin-top:16px">Pick a type to see the config you write and the admin field it renders.</p>${fig("2", "Field explorer. Each input works. Nothing here is saved.", fieldExplorer(), false)}`)}
      ${msec("02", "Build tools for your clients", ["The panel is one route in your app.", "<code>app/(vexcms)/admin/[[...path]]/page.tsx</code>"],
        `<h2 class="h2">A panel you can hand to a client.</h2><p class="lead" style="margin-top:16px">The admin panel is a route in your own Next.js app, behind your own auth, on your own domain. Add a field and the form updates with no UI work.</p>
         ${fig("3", "The Pages list. One row's Updated At changes as you watch.", liveTable())}
         ${spec("2", [["Live lists", "Every list view is a Convex subscription; rows and totals update while you watch.", null], ["Roles", "Decide what each person can see and change, down to the field.", null], ["Themes", "Live in the database, so you rebrand the panel from the admin.", null]])}`, "mband")}
      ${msec("03", "What's included today", ["Shipped in the published packages.", "In progress? See the roadmap."],
        `<h2 class="h2">What's included today</h2>${LEDGER_FEAT.map(([g, , rows], i) => `<h3 class="msub">${g}</h3>${spec(`3.${i + 1}`, rows)}`).join("")}`)}
      ${msec("04", "Codegen", ["Left: written by hand.", "Right: written by <code>vex dev</code>."],
        `<h2 class="h2">A collection and the schema it generates</h2>${fig("4", "A testimonials collection and the Convex table generated from it.", `<div class="cs" style="margin-top:0"><div class="win"><div class="win-h"><span class="lab auth">You write</span><span>src/vexcms/collections/testimonials.ts</span></div>${codeBlock(["export const testimonials = defineCollection({", '  slug: "testimonials",', "  fields: {", '    quote: text({ label: "Quote", required: true }),', '    author: text({ label: "Author", required: true }),', '    company: text({ label: "Company", index: "by_company" }),', '    avatar: upload({ to: "images", label: "Avatar" }),', "  },", "})"])}</div><div class="win"><div class="win-h"><span class="lab">Vex generates</span><span>convex/vex.schema.ts</span></div>${codeBlock(["// AUTO-GENERATED BY VEX CMS — DO NOT EDIT", "export const testimonials = defineTable({", "  quote: v.string(),", "  author: v.string(),", "  company: v.optional(v.string()),", '  avatar: v.optional(v.array(v.id("images"))),', '}).index("by_company", ["company"])'])}</div></div>`, false)}`)}
      ${msec("05", "Access", ["Deny by default.", "<code>adminPanel.access</code> is how this site's admin is browsable read-only."],
        `<h2 class="h2">Every call returns only what the caller may see.</h2><p class="lead" style="margin-top:16px">Access rules live in your config. The Local API enforces them on every <code>find</code>, <code>get</code>, <code>create</code>, <code>update</code> and <code>remove</code>. Where a rule names an index range, the narrowing happens inside Convex too.</p>
         ${fig("5", "<code>src/vexcms/access.ts</code>", `<div class="win">${codeBlock(["export const access = defineAccess({", '  roles: ["admin", "editor", "guest"] as const,', '  anonRole: "guest",', "  resources: [posts],", '  userCollectionSlug: "users",', '  userRolesField: "roles",', "  permissions: {", '    admin: { "*": true },', "    guest: {", '      "*": false,', '      posts: { read: { withIndex: { name: "by_status", range: (q) => q.eq("status", "published") } } },', "      adminPanel: { access: true },", "    },", "  },", "})"])}</div>`, false)}`)}
      ${msec("06", "Coming from Payload", ["The config you know.", "What changes is the layer underneath."],
        `<h2 class="h2">How Payload concepts map to Vex</h2><div class="cmp"><div class="row hdrow"><span>In Payload</span><span>In Vex</span></div>${cmp.map(([f, t, n]) => acc(`<span class="from">${f}</span>`, `<span class="to"><b>${t}</b> <span>— ${n}</span></span>`, "row")).join("")}</div>`)}
      ${mcta()}`);
  }

  /* ------------------------------------------------------------ CONTROL ROOM
     Third skin: an operations manual laid out as a console wall. Procedures
     (PROC 01…) give the manual's order; channels (CH 01…) are panels; every
     demo is a "reel" of code that plays once when it comes into view, can be
     paused, and settles to the finished file. Same tokens, blocks and copy. */
  let curPm = "pnpm";
  const pmFill = (s) => s.replace(/\{\{pm\}\}/g, PMS[curPm] || PMS.pnpm);
  const reelLen = (s) => (s.code != null ? pmFill(s.code) : pmFill(s.html).replace(/<[^>]+>/g, "").replace(/&[a-z]+;/g, "x")).length;
  const reelLine = (s, cls = "") => `<span class="ln${s.cls ? " " + s.cls : ""}${cls}"${cls.includes("typing") ? ` style="--n:${Math.max(1, reelLen(s))}"` : ""}><span class="in">${s.code != null ? hl(pmFill(s.code)) || " " : pmFill(s.html) || " "}</span></span>`;
  const reelFinal = (R) => {
    const L = R.panes.map((p) => (p.init || []).map((c) => reelLine(typeof c === "string" ? { code: c } : c)));
    R.steps.forEach((s) => { if (s.p == null) return; const a = L[s.p], h = reelLine(s); if (s.x != null) a[s.x] = h; else if (s.at != null) a.splice(s.at, 0, h); else a.push(h); });
    return L;
  };
  const C = (code, o = {}) => ({ code, ...o }), H = (html, o = {}) => ({ html, ...o });
  const REELS = {
    localapi: {
      caption: "A Convex query that calls the Local API, then its live result. An editor saves, and the new result is pushed to the page.",
      panes: [{ ch: "CH 06", lab: "You write", file: "convex/posts.ts", h: 260 }, { ch: "CH 07", lab: "useQuery", file: "api.posts.published", end: "live", h: 150 }],
      steps: [
        C('import { find } from "~/vexcms/api"', { p: 0 }), C('import { query } from "./_generated/server"', { p: 0 }), C("", { p: 0 }),
        C("export const published = query({", { p: 0 }), C("  handler: async (ctx) => {", { p: 0 }),
        C("    return await find({", { p: 0, t: 1 }), C("      ctx,", { p: 0, t: 1 }), C('      collection: "posts",', { p: 0, t: 1 }),
        C("      withIndex: {", { p: 0, t: 1 }), C('        name: "by_status",', { p: 0, t: 1 }), C('        range: (q) => q.eq("status", "published"),', { p: 0, t: 1 }),
        C("      },", { p: 0 }), C("      limit: 3,", { p: 0, t: 1 }), C("    })", { p: 0 }), C("  },", { p: 0 }), C("})", { p: 0, w: 700 }),
        C("[", { p: 1 }), C('  { title: "Shipping the alpha", featured: true },', { p: 1 }), C('  { title: "Field types, explained", featured: false },', { p: 1 }),
        C('  { title: "Why Convex", featured: false },', { p: 1 }), C("]", { p: 1, w: 1600 }),
        C('  { title: "Twenty field types, explained", featured: false },', { p: 1, x: 2 }),
        C("// saved in the admin · pushed to every subscriber", { p: 1 }),
      ],
    },
    launch: {
      caption: "The launch sequence: scaffold, develop, build pages, deploy the backend, deploy the site.",
      panes: [{ ch: "CH 08", lab: "Terminal", file: "~/my-app", end: "empty folder → your domain", h: 330, wrap: 1 }],
      steps: [
        H('<span class="pr">$</span> <span class="cmd" data-pm-cmd>{{pm}}</span>', { p: 0, t: 1 }), H('<span class="out">✓ a Next.js app with Convex, Better Auth and the admin panel, wired</span>', { p: 0, led: 1, w: 500 }),
        H('<span class="pr">$</span> <span class="cmd">vex dev</span>', { p: 0, t: 1 }), H('<span class="out">[vex] Watching 8 files for changes...</span>', { p: 0, led: 2, w: 500 }),
        H('<span class="note"># open /admin → Pages and build yours from typed blocks</span>', { p: 0, t: 1, led: 3, w: 500 }),
        H('<span class="pr">$</span> <span class="cmd">npx convex deploy</span>', { p: 0, t: 1 }), H('<span class="out">✓ your schema and functions are live on Convex</span>', { p: 0, led: 4, w: 500 }),
        H('<span class="pr">$</span> <span class="cmd">npx vercel --prod</span>', { p: 0, t: 1 }), H('<span class="out">✓ your site is live on your domain, with the admin panel at /admin</span>', { p: 0, led: 5 }),
        H('<span class="note"># any Next.js host works; give it your CONVEX_DEPLOY_KEY</span>', { p: 0 }),
      ],
    },
    codegen: {
      loop: 1,
      caption: "Two fields are added to a testimonials collection. After each save, vex dev rewrites the Convex table: a new column, and an index for the indexed field.",
      panes: [
        { ch: "CH 04", lab: "You write", file: "src/vexcms/collections/testimonials.ts", h: 300, init: ["export const testimonials = defineCollection({", '  slug: "testimonials",', '  admin: { useAsTitle: "author" },', "  fields: {", '    quote: text({ label: "Quote", required: true }),', '    author: text({ label: "Author", required: true }),', "  },", "})"] },
        { ch: "CH 05", lab: "Vex generates", file: "convex/vex.schema.ts", h: 300, init: [...SCH_HEAD, "export const testimonials = defineTable({", "  quote: v.string(),", "  author: v.string(),", "})"] },
        { ch: "CH 06", lab: "vex dev", file: "terminal", h: 124, wide: 1, init: [H('<span class="out">[vex] Watching 8 files for changes...</span>')] },
      ],
      steps: [
        C('    company: text({ label: "Company", index: "by_company" }),', { p: 0, at: 6, t: 1, cls: "add" }),
        H('<span class="out">[vex] Generated vex.types.ts</span>', { p: 2, w: 120 }), H('<span class="out ok">[vex] Regenerated convex/vex.schema.ts</span>', { p: 2 }),
        C("  company: v.optional(v.string()),", { p: 1, at: 9, cls: "add" }), C('}).index("by_company", ["company"])', { p: 1, x: 10, w: 1400 }),
        C('    avatar: upload({ to: "images", label: "Avatar" }),', { p: 0, at: 7, t: 1, cls: "add" }),
        H('<span class="out">[vex] Generated vex.types.ts</span>', { p: 2, w: 120 }), H('<span class="out ok">[vex] Regenerated convex/vex.schema.ts</span>', { p: 2 }),
        C('  avatar: v.optional(v.array(v.id("images"))),', { p: 1, at: 10, cls: "add" }),
      ],
    },
    trace: {
      caption: "What the rules in access.ts do with four calls. An illustration of the outcomes, not real log output.",
      panes: [{ ch: "CH 08", lab: "Outcomes", file: "illustration", h: 150, wrap: 1 }],
      steps: [
        H('<span class="who">guest</span> <span class="op">find</span>    posts   <span class="ok">✓ only published, via by_status</span>', { p: 0, t: 1, w: 500 }),
        H('<span class="who">guest</span> <span class="op">update</span>  posts   <span class="no">✕ denied by "*": false</span>', { p: 0, t: 1, w: 500 }),
        H('<span class="who">guest</span> <span class="op">open</span>    /admin  <span class="ok">✓ browse only, via adminPanel</span>', { p: 0, t: 1, w: 500 }),
        H('<span class="who">admin</span> <span class="op">update</span>  posts   <span class="ok">✓ allowed by "*": true</span>', { p: 0, t: 1 }),
      ],
    },
  };
  function reel(name, opts = {}) {
    const R = REELS[name], L = reelFinal(R), cap = id("rc");
    const leds = opts.leds ? `<ol class="seq">${opts.leds.map((l, i) => `<li data-led="${i + 1}" class="on"><span class="led" aria-hidden="true"></span><span class="n">0${i + 1}</span>${l}</li>`).join("")}</ol>` : "";
    return `<figure class="reel${opts.cls ? " " + opts.cls : ""}" data-demo="reel" data-reel="${name}" aria-labelledby="${cap}">
      <figcaption id="${cap}" class="sr-only">${R.caption}</figcaption>
      <div class="reel-bar"><span class="led on" aria-hidden="true"></span><span class="rs" data-rstate>${opts.idle || "ready"}</span><span class="end"><button type="button" class="btn sm rtg" data-rtoggle aria-label="Replay">${I.replay} Replay</button></span></div>
      <div class="reel-body">${leds}<div class="reel-panes">${R.panes.map((p, i) => `<div class="win${p.wide ? " wide" : ""}"><div class="win-h"><span class="ch">${p.ch}</span><span class="lab${p.lab === "You write" ? " auth" : ""}">${p.lab}</span><span>${p.file}</span>${p.end ? `<span class="end">${p.end}</span>` : ""}</div><div class="reel-sc${p.wrap ? " wrap" : ""}" style="height:${p.h}px" tabindex="0" aria-label="${p.lab}: ${p.file}"><pre class="code"><code data-rp="${i}">${L[i].join("")}</code></pre></div></div>`).join("")}</div></div></figure>`;
  }
  const crLed = (on = true) => `<span class="led${on ? " on" : ""}" aria-hidden="true"></span>`;
  const proc = (n, label, body, cls = "") => `<section class="crs ${cls}"><div class="w"><div class="proc-h"><span class="pn">PROC ${n}</span><span class="pt">${label}</span><span class="rule" aria-hidden="true"></span></div>${body}</div></section>`;
  /* Lucide icons (ISC), drawn on the 24-unit grid at stroke 2. In the app use the
     lucide-react component named in each key. */
  const lu = (p) => `<svg class="lu" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const LU = {
    Braces: lu('<path d="M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5c0 1.1.9 2 2 2h1"/><path d="M16 21h1a2 2 0 0 0 2-2v-5c0-1.1.9-2 2-2a2 2 0 0 1-2-2V5a2 2 0 0 0-2-2h-1"/>'),
    Blocks: lu('<rect width="7" height="7" x="14" y="3" rx="1"/><path d="M10 21V8a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5a1 1 0 0 0-1-1H3"/>'),
    KeyRound: lu('<path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/>'),
    GitBranch: lu('<line x1="6" x2="6" y1="3" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>'),
    Activity: lu('<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>'),
    Users: lu('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'),
    Palette: lu('<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>'),
    Route: lu('<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>'),
    Layers: lu('<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>'),
    ShieldX: lu('<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m14.5 9.5-5 5"/><path d="m9.5 9.5 5 5"/>'),
    UserRound: lu('<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>'),
    Eye: lu('<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>'),
  };
  // Which icon each checklist point carries.
  const CK_IC = { "The Local API": "Braces", "Pages from typed blocks": "Blocks", "An admin you can hand over": "KeyRound", "Drafts & live preview": "GitBranch",
    "Live lists": "Activity", "Roles": "Users", "Themes": "Palette", "Your routes": "Route",
    "Granular": "Layers", "Deny by default": "ShieldX", "Anonymous role": "UserRound", "Read-only admin": "Eye" };
  const checklist = (rows) => `<ul class="ck">${rows.map(([t, d, c, l]) => `<li><span class="ic">${LU[CK_IC[t]] || LU.Braces}</span><div><b>${t}</b><span>${d}</span>${c ? `<code class="proof">${c.split("\n").map(hl).join("\n")}</code>` : ""}${l ? `<a class="more" href="#">${l}</a>` : ""}</div></li>`).join("")}</ul>`;
  const board = (rows, state = "on") => `<ul class="board">${rows.map(([t, d]) => `<li>${crLed()}<span class="bst">${state}</span><b>${t}</b><span class="d">${d}</span></li>`).join("")}</ul>`;
  const crPage = (active, rail, main) => `<div class="vx"><div class="vxp cr">${header(active)}${rail}<main>${main}</main>${footer().replace("The content backend for everything Convex.", "Mission control for your content.")}</div></div>`;
  const STATIC_RAIL = `<span class="ri"><b>20</b> field types</span><span class="ri"><b>8</b> npm packages</span><span class="ri"><b>0</b> API layers to run</span><span class="ri"><b>Apache-2.0</b> core licence</span>`;
  const crLaunch = () => proc("∎", "Launch sequence", `<div class="crl">
      <div><h2 class="h2">Scaffold it and see.</h2><p class="lead" style="margin:16px 0 24px">${CTA_LEAD}</p>${install()}
        <div class="btns" style="margin-top:16px"><a class="btn primary" href="#">Explore the admin</a><a class="btn" href="#">${I.gh}View on GitHub</a></div></div>
      ${launchSeq()}</div>`, "end");

  /* Launch sequence: each step sits on the same row as its command and output.
     Every line is laid out from first paint; playback only reveals them. */
  const LAUNCH = [
    ["Scaffold", [H('<span class="pr">$</span> <span class="cmd" data-pm-cmd>{{pm}}</span>', { t: 1 }), H('<span class="out">✓ a Next.js app with Convex, Better Auth and the admin panel, wired</span>')]],
    ["Develop", [H('<span class="pr">$</span> <span class="cmd">vex dev</span>', { t: 1 }), H('<span class="out">[vex] Watching 8 files for changes...</span>')]],
    ["Build pages", [H('<span class="note"># open /admin → Pages and build yours from typed blocks</span>', { t: 1 })]],
    ["Deploy the backend", [H('<span class="pr">$</span> <span class="cmd">npx convex deploy</span>', { t: 1 }), H('<span class="out">✓ your schema and functions are live on Convex</span>')]],
    ["Deploy the site", [H('<span class="pr">$</span> <span class="cmd">npx vercel --prod</span>', { t: 1 }), H('<span class="out">✓ your site is live on your domain, with the admin panel at /admin</span>'), H('<span class="note"># any Next.js host works; give it your CONVEX_DEPLOY_KEY</span>')]],
  ];
  function launchSeq() {
    const cap = id("lc");
    return `<figure class="reel launch" data-demo="launch" aria-labelledby="${cap}"><figcaption id="${cap}" class="sr-only">The launch sequence: scaffold, develop, build pages, deploy the backend, deploy the site. Each step sits beside its command.</figcaption>
      <div class="reel-bar"><span class="led on" aria-hidden="true"></span><span class="rs" data-rstate>sequence complete</span><span class="end"><button type="button" class="btn sm rtg" data-rtoggle aria-label="Replay">${I.replay} Replay</button></span></div>
      <div class="reel-body"><div class="win"><div class="win-h"><span class="ch">CH 08</span><span class="lab">Terminal</span><span>~/my-app</span><span class="end">empty folder → your domain</span></div>
        <ol class="lseq">${LAUNCH.map(([lab, lines], n) => `<li class="lrow on" data-led="${n + 1}"><span class="lst"><span class="led" aria-hidden="true"></span><span class="n">0${n + 1}</span>${lab}</span><pre class="code"><code>${lines.map((l) => reelLine(l)).join("")}</code></pre></li>`).join("")}</ol></div></div></figure>`;
  }
  function crHome() {
    const cfgN = (plConfig(PL_KEYS).match(/class="ln/g) || []).length, schN = (plSchema(PL_KEYS).match(/class="ln/g) || []).length;
    const rail = `<div class="rail" data-rail><div class="w"><div class="rail-in">
      <span class="ri live keep">${crLed()}<b>vex dev</b> <span data-rv="state" class="rv w-state"><span class="rv-in">watching</span></span></span>
      <span class="ri keep save">last save <b data-rv="save" class="rv w-save" title="posts.ts · minutes"><span class="rv-in">posts.ts · minutes</span></b></span>
      <span class="ri">schema <b data-rv="ms" class="rv w-ms"><span class="rv-in">38 ms</span></b></span>
      ${STATIC_RAIL}</div></div></div>`;
    return crPage("home", rail, `
      <section class="crh"><div class="w">
        <div class="proc-h"><span class="pn">PROC 00</span><span class="pt">Overview</span><span class="rule" aria-hidden="true"></span><span class="pr-r">0.1.0-alpha</span></div>
        <div class="crh-grid"><div><a class="pill" href="#"><span class="dot"></span>Public alpha — now on npm<span class="arr">→</span></a><h1 class="display">Mission control for your content.</h1></div>
          <div class="crh-side"><p class="lead">Define your collections in TypeScript. Vex generates the Convex schema and collection types. The Local API in the core package keeps every read and write fully typed. You and your clients get a real-time admin panel. No API layer. No separate backend.</p>
            <div class="btns"><a class="btn primary" href="#">Get started</a><a class="btn" href="#">${I.gh}View on GitHub</a></div>${install()}</div></div>
        <div class="wall">${pipeline()}
          <div class="wall-b">
            <div class="win"><div class="win-h"><span class="ch">CH 04</span><span class="lab">vex dev</span><span>terminal</span><span class="end">${crLed()}running</span></div>
              <div class="reel-sc log" style="height:118px" tabindex="0" aria-label="vex dev terminal output"><pre class="code"><code data-log>${["[vex] Config found: src/vexcms/vex.config.server.ts", "[vex] Generated convex/vex.schema.ts", "[vex] Watching 8 files for changes...", "[vex] Generated vex.types.ts", "[vex] Regenerated convex/vex.schema.ts"].map((l, i) => `<span class="ln"><span class="in"><span class="out${/Regenerated|Generated convex/.test(l) ? " ok" : ""}">${l}</span></span></span>`).join("")}</code></pre></div></div>
            <div class="win readout"><div class="win-h"><span class="ch">CH 05</span><span class="lab">Readout</span><span>posts</span></div>
              <dl class="ro"><div><dt>Lines you wrote</dt><dd data-ro="cfg">${cfgN}</dd></div><div><dt>Schema lines generated</dt><dd data-ro="sch">${schN}</dd></div><div><dt>Form inputs generated</dt><dd data-ro="form">${PL_KEYS.length}</dd></div><div><dt>Hand-written UI</dt><dd>0</dd></div></dl></div>
          </div></div>
      </div></section>
      ${proc("01", "Your config", `<div class="crs-grid">
        <div><h2 class="h2">One config. Your entire backend.</h2><p class="lead" style="margin:16px 0 0"><code>vex.config.ts</code> is the only place you write your content model. Vex maintains the Convex tables, Zod validators, admin forms, and TypeScript types from your config.</p>${checklist(VEX_ROWS)}</div>
        ${reel("localapi", { idle: "result is live" })}</div>`)}
      ${proc("02", "Under the hood", `<div class="crs-head"><h2 class="h2">What your project gets from Convex</h2><p class="lead">Vex is built for Convex and nothing else. Everything below comes from Convex, and your project gets it by default. See <a href="#">convex.dev</a> for more.</p></div>
        ${board(CONVEX_ROWS, "on by default")}<p style="margin:24px 0 0"><a class="more" href="#">See everything Vex adds →</a></p>`)}
      ${proc("03", "Questions", faq(FAQ_HOME, "Questions we keep getting.", "Open a discussion →"))}
      ${crLaunch()}`);
  }

  function crFeatures() {
    const P = ["Field types", "Build tools for your clients", "Ready today", "Codegen", "Access control", "Coming from Payload"];
    const rail = `<div class="rail"><div class="w"><nav class="rail-in" aria-label="Procedures on this page">${P.map((p, i) => `<a class="ri" href="#">${crLed(i === 0)}<b>0${i + 1}</b> ${p}</a>`).join("")}</nav></div></div>`;
    const cmp = [["CollectionConfig · GlobalConfig", "defineCollection · defineGlobal", "Same shapes, typed field helpers."], ["Blocks field", "blocks", "A typed discriminated union; one renderer per block."], ["Access functions", "Access rules", "Enforced by the Local API on every call."], ["Upload collections", "upload field", "Over Convex file storage, with a searchable picker."], ["Auth collection", "Better Auth", "Email, password, OAuth; orgs and API keys as plugins."], ["Database adapter", "None", "Convex is the backend, the adapter and the cache."], ["Local API · payload.find()", "Local API · find · get · create · update · remove", "Created once in <code>src/vexcms/api.ts</code> with <code>vexServerApi()</code>, called inside your own Convex functions."], ["beforeChange · afterChange", "Same hook names", "Plus an async <code>validate()</code> with a typed ctx."]];
    return crPage("features", rail, `
      <section class="crh compact"><div class="w">
        <div class="proc-h"><span class="pn">PROC 00</span><span class="pt">Features</span><span class="rule" aria-hidden="true"></span><span class="pr-r">6 procedures</span></div>
        <div class="crh-grid"><h1 class="display">Everything you get from one config.</h1>
          <div class="crh-side"><p class="lead">The Convex tables, the collection types, the Zod validators, the admin forms, the access rules, and the Local API that enforces them. Written once, in TypeScript.</p><div class="btns"><a class="btn primary" href="#">Get started</a><a class="btn" href="#">Read the docs</a></div></div></div>
      </div></section>
      ${proc("01", "Field types", `<div class="crs-head"><h2 class="h2">Twenty field types, one helper each.</h2><p class="lead">Pick a type to see the config you write and the admin field it renders.</p></div><div class="chw fxw">${fieldExplorer()}</div>`)}
      ${proc("02", "Build tools for your clients", `<div class="crs-grid">
        <div><h2 class="h2">A panel you can hand to clients.</h2><p class="lead" style="margin:16px 0 0">The admin panel is a route in your own Next.js app, behind your own auth, on your own domain. Add a field and the form updates with no UI work.</p>
          ${checklist([["Live lists", "Every list view is a Convex subscription; rows and totals update while you watch."], ["Roles", "Decide what each person can see and change, down to the field."], ["Themes", "Themes live in Convex, so you can rebrand from the UI."], ["Your routes", "Mounted from a page and a layout in your app.", "app/(vexcms)/admin/layout.tsx\napp/(vexcms)/admin/[[...path]]/page.tsx"]])}</div>
        <div class="chw" style="--ch:'CH 03'">${liveTable()}</div></div>`)}
      ${proc("03", "Ready today", `<div class="crs-head"><h2 class="h2">What&rsquo;s included today</h2><p class="lead">Everything below is shipped in the published packages and running in this site's admin panel. Anything still in progress lives on the roadmap.</p></div>
        <div class="systems">${LEDGER_FEAT.map(([g, , rows], i) => `<div class="win"><div class="win-h"><span class="ch">SYS 0${i + 1}</span><span class="lab">${g}</span><span class="end">${crLed()}${rows.length} of ${rows.length} on</span></div>${board(rows.map(([t, d]) => [t, d]), "shipped")}</div>`).join("")}</div>`)}
      ${proc("04", "Codegen", `<div class="crs-head"><h2 class="h2">A collection and the schema it generates</h2><p class="lead">Add fields to a collection and save. <code>vex dev</code> writes the columns, and an index when a field names one.</p></div>${reel("codegen", { cls: "two", idle: "2 fields added" })}`)}
      ${proc("05", "Access control", `<div class="crs-grid stretch">
        <div><h2 class="h2">Every call returns only what the caller may see.</h2><p class="lead" style="margin:16px 0 0">Access rules live in your config. The Local API enforces them on every <code>find</code>, <code>get</code>, <code>create</code>, <code>update</code> and <code>remove</code>. Where a rule names an index range, the narrowing happens inside Convex too.</p>
          ${checklist([["Granular", "Per collection, operation, document and field."], ["Deny by default", '<code>"*": false</code> until a rule grants access.'], ["Anonymous role", "<code>anonRole</code> lets public pages read without a session."], ["Read-only admin", "<code>adminPanel: { access: true }</code> lets a visitor browse the admin read-only, which is how this site's Admin button works."]])}</div>
        <div class="win fill"><div class="win-h"><span class="ch">CH 07</span><span class="lab auth">You write</span><span>src/vexcms/access.ts</span></div><div class="reel-sc" tabindex="0" aria-label="access.ts">${codeBlock(["export const access = defineAccess({", '  roles: ["admin", "editor", "guest"] as const,', '  anonRole: "guest",', "  resources: [posts],", '  userCollectionSlug: "users",', '  userRolesField: "roles",', "  permissions: {", '    admin: { "*": true },', "    guest: {", '      "*": false,', "      posts: {", "        read: {", "          withIndex: {", '            name: "by_status",', '            range: (q) => q.eq("status", "published"),', "          },", "        },", "      },", "      adminPanel: { access: true },", "    },", "  },", "})"])}</div></div></div>`, "access")}
      ${proc("06", "Coming from Payload", `<div class="crs-head"><h2 class="h2">A Payload-level DX</h2><p class="lead">Your content modelling carries over. What changes is the layer underneath.</p></div>
        <div class="cmp"><div class="row hdrow"><span>Payload</span><span>Vex</span></div>${cmp.map(([f, t, n]) => acc(`<span class="from">${f}</span>`, `<span class="to"><b>${t}</b> <span>— ${n}</span></span>`, "row")).join("")}</div>`)}
      ${crLaunch()}`);
  }

  const R = { home, features, roadmap, founding, services, conceptA, conceptB, conceptC, foundingStates, fmHome, fmFeatures, crHome, crFeatures };
  document.querySelectorAll("[data-render]").forEach((el) => {
    const [name, vp] = el.dataset.render.split(":");
    el.innerHTML = `<div class="frame ${vp === "mob" ? "mob" : "desk"}${el.dataset.crop ? " crop" : ""}">${R[name]()}</div>`;
  });

  /* ------------------------------------------------------------ behaviour */
  const root = document.documentElement;
  const reduced = () => root.dataset.motion === "reduce";
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) root.dataset.motion = "reduce";

  // Hero demo engine. First paint is the settled UI: the whole file, the whole schema,
  // and a live form. Playback rebuilds the panes from an empty fields block inside
  // fixed-height panes, so the page never shifts.
  const demos = [];
  function Pipeline(el) {
    const cfg = el.querySelector("[data-cfg]"), sch = el.querySelector("[data-sch]"), form = el.querySelector("[data-form]");
    const head = el.querySelector("[data-ahead]"), crumb = el.querySelector("[data-crumb]"), sc = el.querySelector(".adm-scroll");
    const statusEl = el.querySelector("[data-status]"), tgl = el.querySelector("[data-toggle]"), savedEl = el.querySelector("[data-saved]");
    const u = el.dataset.uid, page = el.closest(".vxp");
    let st = PL_ST0(), keys = [...PL_KEYS], i = PL_KEYS.length, t = null, mode = "settled", visible = false, started = false, typing = false;
    const status = (s) => (statusEl.textContent = s);
    const emit = (v) => { if (v === typing) return; typing = v; page.dispatchEvent(new CustomEvent("vx-demo", { detail: { playing: v } })); };
    const titleText = () => (keys.includes("title") ? st.title : "");
    const tell = (type, x = {}) => page.dispatchEvent(new CustomEvent("vx-pl", { detail: { type, ...x } }));
    const counts = () => ({ cfg: cfg.querySelectorAll(".ln").length, sch: sch.querySelectorAll(".ln").length, form: keys.length });
    function renderForm(fresh) {
      form.innerHTML = plForm(keys, st, u, fresh);
      head.innerHTML = plHeader(titleText()); crumb.textContent = titleText() || "Untitled";
      const f = fresh && form.querySelector(".enter");
      if (f && sc.scrollHeight > sc.clientHeight) sc.scrollTop = Math.max(0, f.offsetTop - sc.offsetTop - 24);
    }
    function setLive(on) {
      if (on) { form.removeAttribute("inert"); form.removeAttribute("aria-hidden"); } else { form.setAttribute("inert", ""); form.setAttribute("aria-hidden", "true"); }
      el.classList.toggle("is-live", on);
    }
    // One control. While the demo plays or holds before looping it reads Pause;
    // once paused (or stopped by someone using the form) it reads Play.
    function label() {
      const run = mode === "playing" || mode === "holding";
      tgl.innerHTML = run ? `${I.pause} Pause` : `${I.play} Play`;
      tgl.setAttribute("aria-label", run ? "Pause the demo" : "Play the demo");
    }
    function step() {
      if (mode !== "playing" || !visible || reduced()) return emit(false);
      if (i >= PL_F.length) return end();
      emit(true);
      const [k, line] = PL_F[i];
      follow("config");
      cfg.innerHTML = plConfig(keys, k);
      t = setTimeout(() => { // the line is complete: save
        keys.push(k); i++;
        cfg.innerHTML = plConfig(keys, null, k);
        savedEl.classList.remove("on"); void savedEl.offsetWidth; savedEl.classList.add("on");
        status("saved · regenerating…"); tell("save", { k });
        t = setTimeout(() => { // vex dev regenerates from the saved, compiling file
          sch.innerHTML = plSchema(keys, k); renderForm(k);
          const ms = 24 + Math.round(Math.random() * 30);
          status(`regenerated in ${ms} ms`); tell("regen", { k, ms, ...counts() });
          t = setTimeout(step, 750);
        }, 240);
      }, line.length * 24 + 120);
    }
    // Loop: hold the finished state long enough to read it (the form is live
    // meanwhile), then fade the fields out and close the brackets, then replay.
    const HOLD = 6500;
    function end() {
      mode = "holding"; clearTimeout(t); emit(false); tell("end"); setLive(true); label();
      status(`regenerated in 38 ms · ${keys.length} fields`); follow("schema", 300); setTimeout(() => follow("admin"), 1900);
      t = setTimeout(() => { if (mode === "holding" && visible) collapse(); }, HOLD);
    }
    function collapse() {
      if (reduced()) return play();
      mode = "collapsing"; setLive(false); label(); status("rewinding");
      el.querySelectorAll(".pl .pf").forEach((f) => (f.style.maxHeight = f.offsetHeight + "px"));
      void el.offsetWidth; el.classList.add("collapsing");
      t = setTimeout(() => { el.classList.remove("collapsing"); play(); }, 950);
    }
    function play() {
      if (reduced()) return;
      clearTimeout(t); started = true; mode = "playing"; keys = []; i = 0; st = PL_ST0(); sc.scrollTop = 0; el.classList.remove("collapsing");
      cfg.innerHTML = plConfig(keys); sch.innerHTML = plSchema(keys); renderForm();
      setLive(false); label(); status("watching src/vexcms/collections"); follow("config"); tell("play", counts());
      t = setTimeout(step, 700);
    }
    function pause() {
      if (mode === "holding" || mode === "collapsing") { clearTimeout(t); el.classList.remove("collapsing"); el.querySelectorAll(".pl .pf").forEach((f) => (f.style.maxHeight = "")); mode = "paused"; setLive(true); label(); status(`paused · ${keys.length} of ${PL_F.length} fields`); return; }
      if (mode !== "playing") return;
      clearTimeout(t); mode = "paused"; emit(false);
      cfg.innerHTML = plConfig(keys); // drop the half-typed line: the file on disk is the last save
      setLive(true); label(); status(`paused · ${keys.length} of ${PL_F.length} fields`); tell("pause");
    }
    function resume() {
      if (mode === "paused" && i < PL_F.length && i > 0) { mode = "playing"; setLive(false); label(); status("watching src/vexcms/collections"); step(); }
      else { userTab = false; play(); }
    }
    tgl.addEventListener("click", () => (mode === "playing" || mode === "holding" || mode === "collapsing" ? pause() : resume()));
    // Someone using the form stops the loop, so nothing is reset under them.
    form.addEventListener("focusin", () => { if (mode === "holding") pause(); });
    // Wide screens: drag or arrow-key the separators to give one pane more room.
    const panes = el.querySelector(".pl-panes"), FR0 = [1.15, 1.1, 0.9], PANE_MIN = [190, 190, 320]; // config, schema, admin (px)
    let fr = [...FR0];
    const cols = () => { panes.style.setProperty("--pl-cols", `minmax(0,${fr[0]}fr) 1px minmax(0,${fr[1]}fr) 1px minmax(0,${fr[2]}fr)`); const tot = fr[0] + fr[1] + fr[2]; el.querySelectorAll("[data-split]").forEach((h, n) => h.setAttribute("aria-valuenow", String(Math.round(((fr[0] + (n ? fr[1] : 0)) / tot) * 100)))); };
    const nudge = (n, dx) => {
      // Minimum widths: the admin form needs the most room to stay usable.
      const W = panes.offsetWidth - 2, tot = fr[0] + fr[1] + fr[2], d = (dx / W) * tot, min = PANE_MIN.map((px) => (px / W) * tot);
      const a = Math.max(min[n], fr[n] + d), b = fr[n] + fr[n + 1] - a;
      if (b < min[n + 1]) return; fr[n] = a; fr[n + 1] = b; cols();
    };
    el.querySelectorAll("[data-split]").forEach((h) => {
      const n = +h.dataset.split;
      h.addEventListener("pointerdown", (e) => {
        e.preventDefault(); h.setPointerCapture(e.pointerId); let x = e.clientX; h.classList.add("drag");
        const mv = (ev) => { nudge(n, ev.clientX - x); x = ev.clientX; };
        const up = () => { h.classList.remove("drag"); h.removeEventListener("pointermove", mv); h.removeEventListener("pointerup", up); h.removeEventListener("pointercancel", up); };
        h.addEventListener("pointermove", mv); h.addEventListener("pointerup", up); h.addEventListener("pointercancel", up);
      });
      h.addEventListener("keydown", (e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); nudge(n, (e.key === "ArrowLeft" ? -1 : 1) * (e.shiftKey ? 96 : 32)); }
        else if (e.key === "Home" || e.key === "Escape") { e.preventDefault(); fr = [...FR0]; cols(); }
      });
      h.addEventListener("dblclick", () => { fr = [...FR0]; cols(); });
    });
    // The live form: page state only, nothing is saved.
    form.addEventListener("input", (e) => {
      const f = e.target.dataset.f; if (!f) return;
      if (f === "title") { st.title = e.target.value; head.querySelector("[data-title]").textContent = st.title || "Untitled"; crumb.textContent = st.title || "Untitled"; }
      else if (f === "slug") st.slug = e.target.value;
      else if (f === "tag") st.tags[+e.target.dataset.n] = e.target.value;
      else if (f === "minutes") st.minutes = e.target.value;
    });
    form.addEventListener("change", (e) => { if (e.target.dataset.f === "featured") st.featured = e.target.checked; });
    form.addEventListener("focusout", (e) => {
      if (e.target.dataset.f !== "title") return;
      const bad = !e.target.value.trim(); e.target.setAttribute("aria-invalid", String(bad));
      form.querySelector(`#${CSS.escape(e.target.id)}-e`).textContent = bad ? "This field is required." : "";
    });
    form.addEventListener("click", (e) => {
      const a = e.target.closest("[data-a]"); if (!a) return;
      const act = a.dataset.a;
      if (act === "uncover") st.cover = false; else if (act === "cover") st.cover = true;
      else if (act === "addtag") st.tags.push(""); else if (act === "rmtag") st.tags.splice(+a.dataset.n, 1);
      renderForm();
      const focusSel = act === "addtag" ? `[data-f="tag"][data-n="${st.tags.length - 1}"]` : act === "uncover" ? '[data-a="cover"]' : act === "cover" ? '[data-a="uncover"]' : '[data-a="addtag"]';
      const nxt = form.querySelector(focusSel); if (nxt) nxt.focus({ preventScroll: true });
    });
    // Phones: one pane at a time. The tabs follow the animation until the reader picks one.
    let userTab = false, tt = null;
    const narrow = () => el.offsetWidth < 900;
    const show = (v) => { el.dataset.tab = v; el.querySelectorAll(".pl-tabs button").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.t === v))); };
    const follow = (v, d) => { clearTimeout(tt); tt = setTimeout(() => { if (!userTab && narrow()) show(v); }, d || 0); };
    el.querySelectorAll(".pl-tabs button").forEach((b) => b.addEventListener("click", () => { userTab = true; clearTimeout(tt); show(b.dataset.t); }));
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (!visible) { clearTimeout(t); emit(false); return; }
      if (mode === "playing") step();
      else if (mode === "holding") t = setTimeout(() => { if (mode === "holding" && visible) collapse(); }, 2500);
      else if (!started) setTimeout(() => visible && !started && play(), 1200);
    }, { threshold: 0.35 }).observe(el);
    return {
      settle: () => { clearTimeout(t); emit(false); mode = "settled"; keys = [...PL_KEYS]; i = keys.length; cfg.innerHTML = plConfig(keys); sch.innerHTML = plSchema(keys); renderForm(); setLive(true); label(); status(`regenerated in 38 ms · ${keys.length} fields`); },
      resume: () => {},
    };
  }

  /* ---------- Field explorer engine: per-type state, delegated events, overlay layer */
  function FieldExplorer(el) {
    const u0 = el.dataset.uid, prev = el.querySelector("[data-fx-prev]"), layer = el.querySelector("[data-fx-layer]");
    const stage = el.querySelector(".fx-stage"), codeEl = el.querySelector("[data-fx-code]");
    let S = FX0(), k = "relationship", openPop = null, returnTo = null;
    const uid = () => `${u0}-${k}`;
    const phone = () => (el.closest(".vx") || el).offsetWidth < 768;
    function render(focusSel) { closePop(false); prev.innerHTML = FXR[k](S[k], uid()); if (focusSel) { const f = prev.querySelector(focusSel); if (f) f.focus({ preventScroll: true }); } }
    function setErr(input, msg) { const e = prev.querySelector(`#${CSS.escape(input.id)}-e`); if (e) e.textContent = msg || ""; input.setAttribute("aria-invalid", String(!!msg)); }
    // ---- overlay layer
    function closePop(restore = true) {
      if (!openPop) return;
      layer.innerHTML = ""; layer.classList.remove("on", "sheet", "full");
      if (returnTo) { returnTo.setAttribute("aria-expanded", "false"); if (restore && document.contains(returnTo)) returnTo.focus({ preventScroll: true }); }
      openPop = null; returnTo = null;
    }
    function openLayer(kind, trigger, html, mode) {
      closePop(false); openPop = kind; returnTo = trigger; trigger.setAttribute("aria-expanded", "true");
      const isDialog = mode === "dialog";
      layer.innerHTML = html; layer.classList.add("on");
      const box = layer.firstElementChild;
      if (phone()) layer.classList.add(isDialog ? "full" : "sheet");
      else if (!isDialog) { // anchor the popover under its trigger (rects are zoomed; convert to stage px)
        const sr = stage.getBoundingClientRect(), tr = trigger.getBoundingClientRect(), z = stage.offsetWidth / sr.width;
        box.style.left = `${Math.max(8, Math.min((tr.left - sr.left) * z, stage.offsetWidth - box.offsetWidth - 8))}px`;
        box.style.top = `${Math.min((tr.bottom - sr.top) * z + 4, stage.offsetHeight - box.offsetHeight - 8)}px`;
      }
      const first = box.querySelector("[data-autofocus]") || box.querySelector("input, button, select, [tabindex='0']");
      if (first) first.focus({ preventScroll: true });
    }
    const dlg = (title, body, w) => `<div class="fx-dialog" role="dialog" aria-modal="true" aria-labelledby="${u0}-dt"${w ? ` style="width:${w}px"` : ""}><div class="fx-dh"><h3 id="${u0}-dt">${title}</h3><button type="button" class="abtn ic gh" data-x aria-label="Close">${IC.x}</button></div>${body}</div>`;
    const pop = (label, body, role = "dialog") => `<div class="fx-pop" role="${role}" aria-label="${label}">${body}</div>`;
    function datePop(s) {
      const first = new Date(s.vy, s.vmo, 1).getDay(), days = new Date(s.vy, s.vmo + 1, 0).getDate();
      const cells = Array.from({ length: first }, () => "<span></span>").concat(Array.from({ length: days }, (_, i) => { const d = i + 1, on = s.y === s.vy && s.mo === s.vmo && s.d === d; return `<button type="button" class="aday${on ? " on" : ""}" data-day="${d}" aria-pressed="${on}"${on ? " data-autofocus" : ""} aria-label="${MONTHS[s.vmo]} ${d}, ${s.vy}">${d}</button>`; }));
      const opt = (arr, v) => arr.map((x) => `<option${x === v ? " selected" : ""}>${x}</option>`).join("");
      return pop("Choose date and time", `<div class="acal-h"><button type="button" class="abtn ic gh" data-mo="-1" aria-label="Previous month">‹</button><b>${MONTHS[s.vmo]} ${s.vy}</b><button type="button" class="abtn ic gh" data-mo="1" aria-label="Next month">›</button></div>
        <div class="acal" role="group" aria-label="${MONTHS[s.vmo]} ${s.vy}">${["S", "M", "T", "W", "T", "F", "S"].map((x) => `<span class="dow" aria-hidden="true">${x}</span>`).join("")}${cells.join("")}</div>
        <div class="atime"><label>Time <select data-t="h" aria-label="Hour">${opt(["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"], s.h)}</select></label><select data-t="m" aria-label="Minute">${opt(["00", "05", "10", "15", "20", "25", "30", "35", "40", "45", "50", "55"], s.m)}</select><select data-t="ap" aria-label="AM or PM">${opt(["AM", "PM"], s.ap)}</select><button type="button" class="abtn pri" data-x>Done</button></div>`);
    }
    function listDialog(kind, title, items, q, fmt) {
      const hit = items.filter((x) => fmt(x).toLowerCase().includes(q.toLowerCase()));
      return dlg(title, `<input class="ain" type="search" placeholder="Search…" aria-label="Search" data-q value="${esc(q)}" data-autofocus><div class="fx-list" role="listbox" aria-label="${title}">${hit.map((x, i) => `<button type="button" role="option" aria-selected="false" class="fx-opt" data-pick="${i}" data-val="${esc(kind === "blocks" ? x[0] : x)}">${kind === "blocks" ? `<span class="atag">${x[0]}</span> ${x[1]}` : esc(x)}</button>`).join("") || '<p class="adesc" style="padding:8px">No matches.</p>'}</div><div class="fx-df"><button type="button" class="abtn" data-x>Cancel</button></div>`);
    }
    function openKind(kind, trigger) {
      const s = S[k];
      if (kind === "select") openLayer(kind, trigger, pop("Status", `<div role="listbox" aria-label="Status" class="fx-list">${[["draft", "Draft"], ["active", "Active"], ["archived", "Archived"]].map(([v, l]) => `<button type="button" role="option" class="fx-opt" aria-selected="${s.v === v}" data-sel="${v}"${s.v === v ? " data-autofocus" : ""}>${l}${s.v === v ? " ✓" : ""}</button>`).join("")}</div>`, "presentation"), "pop");
      if (kind === "date") { s.vy = s.y; s.vmo = s.mo; openLayer(kind, trigger, datePop(s), "pop"); }
      if (kind === "color") openLayer(kind, trigger, pop("Colour picker", `<p class="adesc" style="margin:0 0 6px">Theme colours</p><div class="aswatches">${FX_TOKENS.map(([n, v]) => `<button type="button" class="aswatch" data-col="${v}" aria-label="${n}" style="background:var(${v})"></button>`).join("")}</div><div class="fx-df"><button type="button" class="abtn pri" data-x>Done</button></div>`), "pop");
      if (kind === "media") openLayer(kind, trigger, dlg("Media library · images", `<div class="amedia">${FX_IMAGES.map(([n, g]) => `<button type="button" class="aimg" data-img="${n}"><span class="athumb" style="background:linear-gradient(${g})"></span><span>${n}</span></button>`).join("")}</div><div class="fx-df"><button type="button" class="abtn" data-x>Cancel</button></div>`), "dialog");
      if (kind === "docs") openLayer(kind, trigger, listDialog("docs", "Select Author", FX_AUTHORS, s.q, (x) => x), "dialog");
      if (kind === "blocks") openLayer(kind, trigger, listDialog("blocks", "Add block", FX_BLOCKS, s.q, (x) => x[1]), "dialog");
    }
    // ---- events
    prev.addEventListener("click", (e) => {
      const p = e.target.closest("[data-pop]"); if (p) return openKind(p.dataset.pop, p);
      const c = e.target.closest("[data-cmd]"); if (c) { prev.querySelector(".arte").focus(); document.execCommand(c.dataset.cmd); S.richtext.html = prev.querySelector(".arte").innerHTML; return; }
      const a = e.target.closest("[data-a]"); if (!a || a.getAttribute("aria-disabled") === "true") return;
      const s = S[k], n = +a.dataset.n, act = a.dataset.a;
      const move = (rows, from, to) => { const [r] = rows.splice(from, 1); rows.splice(to, 0, r); };
      let focus = null;
      if (act === "unimg") { s.img = null; focus = "[data-pop]"; }
      else if (act === "undoc") { s.doc = null; focus = "[data-pop]"; }
      else if (act === "gtoggle" || act === "vtoggle") { s.open = !s.open; focus = `[data-a="${act}"]`; }
      else if (act === "arr-collapse" || act === "arr-expand") { s.rows.forEach((r) => (r.open = act === "arr-expand")); focus = `[data-a="${act}"]`; }
      else if (act === "arr-open") { s.rows[n].open = !s.rows[n].open; focus = `[data-a="arr-open"][data-n="${n}"]`; }
      else if (act === "arr-add") { s.rows.push({ title: "", detail: "", open: true }); focus = `[data-f="arr-title"][data-n="${s.rows.length - 1}"]`; }
      else if (/^(arr|blk)-(dup|up|down|del)$/.test(act)) {
        const rows = s.rows, op = act.split("-")[1];
        if (op === "dup") rows.splice(n + 1, 0, JSON.parse(JSON.stringify(rows[n])));
        if (op === "up" && n > 0) move(rows, n, n - 1);
        if (op === "down" && n < rows.length - 1) move(rows, n, n + 1);
        if (op === "del") rows.splice(n, 1);
        focus = op === "del" ? (k === "blocks" ? '[data-pop="blocks"]' : '[data-a="arr-add"]') : `[data-a="${act.split("-")[0]}-${op}"][data-n="${op === "up" ? n - 1 : op === "down" ? n + 1 : n}"]`;
      }
      else if (act === "kv-add") { s.rows.push(["", ""]); focus = `[data-f="kv-k"][data-n="${s.rows.length - 1}"]`; }
      else if (act === "kv-del") { s.rows.splice(n, 1); focus = '[data-a="kv-add"]'; }
      else if (act === "bclear") { if (s.url) URL.revokeObjectURL(s.url); s.name = null; s.url = null; focus = '[data-f="file"]'; }
      render(focus);
    });
    prev.addEventListener("input", (e) => {
      const f = e.target.dataset.f, s = S[k]; if (!f) return;
      if (f === "html") { s.html = e.target.innerHTML; return; }
      if (f === "v") { s.v = e.target.value; if (k === "textarea") { prev.querySelector("[data-count]").textContent = `${s.v.length}/500`; setErr(e.target, s.v.length > 500 ? "Must be no more than 500 characters." : ""); }
        if (k === "color") { const sw = prev.querySelector(".aswatch"); if (window.CSS && CSS.supports("color", s.v)) { sw.style.background = s.v; setErr(e.target, ""); } else setErr(e.target, "Enter a valid colour."); }
        if (k === "url") prev.querySelector("[data-open]").href = s.v;
        if (k === "json") { const n = s.v.split("\n").length; prev.querySelector("[data-gut]").innerHTML = Array.from({ length: n }, (_, i) => i + 1).join("<br>"); e.target.rows = Math.max(4, n); try { JSON.parse(s.v); setErr(e.target, ""); } catch (_) { setErr(e.target, "Invalid JSON."); } } }
      else if (f === "sku" || f === "w" || f === "address" || f === "phoneNumber") s[f] = e.target.value;
      else if (f === "arr-title" || f === "arr-detail") s.rows[+e.target.dataset.n][f === "arr-title" ? "title" : "detail"] = e.target.value;
      else if (f === "kv-k") s.rows[+e.target.dataset.n][0] = e.target.value;
      else if (f === "kv-v") s.rows[+e.target.dataset.n][1] = e.target.value;
    });
    prev.addEventListener("change", (e) => {
      const f = e.target.dataset.f, s = S[k];
      if (f === "on") s.on = e.target.checked;
      if (f === "radio") s.radio = e.target.value;
      if (f === "kind") { s.kind = e.target.value; render('[data-f="kind"]'); }
      if (f === "file" && e.target.files[0]) {
        const file = e.target.files[0];
        if (file.size > 65536) { setErr(prev.querySelector("[data-f='file']") || e.target, "Must be no more than 64 KB."); return; }
        s.name = file.name; s.size = file.size; s.url = URL.createObjectURL(file); render('[data-a="bclear"]');
      }
    });
    prev.addEventListener("focusout", (e) => {
      const t = e.target, f = t.dataset.f; if (!f) return;
      if (t.required && !t.value.trim()) return setErr(t, "This field is required.");
      if (k === "email" && f === "v") return setErr(t, t.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t.value) ? "Enter a valid email address." : "");
      if (k === "url" && f === "v") { let ok = true; try { new URL(t.value); } catch (_) { ok = !t.value; } return setErr(t, ok ? "" : "Enter a valid URL."); }
      if (k === "number" && f === "v") { const v = +t.value; return setErr(t, t.value === "" ? "" : v < 1 ? "Must be at least 1." : v > 999 ? "Must be no more than 999." : ""); }
      if (t.required) setErr(t, "");
    });
    prev.addEventListener("dragover", (e) => { if (e.target.closest("[data-drop]")) e.preventDefault(); });
    prev.addEventListener("drop", (e) => { const d = e.target.closest("[data-drop]"); if (!d || !e.dataTransfer.files[0]) return; e.preventDefault(); const inp = d.querySelector("input"); inp.files = e.dataTransfer.files; inp.dispatchEvent(new Event("change", { bubbles: true })); });
    // overlay events
    layer.addEventListener("click", (e) => {
      const s = S[k];
      if (e.target === layer || e.target.closest("[data-x]")) return closePop();
      const sel = e.target.closest("[data-sel]"); if (sel) { s.v = sel.dataset.sel; return render('[data-pop="select"]'); }
      const day = e.target.closest("[data-day]"); if (day) { s.y = s.vy; s.mo = s.vmo; s.d = +day.dataset.day; prev.querySelector(`#${CSS.escape(uid())}-v`).textContent = dateLabel(s); layer.innerHTML = datePop(s); layer.querySelector("[data-autofocus]").focus(); return; }
      const mo = e.target.closest("[data-mo]"); if (mo) { s.vmo += +mo.dataset.mo; if (s.vmo < 0) { s.vmo = 11; s.vy--; } if (s.vmo > 11) { s.vmo = 0; s.vy++; } layer.innerHTML = datePop(s); layer.querySelector(`[data-mo="${mo.dataset.mo}"]`).focus(); return; }
      const col = e.target.closest("[data-col]"); if (col) { s.v = getComputedStyle(col).backgroundColor; prev.querySelector(".aswatch").style.background = s.v; prev.querySelector("[data-f='v']").value = s.v; return; }
      const img = e.target.closest("[data-img]"); if (img) { s.img = img.dataset.img; return render('[data-a="unimg"]'); }
      const pick = e.target.closest("[data-pick]"); if (pick) {
        if (k === "relationship") { s.doc = pick.dataset.val; s.q = ""; return render('[data-a="undoc"]'); }
        if (k === "blocks") { const b = FX_BLOCKS.find((x) => x[0] === pick.dataset.val); s.rows.push([b[0], b[1]]); s.q = ""; return render('[data-pop="blocks"]'); }
      }
    });
    layer.addEventListener("change", (e) => { const t = e.target.dataset.t; if (!t) return; S.date[t] = e.target.value; prev.querySelector(`#${CSS.escape(uid())}-v`).textContent = dateLabel(S.date); });
    layer.addEventListener("input", (e) => {
      if (!e.target.hasAttribute("data-q")) return;
      S[k].q = e.target.value; const pos = e.target.selectionStart;
      layer.innerHTML = k === "blocks" ? listDialog("blocks", "Add block", FX_BLOCKS, S[k].q, (x) => x[1]) : listDialog("docs", "Select Author", FX_AUTHORS, S[k].q, (x) => x);
      const q = layer.querySelector("[data-q]"); q.focus(); q.setSelectionRange(pos, pos);
    });
    layer.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { e.stopPropagation(); return closePop(); }
      const opts = [...layer.querySelectorAll(".fx-opt")];
      if ((e.key === "ArrowDown" || e.key === "ArrowUp") && opts.length) { e.preventDefault(); const i = opts.indexOf(document.activeElement); opts[(i + (e.key === "ArrowDown" ? 1 : -1) + opts.length) % opts.length].focus(); }
      if (e.key === "Tab") { // keep focus inside the open popover/dialog
        const f = [...layer.querySelectorAll("button:not([disabled]), input, select, [tabindex='0']")]; if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
    el.querySelector("[data-fx-reset]").addEventListener("click", () => { if (S.bytes.url) URL.revokeObjectURL(S.bytes.url); S = FX0(); render(); });
    el.querySelectorAll(".fx-chips button").forEach((b) => b.addEventListener("click", () => {
      el.querySelectorAll(".fx-chips button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      k = b.dataset.k; codeEl.innerHTML = fxCode(FXC[k]); render();
    }));
  }

  /* ---------- Shader background, 2D stand-in for the R3F/GLSL component.
     Colours are read from the computed CSS variables (the same values the real
     shader gets as uniforms), so a theme edit recolours it. */
  function parseColor(v) {
    v = (v || "").trim();
    if (v[0] === "#") { let h = v.slice(1); if (h.length <= 4) h = h.split("").map((c) => c + c).join(""); const n = parseInt(h.slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
    const m = v.match(/[\d.]+/g); return m ? m.slice(0, 3).map(Number) : [0, 0, 0];
  }
  function tokens(el) { const cs = getComputedStyle(el), g = (k) => parseColor(cs.getPropertyValue(k)); return { bg: g("--background"), fg: g("--foreground"), p: g("--primary"), c3: g("--chart-3"), c4: g("--chart-4") }; }
  const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a.toFixed(3)})`;
  const mixc = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const sstep = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
  // Scrims: fade the field to the background behind the copy (left) and the demo (bottom)
  function scrims(ctx, W, H, T, m) {
    if (m.left) { const g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, rgba(T.bg, 1)); g.addColorStop(m.left[0], rgba(T.bg, 1)); g.addColorStop(m.left[1], rgba(T.bg, 0)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    if (m.bottom) { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(m.bottom[0], rgba(T.bg, 0)); g.addColorStop(m.bottom[1], rgba(T.bg, 1)); g.addColorStop(1, rgba(T.bg, 1)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  }
  const NEAR = 1.25, ROWSTEP = 0.5;
  function geom(W, H) { const s = W / 1300, hz = H * 0.2, K = (H - hz) * 1.25; return { s, hz, K, cx: W * 0.7, dx: (z) => (18 * Math.max(s, 0.5) * NEAR) / z }; }
  function drawReactive(ctx, W, H, T, wave, mask) {
    const G = geom(W, H);
    ctx.fillStyle = rgba(T.bg, 1); ctx.fillRect(0, 0, W, H);
    const rows = 46;
    for (let r = 0; r < rows; r++) {
      const z = NEAR + r * ROWSTEP, y = G.hz + G.K / z; if (y > H + 4) continue;
      const dx = G.dx(z), n = Math.min(240, Math.ceil(W / dx / 2) + 2), far = 1 - Math.pow(r / rows, 1.6);
      const rad = Math.max(0.7, (2.2 * Math.max(G.s, 0.5) * NEAR) / z);
      for (let c = -n; c <= n; c++) {
        const x = G.cx + c * dx; if (x < -2 || x > W + 2) continue;
        let a = 0.075 * far, warm = 0;
        if (wave) {
          const d = Math.hypot(c - wave.oc, (z - wave.oz) / ROWSTEP), R = wave.age * 70;
          const g = Math.exp(-((d - R) * (d - R)) / 18) * Math.pow(1 - wave.age, 1.3);
          a += 0.1 * g; warm = g;
        }
        ctx.fillStyle = rgba(warm > 0.04 ? mixc(T.fg, T.p, Math.min(1, warm)) : T.fg, a);
        ctx.fillRect(x - rad / 2, y - rad / 2, rad, rad);
      }
    }
    if (wave) {
      const x = G.cx + wave.oc * G.dx(wave.oz), y = G.hz + G.K / wave.oz, r = 40 * Math.max(G.s, 0.5);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(T.p, 0.55 * (1 - wave.age))); g.addColorStop(1, rgba(T.p, 0));
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    scrims(ctx, W, H, T, mask);
  }
  let grain = null;
  function grainPattern(ctx) {
    if (!grain) { grain = document.createElement("canvas"); grain.width = grain.height = 96; const g = grain.getContext("2d"), d = g.createImageData(96, 96);
      for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 10; } g.putImageData(d, 0, 0); }
    return ctx.createPattern(grain, "repeat");
  }
  function drawMolten(ctx, W, H, T, ph, mask) {
    ctx.fillStyle = rgba(T.bg, 1); ctx.fillRect(0, 0, W, H);
    const cols = [T.p, T.c3, T.c4, T.p, T.c3];
    cols.forEach((c, i) => {
      const x = W * (0.68 + 0.18 * Math.sin(ph * 0.7 + i * 1.7)), y = H * (0.34 + 0.2 * Math.cos(ph * 0.5 + i * 2.3)), r = W * (0.22 + 0.06 * Math.sin(i * 1.1 + ph));
      const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(c, 0.13)); g.addColorStop(1, rgba(c, 0));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    });
    ctx.fillStyle = grainPattern(ctx); ctx.fillRect(0, 0, W, H);
    scrims(ctx, W, H, T, mask);
  }
  function drawPlane(ctx, W, H, T, ph, mask) {
    ctx.fillStyle = rgba(T.bg, 1); ctx.fillRect(0, 0, W, H);
    const hz = H * 0.34, cx = W * 0.68, K = (H - hz) * 1.2, s = Math.max(W / 1300, 0.5);
    const g = ctx.createRadialGradient(cx, hz, 0, cx, hz, W * 0.4); g.addColorStop(0, rgba(T.p, 0.14)); g.addColorStop(0.5, rgba(T.c3, 0.05)); g.addColorStop(1, rgba(T.p, 0));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.lineWidth = 1;
    for (let r = 0; r < 34; r++) {
      const z = 1 + r * 0.42, base = hz + K / z; if (base > H + 10) continue;
      ctx.strokeStyle = rgba(T.fg, 0.085 * (1 - r / 34)); ctx.beginPath();
      for (let x = 0; x <= W; x += 12) { const y = base + (Math.sin(x * 0.006 + z * 0.7 + ph) * 9 * s) / z; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
    }
    for (let c = -28; c <= 28; c++) { ctx.strokeStyle = rgba(T.fg, 0.06); ctx.beginPath(); ctx.moveTo(cx, hz); ctx.lineTo(cx + c * 70 * s, H); ctx.stroke(); }
    scrims(ctx, W, H, T, mask);
  }
  const HERO_MASK = { left: [0.3, 0.62], bottom: [0.55, 0.78] };

  function HeroField(canvas) {
    const host = canvas.parentElement, root = canvas.closest(".vxp"), hero = canvas.closest(".hero"), ctx = canvas.getContext("2d");
    const SCALE = 0.5; // render at half resolution: DPR effectively capped well under 1.5
    let T, W, H, wave = null, t = null, visible = false, demo = false;
    function resize() { W = Math.max(1, Math.round(host.offsetWidth * SCALE)); H = Math.max(1, Math.round(host.offsetHeight * SCALE)); canvas.width = W; canvas.height = H; }
    const mask = () => (host.offsetWidth < 768 ? { left: null, bottom: [0.25, 0.5] } : HERO_MASK);
    const frame = () => drawReactive(ctx, W, H, T, wave, mask());
    function init() { T = tokens(host); resize(); frame(); canvas.classList.add("ready"); }
    const can = () => visible && !demo && !document.hidden && !reduced() && host.offsetWidth >= 768;
    function schedule(d) { clearTimeout(t); if (can() && !wave) t = setTimeout(startWave, d != null ? d : 6000 + Math.random() * 4000); }
    function startWave() {
      if (!can()) return schedule();
      const G = geom(W, H), oz = NEAR + (6 + Math.random() * 14) * ROWSTEP, sx = W * (0.68 + Math.random() * 0.22);
      wave = { oz, oc: (sx - G.cx) / G.dx(oz), age: 0 };
      const t0 = performance.now(), D = 3800;
      const step = (now) => {
        if (!can()) { wave = null; frame(); return schedule(); }
        wave.age = (now - t0) / D;
        if (wave.age >= 1) { wave = null; frame(); return schedule(); }
        frame(); setTimeout(() => requestAnimationFrame(step), 33); // ~30fps during a wave, 0fps at rest
      };
      requestAnimationFrame(step);
    }
    root.addEventListener("vx-demo", (e) => { demo = e.detail.playing; if (!demo) schedule(800); }); // the field ripples while the config demo rests
    document.addEventListener("visibilitychange", () => schedule());
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; schedule(); }, { threshold: 0.2 }).observe(hero);
    (window.requestIdleCallback || setTimeout)(init); // after hydration, off the critical path
    return { settle: () => { clearTimeout(t); wave = null; if (T) frame(); }, resume: schedule, retheme: () => { if (!T) return; T = tokens(host); frame(); } };
  }

  // Static concept frames for section 02 (light, dark, and still/reduced)
  function drawMock(el) {
    const cv = el.querySelector("canvas"), ctx = cv.getContext("2d");
    cv.width = el.offsetWidth; cv.height = el.offsetHeight;
    const T = tokens(el), W = cv.width, H = cv.height, still = el.dataset.still != null, m = { left: [0.26, 0.6], bottom: null };
    if (el.dataset.mock === "reactive") {
      const G = geom(W, H), oz = NEAR + 10 * ROWSTEP;
      drawReactive(ctx, W, H, T, still ? null : { oz, oc: (W * 0.78 - G.cx) / G.dx(oz), age: 0.32 }, m);
    } else if (el.dataset.mock === "molten") drawMolten(ctx, W, H, T, still ? 0 : 1.4, m);
    else drawPlane(ctx, W, H, T, still ? 0 : 1.2, m);
  }

  /* ---------- Table */
  function Table(el) {
    const rows = [...el.querySelectorAll("tbody tr")];
    let t = null, visible = false, min = 41;
    function tick() {
      if (!visible || reduced()) return;
      const r = rows[Math.floor(Math.random() * rows.length)];
      min = (min + 1) % 60;
      r.querySelector("[data-u]").textContent = `Dec 14, 2026 9:${String(min).padStart(2, "0")} PM`;
      r.classList.remove("fl8"); void r.offsetWidth; r.classList.add("fl8");
      t = setTimeout(tick, 2600);
    }
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; clearTimeout(t); if (visible) t = setTimeout(tick, 1200); }, { threshold: 0.4 }).observe(el);
    return { settle: () => clearTimeout(t), resume: () => { clearTimeout(t); t = setTimeout(tick, 800); } };
  }

  /* ---------- Control Room reels: play once in view, pause/resume, replay, settle */
  function Reel(el) {
    const R = REELS[el.dataset.reel], codes = [...el.querySelectorAll("[data-rp]")], scs = [...el.querySelectorAll(".reel-sc")];
    const tg = el.querySelector("[data-rtoggle]"), stEl = el.querySelector("[data-rstate]"), idle = stEl.textContent;
    let i = 0, t = null, mode = "settled", visible = false, started = false;
    const leds = (n) => el.querySelectorAll("[data-led]").forEach((l) => l.classList.toggle("on", +l.dataset.led <= n));
    const set = (s) => (stEl.textContent = s);
    function lab() {
      if (mode === "playing" || mode === "holding" || mode === "rewinding") { tg.innerHTML = `${I.pause} Pause`; tg.setAttribute("aria-label", "Pause"); }
      else if (mode === "paused") { tg.innerHTML = `${I.play || I.replay} Resume`; tg.setAttribute("aria-label", "Resume"); }
      else { tg.innerHTML = `${I.replay} Replay`; tg.setAttribute("aria-label", "Replay"); }
    }
    function render(L) { codes.forEach((c, n) => (c.innerHTML = L[n].join(""))); }
    function settle() { clearTimeout(t); mode = "settled"; render(reelFinal(R)); leds(99); el.removeAttribute("aria-busy"); set(idle); lab(); }
    function reset() {
      R.panes.forEach((p, n) => (codes[n].innerHTML = (p.init || []).map((c) => reelLine(typeof c === "string" ? { code: c } : c)).join("")));
      scs.forEach((s) => (s.scrollTop = 0)); leds(0); i = 0;
    }
    function step() {
      if (mode !== "playing" || !visible || reduced()) return;
      if (i >= R.steps.length) {
        el.removeAttribute("aria-busy"); set(idle);
        if (R.loop) { mode = "holding"; lab(); t = setTimeout(rewind, 6500); return; } // same hold as the hero demo
        mode = "ended"; lab(); return;
      }
      const s = R.steps[i++], code = codes[s.p], sc = scs[s.p];
      const h = reelLine(s, s.t ? " typing" : " flash");
      if (s.x != null) code.children[s.x].outerHTML = h;
      else if (s.at != null) code.children[s.at].insertAdjacentHTML("beforebegin", h);
      else code.insertAdjacentHTML("beforeend", h);
      const ln = s.x != null ? code.children[s.x] : s.at != null ? code.children[s.at] : code.lastElementChild;
      if (s.x == null) ln.classList.add("rnew"); // added lines fade and close up on rewind
      const top = ln.offsetTop, bot = top + ln.offsetHeight;
      if (bot > sc.scrollTop + sc.clientHeight || top < sc.scrollTop) sc.scrollTop = Math.max(0, bot - sc.clientHeight + 14);
      const dur = s.t ? Math.max(180, reelLen(s) * 22) : 90;
      if (s.led) setTimeout(() => leds(s.led), dur);
      t = setTimeout(() => { ln.classList.remove("typing"); step(); }, dur + (s.w || (s.t ? 140 : 60)));
    }
    // Rewind: added lines fade, then close up, so the file shrinks back to where it
    // started with no flash; then the reel plays again.
    function rewind() {
      if (!visible || mode !== "holding") return;
      mode = "rewinding"; set("rewinding"); lab();
      el.classList.add("rewinding");
      t = setTimeout(() => { el.classList.remove("rewinding"); play(); }, 950);
    }
    function play() { if (reduced()) return settle(); el.classList.remove("rewinding"); clearTimeout(t); started = true; mode = "playing"; el.setAttribute("aria-busy", "true"); reset(); set("playing"); lab(); t = setTimeout(step, 500); }
    tg.addEventListener("click", () => {
      if (mode === "holding" || mode === "rewinding") { clearTimeout(t); el.classList.remove("rewinding"); mode = "ended"; set(idle); lab(); return; }
      if (mode === "playing") { clearTimeout(t); mode = "paused"; set("paused"); lab(); el.querySelectorAll(".typing").forEach((n) => n.classList.remove("typing")); }
      else if (mode === "paused") { mode = "playing"; set("playing"); lab(); step(); }
      else play();
    });
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (!visible) { clearTimeout(t); return; }
      if (mode === "playing") step();
      else if (mode === "holding") t = setTimeout(rewind, 2500);
      else if (!started) setTimeout(() => visible && !started && play(), 700);
    }, { threshold: 0.4 }).observe(el);
    return { settle, resume: () => {} };
  }
  /* Launch sequence: lines stay laid out; playback hides them, then reveals each
     row's lines in order and lights its step. Plays once; Replay runs it again. */
  function Launch(el) {
    const tg = el.querySelector("[data-rtoggle]"), stEl = el.querySelector("[data-rstate]"), rows = [...el.querySelectorAll(".lrow")];
    const seq = []; rows.forEach((r, n) => r.querySelectorAll(".ln").forEach((ln, j) => seq.push([n, ln, LAUNCH[n][1][j]])));
    let i = 0, t = null, mode = "settled", started = false, visible = false;
    const lab = () => { tg.innerHTML = mode === "playing" ? `${I.pause} Pause` : mode === "paused" ? `${I.play} Resume` : `${I.replay} Replay`; tg.setAttribute("aria-label", mode === "playing" ? "Pause" : mode === "paused" ? "Resume" : "Replay"); };
    const lit = (n) => rows.forEach((r, k) => r.classList.toggle("on", k < n));
    function settle() { clearTimeout(t); mode = "settled"; seq.forEach(([, ln]) => ln.classList.remove("pend", "typing")); lit(99); stEl.textContent = "sequence complete"; el.removeAttribute("aria-busy"); lab(); }
    function step() {
      if (mode !== "playing" || !visible) return;
      if (i >= seq.length) { mode = "ended"; lit(99); stEl.textContent = "sequence complete"; el.removeAttribute("aria-busy"); lab(); return; }
      const [n, ln, d] = seq[i++], last = !seq[i] || seq[i][0] !== n;
      ln.classList.remove("pend"); if (d.t) { ln.style.setProperty("--n", Math.max(1, reelLen(d))); ln.classList.add("typing"); } else ln.classList.add("flash");
      const dur = d.t ? Math.max(180, reelLen(d) * 22) : 90;
      t = setTimeout(() => { ln.classList.remove("typing"); if (last) lit(n + 1); step(); }, dur + (last ? 420 : 160));
    }
    function play() { if (reduced()) return settle(); clearTimeout(t); started = true; mode = "playing"; i = 0; lit(0); seq.forEach(([, ln]) => { ln.classList.remove("flash", "typing"); ln.classList.add("pend"); }); stEl.textContent = "playing"; el.setAttribute("aria-busy", "true"); lab(); t = setTimeout(step, 500); }
    tg.addEventListener("click", () => { if (mode === "playing") { clearTimeout(t); mode = "paused"; stEl.textContent = "paused"; lab(); } else if (mode === "paused") { mode = "playing"; stEl.textContent = "playing"; lab(); step(); } else play(); });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (!visible) { clearTimeout(t); return; } if (mode === "playing") step(); else if (!started) setTimeout(() => visible && !started && play(), 700); }, { threshold: 0.4 }).observe(el);
    return { settle, resume: () => {} };
  }
  /* Home rail, terminal and readout follow the hero demo's saves. */
  function Rail(vxp) {
    const v = (k) => vxp.querySelector(`[data-rv="${k}"]`), ro = (k) => vxp.querySelector(`[data-ro="${k}"]`), log = vxp.querySelector("[data-log]");
    if (!log) return;
    const sc = log.closest(".reel-sc");
    // Telemetry values: each sits in a fixed-width slot, so the rail never
    // reflows. A new value flashes; one longer than its slot scrolls back and
    // forth inside it (a marquee) instead of being cut off.
    const set = (k, txt) => {
      const box = v(k); if (!box) return;
      const inner = box.querySelector(".rv-in");
      if (inner.textContent === txt) return;
      inner.textContent = txt; box.title = txt;
      box.classList.remove("tick", "mq"); void box.offsetWidth; box.classList.add("tick");
      const ov = inner.scrollWidth - box.clientWidth;
      if (ov > 1) { box.style.setProperty("--ov", ov + "px"); box.style.setProperty("--mqt", Math.max(4, ov / 12) + "s"); box.classList.add("mq"); }
    };
    const add = (txt, ok) => { log.insertAdjacentHTML("beforeend", `<span class="ln flash"><span class="in"><span class="out${ok ? " ok" : ""}">${txt}</span></span></span>`); sc.scrollTop = sc.scrollHeight; };
    vxp.addEventListener("vx-pl", (e) => {
      const d = e.detail;
      if (d.type === "play") { log.innerHTML = ""; add("[vex] Config found: src/vexcms/vex.config.server.ts"); add("[vex] Schema up to date (no changes)"); add("[vex] Watching 8 files for changes..."); set("state", "watching"); set("save", "—"); }
      if (d.type === "typing") set("state", "watching");
      if (d.type === "save") { set("state", "regenerating"); set("save", `posts.ts · ${d.k}`); add("[vex] Generated vex.types.ts"); }
      if (d.type === "regen") { set("state", "watching"); set("ms", `${d.ms} ms`); add("[vex] Regenerated convex/vex.schema.ts", true); }
      if (d.type === "pause") set("state", "paused");
      if (d.type === "end" || d.type === "pause") set("state", d.type === "end" ? "watching" : "paused");
      if (d.cfg != null) { ro("cfg").textContent = d.cfg; ro("sch").textContent = d.sch; ro("form").textContent = d.form; }
    });
  }
  document.querySelectorAll(".vxp.cr").forEach(Rail);
  document.querySelectorAll('[data-demo="pipeline"]').forEach((el) => demos.push(Pipeline(el)));
  document.querySelectorAll('[data-demo="reel"]').forEach((el) => demos.push(Reel(el)));
  document.querySelectorAll('[data-demo="launch"]').forEach((el) => demos.push(Launch(el)));
  const fields = [];
  document.querySelectorAll("canvas[data-field]").forEach((c) => { const f = HeroField(c); fields.push(f); demos.push(f); });
  const drawMocks = () => document.querySelectorAll("[data-mock]").forEach(drawMock);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawMocks); else drawMocks();
  document.querySelectorAll('[data-demo="table"]').forEach((el) => demos.push(Table(el)));

  document.querySelectorAll('[data-demo="fx"]').forEach((el) => FieldExplorer(el));
  document.querySelectorAll("[data-rmf]").forEach((g) => g.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
    g.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    const rm = g.closest(".sec").querySelector(".rm"); rm.dataset.f = b.dataset.f; rm.classList.toggle("only", b.dataset.f !== "all");
  })));
  document.querySelectorAll("[data-optin]").forEach((c) => c.addEventListener("change", () => { c.closest("form").querySelector("[data-dn]").disabled = !c.checked; }));
  // One shared, persisted package-manager choice for every install row and terminal.
  // (In the app: a cookie, so the server renders the chosen command and nothing changes after paint.)
  function setPm(pm) {
    if (!PMS[pm]) pm = "pnpm";
    curPm = pm;
    try { localStorage.setItem("vex-pm", pm); } catch (e) {}
    document.querySelectorAll("[data-pmsel]").forEach((sel) => (sel.value = pm));
    document.querySelectorAll("[data-cmd], [data-pm-cmd]").forEach((c) => (c.textContent = PMS[pm]));
  }
  document.querySelectorAll("[data-pmsel]").forEach((sel) => sel.addEventListener("change", () => setPm(sel.value)));
  let savedPm = "pnpm"; try { savedPm = localStorage.getItem("vex-pm") || "pnpm"; } catch (e) {}
  setPm(savedPm);

  /* Accordions. FAQ items are rendered closed and are real accordions at every
     width (no script needed). The other groups are phones only: rendered open, under
     768px they close (except data-mob-open), above that they are static. In the app
     this runs as an inline script before first paint, so there is no layout shift. */
  document.querySelectorAll(".vx").forEach((vx) => {
    const phone = vx.offsetWidth < 768;
    vx.querySelectorAll("details.acc:not(.qa)").forEach((d) => {
      const sum = d.querySelector("summary");
      if (phone) { d.open = d.hasAttribute("data-mob-open"); }
      else {
        d.open = true; d.classList.add("static"); sum.setAttribute("tabindex", "-1");
        sum.addEventListener("click", (e) => e.preventDefault());
      }
    });
  });

  /* doc controls */
  function seg(name, apply) {
    document.querySelectorAll(`[data-ctl="${name}"] button`).forEach((b) => b.addEventListener("click", () => {
      b.parentElement.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      apply(b.dataset.v);
    }));
  }
  seg("theme", (v) => { root.dataset.theme = v; fields.forEach((f) => f.retheme()); });
  seg("motion", (v) => { root.dataset.motion = v; demos.forEach((d) => (v === "reduce" ? d.settle() : d.resume())); });
  seg("zoom", (v) => { const z = { fit: [0.62, 0.82], big: [1, 1] }[v]; root.style.setProperty("--zd", z[0]); root.style.setProperty("--zm", z[1]); });
  if (reduced()) document.querySelectorAll('[data-ctl="motion"] button').forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === "reduce")));
})();
