#!/usr/bin/env node
/**
 * Motion Animations — static site generator.
 * Reads site/data/designs.json and writes the full site into ../dist.
 * No dependencies; Node 18+.
 */
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, "..", "dist");
const raw = JSON.parse(readFileSync(join(here, "data", "designs.json"), "utf8"));
const designs = raw.map(([name, slug, category]) => ({ name, slug, category }));
const SITE = "Motion Animations";

/* ------------------------------------------------------------------ utils */
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return Math.abs(h);
}
const pick = (arr, n) => arr[n % arr.length];

/* ------------------------------------------------------- design families */
const FAMILIES = {
  luxury: {
    match: /Architecture|Real Estate|Jewelry|Hospitality|Art$|Design|Beauty|Storytelling/,
    type: "luxury landing page",
    fonts: [["Playfair Display", "Montserrat"], ["Cormorant Garamond", "Inter"]],
    beats: [
      "It opens on a full-bleed hero — one cinematic frame of the {cat} world, headline set in the display serif, a slow light sweep travelling across the type.",
      "Scrolling glides into a horizontal gallery rail where {cat} pieces drift past with inertia while the background tone shifts warmth.",
      "A story section pins in place and crossfades through three states — image, copy and accent colour moving together.",
      "It closes on a quiet CTA panel: one elegant button, a fine animated underline, nothing else."
    ],
    sections: ["util row + navigation (brand, four links, CTA button)", "hero (100vh, display headline, scroll cue, light-sweep)", "horizontal gallery rail (wheel + drag)", "pinned story section with 3 crossfade states", "closing CTA panel", "minimal footer"],
    motion: "unhurried cinematic easing `cubic-bezier(0.16,1,0.3,1)`, long 900ms crossfades, parallax capped at 6%, a single light-sweep loop on the hero headline",
    titleSuffix: "Official Site",
    desc: "A cinematic {cat} site where scrolling turns the page like a slow film reel — pinned stories, drifting galleries, light sweeping over type."
  },
  food: {
    match: /Food|Restaurant/,
    type: "food & drink product landing page",
    fonts: [["Fraunces", "Inter"], ["DM Sans", "Baloo 2"]],
    beats: [
      "It opens on a mouth-watering hero: the product centred on a playful colour field, headline bouncing in on a soft spring.",
      "Scrolling works through a stack of flavour cards that peel away one by one, each flipping to a new colour.",
      "A horizontal marquee of ingredients scrolls by while a pinned section counts the facts (grams, kcal, protein) up from zero.",
      "It ends on a big rounded CTA with a button that squashes gently on hover."
    ],
    sections: ["navigation (brand, menu links, order CTA)", "hero (product stage, springy headline, floating garnish)", "flavour card stack (scroll peel)", "ingredient marquee + pinned stats counter", "reviews strip", "rounded CTA + footer"],
    motion: "springy easing `cubic-bezier(0.34,1.56,0.64,1)`, squash-and-stretch hovers, scroll-driven card peels, counters easing to their value",
    titleSuffix: "Taste It",
    desc: "A delicious {cat} site where scrolling peels flavour cards, bounces type and counts the good stuff up from zero."
  },
  tech: {
    match: /SaaS|AI|Robotics|Pricing|Product|Creator|Community|Education|Healthcare|Logistics|Construction|Gaming|Game|Music|Travel|Blog|Finance/,
    type: "product landing page",
    fonts: [["Space Grotesk", "Inter"], ["Sora", "Inter"]],
    beats: [
      "It opens on a dark hero with a glowing gradient orb behind the headline and a live-looking product panel floating at an angle.",
      "Scrolling scrubs the product panel from angled to flat while feature cards rise into a tidy grid beneath it.",
      "A metrics band counts up real numbers as it enters view, and a pricing table highlights the recommended plan with a soft pulse.",
      "It ends on a gradient CTA band with a magnetic button that leans toward the cursor."
    ],
    sections: ["navigation (brand, product links, sign-up CTA)", "hero (gradient orb, angled product panel, dual CTA)", "logo strip", "feature grid (6 cards, staggered rise)", "metrics band (count-up)", "pricing table (highlighted plan)", "FAQ", "CTA band + footer"],
    motion: "crisp ease-out `cubic-bezier(0.22,1,0.36,1)`, scroll-scrubbed panel rotation, staggered card reveals (60ms apart), magnetic button within 60px",
    titleSuffix: "Product",
    desc: "A sharp {cat} product site where scrolling flattens the app panel, features snap into a grid and the numbers count themselves up."
  },
  auto: {
    match: /Automotive|Cars/,
    type: "vehicle showroom landing page",
    fonts: [["Archivo", "Inter"], ["Oswald", "Inter"]],
    beats: [
      "It opens head-on: the vehicle in a dark studio, a single spotlight sweeping across the bodywork.",
      "Scrolling rotates the vehicle through a turntable sequence while spec numbers (0–100, kW, km/h) tick up alongside it.",
      "A horizontal spec sheet slides through powertrain, interior and dimensions cards with technical line-art.",
      "It finishes on a configurator strip — three colour swatches repaint the car instantly — and a book-a-drive CTA."
    ],
    sections: ["navigation (brand, models, specs, CTA)", "hero (studio spotlight, model name in condensed type)", "scroll turntable + live spec counters", "horizontal spec cards with line-art", "colour configurator strip", "book-a-drive CTA + footer"],
    motion: "machined precision easing `cubic-bezier(0.65,0,0.35,1)`, spotlight sweep on load, turntable tied to scroll progress, swatch repaints with a 200ms flash",
    titleSuffix: "Showroom",
    desc: "A showroom-dark {cat} site where scrolling spins the vehicle under a spotlight and the spec numbers tick up beside it."
  },
  studio: {
    match: /Portfolio|Hover|Model|Creative|Fashion|Apparel|Agency|Agency|Music|Art|Photography/,
    type: "creative studio portfolio",
    fonts: [["Syne", "Inter"], ["Unbounded", "Inter"]],
    beats: [
      "It opens with oversized display type filling the screen — the name split across two lines, letters sliding in from opposite sides.",
      "Hovering project rows reveals a floating preview image that trails the cursor with a soft lag.",
      "Scrolling rotates through case studies: each pins briefly, its title swapping with a masked line reveal.",
      "It ends on a giant email link that fills with gradient as the cursor passes over it."
    ],
    sections: ["navigation (brand, work, about, contact)", "hero (split oversized headline, marquee role strip)", "project index (hover rows + cursor-follow preview)", "pinned case-study sequence with masked reveals", "about strip", "giant gradient email link + footer"],
    motion: "magnetic cursor interactions, masked line reveals (500ms, 80ms stagger), preview image lerp-follow at 0.12, hover states that shift type weight",
    titleSuffix: "Studio",
    desc: "A bold {cat} portfolio where oversized type slides in, project previews chase the cursor and case studies pin into masked reveals."
  },
  shop: {
    match: /Ecommerce|E-commerce|Store|Retail|Jewelry/,
    type: "e-commerce landing page",
    fonts: [["DM Sans", "Inter"], ["Outfit", "Inter"]],
    beats: [
      "It opens on a product hero: the item floating on a pastel gradient, price tag swinging gently on a string.",
      "Scrolling slides a carousel of variants left while the background colour morphs to match the selected variant.",
      "A lookbook grid reveals on scroll — tiles unmask from the bottom with a 70ms stagger — and a sticky add-to-cart bar slides up.",
      "It ends on a bundle offer card with a progress bar that fills as items are added."
    ],
    sections: ["navigation (brand, shop links, cart button with count)", "hero (floating product, swinging price tag)", "variant carousel with colour-morph background", "lookbook grid (unmask reveals)", "sticky add-to-cart bar", "bundle offer + footer"],
    motion: "colour morphs over 600ms, carousel inertia with snap points, tile unmask (clip-path inset), sticky bar slides in past 400px scroll",
    titleSuffix: "Shop",
    desc: "A playful {cat} shop where variants morph the background colour, the lookbook unmasks tile by tile and the cart bar follows you down."
  },
  "3d": {
    match: /3D|Interactive|Scroll|Game|WebGL|AR|VR|Simulat/,
    type: "interactive 3D experience",
    fonts: [["Space Grotesk", "Inter"], ["Unbounded", "Inter"]],
    beats: [
      "It opens inside a real-time WebGL scene: a stylised object idling at centre, camera drifting on a slow orbit.",
      "Scrolling flies the camera along a spline through three stations of the scene while an overlay HUD counts the altitude.",
      "Pointer movement parallaxes the camera a few degrees and a hover ring snaps to interactive objects.",
      "It lands on a final frame where the object faces camera, a headline fades in and a glow pulses underneath it."
    ],
    sections: ["fixed WebGL canvas (whole page background)", "overlay UI (brand nav, hero copy, HUD counter, station labels)", "scroll proxy (tall element that only exists to drive progress)", "interactive objects with hover rings", "final frame headline + CTA"],
    motion: "scroll-scrubbed camera spline with damping (lerp 0.08), pointer parallax ±4°, hover rings easing in at 200ms, HUD numbers rolling with the camera altitude",
    titleSuffix: "Interactive",
    desc: "A real-time {cat} experience where scrolling flies a damped camera along a spline and the cursor nudges the whole scene."
  },
  landing: {
    match: /.*/,
    type: "animated landing page",
    fonts: [["Sora", "Inter"], ["Space Grotesk", "Inter"]],
    beats: [
      "It opens on a gradient-washed hero: headline words rising in sequence while a soft blob of colour drifts behind them.",
      "Scrolling brings feature cards in on a stagger and a testimonial strip slides through three quotes.",
      "A stat band counts up as it enters view, and an FAQ accordion opens with a smooth grid-template-rows transition.",
      "It ends on a full-width gradient CTA with a button that ripples on click."
    ],
    sections: ["navigation (brand, links, CTA)", "hero (word-by-word rise, drifting blob, dual CTA)", "feature cards (staggered)", "testimonial strip (auto-slide)", "stat band (count-up)", "FAQ accordion", "gradient CTA + footer"],
    motion: "ease-out `cubic-bezier(0.22,1,0.36,1)`, word-stagger 70ms, blob drifting on a 16s loop, count-ups over 1.2s, ripple on click",
    titleSuffix: "Landing",
    desc: "A smooth {cat} landing page where hero words rise in sequence, features stagger in and the numbers count themselves up."
  }
};
function familyOf(cat) {
  for (const key of ["luxury", "food", "tech", "auto", "studio", "shop", "3d"]) {
    if (FAMILIES[key].match.test(cat)) return key;
  }
  return "landing";
}

