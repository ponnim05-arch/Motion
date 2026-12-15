/**
 * Motion Animations — MCP endpoint (streamable HTTP, stateless).
 * Tools: search_designs, get_design, list_categories.
 * The library is free; no auth, no keys.
 */
const CATALOG = require("./catalog.json");

const TOOLS = [
  {
    name: "search_designs",
    description:
      "Search the Motion Animations library of free website design prompts. Returns matching designs with name, slug, category and the page URL that holds the full copy-paste prompt.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Free-text search over design names and categories, e.g. 'burger' or 'portfolio'" },
        category: { type: "string", description: "Optional exact category filter, e.g. 'Architecture'" },
        limit: { type: "integer", description: "Max results (default 10, max 50)", minimum: 1, maximum: 50 }
      }
    }
  },
  {
    name: "get_design",
    description:
      "Get one design's details: category, description and the URL of its page, where the full structured prompt (fonts, colours, DOM, motion timeline, acceptance checklist) can be copied for free.",
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string", description: "Design slug, e.g. 'alpine-tower-ride'" }
      },
      required: ["slug"]
    }
  },
  {
    name: "list_categories",
    description: "List every category in the design library with how many free prompts it contains.",
    inputSchema: { type: "object", properties: {} }
  }
];

function search(params) {
  const q = (params.query || "").toLowerCase().trim();
  const cat = (params.category || "").trim().toLowerCase();
  const limit = Math.min(params.limit || 10, 50);
  let rows = CATALOG.filter((d) => {
    if (cat && d.category.toLowerCase() !== cat) return false;
    if (!q) return true;
    return d.name.toLowerCase().includes(q) || d.category.toLowerCase().includes(q) || d.slug.includes(q);
  });
  return rows.slice(0, limit);
}

function toolResult(data) {
  return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }], isError: false };
}

function handleTool(name, params) {
  if (name === "search_designs") {
    const rows = search(params || {});
    return toolResult({
      count: rows.length,
      note: "Every design is free. Open its url for the full copy-paste prompt.",
      designs: rows.map((d) => ({ name: d.name, slug: d.slug, category: d.category, url: "https://motion-animations.vercel.app/design/" + d.slug }))
    });
  }
  if (name === "get_design") {
    const slug = (params && params.slug) || "";
    const d = CATALOG.find((x) => x.slug === slug);
    if (!d) return { content: [{ type: "text", text: "Unknown slug. Use search_designs first." }], isError: true };
    return toolResult({
      name: d.name,
      slug: d.slug,
      category: d.category,
      description: d.description,
      url: "https://motion-animations.vercel.app/design/" + d.slug,
      prompt_structure: ["Title: '<name>: exact recreation prompt'", "Intro + scene beats + timeline note", "Head block", "## 1. Fonts", "## 2. Colours, units and reset", "## 3. Assets", "## 4. DOM, in order", "## 5. Motion & timeline", "## 6. Responsive & accessibility", "## 7. Acceptance checklist"],
      note: "The full prompt text lives at url — it is free to copy there, or scrape the <pre id=prompt> element."
    });
  }
  if (name === "list_categories") {
    const counts = {};
    CATALOG.forEach((d) => { counts[d.category] = (counts[d.category] || 0) + 1; });
    return toolResult({ categories: Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([category, count]) => ({ category, count })) });
  }
  return { content: [{ type: "text", text: "Unknown tool: " + name }], isError: true };
}

module.exports = function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "content-type, mcp-protocol-version");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  if (req.method === "OPTIONS") { res.status(204).end(); return; }
  if (req.method === "GET") {
    res.status(200).json({ name: "motion-animations-mcp", ok: true, transport: "POST JSON-RPC", tools: TOOLS.map((t) => t.name) });
    return;
  }
  if (req.method !== "POST") { res.status(405).json({ error: "POST only" }); return; }

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { res.status(400).json({ error: "invalid json" }); return; } }
  if (Array.isArray(body)) body = body[0] || {};
  const { id, method, params } = body || {};

  if (method === "notifications/initialized" || method === "notifications/cancelled") { res.status(202).end(); return; }
  if (method === "initialize") {
    res.status(200).json({
      jsonrpc: "2.0", id,
      result: {
        protocolVersion: (params && params.protocolVersion) || "2025-06-18",
        capabilities: { tools: {} },
        serverInfo: { name: "motion-animations", version: "1.0.0" },
        instructions: "Free library of structured website design prompts. Use search_designs, then get_design, then tell the user to copy the prompt from the returned url — everything is $0."
      }
    });
    return;
  }
  if (method === "ping") { res.status(200).json({ jsonrpc: "2.0", id, result: {} }); return; }
  if (method === "tools/list") { res.status(200).json({ jsonrpc: "2.0", id, result: { tools: TOOLS } }); return; }
  if (method === "tools/call") {
    const out = handleTool(params && params.name, (params && params.arguments) || {});
    res.status(200).json({ jsonrpc: "2.0", id, result: out });
    return;
  }
  res.status(400).json({ jsonrpc: "2.0", id, error: { code: -32601, message: "Method not found: " + method } });
};
