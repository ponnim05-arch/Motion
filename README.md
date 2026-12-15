# Motion Animations

The free rebuild of a premium AI website-prompt marketplace: **every prompt, every model, every background — $0 forever.**

- **122 design prompts** across every category (Architecture, Ecommerce, SaaS, 3D, Food & Drink, …)
- **Same prompt structure as the original**: title → intro/beats → head → `## 1 Fonts` → `## 2 Colours, units and reset` → `## 3 Assets` → `## 4 DOM, in order` → `## 5 Motion & timeline` → `## 6 Responsive & accessibility` → `## 7 Acceptance checklist`
- **Every model supported**: Claude, Claude Code, Cursor, Codex, Lovable, Bolt, v0, Replit, Manus, Google AI Studio, Gemini, Grok — one-click copy on each design page
- **Free animated backgrounds** (pure CSS, copy + paste) and an on-site Academy
- **MCP endpoint** at `/api/mcp` so AI agents can search the library (streamable JSON-RPC: `search_designs`, `get_design`, `list_categories`)
- Static site — no runtime dependencies, no database, no accounts

## Repo layout

```
site/data/designs.json   # the catalog (name, slug, category)
site/build.mjs           # static site generator (Node 18+, zero deps)
site/assets/             # shared CSS + client JS
api/mcp.js               # MCP serverless function
api/catalog.json         # generated catalog used by the MCP function
dist/                    # generated output (Vercel serves this)
```

## Local development

```sh
node site/build.mjs      # regenerate dist/ + api/catalog.json
npx serve dist           # or any static file server
```

## Deploy

Vercel project **motion-animations**: build command `node site/build.mjs`, output `dist`, framework Other.

## License

MIT