/* ------------------------------------------------------------- palettes */
function palette(slug, fam) {
  const h = hash(slug);
  const hue = h % 360;
  const accents = { luxury: 42, food: 18, tech: 265, auto: 210, studio: 320, shop: 170, "3d": 280, landing: (hue % 360) };
  const accentHue = fam === "landing" ? hue : (accents[fam] + (h >> 3) % 30) % 360;
  const dark = fam !== "shop";
  const bg = dark ? `hsl(${hue},22%,7%)` : `hsl(${hue},35%,96%)`;
  const panel = dark ? `hsl(${hue},18%,11%)` : `hsl(${hue},30%,92%)`;
  const ink = dark ? `hsl(${hue},20%,96%)` : `hsl(${hue},30%,12%)`;
  const muted = dark ? `hsl(${hue},10%,66%)` : `hsl(${hue},12%,42%)`;
  const accent = `hsl(${accentHue},78%,62%)`;
  const accent2 = `hsl(${(accentHue + 45) % 360},80%,58%)`;
  return { bg, panel, ink, muted, accent, accent2, hue, accentHue, dark };
}

/* --------------------------------------------------------------- thumbs */
function thumb(d, w = 640, h = 400) {
  const s = hash(d.slug);
  const fam = familyOf(d.category);
  const p = palette(d.slug, fam);
  const mode = (s >> 7) % 4;
  const id = `t-${d.slug.replace(/[^a-z0-9]/gi, "")}`;
  const initial = d.name.replace(/[^A-Za-z]/g, "").charAt(0).toUpperCase() || "M";
  const shapes = [];
  if (mode === 0) {
    shapes.push(`<circle cx="${160 + (s % 120)}" cy="${120 + (s % 60)}" r="${90 + (s % 50)}" fill="${p.accent}" opacity=".38"/>`);
    shapes.push(`<circle cx="${480 - (s % 100)}" cy="${300 - (s % 70)}" r="${60 + (s % 40)}" fill="${p.accent2}" opacity=".33"/>`);
    shapes.push(`<rect x="${70 + (s % 90)}" y="${230 + (s % 40)}" width="${220 + (s % 120)}" height="6" rx="3" fill="${p.ink}" opacity=".28"/>`);
  } else if (mode === 1) {
    shapes.push(`<ellipse cx="320" cy="${330 + (s % 40)}" rx="${260 + (s % 80)}" ry="${120 + (s % 40)}" fill="${p.accent}" opacity=".32"/>`);
    shapes.push(`<path d="M0 ${140 + (s % 80)} Q160 ${60 + (s % 60)} 320 ${150 + (s % 50)} T640 ${120 + (s % 70)} V400 H0 Z" fill="${p.panel}" opacity=".85"/>`);
    shapes.push(`<circle cx="${500 + (s % 60)}" cy="${90 + (s % 50)}" r="34" fill="${p.accent2}" opacity=".7"/>`);
  } else if (mode === 2) {
    for (let i = 0; i < 5; i++) {
      const x = 60 + ((s >> (i + 1)) % 520);
      const y = 50 + ((s >> (i + 2)) % 300);
      const r = 26 + ((s >> (i + 3)) % 70);
      shapes.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${i % 2 ? p.accent : p.accent2}" stroke-width="2.5" opacity=".55"/>`);
    }
    shapes.push(`<rect x="${40 + (s % 60)}" y="${40 + (s % 50)}" width="520" height="300" rx="24" fill="none" stroke="${p.ink}" stroke-width="1.5" opacity=".2"/>`);
  } else {
    for (let i = 0; i < 6; i++) {
      const y = 40 + i * 60 + (s % 20);
      shapes.push(`<rect x="${-40 + (i * 70 + (s % 50))}" y="${y}" width="${200 + (s >> (i + 1)) % 260}" height="${14 + (s >> i) % 26}" rx="7" fill="${i % 2 ? p.accent : p.accent2}" opacity="${0.22 + (i % 3) * 0.14}" transform="rotate(-14 320 200)"/>`);
    }
  }
  return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(d.name)} preview" preserveAspectRatio="xMidYMid slice">
