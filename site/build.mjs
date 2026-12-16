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
/* ------------------------------------------------- live preview frame */
function previewFrame(d) {
  const fam = familyOf(d.category);
  const p = palette(d.slug, fam);
  const vars = `--p1:${p.bg};--p2:${p.panel};--pi:${p.ink};--pm:${p.muted};--pa:${p.accent};--pb:${p.accent2}`;
  return `<div class="tpl-preview fam-${fam}" style="${vars}">
  <div class="tpl-chrome"><i></i><i></i><i></i><span class="tpl-url">${esc(d.slug)}.motionanimations.app</span><button class="tpl-act" data-tpl-full aria-label="Open full-screen preview" title="Full-screen preview">⛶</button><button class="tpl-act tpl-x" data-tpl-close aria-label="Close full-screen preview" title="Close">✕</button></div>
  <div class="tpl-stage">
    <iframe class="tpl-frame" src="/design/${d.slug}/preview.html" title="${esc(d.name)} — full sample template" loading="lazy"></iframe>
    <div class="tpl-hint" aria-hidden="true"><i></i>Scroll inside · full sample template</div>
  </div>
</div>`;
}

/* --------------------------------------- full sample template (iframe) */
function sampleTemplate(d) {
  const fam = familyOf(d.category);
  const p = palette(d.slug, fam);
  const [f1, f2] = FAMILIES[fam].fonts[0];
  const name = esc(d.name);
  const cat = esc(d.category);
  const slug = esc(d.slug);
  const on = p.dark ? "var(--bg)" : "#141420";
  const fontUrl = `https://fonts.googleapis.com/css2?family=${f1.replace(/ /g, "+")}:wght@400;500;600;700&family=${f2.replace(/ /g, "+")}:wght@300;400;500;600&display=swap`;
  const baseCss = `
:root{--bg:${p.bg};--panel:${p.panel};--ink:${p.ink};--muted:${p.muted};--a:${p.accent};--a2:${p.accent2};--on:${on};--line:color-mix(in srgb,var(--ink) 14%,transparent);--display:"${f1}",Georgia,serif;--body:"${f2}",system-ui,sans-serif}
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth}
body{background:var(--bg);color:var(--ink);font-family:var(--body);line-height:1.55;-webkit-font-smoothing:antialiased;overflow-x:hidden}
a{color:inherit;text-decoration:none}button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}
h1,h2,h3{font-family:var(--display);font-weight:600;letter-spacing:-.02em;line-height:1.06}
.kicker{font-size:11.5px;letter-spacing:.28em;text-transform:uppercase;color:var(--a);font-weight:700}
.sub{color:var(--muted);font-size:clamp(15px,1.5vw,17.5px);max-width:54ch}
.btn{display:inline-flex;align-items:center;gap:8px;background:var(--a);color:var(--on);padding:13px 26px;border-radius:999px;font-weight:600;font-size:14px;letter-spacing:.05em;transition:transform .18s ease,box-shadow .18s ease}
.btn:hover{transform:translateY(-2px);box-shadow:0 14px 34px color-mix(in srgb,var(--a) 45%,transparent)}
.btn.ghost{background:transparent;color:var(--ink);border:1.5px solid var(--line)}
.btn.ghost:hover{box-shadow:none;border-color:var(--a)}
section{padding:clamp(54px,9vh,100px) clamp(20px,6vw,72px);position:relative}
.rv{opacity:0;transform:translateY(30px);transition:opacity .9s cubic-bezier(.22,1,.36,1),transform .9s cubic-bezier(.22,1,.36,1)}
.rv.in{opacity:1;transform:none}
.d1{transition-delay:.07s}.d2{transition-delay:.14s}.d3{transition-delay:.21s}.d4{transition-delay:.28s}.d5{transition-delay:.35s}
.nav{position:absolute;top:0;left:0;right:0;z-index:30;display:flex;align-items:center;gap:clamp(14px,3vw,30px);padding:20px clamp(20px,6vw,72px);font-size:13.5px}
.nav b{font-family:var(--display);font-size:20px;font-weight:700;margin-right:auto;letter-spacing:.01em}
.nav .lk{color:var(--muted);transition:color .15s}.nav .lk:hover{color:var(--ink)}
.nav .cta{background:var(--a);color:var(--on);padding:9px 19px;border-radius:999px;font-weight:600;font-size:12.5px;letter-spacing:.07em}
footer{padding:40px clamp(20px,6vw,72px);border-top:1px solid var(--line);display:flex;flex-wrap:wrap;gap:14px;justify-content:space-between;align-items:center;color:var(--muted);font-size:13px;position:relative;z-index:2}
footer b{color:var(--ink);font-family:var(--display);font-size:15px}
@media (max-width:760px){.nav .lk{display:none}}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}.rv{opacity:1;transform:none}}`;
  const baseJs = `
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;e.target.classList.add("in");e.target.querySelectorAll("[data-count]").forEach(count);io.unobserve(e.target);})},{threshold:.25});
document.querySelectorAll(".rv").forEach(function(el){io.observe(el);});
function count(el){var to=parseFloat(el.dataset.count),div=parseFloat(el.dataset.div||1),dec=div!==1,t0=0;
requestAnimationFrame(function f(t){if(!t0)t0=t;var k=Math.min(1,(t-t0)/1200),v=(to/div)*(1-Math.pow(1-k,3));
el.textContent=dec?v.toFixed(1):Math.round(v).toLocaleString();if(k<1)requestAnimationFrame(f);});}`;
  let nav = "", main = "", extraJs = "", extraCss = "";

  if (fam === "luxury") {
    nav = `<nav class="nav"><b>${name}</b><a class="lk" href="#rail">Gallery</a><a class="lk" href="#story">Story</a><a class="lk" href="#cta">Visit</a><a class="cta" href="#cta">Book</a></nav>`;
    main = `
<section class="hero lx">
  <div class="lx-sky"></div><div class="lx-sun"></div>
  <svg class="lx-far" viewBox="0 0 1440 300" preserveAspectRatio="none" aria-hidden="true"><path d="M0 300V190l170-95 150 85 190-110 180 105 190-90 200 105 160-75 200 95v90Z" fill="var(--panel)"/></svg>
  <svg class="lx-near" viewBox="0 0 1440 240" preserveAspectRatio="none" aria-hidden="true"><path d="M0 240V160l210-80 230 85 250-95 240 90 260-70 250 85v65Z" fill="color-mix(in srgb,var(--bg) 74%,#000)"/></svg>
  <div class="lx-copy">
    <p class="kicker rv">Upper Valley · ${cat}</p>
    <h1 class="rv d1">${name}<em>above the pines.</em></h1>
    <p class="sub rv d2" style="margin-inline:auto">Scroll to begin the ride — lobby, rooftop and everything between, told as one slow film reel.</p>
    <div class="rv d3"><a class="btn ghost" href="#rail">EXPLORE THE RESIDENCES</a></div>
  </div>
  <div class="lx-cue" aria-hidden="true">↓</div>
</section>
<section id="rail">
  <p class="kicker rv">The gallery</p>
  <h2 class="rv d1" style="font-size:clamp(28px,3.6vw,44px);font-weight:400;font-style:italic;margin-top:8px">Rooms with a view</h2>
  <div class="lx-rail rv d2">
    <figure class="lx-card"><div class="ph"></div><figcaption>01 — Arrival</figcaption></figure>
    <figure class="lx-card"><div class="ph p2"></div><figcaption>02 — Lobby</figcaption></figure>
    <figure class="lx-card"><div class="ph p3"></div><figcaption>03 — Residence</figcaption></figure>
    <figure class="lx-card"><div class="ph p4"></div><figcaption>04 — Rooftop</figcaption></figure>
  </div>
</section>
<section id="story" class="lx-story">
  <article class="card rv"><b>01</b><h3>The arrival</h3><p>A canopy of timber and glass, snow pines flanking the drive, one warm line of light at the door.</p></article>
  <article class="card rv d1"><b>02</b><h3>The ascent</h3><p>The lift climbs past double-height lobby to residence floors while the light outside turns to dusk.</p></article>
  <article class="card rv d2"><b>03</b><h3>The rooftop</h3><p>An infinity pool at the top of the valley, peaks on every side, the town twinkling below.</p></article>
</section>
<section id="cta" class="lx-cta rv">
  <h2>The valley is waiting.</h2>
  <a class="btn" href="#">Book a private viewing</a>
</section>`;
    extraCss = `
.hero{min-height:100vh;display:grid;place-items:center;text-align:center;overflow:hidden;padding-top:96px}
.lx-sky{position:absolute;inset:0;background:linear-gradient(180deg,color-mix(in srgb,var(--a2) 30%,var(--bg)) 0%,var(--bg) 62%)}
.lx-sun{position:absolute;left:50%;top:36%;width:min(40vw,340px);aspect-ratio:1;border-radius:50%;transform:translate(-50%,-50%);background:radial-gradient(circle,color-mix(in srgb,var(--a) 55%,#fff) 0%,color-mix(in srgb,var(--a) 28%,transparent) 45%,transparent 70%);opacity:.75;animation:sunDrift 14s ease-in-out infinite alternate}
.lx-far{position:absolute;left:0;bottom:0;width:100%;height:40vh;opacity:.75}
.lx-near{position:absolute;left:0;bottom:0;width:100%;height:27vh}
.lx-copy{position:relative;z-index:4;max-width:920px;padding:0 20px}
.lx-copy h1{font-size:clamp(44px,7vw,92px);font-weight:400;margin-top:14px;position:relative;display:inline-block}
.lx-copy h1 em{display:block;font-style:italic;color:var(--a);font-size:.62em}
.lx-copy h1::after{content:"";position:absolute;top:0;bottom:0;width:38%;left:-55%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.32),transparent);animation:sweep 5.5s ease-in-out infinite;pointer-events:none}
.lx-copy .sub{margin:18px auto 30px}
.lx-cue{position:absolute;bottom:26px;left:50%;transform:translateX(-50%);z-index:4;color:var(--muted);font-size:20px;animation:cueBob 1.9s ease-in-out infinite}
.lx-rail{display:flex;gap:18px;overflow-x:auto;scroll-snap-type:x mandatory;padding:26px 4px 12px}
.lx-card{flex:0 0 min(400px,78vw);scroll-snap-align:start}
.lx-card .ph{aspect-ratio:4/3;border-radius:14px;background:linear-gradient(145deg,var(--panel),color-mix(in srgb,var(--a) 26%,var(--panel)));border:1px solid var(--line);position:relative;overflow:hidden}
.lx-card .ph.p2{background:linear-gradient(145deg,var(--panel),color-mix(in srgb,var(--a2) 26%,var(--panel)))}
.lx-card .ph.p3{background:linear-gradient(145deg,color-mix(in srgb,var(--a) 18%,var(--panel)),var(--panel))}
.lx-card .ph.p4{background:linear-gradient(160deg,var(--panel),color-mix(in srgb,var(--a) 40%,var(--bg)))}
.lx-card .ph::after{content:"";position:absolute;inset:auto -18% -34% -18%;height:62%;background:color-mix(in srgb,var(--bg) 62%,transparent);border-radius:50% 50% 0 0}
.lx-card figcaption{margin-top:10px;font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:var(--muted)}
.lx-story{display:grid;grid-template-columns:repeat(3,1fr);gap:22px}
.lx-story .card{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:26px}
.lx-story b{font-family:var(--display);font-size:38px;color:var(--a);display:block;font-weight:400}
.lx-story h3{font-size:19px;margin:8px 0 8px;font-weight:600}
.lx-story p{color:var(--muted);font-size:14.5px}
.lx-cta{text-align:center}
.lx-cta h2{font-size:clamp(30px,4.4vw,54px);font-weight:400;font-style:italic;margin-bottom:26px}
@media(max-width:760px){.lx-story{grid-template-columns:1fr}}
@keyframes sweep{0%,12%{left:-55%}58%,100%{left:125%}}
@keyframes cueBob{50%{transform:translate(-50%,9px)}}
@keyframes sunDrift{to{transform:translate(-50%,-56%)}}`;
  } else if (fam === "food") {
    nav = `<nav class="nav"><b>${name}</b><a class="lk" href="#flav">Flavours</a><a class="lk" href="#facts">Facts</a><a class="lk" href="#cta">Menu</a><a class="cta" href="#cta">Order</a></nav>`;
    main = `
<section class="hero fd">
  <div class="fd-orb" aria-hidden="true"><i></i></div>
  <span class="fd-drop g1" aria-hidden="true"></span><span class="fd-drop g2" aria-hidden="true"></span><span class="fd-drop g3" aria-hidden="true"></span>
  <p class="kicker rv">Fresh drops, made daily</p>
  <h1 class="rv d1 fd-title">${name}</h1>
  <p class="sub rv d2" style="margin-inline:auto">Six flavours, zero nonsense — baked fresh every morning and gone by noon.</p>
  <div class="rv d3"><a class="btn" href="#flav">Taste it →</a></div>
</section>
<section id="flav">
  <p class="kicker rv">The stack</p>
  <h2 class="rv d1" style="font-size:clamp(28px,3.8vw,46px);margin-top:8px">Peel through the flavours</h2>
  <div class="fd-stack">
    <article class="fd-card c1 rv"><h3>Cocoa rush</h3><p>70% dark, sea salt finish, sea-salt crackle on top.</p><span>01</span></article>
    <article class="fd-card c2 rv d1"><h3>Berry bloom</h3><p>Raspberry ripple, yoghurt swirl, freeze-dried shards.</p><span>02</span></article>
    <article class="fd-card c3 rv d2"><h3>Honey oat</h3><p>Toasted oat crumb, wildflower honey, cold-pressed milk.</p><span>03</span></article>
  </div>
</section>
<div class="fd-marq" aria-hidden="true"><div class="fd-marquee"><span>OAT · COCOA · HONEY · BERRY · SEA SALT · RYE · VANILLA · FIG ·&nbsp;</span><span>OAT · COCOA · HONEY · BERRY · SEA SALT · RYE · VANILLA · FIG ·&nbsp;</span></div></div>
<section id="facts" class="fd-facts">
  <div class="fd-fact rv"><b data-count="6">0</b><span>flavours in rotation</span></div>
  <div class="fd-fact rv d1"><b data-count="240">0</b><span>kcal per scoop</span></div>
  <div class="fd-fact rv d2"><b data-count="12">0</b><span>g protein, real</span></div>
</section>
<section id="cta" class="fd-cta rv">
  <h2>Box of six — half price today.</h2>
  <a class="btn" href="#">Order now</a>
</section>`;
    extraCss = `
.hero{min-height:96vh;display:grid;place-items:center;text-align:center;overflow:hidden;padding-top:96px}
.fd-title{font-size:clamp(52px,9vw,110px);margin-top:12px;animation:fdPop .95s cubic-bezier(.34,1.56,.64,1) .15s both}
.fd-orb{position:absolute;top:16%;left:50%;transform:translateX(-50%);width:min(30vw,240px);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 32% 28%,color-mix(in srgb,var(--a2) 75%,#fff),var(--a) 70%,color-mix(in srgb,var(--a) 70%,#000));box-shadow:0 30px 70px color-mix(in srgb,var(--a) 45%,transparent);animation:fdFloat 5s ease-in-out infinite alternate;z-index:0;opacity:.9}
.fd-orb i{position:absolute;inset:14% 18% auto 14%;height:26%;border-radius:50%;background:rgba(255,255,255,.45);filter:blur(6px)}
.fd-drop{position:absolute;border-radius:50%;background:var(--a2);opacity:.75;animation:fdFloat 4.4s ease-in-out infinite alternate}
.fd-drop.g1{width:16px;height:16px;left:22%;top:34%}
.fd-drop.g2{width:11px;height:11px;right:24%;top:28%;animation-delay:.7s;background:var(--a)}
.fd-drop.g3{width:13px;height:13px;right:32%;bottom:26%;animation-delay:1.3s}
.fd-stack{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin-top:30px}
.fd-card{background:var(--panel);border:1px solid var(--line);border-radius:22px;padding:30px 26px;position:relative;transition:transform .3s ease}
.fd-card.c1{transform:rotate(-1.6deg)}.fd-card.c2{transform:rotate(1.2deg) translateY(14px)}.fd-card.c3{transform:rotate(-.7deg)}
.fd-card.in.c1{transform:rotate(-1.6deg)}.fd-card.in.c2{transform:rotate(1.2deg) translateY(14px)}.fd-card.in.c3{transform:rotate(-.7deg)}
.fd-card h3{font-size:23px}
.fd-card p{color:var(--muted);font-size:14.5px;margin-top:9px}
.fd-card span{position:absolute;top:18px;right:22px;font-weight:800;color:var(--a);font-size:14px}
.fd-marq{overflow:hidden;border-block:1px solid var(--line);padding:16px 0;background:var(--panel)}
.fd-marquee{display:flex;width:max-content;animation:marq 20s linear infinite;font-family:var(--display);font-size:clamp(20px,2.6vw,30px);font-style:italic;color:var(--muted);white-space:nowrap}
.fd-facts{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;text-align:center}
.fd-fact b{display:block;font-family:var(--display);font-size:clamp(44px,6vw,68px);color:var(--a);line-height:1}
.fd-fact span{color:var(--muted);font-size:13.5px;letter-spacing:.1em;text-transform:uppercase}
.fd-cta{margin:0 clamp(20px,6vw,72px) 60px;background:linear-gradient(120deg,var(--a),var(--a2));border-radius:26px;text-align:center;color:var(--on)}
.fd-cta h2{font-size:clamp(26px,3.6vw,42px);margin-bottom:20px}
.fd-cta .btn{background:var(--on);color:var(--bg)}
@media(max-width:760px){.fd-stack,.fd-facts{grid-template-columns:1fr}.fd-card.c2{transform:none}}
@keyframes fdPop{from{opacity:0;transform:scale(.72) translateY(30px)}to{opacity:1;transform:scale(1) translateY(0)}}
@keyframes fdFloat{to{transform:translateY(-16px)}}`;
  } else if (fam === "tech") {
    nav = `<nav class="nav"><b>${name}</b><a class="lk" href="#feat">Features</a><a class="lk" href="#price">Pricing</a><a class="lk" href="#cta">Docs</a><a class="cta" href="#cta">Start free</a></nav>`;
    main = `
<section class="hero tc">
  <div class="tc-orb" aria-hidden="true"></div>
  <p class="kicker rv">${cat}</p>
  <h1 class="rv d1" style="font-size:clamp(42px,6.6vw,86px)">${name}</h1>
  <p class="sub rv d2" style="margin-inline:auto">One timeline from prompt to production — plan it, ship it, watch it move.</p>
  <div class="tc-btns rv d3"><a class="btn" href="#cta">Start free</a><a class="btn ghost" href="#feat">View docs</a></div>
  <div class="tc-panel d2">
    <div class="tc-pbar"><i></i><i></i><i></i><span>app.${slug}.io/timeline</span></div>
    <div class="tc-bars"><i style="height:34%"></i><i style="height:58%"></i><i style="height:44%"></i><i style="height:76%"></i><i style="height:62%"></i><i style="height:88%"></i></div>
    <div class="tc-rows"><span></span><span></span><span></span></div>
  </div>
</section>
<div class="tc-logos rv" aria-hidden="true"><span>NORTHWIND</span><span>APEX</span><span>LUMEN</span><span>FOLD</span><span>KITE</span></div>
<section id="feat">
  <p class="kicker rv">Feature set</p>
  <h2 class="rv d1" style="font-size:clamp(28px,3.8vw,46px);margin-top:8px">Everything on one rail</h2>
  <div class="tc-grid">
    <article class="rv"><i></i><h3>Timeline scrub</h3><p>Drag through every keyframe of the build in one gesture.</p></article>
    <article class="rv d1"><i></i><h3>Live previews</h3><p>Each change renders instantly in a real browser frame.</p></article>
    <article class="rv d2"><i></i><h3>Model handoff</h3><p>Ship the same prompt to Claude, Cursor or Codex.</p></article>
    <article class="rv d3"><i></i><h3>Version tree</h3><p>Branch, compare and merge design revisions safely.</p></article>
    <article class="rv d4"><i></i><h3>Team review</h3><p>Comment on frames, resolve threads, keep the pace.</p></article>
    <article class="rv d5"><i></i><h3>One-click export</h3><p>Pull clean HTML, CSS and motion values any time.</p></article>
  </div>
</section>
<section class="tc-metrics">
  <div class="rv"><b data-count="40">0</b><span>ms p95 latency</span></div>
  <div class="rv d1"><b data-count="12000">0</b><span>teams building</span></div>
  <div class="rv d2"><b data-count="240">0</b><span>integrations</span></div>
</section>
<section id="price">
  <p class="kicker rv">Pricing</p>
  <h2 class="rv d1" style="font-size:clamp(28px,3.8vw,46px);margin-top:8px">Simple, like the build</h2>
  <div class="tc-price">
    <article class="rv"><h3>Starter</h3><p class="amt">$0</p><ul><li>5 timelines</li><li>Live previews</li><li>Community support</li></ul><a class="btn ghost" href="#cta">Start free</a></article>
    <article class="rv d1 best"><span class="tag">Recommended</span><h3>Pro</h3><p class="amt">$19</p><ul><li>Unlimited timelines</li><li>Version tree</li><li>Priority render</li></ul><a class="btn" href="#cta">Go Pro</a></article>
    <article class="rv d2"><h3>Team</h3><p class="amt">$49</p><ul><li>Everything in Pro</li><li>Review threads</li><li>SSO & audit log</li></ul><a class="btn ghost" href="#cta">Talk to us</a></article>
  </div>
</section>
<section id="cta" class="tc-cta rv">
  <h2>Ship your first timeline today.</h2>
  <a class="btn" href="#">Start free — no card</a>
</section>`;
    extraCss = `
.hero{min-height:100vh;display:grid;place-items:center;text-align:center;overflow:hidden;padding-top:100px}
.tc-orb{position:absolute;top:-14%;left:50%;transform:translateX(-50%);width:min(70vw,760px);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--a) 55%,transparent) 0%,color-mix(in srgb,var(--a2) 30%,transparent) 42%,transparent 70%);filter:blur(30px);opacity:.7;animation:tcPulse 7s ease-in-out infinite alternate}
.tc-btns{display:flex;gap:14px;justify-content:center;margin-top:26px}
.tc-panel{width:min(880px,90%);margin-top:46px;background:var(--panel);border:1px solid var(--line);border-radius:18px;padding:16px 18px 20px;text-align:left;opacity:0;transform:perspective(900px) rotateX(15deg) rotate(-3deg) translateY(44px);transition:opacity .95s cubic-bezier(.22,1,.36,1),transform .95s cubic-bezier(.22,1,.36,1);transition-delay:.2s;box-shadow:0 40px 90px rgba(0,0,0,.45)}
.tc-panel.in{opacity:1;transform:perspective(900px) rotateX(0) rotate(0) translateY(0)}
.tc-pbar{display:flex;align-items:center;gap:7px;font-family:var(--body);font-size:11.5px;color:var(--muted);margin-bottom:14px}
.tc-pbar i{width:9px;height:9px;border-radius:50%;background:var(--line)}
.tc-pbar span{margin-left:10px;background:color-mix(in srgb,var(--ink) 7%,transparent);border-radius:6px;padding:4px 12px;flex:1}
.tc-bars{display:flex;align-items:flex-end;gap:10px;height:120px}
.tc-bars i{flex:1;border-radius:5px 5px 0 0;background:linear-gradient(180deg,var(--a2),var(--a));opacity:.9}
.tc-rows{display:grid;gap:7px;margin-top:14px}
.tc-rows span{height:8px;border-radius:4px;background:color-mix(in srgb,var(--ink) 9%,transparent)}
.tc-rows span:nth-child(2){width:72%}.tc-rows span:nth-child(3){width:54%}
.tc-logos{display:flex;flex-wrap:wrap;gap:clamp(20px,5vw,54px);justify-content:center;padding:26px clamp(20px,6vw,72px);border-block:1px solid var(--line);color:var(--muted);font-size:13px;letter-spacing:.24em;font-weight:600}
.tc-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:30px}
.tc-grid article{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:24px;transition:border-color .2s,transform .2s}
.tc-grid article:hover{border-color:var(--a);transform:translateY(-4px)}
.tc-grid i{display:block;width:34px;height:34px;border-radius:10px;background:linear-gradient(135deg,var(--a),var(--a2));margin-bottom:14px}
.tc-grid h3{font-size:17.5px}
.tc-grid p{color:var(--muted);font-size:14px;margin-top:7px}
.tc-metrics{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;text-align:center;background:var(--panel);border-block:1px solid var(--line)}
.tc-metrics b{display:block;font-family:var(--display);font-size:clamp(40px,5.5vw,62px);color:var(--a);line-height:1.05}
.tc-metrics span{color:var(--muted);font-size:13px;letter-spacing:.12em;text-transform:uppercase}
.tc-price{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:30px;align-items:stretch}
.tc-price article{background:var(--panel);border:1px solid var(--line);border-radius:18px;padding:26px 24px;position:relative;display:flex;flex-direction:column;gap:12px}
.tc-price .best{border-color:var(--a);box-shadow:0 0 0 0 color-mix(in srgb,var(--a) 50%,transparent);animation:bestPulse 2.2s ease-out infinite}
.tc-price .tag{position:absolute;top:-11px;left:24px;background:var(--a);color:var(--on);font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;padding:4px 12px;border-radius:999px}
.tc-price h3{font-size:18px}
.tc-price .amt{font-family:var(--display);font-size:44px;font-weight:600;letter-spacing:-.03em}
.tc-price ul{list-style:none;display:grid;gap:8px;color:var(--muted);font-size:14px;flex:1}
.tc-price li::before{content:"✓ ";color:var(--a);font-weight:700}
.tc-cta{text-align:center;background:linear-gradient(120deg,color-mix(in srgb,var(--a) 24%,transparent),color-mix(in srgb,var(--a2) 24%,transparent))}
.tc-cta h2{font-size:clamp(28px,4vw,46px);margin-bottom:22px}
@media(max-width:860px){.tc-grid,.tc-price,.tc-metrics{grid-template-columns:1fr}}
@keyframes tcPulse{to{transform:translateX(-50%) scale(1.08);opacity:.55}}
@keyframes bestPulse{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--a) 45%,transparent)}70%{box-shadow:0 0 0 16px transparent}100%{box-shadow:0 0 0 0 transparent}}`;
  } else if (fam === "auto") {
    nav = `<nav class="nav"><b>${name}</b><a class="lk" href="#specs">Specs</a><a class="lk" href="#cfg">Configure</a><a class="lk" href="#cta">Models</a><a class="cta" href="#cta">Drive</a></nav>`;
    main = `
<section class="hero au">
  <div class="au-spot" aria-hidden="true"></div>
  <p class="kicker rv">${cat}</p>
  <h1 class="rv d1" style="font-size:clamp(44px,7.4vw,96px);font-stretch:condensed">${name}</h1>
  <svg class="au-car rv d2" viewBox="0 0 640 220" aria-hidden="true">
    <path d="M40 158 Q110 154 138 110 L232 64 Q306 36 402 42 L498 70 Q576 88 612 146 Q618 158 600 158 Z" fill="var(--car,#a2f)"/>
    <path d="M150 106 L240 66 Q308 44 396 50 L470 74 L420 104 L210 116 Z" fill="color-mix(in srgb,var(--car,#a2f) 55%,#000)" opacity=".55"/>
    <circle cx="186" cy="160" r="34" fill="var(--panel)" stroke="var(--ink)" stroke-width="8"/>
    <circle cx="488" cy="160" r="34" fill="var(--panel)" stroke="var(--ink)" stroke-width="8"/>
  </svg>
  <div class="au-specs rv d3">
    <div><b data-count="31" data-div="10">0</b><span>s 0–100</span></div>
    <div><b data-count="480">0</b><span>kW dual motor</span></div>
    <div><b data-count="250">0</b><span>km/h limited</span></div>
  </div>
</section>
<section id="specs" class="au-cards">
  <article class="rv"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/></svg><h3>Powertrain</h3><p>Twin permanent-magnet motors, 800-volt architecture, 12-minute charge curve.</p></article>
  <article class="rv d1"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><path d="M12 12l5-3"/></svg><h3>Interior</h3><p>Stone-washed wool seats, open-pore ash, a single panoramic glass roof.</p></article>
  <article class="rv d2"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 8h18v8H3z"/><path d="M7 8v3M11 8v4M15 8v3M19 8v4"/></svg><h3>Dimensions</h3><p>4.92 m long, 0.24 drag coefficient, 520 litres of silent luggage space.</p></article>
</section>
<section id="cfg">
  <p class="kicker rv">Configure</p>
  <h2 class="rv d1" style="font-size:clamp(28px,3.8vw,46px);margin-top:8px">Pick a finish</h2>
  <div class="au-swatches rv d2" role="group" aria-label="Colour options">
    <button class="on" data-car="#8ab4ff" style="--sw:#8ab4ff" aria-label="Glacier blue"></button>
    <button data-car="#ff6a4d" style="--sw:#ff6a4d" aria-label="Signal orange"></button>
    <button data-car="#e8e7ee" style="--sw:#e8e7ee" aria-label="Snow white"></button>
    <button data-car="#3ddc97" style="--sw:#3ddc97" aria-label="Rally green"></button>
  </div>
  <p class="au-note rv d3" id="carnote">Glacier blue — matte</p>
</section>
<section id="cta" class="au-cta rv">
  <h2>The road is calling.</h2>
  <a class="btn" href="#">Book a test drive</a>
</section>`;
    extraJs = `
document.querySelectorAll("[data-car]").forEach(function(b){b.addEventListener("click",function(){
document.documentElement.style.setProperty("--car",b.dataset.car);
document.querySelectorAll("[data-car]").forEach(function(x){x.classList.remove("on");});
b.classList.add("on");
var n=document.getElementById("carnote");if(n)n.textContent=b.getAttribute("aria-label")+" — matte";});});`;
    extraCss = `
.hero{min-height:100vh;display:grid;place-items:center;text-align:center;overflow:hidden;padding-top:100px}
.au-spot{position:absolute;top:44%;left:50%;transform:translate(-50%,-50%);width:min(90vw,900px);height:56%;background:radial-gradient(50% 50% at 50% 50%,color-mix(in srgb,var(--ink) 26%,transparent),transparent 72%);animation:auSweep 6s ease-in-out infinite alternate}
.au-car{width:min(720px,88vw);margin-top:26px;filter:drop-shadow(0 40px 44px rgba(0,0,0,.55))}
.au-specs{display:flex;gap:clamp(24px,7vw,80px);justify-content:center;margin-top:34px;border-top:1px solid var(--line);padding-top:20px;width:min(760px,90%);margin-inline:auto}
.au-specs b{display:block;font-family:var(--display);font-size:clamp(30px,4vw,46px);letter-spacing:-.03em}
.au-specs span{color:var(--muted);font-size:11.5px;letter-spacing:.18em;text-transform:uppercase}
.au-cards{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}
.au-cards article{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:26px}
.au-cards svg{width:30px;height:30px;color:var(--a);margin-bottom:14px}
.au-cards h3{font-size:17.5px}
.au-cards p{color:var(--muted);font-size:14px;margin-top:8px}
.au-swatches{display:flex;gap:16px;margin-top:28px}
.au-swatches button{width:52px;height:52px;border-radius:50%;background:var(--sw);border:3px solid transparent;box-shadow:0 0 0 1px var(--line);transition:transform .18s,border-color .18s}
.au-swatches button:hover{transform:scale(1.08)}
.au-swatches button.on{border-color:var(--ink);transform:scale(1.08)}
.au-note{margin-top:16px;color:var(--muted);font-size:14px;letter-spacing:.06em}
.au-cta{text-align:center}
.au-cta h2{font-size:clamp(30px,4.6vw,56px);text-transform:uppercase;letter-spacing:-.01em;margin-bottom:22px}
@media(max-width:860px){.au-cards{grid-template-columns:1fr}}
@keyframes auSweep{from{transform:translate(-58%,-50%)}to{transform:translate(-42%,-50%)}}`;
  } else if (fam === "studio") {
    nav = `<nav class="nav"><b>${name}</b><a class="lk" href="#work">Work</a><a class="lk" href="#about">About</a><a class="lk" href="#mail">Journal</a><a class="cta" href="#mail">Contact</a></nav>`;
    main = `
<section class="hero st">
  <div class="st-line a rv">${name}</div>
  <div class="st-line b rv d1">selected work ’26</div>
  <div class="st-marq rv d2" aria-hidden="true"><div class="st-track"><span>MOTION · IDENTITY · WEB · TYPE · DIRECTION ·&nbsp;</span><span>MOTION · IDENTITY · WEB · TYPE · DIRECTION ·&nbsp;</span></div></div>
</section>
<section id="work">
  <p class="kicker rv">Index</p>
  <h2 class="rv d1" style="font-size:clamp(28px,3.8vw,46px);margin-top:8px">Recent projects</h2>
  <div class="st-rows" id="strows">
    <a class="st-row rv" href="#"><span>01</span><b>Northwind — launch film</b><em>${cat}</em></a>
    <a class="st-row rv d1" href="#"><span>02</span><b>Kite — identity system</b><em>Branding</em></a>
    <a class="st-row rv d2" href="#"><span>03</span><b>Lumen — product site</b><em>Web</em></a>
    <a class="st-row rv d3" href="#"><span>04</span><b>Fold — type specimen</b><em>Editorial</em></a>
    <div class="st-prev" id="stprev" aria-hidden="true"></div>
  </div>
</section>
<section id="about" class="st-about rv">
  <h2>Small studio, loud ideas.</h2>
  <p class="sub">We design motion-first identities and sites for teams who would rather show than tell. Four people, one room, a lot of prototypes.</p>
</section>
<section id="mail" class="st-mail rv">
  <a class="st-email" href="mailto:hello@${slug}.motionanimations.app">hello@${slug}.motionanimations.app</a>
</section>`;
    extraJs = `
var rows=document.getElementById("strows"),pv=document.getElementById("stprev");
if(rows&&pv){rows.addEventListener("mousemove",function(e){var r=rows.getBoundingClientRect();
pv.style.transform="translate("+(e.clientX-r.left-130)+"px,"+(e.clientY-r.top-90)+"px)";});
rows.addEventListener("mouseenter",function(){pv.classList.add("show");});
rows.addEventListener("mouseleave",function(){pv.classList.remove("show");});}`;
    extraCss = `
.hero{min-height:94vh;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;overflow:hidden;padding-top:90px;gap:6px}
.st-line{font-family:var(--display);font-weight:800;letter-spacing:-.05em;line-height:.95}
.st .st-line.a{font-size:clamp(58px,13vw,168px);transform:translateX(-90px)}
.st .st-line.a.in{transform:none}
.st .st-line.b{font-size:clamp(24px,4.6vw,58px);font-style:italic;font-weight:400;color:var(--muted);transform:translateX(90px)}
.st .st-line.b.in{transform:none}
.st-marq{width:100%;overflow:hidden;margin-top:34px;border-block:1px solid var(--line);padding:14px 0}
.st-track{display:flex;width:max-content;animation:marq 22s linear infinite;font-size:13px;letter-spacing:.3em;color:var(--muted);white-space:nowrap}
.st-rows{position:relative;margin-top:26px}
.st-row{display:flex;align-items:baseline;gap:clamp(14px,3vw,34px);padding:24px clamp(6px,1.5vw,18px);border-top:1px solid var(--line);transition:background .2s,padding-left .25s}
.st-row:last-of-type{border-bottom:1px solid var(--line)}
.st-row span{font-size:12.5px;color:var(--muted);letter-spacing:.14em}
.st-row b{font-family:var(--display);font-size:clamp(20px,3vw,34px);font-weight:600;letter-spacing:-.02em;flex:1}
.st-row em{font-style:normal;font-size:12.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--muted)}
.st-row:hover{background:var(--panel);padding-left:26px}
.st-row:hover b{color:var(--a)}
.st-prev{position:absolute;top:0;left:0;width:260px;aspect-ratio:4/3;border-radius:14px;background:linear-gradient(145deg,var(--a),var(--a2));opacity:0;pointer-events:none;transition:opacity .3s;z-index:5;box-shadow:0 30px 60px rgba(0,0,0,.4)}
.st-prev.show{opacity:.95}
.st-about{display:grid;gap:16px}
.st-about h2{font-size:clamp(28px,4vw,48px)}
.st-mail{text-align:center;padding-block:clamp(60px,10vh,110px)}
.st-email{font-family:var(--display);font-size:clamp(24px,5vw,64px);font-weight:700;letter-spacing:-.03em;background:linear-gradient(90deg,var(--ink) 49.9%,var(--a) 50%);background-size:200% 100%;background-position:100% 0;-webkit-background-clip:text;background-clip:text;color:transparent;transition:background-position .55s ease}
.st-email:hover{background-position:0 0}
@media(max-width:760px){.st-prev{display:none}}`;
  } else if (fam === "shop") {
    nav = `<nav class="nav"><b>${name}</b><a class="lk" href="#var">Shop</a><a class="lk" href="#look">Lookbook</a><a class="lk" href="#bundle">Journal</a><a class="cta" href="#look">Cart · 1</a></nav>`;
    main = `
<section class="hero sh">
  <div class="sh-copy">
    <p class="kicker rv">${cat}</p>
    <h1 class="rv d1" style="font-size:clamp(42px,6.4vw,84px)">${name}</h1>
    <p class="sub rv d2">New season drop — limited run, free forever while launch week lasts.</p>
    <div class="sh-price rv d3"><b>$0.00</b><s>$49</s><span>launch week</span></div>
    <div class="rv d4"><a class="btn" href="#look">Add to cart</a></div>
  </div>
  <div class="sh-stage rv d2">
    <div class="sh-product"><i></i><b>${name}</b></div>
    <span class="sh-tag">FREE</span>
  </div>
</section>
<section id="var">
  <p class="kicker rv">Variants</p>
  <h2 class="rv d1" style="font-size:clamp(28px,3.8vw,46px);margin-top:8px">Pick your colourway</h2>
  <div class="sh-var rv d2">
    <article><i style="--sw:#d8b98a"></i><h3>Dune</h3><p>$0.00</p></article>
    <article><i style="--sw:#2b2b33"></i><h3>Ink</h3><p>$0.00</p></article>
    <article><i style="--sw:#8fae8b"></i><h3>Moss</h3><p>$0.00</p></article>
  </div>
</section>
<section id="look">
  <p class="kicker rv">Lookbook</p>
  <h2 class="rv d1" style="font-size:clamp(28px,3.8vw,46px);margin-top:8px">Six ways to wear it</h2>
  <div class="sh-grid">
    <div class="sh-tile" style="transition-delay:0s"><span>City</span></div>
    <div class="sh-tile" style="transition-delay:.07s"><span>Weekend</span></div>
    <div class="sh-tile" style="transition-delay:.14s"><span>Studio</span></div>
    <div class="sh-tile" style="transition-delay:.21s"><span>Transit</span></div>
    <div class="sh-tile" style="transition-delay:.28s"><span>Trail</span></div>
    <div class="sh-tile" style="transition-delay:.35s"><span>Night</span></div>
  </div>
</section>
<section id="bundle" class="sh-bundle rv">
  <div><h2>Build your bundle</h2><p class="sub">Add three pieces and the fourth is on us — progress updates live.</p></div>
  <div class="sh-prog"><i></i><span>3 of 4 items</span></div>
</section>
<div class="sh-bar" id="shbar"><span><b>${name}</b> — FREE · launch week</span><a class="btn" href="#look">Add to cart</a></div>`;
    extraJs = `
var bar=document.getElementById("shbar");
window.addEventListener("scroll",function(){if(bar)bar.classList.toggle("up",window.scrollY>360);},{passive:true});`;
    extraCss = `
.hero{min-height:94vh;display:grid;grid-template-columns:1.05fr .95fr;align-items:center;gap:clamp(24px,5vw,64px);padding-top:110px}
.sh-copy .sub{margin-top:16px}
.sh-price{display:flex;align-items:baseline;gap:12px;margin:22px 0 26px}
.sh-price b{font-family:var(--display);font-size:40px;letter-spacing:-.03em}
.sh-price s{color:var(--muted);font-size:18px}
.sh-price span{font-size:11.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--a);font-weight:700}
.sh-stage{position:relative;display:grid;place-items:center;min-height:340px}
.sh-product{width:min(320px,64vw);aspect-ratio:4/5;border-radius:28px;background:linear-gradient(160deg,color-mix(in srgb,var(--a) 34%,var(--panel)),var(--panel));border:1px solid var(--line);display:grid;place-items:center;position:relative;box-shadow:0 40px 80px color-mix(in srgb,var(--ink) 18%,transparent);animation:shFloat 5s ease-in-out infinite alternate}
.sh-product i{width:46%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 32% 30%,color-mix(in srgb,var(--a2) 70%,#fff),var(--a));box-shadow:0 18px 40px color-mix(in srgb,var(--a) 50%,transparent)}
.sh-product b{position:absolute;bottom:18px;font-family:var(--display);font-size:14px;letter-spacing:.14em;text-transform:uppercase;color:var(--ink);opacity:.75}
.sh-tag{position:absolute;top:6%;right:12%;background:var(--a);color:var(--on);font-weight:800;font-size:14px;letter-spacing:.1em;padding:9px 16px;border-radius:999px;transform-origin:50% -26px;animation:shSwing 3.4s ease-in-out infinite alternate;box-shadow:0 10px 24px color-mix(in srgb,var(--a) 45%,transparent)}
.sh-tag::before{content:"";position:absolute;left:50%;top:-24px;width:1.5px;height:24px;background:var(--ink);opacity:.4}
.sh-var{display:flex;gap:18px;margin-top:28px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:8px}
.sh-var article{flex:0 0 min(240px,72vw);scroll-snap-align:start;background:var(--panel);border:1px solid var(--line);border-radius:18px;padding:22px}
.sh-var i{display:block;width:46px;height:46px;border-radius:50%;background:var(--sw);box-shadow:inset 0 -6px 14px rgba(0,0,0,.18);margin-bottom:14px}
.sh-var h3{font-size:19px}
.sh-var p{color:var(--muted);font-size:14px;margin-top:4px}
.sh-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:28px}
.sh-tile{aspect-ratio:4/5;border-radius:16px;background:linear-gradient(160deg,color-mix(in srgb,var(--a) 22%,var(--panel)),var(--panel));border:1px solid var(--line);display:flex;align-items:flex-end;padding:16px;clip-path:inset(100% 0 0 0);transition:clip-path .85s cubic-bezier(.22,1,.36,1),transform .3s}
.sh-tile.in{clip-path:inset(0 0 0 0)}
.sh-tile:hover{transform:translateY(-5px)}
.sh-tile span{font-size:12.5px;letter-spacing:.18em;text-transform:uppercase;font-weight:700;color:var(--ink);background:color-mix(in srgb,var(--bg) 70%,transparent);padding:6px 12px;border-radius:999px}
.sh-tile:nth-child(2n){background:linear-gradient(160deg,color-mix(in srgb,var(--a2) 26%,var(--panel)),var(--panel))}
.sh-bundle{display:grid;grid-template-columns:1.2fr .8fr;gap:30px;align-items:center;background:var(--panel);border:1px solid var(--line);border-radius:24px;margin:0 clamp(20px,6vw,72px);padding:clamp(26px,4vw,44px)}
.sh-bundle h2{font-size:clamp(24px,3vw,36px)}
.sh-bundle .sub{margin-top:10px}
.sh-prog{display:grid;gap:10px}
.sh-prog i{display:block;height:14px;border-radius:999px;background:color-mix(in srgb,var(--ink) 8%,transparent);position:relative;overflow:hidden}
.sh-prog i::after{content:"";position:absolute;inset:0;width:0;border-radius:inherit;background:linear-gradient(90deg,var(--a),var(--a2));transition:width 1.4s cubic-bezier(.22,1,.36,1) .2s}
.sh-bundle.in .sh-prog i::after{width:74%}
.sh-prog span{font-size:12.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted)}
.sh-bar{position:fixed;left:0;right:0;bottom:0;z-index:40;display:flex;justify-content:space-between;align-items:center;gap:16px;background:var(--panel);border-top:1px solid var(--line);padding:12px clamp(20px,6vw,72px);transform:translateY(115%);transition:transform .45s cubic-bezier(.22,1,.36,1)}
.sh-bar.up{transform:none}
.sh-bar span{font-size:14px;color:var(--muted)}
.sh-bar b{color:var(--ink)}
@media(max-width:860px){.hero{grid-template-columns:1fr;text-align:center}.sh-copy .sub{margin-inline:auto}.sh-price{justify-content:center}.sh-grid{grid-template-columns:repeat(2,1fr)}.sh-bundle{grid-template-columns:1fr}}`;
  } else if (fam === "3d") {
    nav = `<nav class="nav"><b>${name}</b><a class="lk" href="#s1">Scene</a><a class="lk" href="#s2">Stations</a><a class="lk" href="#s3">Apex</a><a class="cta" href="#s3">Enter</a></nav>`;
    main = `
<div class="td-scene" id="tdscene" aria-hidden="true">
  <div class="td-glow"></div>
  <div class="td-orbit"></div>
  <div class="td-cube" id="tdcube"><i class="f1"></i><i class="f2"></i><i class="f3"></i><i class="f4"></i><i class="f5"></i></div>
</div>
<div class="td-hud" aria-hidden="true"><span>ALT <b id="tdalt">000</b> M</span><span id="tdstn">STATION 01 / 03</span></div>
<main>
  <section class="td-step" id="s1" data-st="1">
    <p class="kicker">Station 01 — ground</p>
    <h1 style="font-size:clamp(42px,7vw,88px)">${name}</h1>
    <p class="sub" style="margin-inline:auto">Scroll to fly the camera up the spline — the whole scene is one scroll-driven stage.</p>
  </section>
  <section class="td-step" id="s2" data-st="2">
    <p class="kicker">Station 02 — orbit</p>
    <h2 style="font-size:clamp(32px,5vw,62px)">The cursor nudges everything</h2>
    <p class="sub" style="margin-inline:auto">Move the pointer — the camera parallaxes a few degrees while the object keeps idling.</p>
  </section>
  <section class="td-step" id="s3" data-st="3">
    <p class="kicker">Station 03 — apex</p>
    <h2 style="font-size:clamp(32px,5vw,62px)">You made it to the top.</h2>
    <p class="sub" style="margin-inline:auto">The object faces camera, the headline lands, the glow pulses once underneath.</p>
    <div style="margin-top:10px"><a class="btn" href="#s1">Enter the scene</a></div>
  </section>
</main>`;
    extraJs = `
var cube=document.getElementById("tdcube"),alt=document.getElementById("tdalt"),stn=document.getElementById("tdstn"),scene=document.getElementById("tdscene");
var mx=0,my=0;
function tdFrame(){var h=document.documentElement.scrollHeight-window.innerHeight;
var pr=h>0?Math.min(1,Math.max(0,window.scrollY/h)):0;
if(cube)cube.style.transform="rotateX("+(-14+pr*30+my*8)+"deg) rotateY("+(pr*660+mx*12)+"deg)";
if(alt)alt.textContent=String(Math.round(pr*1042)).padStart(3,"0");
var st=Math.min(3,Math.floor(pr*3)+1);
if(stn)stn.textContent="STATION 0"+st+" / 03";
document.querySelectorAll(".td-step").forEach(function(s){s.classList.toggle("on",+s.dataset.st===st);});}
window.addEventListener("scroll",tdFrame,{passive:true});
window.addEventListener("mousemove",function(e){mx=e.clientX/window.innerWidth-.5;my=e.clientY/window.innerHeight-.5;tdFrame();},{passive:true});
tdFrame();`;
    extraCss = `
.td-scene{position:fixed;inset:0;z-index:0;display:grid;place-items:center;background:radial-gradient(120% 90% at 50% 112%,color-mix(in srgb,var(--a) 34%,transparent) 0%,transparent 58%),var(--bg);overflow:hidden}
.td-glow{position:absolute;width:60vw;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--a2) 34%,transparent),transparent 65%);filter:blur(40px);opacity:.7}
.td-orbit{position:absolute;width:min(58vw,520px);aspect-ratio:1;border-radius:50%;border:1.5px dashed color-mix(in srgb,var(--a) 45%,transparent);animation:tdSpin 26s linear infinite}
.td-cube{--cs:clamp(110px,20vw,210px);width:var(--cs);height:var(--cs);position:relative;transform-style:preserve-3d;transform:rotateX(-14deg) rotateY(0deg)}
.td-cube i{position:absolute;inset:0;border:1.5px solid color-mix(in srgb,var(--a) 85%,#fff);background:color-mix(in srgb,var(--a) 16%,transparent);border-radius:12px;backface-visibility:visible}
.td-cube .f1{transform:translateZ(calc(var(--cs)/2))}
.td-cube .f2{transform:rotateY(90deg) translateZ(calc(var(--cs)/2))}
.td-cube .f3{transform:rotateY(180deg) translateZ(calc(var(--cs)/2))}
.td-cube .f4{transform:rotateY(-90deg) translateZ(calc(var(--cs)/2))}
.td-cube .f5{transform:rotateX(90deg) translateZ(calc(var(--cs)/2));background:color-mix(in srgb,var(--a2) 30%,transparent)}
.td-hud{position:fixed;top:18px;left:0;right:0;z-index:6;display:flex;justify-content:space-between;padding:0 clamp(20px,6vw,72px);font-size:12px;letter-spacing:.22em;color:var(--a);font-weight:600}
.td-hud b{color:var(--ink)}
main{position:relative;z-index:2}
.td-step{min-height:92vh;display:grid;place-content:center;text-align:center;gap:14px;padding:0 24px;transition:opacity .4s}
.td-step:not(.on){opacity:.45}
.td-step h1,.td-step h2{text-shadow:0 10px 44px color-mix(in srgb,var(--bg) 80%,transparent)}
footer{position:relative;z-index:2}
@keyframes tdSpin{to{transform:rotate(360deg)}}`;
  } else {
    nav = `<nav class="nav"><b>${name}</b><a class="lk" href="#feat">Features</a><a class="lk" href="#stories">Stories</a><a class="lk" href="#faq">FAQ</a><a class="cta" href="#cta">Start free</a></nav>`;
    const words = `${name} that moves`.split(" ").map((w, i) => `<span class="w" style="animation-delay:${(0.08 * i + 0.1).toFixed(2)}s">${esc(w)}</span>`).join("");
    main = `
<section class="hero ld">
  <div class="ld-blob b1" aria-hidden="true"></div><div class="ld-blob b2" aria-hidden="true"></div>
  <p class="kicker rv">${cat}</p>
  <h1 class="ld-title">${words}</h1>
  <p class="sub rv d2" style="margin-inline:auto">From prompt to production in minutes — every section, every easing, already decided.</p>
  <div class="tc-btns rv d3"><a class="btn" href="#cta">Start free</a><a class="btn ghost" href="#faq">See how</a></div>
</section>
<section id="feat">
  <p class="kicker rv">Features</p>
  <h2 class="rv d1" style="font-size:clamp(28px,3.8vw,46px);margin-top:8px">Built to ship itself</h2>
  <div class="ld-grid">
    <article class="rv"><i></i><h3>Word-perfect hero</h3><p>Headlines rise in sequence, one word at a time, on every load.</p></article>
    <article class="rv d1"><i></i><h3>Staggered cards</h3><p>Features arrive 70 ms apart so the eye always knows where to go.</p></article>
    <article class="rv d2"><i></i><h3>Count-up stats</h3><p>Numbers ease to their value the moment the band enters view.</p></article>
    <article class="rv d3"><i></i><h3>Drifting colour</h3><p>A soft blob of gradient circles the hero on a sixteen-second loop.</p></article>
    <article class="rv d4"><i></i><h3>Living quotes</h3><p>The testimonial strip slides through three stories on its own.</p></article>
    <article class="rv d5"><i></i><h3>Smooth FAQ</h3><p>Answers open with a grid-rows transition, never a jump cut.</p></article>
  </div>
</section>
<section id="stories" class="ld-quotes">
  <div class="ld-track">
    <blockquote class="rv"><p>“We shipped the whole landing page in one afternoon.”</p><cite>Maya — Northwind</cite></blockquote>
    <blockquote class="rv d1"><p>“The motion values were right the first time. Never happens.”</p><cite>Jonas — Kite</cite></blockquote>
    <blockquote class="rv d2"><p>“Our conversion went up thirty percent. Same copy.”</p><cite>Priya — Lumen</cite></blockquote>
  </div>
</section>
<section class="ld-stats">
  <div class="rv"><b data-count="30">0</b><span>% avg. conversion lift</span></div>
  <div class="rv d1"><b data-count="12">0</b><span>min to first deploy</span></div>
  <div class="rv d2"><b data-count="9800">0</b><span>pages shipped</span></div>
</section>
<section id="faq">
  <p class="kicker rv">FAQ</p>
  <h2 class="rv d1" style="font-size:clamp(28px,3.8vw,46px);margin-top:8px">Good questions</h2>
  <div class="ld-faq rv d2">
    <details open><summary>Is this template really free?</summary><p>Yes — copy the prompt, paste it into any model, own the result. No account, no card.</p></details>
    <details><summary>Which models does it work with?</summary><p>Anything that writes HTML: Claude, Gemini, Cursor, Codex, Manus and the rest.</p></details>
    <details><summary>Can I change the colours?</summary><p>Every colour lives in one token block — swap six values and the whole page follows.</p></details>
    <details><summary>Does it work offline?</summary><p>The final build is one self-contained file. Only the fonts come from the network.</p></details>
  </div>
</section>
<section id="cta" class="ld-cta rv">
  <h2>Your next site is one prompt away.</h2>
  <a class="btn" href="#">Start free — no card</a>
</section>`;
    extraCss = `
.hero{min-height:100vh;display:grid;place-items:center;text-align:center;overflow:hidden;padding-top:100px}
.ld-blob{position:absolute;border-radius:50%;filter:blur(70px);opacity:.55}
.ld-blob.b1{width:min(52vw,520px);aspect-ratio:1;background:var(--a);top:-12%;left:-8%;animation:blobA 16s ease-in-out infinite alternate}
.ld-blob.b2{width:min(46vw,460px);aspect-ratio:1;background:var(--a2);bottom:-14%;right:-6%;animation:blobB 18s ease-in-out infinite alternate}
.ld-title{font-size:clamp(42px,7vw,92px);max-width:16ch;margin-top:14px;position:relative;z-index:2}
.ld-title .w{display:inline-block;opacity:0;transform:translateY(46px);animation:wordUp .85s cubic-bezier(.22,1,.36,1) both}
.tc-btns{display:flex;gap:14px;justify-content:center;margin-top:26px;position:relative;z-index:2}
.ld-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:30px}
.ld-grid article{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:24px;transition:border-color .2s,transform .2s}
.ld-grid article:hover{border-color:var(--a);transform:translateY(-4px)}
.ld-grid i{display:block;width:34px;height:34px;border-radius:10px;background:linear-gradient(135deg,var(--a),var(--a2));margin-bottom:14px}
.ld-grid h3{font-size:17.5px}
.ld-grid p{color:var(--muted);font-size:14px;margin-top:7px}
.ld-quotes{overflow:hidden;background:var(--panel);border-block:1px solid var(--line)}
.ld-track{display:flex;gap:18px;width:max-content;animation:marq 30s linear infinite}
.ld-track blockquote{width:min(370px,80vw);background:var(--bg);border:1px solid var(--line);border-radius:16px;padding:24px;flex:none}
.ld-track p{font-family:var(--display);font-size:18px;font-style:italic;line-height:1.45}
.ld-track cite{display:block;margin-top:14px;font-style:normal;font-size:12.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted)}
.ld-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;text-align:center}
.ld-stats b{display:block;font-family:var(--display);font-size:clamp(40px,5.5vw,62px);color:var(--a);line-height:1.05}
.ld-stats span{color:var(--muted);font-size:13px;letter-spacing:.12em;text-transform:uppercase}
.ld-faq{margin-top:26px;display:grid}
.ld-faq details{border-top:1px solid var(--line);padding:18px 4px}
.ld-faq details:last-child{border-bottom:1px solid var(--line)}
.ld-faq summary{cursor:pointer;font-weight:600;font-size:16.5px;list-style:none;display:flex;justify-content:space-between;align-items:center;gap:14px}
.ld-faq summary::-webkit-details-marker{display:none}
.ld-faq summary::after{content:"+";color:var(--a);font-size:22px;transition:transform .25s;flex:none}
.ld-faq details[open] summary::after{transform:rotate(45deg)}
.ld-faq p{color:var(--muted);font-size:14.5px;margin-top:10px;max-width:70ch}
.ld-cta{text-align:center;background:linear-gradient(120deg,color-mix(in srgb,var(--a) 26%,transparent),color-mix(in srgb,var(--a2) 26%,transparent))}
.ld-cta h2{font-size:clamp(28px,4vw,46px);margin-bottom:22px}
@media(max-width:860px){.ld-grid,.ld-stats{grid-template-columns:1fr}}
@keyframes blobA{to{transform:translate(9vw,7vh) scale(1.12)}}
@keyframes blobB{to{transform:translate(-8vw,-6vh) scale(.94)}}
@keyframes wordUp{from{opacity:0;transform:translateY(46px)}to{opacity:1;transform:none}}
@keyframes marq{to{transform:translateX(-50%)}}`;
  }

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${name} — Sample ${cat} Template | ${SITE}</title>
<meta name="description" content="Full sample of the ${name} template — a ${cat.toLowerCase()} site generated from the free Motion Animations prompt.">
<link rel="icon" href="data:,">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="${fontUrl}" rel="stylesheet">
<style>${baseCss}${extraCss}</style>
</head>
<body class="fam-${fam}">
${nav}
${main}
<footer><b>${name}</b><span>Full sample template · ${cat} · generated by the ${SITE} prompt</span><span>© 2026 ${slug}.motionanimations.app</span></footer>
<script>${baseJs}${extraJs}</script>
</body>
</html>`;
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
    <div class="art">${previewFrame(d)}</div>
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
  write(`design/${d.slug}/preview.html`, sampleTemplate(d));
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

console.log(`Built ${designs.length} design pages + ${designs.length} full sample previews + 9 site pages → ${dist}`);