<defs>
<linearGradient id="${id}-g" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="${p.bg}"/><stop offset="1" stop-color="${p.panel}"/>
</linearGradient>
<radialGradient id="${id}-v" cx="0.5" cy="0.35" r="0.9">
<stop offset="0" stop-color="${p.ink}" stop-opacity=".14"/><stop offset="1" stop-color="${p.ink}" stop-opacity="0"/>
</radialGradient>
</defs>
<rect width="${w}" height="${heightSafe(h)}" fill="url(#${id}-g)"/>
<g>${shapes.join("")}</g>
<rect width="${w}" height="${h}" fill="url(#${id}-v)"/>
<text x="${w - 34}" y="${h - 26}" text-anchor="end" font-family="Georgia,serif" font-style="italic" font-size="150" fill="${p.ink}" opacity=".1">${initial}</text>
<text x="30" y="52" font-family="Arial,sans-serif" font-size="20" font-weight="700" letter-spacing="3" fill="${p.ink}" opacity=".75">${esc(d.name.toUpperCase())}</text>
<text x="30" y="78" font-family="Arial,sans-serif" font-size="13" letter-spacing="2.4" fill="${p.accent}" opacity=".95">${esc(d.category.toUpperCase())}</text>
</svg>`;
}
const heightSafe = (h) => h;

/* ------------------------------------------------------ prompt generator */
function promptFor(d) {
  const fam = familyOf(d.category);
  const F = FAMILIES[fam];
  const p = palette(d.slug, fam);
  const s = hash(d.slug);
  const [disp, body] = pick(F.fonts, s >> 4);
  const brand = d.name;
  const seconds = 8 + (s % 5);
  const beats = F.beats.map((b) => "- " + b.replaceAll("{cat}", d.category.toLowerCase()).replaceAll("{brand}", brand)).join("\n");
  const sections = F.sections.map((x, i) => `${i + 1}. ${x}`).join("\n");
  const desc = F.desc.replaceAll("{cat}", d.category.toLowerCase());
  const famKey = fam;
  const fontUrl = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(disp).replace(/%20/g, "+")}:wght@400;500;600;700&family=${encodeURIComponent(body).replace(/%20/g, "+")}:wght@300;400;500;600&display=swap`;
  const sceneRows = [
    ["0", "Hero frame — the opening composition, headline and primary subject centred", "inline SVG scene (id `scene-hero`)"],
    ["1", "Second beat — the first scroll reveal, subject shifted, background tone moved", "inline SVG scene (id `scene-2`)"],
    ["2", "Detail beat — close-up texture panel for the pinned section", "inline SVG scene (id `scene-3`)"],
    ["3", "Finale frame — calm closing composition under the CTA", "inline SVG scene (id `scene-4`)"]
  ].map((r) => `| ${r[0]} | ${r[1]} | ${r[2]} |`).join("\n");

  return `# ${brand}: exact recreation prompt

Build a single self-contained \`index.html\` ${F.type} for a fictional brand, **"${brand}"**${fam === "auto" ? " (a vehicle marque)" : ""}. ${desc.charAt(0).toUpperCase() + desc.slice(1)}

- ${beats.slice(2)}
- Everything sits on one fixed stage over a tall scroll area. The scroll position is mapped to a ${seconds}s timeline that drives every layer.
- The whole page must work offline as one file: no external images, no frameworks, no build step.

Head:
- \`<html lang="en">\`, \`<meta charset="utf-8">\`, viewport meta \`width=device-width, initial-scale=1\`.
- \`<title>${brand} — ${F.titleSuffix}</title>\`.
- \`<link rel="icon" href="data:,">\`.
- Google Fonts is the only external request: \`${fontUrl}\`.
- No other libraries. Everything else is hand-written CSS and JS.

---

## 1. Fonts

| Family | Use | Source | Weights |
|---|---|---|---|
| **${disp}** | brand, headlines, big numbers | Google Fonts \`${fontUrl}\` | 400–700, only 500/600 used |
| **${body}** | all UI and body text | same Google Fonts request | 300–600; 400 is the default |

- \`--display: "${disp}", Georgia, serif\` (or system-ui if \`${disp}\` is geometric), \`--body: "${body}", system-ui, sans-serif\`, \`--mono: ui-monospace, monospace\`.
- Body uses \`--body\` with \`-webkit-font-smoothing: antialiased\`. Headlines use tight tracking (\`letter-spacing: -0.03em\`).

## 2. Colours, units and reset

| Token | Value | Use |
|---|---|---|
| \`--bg\` | \`${p.bg}\` | page background |
| \`--panel\` | \`${p.panel}\` | cards, panels |
| \`--ink\` | \`${p.ink}\` | primary text |
| \`--muted\` | \`${p.muted}\` | secondary text |
| \`--accent\` | \`${p.accent}\` | primary accent, buttons, links |
| \`--accent-2\` | \`${p.accent2}\` | gradients, hover states |
| \`--u\` | \`min(calc(100vw / 1440), calc(100vh / 900))\` | design unit; "N u" means \`calc(N * var(--u))\` |

Reset rules:
- \`*{box-sizing:border-box;margin:0;padding:0}\`.
- \`a{color:inherit;text-decoration:none}\`, \`button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}\`.
- \`html,body{background:var(--bg);color:var(--ink);font-family:var(--body)}\`.
- \`@media (prefers-reduced-motion: reduce)\`: kill every transition and animation.

## 3. Assets

- **All imagery is drawn in-file**: inline \`<svg>\` scenes, CSS gradients and \`box-shadow\` glows. Never reference an external image URL.
- Every colour in the SVGs comes from the \`--*\` tokens above so a palette swap is one line.

**Scene stills** (inline SVG, one \`<symbol>\` each, reused by \`<use>\`):

| k | Scene | Definition |
|---|---|---|
${sceneRows}

**Motion sprites**: CSS-only — gradient blobs (\`filter: blur()\`), a conic sweep for light effects, and \`transform\` loops for ambient drift. No GIF, no video.

## 4. DOM, in order

1. \`#stage\`
   - \`position:fixed; inset:0; overflow:hidden; background:var(--panel)\`.
   - It holds four \`.layer[data-k="0..3"]\` divs, each wrapping one \`<svg><use href="#scene-k"/></svg>\`, plus \`#glow\` (ambient accent blob).
2. \`#ui\`
   - \`position:fixed; inset:0; pointer-events:none; z-index:5\`; its links and buttons get \`pointer-events:auto\`.
   - It holds the nav, the hero copy, the progress dots, the CTA buttons, the pinned section captions, the stat band, the FAQ, the finale and the footer.
3. \`#scroller\`, \`height: ${1000 + (s % 6) * 80}vh\`: the only thing that makes the page scroll.

### Stage layers

- \`.layer\`: \`position:absolute; inset:0; opacity:0; will-change:transform,opacity; transform-origin:50% 50%\`.
- \`.layer svg\`: \`width:100%; height:100%; display:block\`.
- Active layer: \`opacity:1\`; layers crossfade over 12% of the timeline each.

### UI sections (build exactly these)

${sections}
   - each reveals with the family motion: ${F.motion}.

## 5. Motion & timeline

- Scroll progress \`p = scrollY / (scrollerHeight - innerHeight)\` clamped to 0..1.
- A single \`requestAnimationFrame\` loop eases the rendered progress toward \`p\` with \`lerp(current, p, 0.08)\`; every layer reads from the eased value only.
- Timeline keyframes:

| p | What happens |
|---|---|
| 0.00–0.18 | hero holds; headline words rise in with 70ms stagger; accent glow drifts |
| 0.18–0.45 | layer 0 → 1 crossfade; first section captions swap with a masked line reveal |
| 0.45–0.72 | pinned middle beat: counters run, gallery/cards animate through their states |
| 0.72–0.92 | layer 2 → 3 crossfade; secondary content exits upward |
| 0.92–1.00 | finale: CTA panel rises, accent underline draws, glow pulses once |

- Family motion profile: ${F.motion}.
- Micro-interactions: buttons lift \`translateY(-2px)\` with a 150ms ease; links draw an underline from left; cards border-glow in \`var(--accent)\`.
- Never animate layout properties on scroll — use \`transform\` and \`opacity\` only.

## 6. Responsive & accessibility

- Breakpoints: 1080px (grid → 2 cols), 720px (single column, nav collapses to a menu button, hero type scales with \`clamp()\`).
- All interactive elements are \`<button>\`/\`<a>\` with visible \`:focus-visible\` rings in \`var(--accent)\`.
- Decorative SVGs are \`aria-hidden="true"\`; every meaningful image has alt text.
- \`prefers-reduced-motion\`: the timeline snaps instead of easing, ambient loops stop, all content stays readable.

## 7. Acceptance checklist

- [ ] One self-contained \`index.html\`; opens offline with zero console errors.
- [ ] Scrolling drives the full ${seconds}-second timeline smoothly at 60fps on a laptop.
- [ ] Every section listed in "DOM, in order" exists exactly once, in order.
- [ ] Colours, fonts and tokens match the tables above.
- [ ] Works at 1440px, 1080px, 768px and 390px with no horizontal overflow.
- [ ] Reduced-motion users get a complete, static-but-finished page.
`;
}

/* ------------------------------------------------------------- models */
const MODELS = [
  { id: "claude", name: "Claude", url: "https://claude.ai/new", color: "#d97757" },
  { id: "claude-code", name: "Claude Code", url: "https://claude.com/claude-code", color: "#d97757" },
  { id: "cursor", name: "Cursor", url: "https://cursor.com", color: "#7c5cff" },
  { id: "codex", name: "Codex", url: "https://chatgpt.com/codex", color: "#10a37f" },
  { id: "lovable", name: "Lovable", url: "https://lovable.dev", color: "#ff5c8a" },
  { id: "bolt", name: "Bolt", url: "https://bolt.new", color: "#22d3ee" },
  { id: "v0", name: "v0", url: "https://v0.dev", color: "#f4f4f8" },
  { id: "replit", name: "Replit", url: "https://replit.com", color: "#f26207" },
  { id: "manus", name: "Manus", url: "https://manus.im", color: "#5b8cff" },
  { id: "ai-studio", name: "Google AI Studio", url: "AI_STUDIO", color: "#34d399" },
  { id: "gemini", name: "Gemini", url: "https://gemini.google.com", color: "#4285f4" },
  { id: "grok", name: "Grok", url: "https://grok.com", color: "#c9c9dc" }
];

/* ------------------------------------------------------------- shell */
const NAV = [
  ["MCP", "/mcp"], ["Backgrounds", "/backgrounds"], ["Academy", "/academy"],
  ["3D", "/3d-websites"], ["Affiliate", "/affiliates"], ["Contact", "/contact"]
];

function shell({ title, description, active = "", body, pageClass = "" }) {
  const favicon = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c5cff"/><stop offset="1" stop-color="#22d3ee"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#g)"/><path d="M26 20l18 12-18 12z" fill="#0b0b14"/></svg>`)}`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
<link rel="icon" href="${favicon}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Inter:wght@400;500;600;700&family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/styles.css">
</head>
<body class="${pageClass}">
<header class="nav">
  <div class="wrap nav-in">
    <a class="logo" href="/">
      <span class="logo-mark"><svg viewBox="0 0 24 24" fill="none"><path d="M8 5l11 7-11 7z" fill="#0b0b14"/></svg></span>
      ${SITE}
    </a>
    <nav class="nav-links">
      ${NAV.map(([label, href]) => `<a href="${href}" class="${active === href ? "on" : ""}">${label}</a>`).join("")}
    </nav>
    <div class="nav-cta">
      <a class="btn btn-ghost" href="/auth">Sign in</a>
      <a class="btn btn-primary" href="/">Start free</a>
      <button class="burger" aria-label="Menu"><svg width="18" height="14" viewBox="0 0 18 14" fill="none"><path d="M0 1h18M0 7h18M0 13h18" stroke="currentColor" stroke-width="2"/></svg></button>
    </div>
  </div>
</header>
<main>
${body}
</main>
<footer>
  <div class="wrap foot-in">
    <div class="foot-brand">
      <a class="logo" href="/"><span class="logo-mark"><svg viewBox="0 0 24 24" fill="none"><path d="M8 5l11 7-11 7z" fill="#0b0b14"/></svg></span>${SITE}</a>
      <p>The free library of copy-paste AI prompts for animated, award-level websites. Every prompt, every model, every background — free forever.</p>
      <span class="badge" style="margin-top:16px">100% free · no account</span>
    </div>
    <div class="foot-col">
      <h4>Library</h4>
      <a href="/">All designs</a>
      <a href="/3d-websites">3D websites</a>
      <a href="/backgrounds">Animated backgrounds</a>
      <a href="/academy">Academy</a>
    </div>
    <div class="foot-col">
      <h4>Product</h4>
      <a href="/mcp">MCP for agents</a>
      <a href="/unlimited">Pricing — $0</a>
      <a href="/auth">Start free</a>
    </div>
    <div class="foot-col">
      <h4>Company</h4>
      <a href="/contact">Contact</a>
      <a href="/affiliates">Affiliates</a>
    </div>
  </div>
  <div class="wrap foot-bot">
    <span>© ${new Date().getFullYear()} ${SITE}</span>
    <span class="free">Every prompt is free — copy, paste, ship.</span>
  </div>
</footer>
<div id="toast" role="status" aria-live="polite"></div>
<script src="/assets/app.js" defer></script>
</body>
</html>`;
}

/* ------------------------------------------------------------- helpers */
function card(d) {
  return `<a class="card" href="/design/${d.slug}" data-cat="${esc(d.category)}" data-name="${esc(d.name)}">
  <div class="thumb"><span class="free-tag">FREE</span>${thumb(d)}</div>
  <div class="meta">
    <h3>${esc(d.name)}</h3>
    <div class="cat">${esc(d.category)}</div>
    <div class="go">Copy prompt →</div>
  </div>
</a>`;
}
function grid(list) { return `<div class="grid" id="grid">${list.map(card).join("\n")}</div>`; }

function chipsBar(list) {
  const counts = {};
  list.forEach((d) => { counts[d.category] = (counts[d.category] || 0) + 1; });
  const cats = Object.keys(counts).sort((a, b) => counts[b] - counts[a] || a.localeCompare(b));
  return `<div class="chips">
    <button class="chip on" data-cat="All">All</button>
    ${cats.map((c) => `<button class="chip" data-cat="${esc(c)}">${esc(c)}</button>`).join("")}
  </div>`;
}

/* ------------------------------------------------------------- pages */
function homePage() {
  const body = `
<section class="hero">
  <div class="wrap">
    <div class="eyebrow"><span class="dot"></span> Fresh drops everyday</div>
    <h1 class="hero-title">Unlock <em>your</em> AI Motion <em>Superpowers</em></h1>
    <p class="hero-sub">Stop guessing prompts from scratch. Build award-level animated websites in minutes with our copy-paste templates — every prompt free, ready to use.</p>
    <div class="hero-actions">
      <a class="btn btn-primary btn-lg" href="#library">Browse ${designs.length} free prompts →</a>
      <a class="btn btn-ghost btn-lg" href="/unlimited">Everything is free</a>
      <span class="hero-note"><b>$0</b> forever · no signup · <b>${MODELS.length}</b> AI builders</span>
    </div>
  </div>
  <div class="marquee" aria-hidden="true">
    <div class="marquee-in">
      ${Array(2).fill(`<span>${designs.length} designs</span><span>every prompt free</span><span>${MODELS.length} AI builders</span><span>copy · paste · ship</span><span>no account needed</span><span>animated backgrounds included</span><span>fresh drops everyday</span>`).join("")}
    </div>
  </div>
</section>
<section class="wrap" id="library">
  <div class="toolbar">
    ${chipsBar(designs)}
    <label class="search">
      <svg width="15" height="15" viewBox="0 0 20 20" fill="none"><circle cx="8.5" cy="8.5" r="6" stroke="currentColor" stroke-width="1.8"/><path d="M13 13l5 5" stroke="currentColor" stroke-width="1.8"/></svg>
      <input id="search" type="search" placeholder="Search designs, categories…" autocomplete="off">
    </label>
  </div>
  <div class="count-line" id="count"><b>${designs.length}</b> free designs</div>
  ${grid(designs)}
  <div class="empty hidden" id="empty">No designs match — try another word.</div>
</section>
<section class="section" style="border-top:1px solid var(--line)">
  <div class="wrap center">
    <div class="kicker">Why free?</div>
    <h2 class="sec-title">Great design should not sit <em>behind a paywall</em></h2>
    <p class="sec-sub" style="margin-inline:auto;max-width:58ch">Every prompt in this library ships with the same structure the pros use — fonts, colours, DOM, motion timeline and acceptance checklist. Copy it into Claude, Cursor, Lovable or any model, and build.</p>
    <div class="hero-actions" style="justify-content:center">
      <a class="btn btn-primary btn-lg" href="/mcp">Connect your AI agent →</a>
      <a class="btn btn-ghost btn-lg" href="/academy">Watch & learn</a>
    </div>
  </div>
</section>`;
  return shell({
    title: `${SITE}: Free AI Website Prompts & Motion Templates`,
    description: `Copy-paste AI prompts for award-level animated websites. ${designs.length} designs, every model supported, everything free.`,
    body
  });
}

/* Miniature live mockup of the site the prompt builds — shown in the preview section. */
function previewMock(d) {
  const fam = familyOf(d.category);
  const p = palette(d.slug, fam);
  const brand = esc(d.name);
  const cat = esc(d.category);
  const vars = `--p1:${p.bg};--p2:${p.panel};--pi:${p.ink};--pm:${p.muted};--pa:${p.accent};--pb:${p.accent2}`;
  const chrome = `<div class="tpl-chrome" aria-hidden="true"><i></i><i></i><i></i><span class="tpl-url">${esc(d.slug)}.motionanimations.app</span></div>`;
  let stage = "";
  if (fam === "luxury") {
    stage = `
      <div class="tpl-nav"><b>${brand}</b><span>Gallery</span><span>Story</span><span>Visit</span><em>Book</em></div>
      <div class="tpl-copy"><small>${cat}</small><h4>${brand}</h4><p>Scroll to begin the ride</p><button>EXPLORE</button></div>
      <div class="tpl-rail"><i></i><i></i><i></i><i></i></div>`;
  } else if (fam === "food") {
    stage = `
      <div class="tpl-nav"><b>${brand}</b><span>Menu</span><span>Story</span><em>Order</em></div>
      <div class="tpl-orb"></div>
      <div class="tpl-copy center"><small>${cat}</small><h4>${brand}</h4><p>Fresh drops, made daily</p><button class="pill">Taste it →</button></div>
      <div class="tpl-tags"><i>Oat</i><i>Cocoa</i><i>Honey</i><i>Berry</i></div>`;
  } else if (fam === "tech") {
    stage = `
      <div class="tpl-nav"><b>${brand}</b><span>Product</span><span>Pricing</span><em>Start free</em></div>
      <div class="tpl-glow"></div>
      <div class="tpl-copy"><small>${cat}</small><h4>${brand}</h4><p>Ship faster with one timeline</p><div class="tpl-btns"><button>Get started</button><button class="ghost">Docs</button></div></div>
      <div class="tpl-panel"><i style="height:34%"></i><i style="height:58%"></i><i style="height:44%"></i><i style="height:76%"></i><i style="height:62%"></i><i style="height:88%"></i></div>`;
  } else if (fam === "auto") {
    stage = `
      <div class="tpl-nav"><b>${brand}</b><span>Models</span><span>Specs</span><em>Drive</em></div>
      <div class="tpl-spot"></div>
      <svg class="tpl-car" viewBox="0 0 220 70" aria-hidden="true"><path d="M14 50 Q36 49 46 34 L78 20 Q102 11 134 13 L166 22 Q192 28 206 46 Q208 51 200 51 L20 51 Z" fill="var(--pa)"/><circle cx="62" cy="52" r="11" fill="var(--p2)" stroke="var(--pi)" stroke-width="3"/><circle cx="162" cy="52" r="11" fill="var(--p2)" stroke="var(--pi)" stroke-width="3"/></svg>
      <div class="tpl-specs"><span><b>3.2s</b>0–100</span><span><b>480kW</b>Power</span><span><b>250</b>km/h</span></div>`;
  } else if (fam === "studio") {
    stage = `
      <div class="tpl-nav"><b>${brand}</b><span>Work</span><span>About</span><em>Contact</em></div>
      <div class="tpl-copy"><small>${cat} studio</small><h4 class="huge">${brand}</h4></div>
      <div class="tpl-rows"><i><b>Selected work</b><u></u></i><i><b>Motion reel</b><u></u></i><i><b>Case studies</b><u></u></i></div>
      <div class="tpl-dot"></div>`;
  } else if (fam === "shop") {
    stage = `
      <div class="tpl-nav"><b>${brand}</b><span>Shop</span><span>Lookbook</span><em>Cart · 1</em></div>
      <div class="tpl-product"><i></i><span class="tpl-price">FREE</span></div>
      <div class="tpl-copy side"><small>${cat}</small><h4>${brand}</h4><p>New season drop</p><button class="pill">Add to cart</button></div>
      <div class="tpl-dots"><i class="on"></i><i></i><i></i></div>`;
  } else if (fam === "3d") {
    stage = `
      <div class="tpl-nav"><b>${brand}</b><span>Scene</span><span>Tour</span><em>Enter</em></div>
      <div class="tpl-cube"><i class="top"></i><i class="left"></i><i class="right"></i></div>
      <div class="tpl-hud"><span>ALT 042 M</span><u></u><u></u><u></u></div>
      <div class="tpl-copy bottom"><small>${cat}</small><h4>${brand}</h4><p>Scroll to fly the camera</p></div>`;
  } else {
    stage = `
      <div class="tpl-nav"><b>${brand}</b><span>Features</span><span>FAQ</span><em>Start</em></div>
      <div class="tpl-blob"></div>
      <div class="tpl-copy center"><small>${cat}</small><h4>${brand}</h4><p>From prompt to production in minutes</p><div class="tpl-btns center"><button>Start free</button><button class="ghost">See how</button></div></div>
      <div class="tpl-cards"><i></i><i></i><i></i></div>`;
  }
  return `<div class="tpl-preview fam-${fam}" style="${vars}" role="img" aria-label="Preview of the ${brand} template">${chrome}<div class="tpl-stage">${stage}</div></div>`;
}

function designPage(d, related) {
  const prompt = promptFor(d);
  const fam = familyOf(d.category);
  const p = palette(d.slug, fam);
  const modelBtns = MODELS.map((m) => {
    const url = m.url === "AI_STUDIO"
      ? `https://aistudio.google.com/apps#prompt=${encodeURIComponent(prompt)}`
      : m.url;
    return `<button class="model-btn" data-model-url="${esc(url)}" data-model-name="${esc(m.name)}"><span class="m-dot" style="background:${m.color}"></span>${esc(m.name)} <small>· free</small></button>`;
  }).join("\n");
  return shell({
    title: `${d.name}: Free ${d.category} AI Website Template | ${SITE}`,
    description: `${d.name} — a free ${d.category.toLowerCase()} design prompt with the full structure: fonts, colours, DOM, motion timeline. Copy into any AI model.`,
    active: "",
    body: `
<div class="wrap">
  <nav class="crumbs"><a href="/">All designs</a><span class="sep">/</span><a href="/?cat=${encodeURIComponent(d.category)}">${esc(d.category)}</a><span class="sep">/</span><span>${esc(d.name)}</span></nav>
  <section class="detail-hero">
    <div class="art">${previewMock(d)}</div>
    <div>
      <span class="badge">Free forever</span>
      <h1 style="margin-top:14px">${esc(d.name)}</h1>
      <div class="detail-meta"><span class="cat-pill">${esc(d.category)}</span><span class="badge badge-violet">Copy-paste prompt</span></div>
      <p class="detail-desc">${esc(promptFor(d).split("\n")[2].replace(/^Build a single self-contained `index\.html` /, "").replace(/\*\*.*?\*\*/, "“" + d.name + "”"))}</p>
      <div class="detail-actions">
        <button class="btn btn-primary btn-lg" data-copy-prompt>Copy prompt — free</button>
        <button class="btn btn-ghost btn-lg" data-download-prompt="${d.slug}">Download .md</button>
        <button class="btn btn-ghost btn-lg" data-expand-prompt>Expand</button>
      </div>
    </div>
  </section>

  <section class="models">
    <h3>Ready in every model — pick yours (prompt copies automatically)</h3>
    <div class="model-row">
${modelBtns}
    </div>
  </section>

  <section class="prompt-panel">
    <div class="prompt-head">
      <h2>${esc(d.name)}: exact recreation prompt</h2>
      <span class="hint">Same structure as the original: fonts → colours → assets → DOM → motion → acceptance.</span>
    </div>
    <div class="prompt-box">
      <div class="p-bar"><span>prompt.md</span><span>${prompt.length.toLocaleString()} chars · free</span></div>
      <pre id="prompt">${esc(prompt)}</pre>
      <div class="p-foot">
        <button class="btn btn-primary" data-copy-prompt>Copy full prompt</button>
        <button class="btn btn-ghost" data-download-prompt="${d.slug}">Download</button>
        <span class="hero-note" style="align-self:center">No login · no limits · ${MODELS.length} builders</span>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="section-head">
      <div class="kicker">Keep building</div>
      <h2 class="sec-title">More free <em>designs</em></h2>
    </div>
    ${grid(related)}
  </section>
</div>`
  });
}

function mcpPage() {
  return shell({
    title: `${SITE} MCP — Motion Superpowers for AI Agents`,
    description: "Connect your AI agents to the full free prompt library. Works with Claude, Claude Code, Cursor and Codex. No API key.",
    active: "/mcp",
    body: `
<section class="hero">
  <div class="wrap">
    <div class="kicker">${SITE} MCP</div>
    <h1 class="hero-title">The motion <em>superpowers</em> your AI agents are missing.</h1>
    <p class="hero-sub">Keep the web free of AI slop. Connect your AI agents to ${designs.length}+ premium website design prompts — free to connect, every design free.</p>
    <div class="hero-actions">
      <a class="btn btn-primary btn-lg" id="add-to-claude" href="https://claude.ai/customize/connectors" target="_blank" rel="noopener">Add ${SITE} to Claude</a>
      <a class="btn btn-ghost btn-lg" href="/unlimited">See what's included ($0)</a>
    </div>
    <p class="hero-note" style="margin-top:14px">Free to connect · every design free · no API key</p>
  </div>
</section>
<section class="section">
  <div class="wrap">
    <div class="section-head">
      <h2 class="sec-title">Set up in <em>under a minute</em>.</h2>
      <p class="sec-sub">No API key. Works with Claude, Claude Code, Cursor and Codex.</p>
    </div>
    <div class="steps">
      <div class="step"><div class="n">1</div><h3>Pick your AI tool</h3><p>We'll show you exactly what to add — Claude on web or desktop, Claude Code, Cursor or Codex.</p></div>
      <div class="step"><div class="n">2</div><h3>Add ${SITE} as a custom connector</h3><p>In Claude: Settings → Connectors → Add custom connector. Name it ${SITE} and paste this URL:</p>
        <div class="endpoint"><code class="inline-code" id="mcp-endpoint">/api/mcp</code><button class="copy-mini" data-copy-endpoint>Copy</button></div>
      </div>
      <div class="step"><div class="n">3</div><h3>Authorize — instantly</h3><p>No account, no plan, no card. Everything in the library is already free, so approval is one click.</p></div>
      <div class="step"><div class="n">4</div><h3>You're set</h3><p>Ask your AI for a website design. It searches the library, shows matching designs, and builds from the real prompt with its full structure.</p></div>
    </div>
    <div class="hero-actions mt-40">
      <a class="btn btn-primary btn-lg" href="/">Browse all ${designs.length} prompts</a>
      <a class="btn btn-ghost btn-lg" href="/academy">Read the guides</a>
    </div>
  </div>
</section>`
  });
}

function unlimitedPage() {
  const li = (t) => `<li><svg width="15" height="15" viewBox="0 0 20 20" fill="none"><path d="M4 10.5l4 4 8-9" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>${t}</li>`;
  const common = [
    "Unlimited prompt copies", "Access to source code", "Apps collection",
    "Animated backgrounds", "Sections library", `${designs.length}+ design prompts`,
    "Motion Animations MCP", "Community access", "For personal & client work", "Priority support"
  ];
  const tier = (plan, tagline, was, fine, extra, pop) => `
    <div class="price-card${pop ? " pop" : ""}">
      ${pop ? `<span class="badge pop-tag" style="background:var(--grad);color:#0b0b14;border-color:transparent">Most popular</span>` : ""}
      <div class="plan">${plan}</div>
      <div class="tagline">${tagline}</div>
      <div class="amount">$0 <small>forever</small></div>
      ${was ? `<div class="was">${was}</div>` : ""}
      <div class="fine">${fine}</div>
      <ul>${common.map(li).join("")}${extra.map(li).join("")}</ul>
      <a class="btn ${pop ? "btn-primary" : "btn-ghost"} btn-lg" href="/">Start free — no card</a>
    </div>`;
  return shell({
    title: `Unlimited Access — $0 | ${SITE}`,
    description: "Unlimited prompts, unlimited access, $0 forever. Every design, background, section and the MCP — free.",
    active: "/unlimited",
    body: `
<section class="hero center">
  <div class="wrap">
    <span class="badge" style="font-size:13px">100% off — always</span>
    <h1 class="hero-title" style="margin:18px auto 0;max-width:20ch;text-align:center">Unlimited Access</h1>
    <p class="hero-sub" style="margin-inline:auto">Unlimited prompts, unlimited access. Every tier below costs the same: nothing.</p>
  </div>
</section>
<section class="section" style="padding-top:10px">
  <div class="wrap">
    <div class="price-grid">
      ${tier("3 months", "Unlimited prompts, 3-month preview of the free tier", "", "Free for 3 months, then simply stay on free", ["Renews at $0", "No card ever stored"], false)}
      ${tier("Yearly access", "Unlimited prompts, access for a year", "", "Free per year, cancel nothing — there is nothing to cancel", ["Yearly recap of new drops", "$0 studio credits"], false)}
      ${tier("Lifetime access", "Unlimited prompts, access for lifetime", "$599", "Lifetime access — one-time payment of $0", ["Lifetime updates", "Early access to new drops", "Everything, forever"], true)}
    </div>
  </div>
</section>
<section class="section">
  <div class="wrap">
    <div class="section-head">
      <div class="kicker">FAQ</div>
      <h2 class="sec-title">Questions, <em>answered</em></h2>
    </div>
    <div class="faq">
      <details open><summary>What does it cost?</summary><div class="ans">Nothing. ${SITE} is free — every prompt, every background, the MCP, all of it. There is no paid tier hiding behind these pages.</div></details>
      <details><summary>How do I use ${SITE}?</summary><div class="ans">Browse a design, copy the prompt, paste it into AI builders like Lovable, Cursor, Bolt, Claude, v0 or Replit, then customize and launch. The prompt carries the full structure — fonts, colours, DOM, motion timeline and an acceptance checklist.</div></details>
      <details><summary>What is "free", really?</summary><div class="ans">A single freelance landing page typically costs $500–$2,000, and an agency website starts at $5,000. Here the prompts that drive those builds cost $0 — the design quality is objective, the price is not.</div></details>
      <details><summary>Do I need an account?</summary><div class="ans">No. There is no signup, no login wall and no card. Open a design and copy.</div></details>
      <details><summary>Can I use the prompts for client work?</summary><div class="ans">Yes — personal and client work are both included, forever, at $0.</div></details>
      <details><summary>Which models work with these prompts?</summary><div class="ans">All of them: Claude, Claude Code, Cursor, Codex, Lovable, Bolt, v0, Replit, Manus, Google AI Studio, Gemini and Grok — every design page has one-click copy buttons for each.</div></details>
    </div>
  </div>
</section>
<section class="section" style="border-top:1px solid var(--line)">
  <div class="wrap center">
    <div class="kicker">Prompt packs</div>
    <h2 class="sec-title">Need prompts <em>on your terms</em>?</h2>
    <p class="sec-sub" style="margin-inline:auto;max-width:52ch">Take a pack for one-off projects — or just take everything. Flexible usage, no commitment, no charge.</p>
    <div class="stats mt-40" style="max-width:900px;margin-inline:auto">
      <div class="stat"><b>${designs.length}+</b><span>Prompt library</span><p>Every design, every category.</p></div>
      <div class="stat"><b>12</b><span>AI builders</span><p>One-click copy for each.</p></div>
      <div class="stat"><b>$49→$0</b><span>Prompt packs</span><p>Packs are free too.</p></div>
      <div class="stat"><b>$0</b><span>To join</span><p>No fees, no minimums.</p></div>
    </div>
    <a class="btn btn-primary btn-lg mt-40" href="/">Start copying prompts →</a>
  </div>
</section>`
  });
}

function threeDPage() {
  const set3d = designs.filter((d) => /3D|Interactive|Scroll|Game/i.test(d.category) || /3d|particle|orbit|jelly|moss|octo|shadow|specimen|synaptic/i.test(d.slug));
  return shell({
    title: `3D Website Prompts — Build Real 3D Websites with AI | ${SITE}`,
    description: "Real 3D website prompts — every one free. Scroll-driven cameras, WebGL scenes, interactive objects.",
    active: "/3d-websites",
    body: `
<section class="hero">
  <div class="wrap">
    <div class="eyebrow"><span class="dot"></span> New 3D prompts added daily</div>
    <h1 class="hero-title">Build <em>real</em> 3D Websites with AI</h1>
    <p class="hero-sub">${set3d.length}+ future 3D websites — scroll-driven cameras, WebGL scenes and interactive objects. Every prompt free.</p>
    <div class="hero-actions">
      <a class="btn btn-primary btn-lg" href="#library3d">Browse 3D prompts →</a>
      <span class="hero-note"><b>$0</b> · every model supported</span>
    </div>
  </div>
</section>
<section class="wrap" id="library3d">
  <div class="toolbar">${chipsBar(set3d)}
    <label class="search"><svg width="15" height="15" viewBox="0 0 20 20" fill="none"><circle cx="8.5" cy="8.5" r="6" stroke="currentColor" stroke-width="1.8"/><path d="M13 13l5 5" stroke="currentColor" stroke-width="1.8"/></svg>
    <input id="search" type="search" placeholder="Search 3D designs…" autocomplete="off"></label>
  </div>
  <div class="count-line" id="count"><b>${set3d.length}</b> free 3D designs</div>
  ${grid(set3d)}
  <div class="empty hidden" id="empty">No designs match — try another word.</div>
</section>`
  });
}

const BACKGROUNDS = [
  ["aurora", "Aurora Drift", "Conic glow fields, blurred and slow"],
  ["starfield", "Starfield Drift", "Parallax stars on a deep-space gradient"],
  ["liquid", "Liquid Gradient", "Morphing blurred colour blobs"],
  ["rain", "Neon Rain", "Streaking diagonal downpour"],
  ["matrix", "Code Rain", "Falling monospace glyphs"],
  ["fireflies", "Fireflies", "Blinking warm particles at dusk"],
  ["waves", "Ocean Swell", "Breathing radial tides"],
  ["warp", "Warp Grid", "Perspective floor racing to the horizon"],
  ["confetti", "Confetti Fall", "Tumbling accent-colour chips"],
  ["grain", "Film Grain", "Animated noise over a violet haze"],
  ["bubbles", "Rising Bubbles", "Soft orbs floating upward"],
  ["sunset", "Sunset Loop", "Gradient sky with a setting sun"]
];

function backgroundsPage() {
  const cards = BACKGROUNDS.map(([id, name, blurb]) => `
    <div class="bg-card">
      <div class="bgprev bg-${id}"></div>
      <div class="bg-meta">
        <div><h3>${name}</h3><span>${blurb}</span></div>
        <button class="copy-mini" data-copy-css="${id}">Copy CSS</button>
      </div>
    </div>`).join("");
  return shell({
    title: `Animated Backgrounds — Free | ${SITE}`,
    description: "A huge collection of handcrafted animated backgrounds — live previews, copy the CSS, free forever.",
    active: "/backgrounds",
    body: `
<section class="hero">
  <div class="wrap">
    <div class="eyebrow"><span class="dot"></span> New backgrounds added daily</div>
    <h1 class="hero-title">Jaw-dropping <em>Animated</em> Backgrounds</h1>
    <p class="hero-sub">A huge collection of handcrafted animated backgrounds — watch them live, copy the CSS, drop them into any project. No preview locks, ever.</p>
    <div class="hero-actions">
      <a class="btn btn-primary btn-lg" href="#bg-grid">Unlock everything — free →</a>
      <span class="hero-note"><b>${BACKGROUNDS.length}</b> live backgrounds · <b>$0</b></span>
    </div>
  </div>
</section>
<section class="wrap" id="bg-grid">
  <div class="bg-grid">${cards}</div>
  <div class="center" style="padding-bottom:70px">
    <span class="pill-note">Every background is pure CSS — copy it and it runs offline, free.</span>
  </div>
</section>`
  });
}

const LESSONS = [
  { t: "Build a scroll-animated website in 5 steps", d: "From a blank file to a timeline-driven hero.", steps: ["Pick one design from the library and copy its prompt.", "Paste it into your AI builder and let it emit the single index.html.", "Open the file and scroll — check the timeline table in section 5 of the prompt.", "Swap the palette tokens in section 2 for your brand colours.", "Ship it: the file runs anywhere, offline included."] },
  { t: "The anatomy of a great motion prompt", d: "Why structure beats vibes — fonts, colours, DOM, motion, acceptance.", steps: ["Read section 1–2: fonts and colour tokens decide 80% of the look.", "Section 4 (DOM) is the contract — every builder follows it exactly.", "Section 5 maps scroll to time; that's where the cinema lives.", "Section 7 is your QA — tick every box before you ship."] },
  { t: "From prompt to Lovable in under 3 minutes", d: "Copy, paste, generate, preview.", steps: ["Hit the Lovable button on any design page — the prompt copies itself.", "New project → paste → Generate.", "Wait for the first build, then preview at 390px and 1440px.", "Tweak tokens, publish — Lovable hosts it for free."] },
  { t: "Cursor + Codex: iterating on a generated site", d: "How to keep refining without losing the design.", steps: ["Open the generated file as a project in Cursor.", "Ask for small, section-scoped changes (\"only the hero, keep tokens\").", "Commit after every change you like — motion work regresses easily.", "Use the acceptance checklist as your regression suite."] },
  { t: "Adding animated backgrounds to any page", d: "One class, pure CSS, zero performance cost.", steps: ["Open the Backgrounds page and pick a live preview.", "Copy the CSS — it's a single self-contained class.", "Paste it into your stylesheet and add the class to any container.", "Respect prefers-reduced-motion: the snippets already do."] },
  { t: "Prompting 3D scenes without a 3D artist", d: "Cameras, splines and damped scroll.", steps: ["Start from a 3D design prompt — they specify the camera spline.", "Let the builder emit a fixed canvas + tall scroll proxy.", "Tune the damping lerp (0.06–0.12) until the camera feels weighty.", "Cap pointer parallax at ±4° — more feels seasick."] }
];

function academyPage() {
  const lessons = LESSONS.map((l, i) => `
    <div class="lesson">
      <div class="l-art">${thumb({ name: l.t, slug: "lesson-" + i, category: "Academy" }, 640, 300)}</div>
      <div class="l-body">
        <h3>${esc(l.t)}</h3>
        <p>${esc(l.d)}</p>
        <details><summary>Open the guide →</summary><ol>${l.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol></details>
      </div>
    </div>`).join("");
  return shell({
    title: `Academy — Learn Cinematic AI Websites | ${SITE}`,
    description: "Free lessons on prompting, animation and 3D — go from idea to shipped site.",
    active: "/academy",
    body: `
<section class="hero">
  <div class="wrap">
    <h1 class="hero-title">Learn to make <em>Cinematic</em> 3D Websites with AI</h1>
    <p class="hero-sub">Free tutorials on prompting, animation and 3D — go from idea to shipped site.</p>
  </div>
</section>
<section class="section" style="padding-top:10px">
  <div class="wrap">
    <div class="section-head">
      <div class="kicker">Featured free build</div>
      <h2 class="sec-title">The 5-step <em>scroll site</em></h2>
      <p class="sec-sub">Follow the walkthrough, then copy the prompt used in it.</p>
    </div>
    <div class="steps three">
      <div class="step"><div class="n">1</div><h3>Choose a design</h3><p>Every page in the library ships its full prompt — structure included.</p></div>
      <div class="step"><div class="n">2</div><h3>Paste into any model</h3><p>Claude, Cursor, Lovable, Bolt, v0 — the prompt is builder-agnostic.</p></div>
      <div class="step"><div class="n">3</div><h3>Ship the single file</h3><p>One index.html, offline-capable, 60fps timeline built in.</p></div>
    </div>
    <div class="hero-actions"><a class="btn btn-primary btn-lg" href="/design/alpine-tower-ride">Open the featured prompt →</a></div>
  </div>
</section>
<section class="section" style="border-top:1px solid var(--line)">
  <div class="wrap">
    <div class="section-head">
      <div class="kicker">Watch & learn</div>
      <h2 class="sec-title">Short guides, <em>real prompts</em></h2>
      <p class="sec-sub">Every lesson ends with something you can copy — remix freely.</p>
    </div>
    <div class="lesson-grid">${lessons}</div>
  </div>
</section>`
  });
}

function affiliatesPage() {
  const li = (t) => `<li><svg width="15" height="15" viewBox="0 0 20 20" fill="none"><path d="M4 10.5l4 4 8-9" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>${t}</li>`;
  return shell({
    title: `Affiliate Program | ${SITE}`,
    description: "Share Motion Animations — get rewarded with lifetime free access for your audience.",
    active: "/affiliates",
    body: `
<section class="hero">
  <div class="wrap">
    <div class="kicker">Affiliate program</div>
    <h1 class="hero-title">Share ${SITE}. <em>Grow with it.</em></h1>
    <p class="hero-sub">Join the ${SITE} affiliate program, share your personal link, and give your audience every prompt, background and template — free. Affiliates get lifetime founder status and early access to every drop.</p>
    <div class="hero-actions">
      <a class="btn btn-primary btn-lg" href="/contact">Apply now</a>
      <span class="hero-note">Free to join · no paid ads allowed · <a href="/contact" style="color:#b9a8ff">affiliate terms</a></span>
    </div>
  </div>
</section>
<section class="section" style="padding-top:6px">
  <div class="wrap">
    <div class="stats">
      <div class="stat"><b>100%</b><span>Free membership</span><p>Every referral unlocks the whole library at $0.</p></div>
      <div class="stat"><b>30 days</b><span>Attribution</span><p>Your referral stays attributed to you for 30 days after their first click.</p></div>
      <div class="stat"><b>4 ways</b><span>Founder rewards</span><p>Early access, feature votes, profile badge and lifetime status.</p></div>
      <div class="stat"><b>$0</b><span>To join</span><p>No fees, no follower minimums, no exclusivity. Apply and start sharing.</p></div>
    </div>
  </div>
</section>
<section class="section">
  <div class="wrap">
    <div class="section-head">
      <div class="kicker">How it works</div>
      <h2 class="sec-title">Three steps to <em>founder status</em></h2>
      <p class="sec-sub">From application to rewards in a few minutes of setup.</p>
    </div>
    <div class="steps three">
      <div class="step"><div class="n">1</div><h3>Apply</h3><p>Tell us a bit about you and where you'll share ${SITE}. Free, and it takes about a minute.</p></div>
      <div class="step"><div class="n">2</div><h3>Get your link</h3><p>Once approved, you get a personal referral link to drop into videos, posts, courses and newsletters.</p></div>
      <div class="step"><div class="n">3</div><h3>Reward your audience</h3><p>Everyone who arrives through your link gets everything free — and you keep founder status for life.</p></div>
    </div>
  </div>
</section>
<section class="section" style="border-top:1px solid var(--line)">
  <div class="wrap">
    <div class="section-head">
      <div class="kicker">Who it's for</div>
      <h2 class="sec-title">Built for people <em>with an audience</em></h2>
    </div>
    <div class="steps">
      <div class="step"><h3>Content creators</h3><p>YouTube tutorials, design breakdowns and build-in-public threads. Put your link where your viewers already are.</p></div>
      <div class="step"><h3>Educators & course authors</h3><p>Teaching AI design or no-code building? ${SITE} prompts fit right into your lessons.</p></div>
      <div class="step"><h3>Community leaders</h3><p>Running a Discord, newsletter or forum for makers? Share a prompt library your members will actually use.</p></div>
      <div class="step"><h3>Designers & developers</h3><p>Recommend the tools you already ship with — and give away the prompts while you're at it.</p></div>
    </div>
  </div>
</section>
<section class="section">
  <div class="wrap">
    <div class="section-head">
      <div class="kicker">FAQ</div>
      <h2 class="sec-title">Affiliate program <em>FAQ</em></h2>
    </div>
    <div class="faq">
      <details><summary>What do I earn?</summary><div class="ans">Founder status: lifetime free access for you, early access to new drops, a profile badge and a vote on what we build next. There is nothing to bill — the product is free.</div></details>
      <details><summary>When do I get rewarded?</summary><div class="ans">As soon as your application is approved — no waiting on a payout cycle, because there is no commission to accumulate.</div></details>
      <details><summary>Who can apply?</summary><div class="ans">Anyone with an audience they can share with. Every application is reviewed by hand, so let us know how you plan to promote ${SITE}.</div></details>
      <details><summary>What kind of promotion is allowed?</summary><div class="ans">Organic promotion only: content, social posts, newsletters, courses and word of mouth. Paid ads and posing as ${SITE} are not allowed.</div></details>
      <details><summary>How are referrals tracked?</summary><div class="ans">Your link carries your personal referral code. Anyone who first arrives through it is attributed to you for 30 days.</div></details>
    </div>
    <div class="center mt-40"><a class="btn btn-primary btn-lg" href="/contact">Apply now →</a></div>
  </div>
</section>`
  });
}

function contactPage() {
  return shell({
    title: `Contact | ${SITE}`,
    description: "Have a question or feedback? We'd love to hear from you.",
    active: "/contact",
    body: `
<section class="hero center">
  <div class="wrap narrow">
    <h1 class="hero-title" style="margin-inline:auto">Contact Our Team</h1>
    <p class="hero-sub" style="margin-inline:auto">Have a question or feedback? We'd love to hear from you.</p>
    <span class="pill-note" style="margin-top:22px">No countdown, no discount — everything is already free.</span>
  </div>
</section>
<section class="section" style="padding-top:6px">
  <div class="wrap narrow">
    <form class="card-panel" id="contact-form">
      <div class="field"><label for="c-name">Your name</label><input id="c-name" name="name" required placeholder="Ada Lovelace"></div>
      <div class="field"><label for="c-email">Email</label><input id="c-email" name="email" type="email" required placeholder="you@example.com"></div>
      <div class="field"><label for="c-msg">Message</label><textarea id="c-msg" name="message" required placeholder="Tell us what you're building…"></textarea></div>
      <button class="btn btn-primary btn-lg" type="submit" style="width:100%;margin-top:20px">Send message — free</button>
      <p class="hero-note center" style="margin-top:14px">Opens your mail app with everything filled in.</p>
    </form>
  </div>
</section>`
  });
}

function authPage() {
  return shell({
    title: `Start free | ${SITE}`,
    description: "Everything is free — no account needed. Jump straight into the library.",
    active: "/auth",
    body: `
<section class="section">
  <div class="wrap narrow">
    <div class="card-panel center">
      <span class="badge">No account required</span>
      <h1 style="font-family:var(--display);font-size:40px;letter-spacing:-0.03em;margin-top:18px">Welcome — everything is free</h1>
      <p class="sec-sub" style="margin-inline:auto;max-width:44ch">Skip the sign-in wall the other guys have. There is nothing to activate, nothing to buy and no card to store.</p>
      <div class="hero-actions" style="justify-content:center;margin-top:28px">
        <button class="btn btn-primary btn-lg" data-continue-free>Enter the free library →</button>
      </div>
      <div class="field" style="max-width:340px;margin-inline:auto;text-align:left">
        <label for="a-email">Email (optional — only if you want drop reminders)</label>
        <input id="a-email" type="email" placeholder="you@example.com">
      </div>
      <p class="hero-note" style="margin-top:18px">Already have an account from somewhere else? Nothing to migrate — this library never locked anything.</p>
    </div>
  </div>
</section>`
  });
}

/* --------------------------------------------------------------- write */
function write(rel, html) {
  const path = join(dist, rel);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, html);
}

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
cpSync(join(here, "assets"), join(dist, "assets"), { recursive: true });

write("index.html", homePage());
write("mcp/index.html", mcpPage());
write("unlimited/index.html", unlimitedPage());
write("3d-websites/index.html", threeDPage());
write("backgrounds/index.html", backgroundsPage());
write("academy/index.html", academyPage());
write("affiliates/index.html", affiliatesPage());
write("contact/index.html", contactPage());
write("auth/index.html", authPage());

let relatedCache = new Map();
function relatedOf(d) {
  if (relatedCache.has(d.slug)) return relatedCache.get(d.slug);
  const fam = familyOf(d.category);
  const rel = designs.filter((x) => x.slug !== d.slug && (x.category === d.category || familyOf(x.category) === fam)).slice(0, 8);
  relatedCache.set(d.slug, rel);
  return rel;
}
for (const d of designs) {
  write(`design/${d.slug}/index.html`, designPage(d, relatedOf(d)));
}

writeFileSync(join(dist, ".nojekyll"), "");

/* catalog for the MCP endpoint (api/catalog.json) */
const catalog = designs.map((d) => {
  const fam = familyOf(d.category);
  return {
    name: d.name,
    slug: d.slug,
    category: d.category,
    description: FAMILIES[fam].desc.replaceAll("{cat}", d.category.toLowerCase())
  };
});
mkdirSync(join(here, "..", "api"), { recursive: true });
writeFileSync(join(here, "..", "api", "catalog.json"), JSON.stringify(catalog));

console.log(`Built ${designs.length} design pages + 9 site pages → ${dist}`);
