#!/usr/bin/env node
// Fetches live method metadata from the VedAstro API and generates a static docs site into dist/.
import { mkdir, writeFile, rm, cp } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { categorize, slugify } from "./categorize.mjs";
import { page, escapeHtml } from "./layout.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DIST = path.join(ROOT, "dist");

const API_BASE = "https://api.vedastro.org/api";

// These methods return raw SVG/CSV instead of the {Status,Payload} JSON envelope.
const NON_JSON_METHODS = new Set([
  "SkyChart",
  "SouthIndianChart",
  "NorthIndianChart",
  "GenerateTimeListCSV",
]);

async function fetchMethods() {
  const res = await fetch(`${API_BASE}/ListAllCalls`);
  if (!res.ok) throw new Error(`ListAllCalls HTTP ${res.status}`);
  const body = await res.json();
  if (body.Status !== "Pass") throw new Error(`ListAllCalls failed: ${body.Payload}`);
  return body.Payload;
}

function paramTableRows(params) {
  if (!params || params.length === 0) {
    return `<tr><td colspan="3" class="muted">No parameters</td></tr>`;
  }
  return params
    .map(
      (p) => `<tr>
        <td><code>${escapeHtml(p.Name)}</code></td>
        <td><code>${escapeHtml(shortType(p.DeclaringType || p.ParameterType))}</code></td>
        <td>${escapeHtml(p.Description || "")}</td>
      </tr>`
    )
    .join("\n");
}

function shortType(t) {
  if (!t) return "unknown";
  const parts = String(t).split(".");
  return parts[parts.length - 1];
}

function methodPageBody(method, category) {
  const params = method.MethodInfo?.Parameters || [];
  const isNonJson = NON_JSON_METHODS.has(method.MethodInfo?.Name);
  const paramNames = params.map((p) => p.Name);

  return `
<div class="method-page">
  <p class="breadcrumb"><a href="../../categories/index.html">Categories</a> / <a href="../../categories/${slugify(category)}.html">${escapeHtml(category)}</a> / ${escapeHtml(method.MethodInfo.Name)}</p>
  <h1><code>${escapeHtml(method.MethodInfo.Name)}</code></h1>
  <p class="signature"><code>${escapeHtml(method.Signature)}</code></p>
  <p class="description">${escapeHtml(method.Description || "No description provided by the API.")}</p>

  ${isNonJson ? `<div class="callout warn">This method returns a raw <strong>SVG or CSV</strong> response, not the standard <code>{Status, Payload}</code> JSON envelope. Handle its response as binary/text, not JSON.</div>` : ""}

  <h2>Parameters</h2>
  <table class="param-table">
    <thead><tr><th>Name</th><th>Type</th><th>Description</th></tr></thead>
    <tbody>${paramTableRows(params)}</tbody>
  </table>

  <h2>Calling this method</h2>
  <p>Endpoint base: <code>${API_BASE}/Calculate/${escapeHtml(method.MethodInfo.Name)}</code></p>
  <p>Most Calculate methods accept parameters either as URL path segments (GET) or as a JSON body (POST), keyed by parameter name. <strong>The exact request shape varies per method</strong> — see the <a href="../../guide/index.html">Getting Started guide</a> for the response envelope, <code>StdTime</code> format, and <code>Ayanamsa</code> conventions that apply across the API. Use the "Try it" panel below to build and send a real request and see the exact call this method expects.</p>

  <div id="try-it" class="try-it" data-method="${escapeHtml(method.MethodInfo.Name)}" data-params='${escapeHtml(JSON.stringify(paramNames))}'>
    <p class="muted">Loading try-it widget…</p>
  </div>

  ${method.ExampleOutput ? `<h2>Example output</h2><pre class="example-output">${escapeHtml(method.ExampleOutput)}</pre>` : ""}
</div>`;
}

function homeBody(methods, categories) {
  return `
<section class="hero">
  <h1>VedAstro API Documentation</h1>
  <p>VedAstro is a <strong>non-profit, open-source</strong> Vedic astrology platform: a <strong>${methods.length}-method REST API</strong>, an MCP server for AI agents, a free RAG API over classical astrology texts, birth-chart health reports, dasa systems up to 8 levels deep, muhurtha (auspicious timing) search, and a published Python library — all built and priced at cost, for developers at any level.</p>
  <div class="hero-links">
    <a class="btn primary" href="https://vedastro.org/Pricing.html" target="_blank" rel="noopener">Start unlimited — $1/month</a>
    <a class="btn" href="guide/index.html">Getting Started</a>
    <a class="btn" href="categories/index.html">Browse by Category</a>
  </div>
</section>

<section class="pricing-callout">
  <div class="pricing-card">
    <h3>Free, forever</h3>
    <p class="price">$0</p>
    <p>5 calls/minute, no signup required. Every one of the ${methods.length} methods on this site is callable right now.</p>
  </div>
  <div class="pricing-card highlight">
    <h3>Unlimited</h3>
    <p class="price">$1<span>/month</span></p>
    <p>Unlimited API calls, all endpoints, at cost — no tiers, no metering. Run by a non-profit project.</p>
    <a class="btn primary" href="https://vedastro.org/Pricing.html" target="_blank" rel="noopener">Subscribe on vedastro.org</a>
  </div>
</section>

<section>
  <h2>What you get</h2>
  <div class="category-grid">
    <a class="category-card" href="methods/index.html"><span class="cat-name">${methods.length}-method Calculate API</span><span class="cat-count">this site</span></a>
    <a class="category-card" href="https://vedastro.org/MCPServerApp.html" target="_blank" rel="noopener"><span class="cat-name">MCP Server</span><span class="cat-count">AI agents</span></a>
    <a class="category-card" href="https://vedastro.org/ClassicalTextsAPI.html" target="_blank" rel="noopener"><span class="cat-name">Classical Texts RAG API</span><span class="cat-count">6 books</span></a>
    <a class="category-card" href="https://vedastro.org/MedicalHealthAPIBuilder.html" target="_blank" rel="noopener"><span class="cat-name">Health Report</span><span class="cat-count">B.V. Raman</span></a>
    <a class="category-card" href="https://vedastro.org/PythonVedicAstrologyLibrary.html" target="_blank" rel="noopener"><span class="cat-name">Python Library</span><span class="cat-count">pip install vedastro</span></a>
    <a class="category-card" href="categories/${slugify("Dasa & Periods")}.html"><span class="cat-name">Dasa Systems</span><span class="cat-count">up to 8 levels</span></a>
  </div>
  <p class="muted" style="margin-top:0.75rem;">Muhurtha (auspicious timing) search is available via the MCP server's <code>find_best_times_for_task</code> tool.</p>
</section>

<section>
  <h2>Classical texts available via free RAG API</h2>
  <p>Query these directly through <a href="https://vedastro.org/ClassicalTextsAPI.html" target="_blank" rel="noopener">ClassicalTextsAPI</a>, no subscription required:</p>
  <ul>
    <li>Brihat Jataka — Varahamihira</li>
    <li>Brihat Parashara Hora Shastra (BPHS)</li>
    <li>Jaimini Sutras (Upadesa Sutras)</li>
    <li>Phaladeepika — Mantreswara</li>
    <li>Uttara-Kālāmṛta — Kalidasa</li>
    <li>Hindu Predictive Astrology — B.V. Raman</li>
  </ul>
</section>

<section>
  <h2>Categories</h2>
  <div class="category-grid">
    ${categories
      .map(
        (c) => `<a class="category-card" href="categories/${slugify(c.name)}.html"><span class="cat-name">${escapeHtml(c.name)}</span><span class="cat-count">${c.methods.length}</span></a>`
      )
      .join("\n")}
  </div>
</section>
<section>
  <h2>Also see</h2>
  <ul>
    <li><a href="https://github.com/VedAstro/vedastro-api-examples" target="_blank" rel="noopener">vedastro-api-examples</a> — runnable curl/Python/JS quickstarts, written for AI coding agents.</li>
    <li><a href="https://mcp.vedastro.org/api/mcp" target="_blank" rel="noopener">VedAstro MCP Server</a> — typed MCP tools for MCP-capable AI clients.</li>
    <li><a href="https://github.com/VedAstro/VedAstro.Python" target="_blank" rel="noopener">VedAstro.Python</a> — the official Python library, 596+ calculations.</li>
    <li><a href="https://vedastro.org" target="_blank" rel="noopener">vedastro.org</a> — the main website, non-profit project home.</li>
  </ul>
</section>`;
}

function categoriesIndexBody(categories) {
  return `
<h1>Categories</h1>
<div class="category-grid">
  ${categories
    .map(
      (c) => `<a class="category-card" href="${slugify(c.name)}.html"><span class="cat-name">${escapeHtml(c.name)}</span><span class="cat-count">${c.methods.length}</span></a>`
    )
    .join("\n")}
</div>`;
}

function categoryPageBody(category, methods) {
  return `
<p class="breadcrumb"><a href="index.html">Categories</a> / ${escapeHtml(category)}</p>
<h1>${escapeHtml(category)}</h1>
<ul class="method-list">
  ${methods
    .map(
      (m) => `<li><a href="../methods/${m._slug}/index.html"><code>${escapeHtml(m.MethodInfo.Name)}</code></a><span class="muted"> — ${escapeHtml((m.Description || "").slice(0, 120))}</span></li>`
    )
    .join("\n")}
</ul>`;
}

function allMethodsBody(methods) {
  return `
<h1>All Methods</h1>
<p class="muted">${methods.length} methods. Use the search box above to filter.</p>
<ul class="method-list">
  ${methods
    .map(
      (m) => `<li><a href="${m._slug}/index.html"><code>${escapeHtml(m.MethodInfo.Name)}</code></a><span class="muted"> — ${escapeHtml((m.Description || "").slice(0, 120))}</span></li>`
    )
    .join("\n")}
</ul>`;
}

function guideBody() {
  return `
<h1>Getting Started</h1>
<p>This guide covers the rules that apply across almost every VedAstro API call. Read this before calling any method.</p>

<div class="callout">VedAstro is free forever at <strong>5 calls/minute</strong>, no signup required. For <strong>unlimited calls</strong> across every method on this site, subscribe for <strong>$1/month</strong> at <a href="https://vedastro.org/Pricing.html" target="_blank" rel="noopener">vedastro.org/Pricing.html</a> — VedAstro is a non-profit project and prices its API at cost.</div>

<h2>1. Every response is enveloped — and the Payload shape varies by endpoint</h2>
<p>All endpoints return:</p>
<pre><code>{ "Status": "Pass" | "Fail", "Payload": ... }</code></pre>
<p>Always check <code>Status</code> before reading <code>Payload</code>. On failure, <code>Payload</code> is a plain error string, not an object.</p>
<p>On success, many endpoints nest their real result one level deeper, under a key matching the calculator name (e.g. <code>Payload.AddressToGeoLocation</code>). A few endpoints (e.g. <code>HoroscopePredictions</code>) instead return the result directly as <code>Payload</code> (an array). There is no way to know which shape an endpoint uses except by checking — use the "Try it" widget on each method's page to see the real live shape.</p>

<h2>2. Time format is a specific string, not ISO 8601</h2>
<p>Birth/check times use <code>StdTime</code>, formatted as <code>"HH:MM DD/MM/YYYY &plusmn;HH:MM"</code>. Example: <code>"14:30 25/10/1992 +05:30"</code>.</p>
<p>Path-style GET endpoints (like <code>MatchReport</code>) use <code>/</code> as the date separator in the URL — a <code>-</code>-separated date fails to parse.</p>

<h2>3. Ayanamsa</h2>
<p>Most endpoints require an <code>Ayanamsa</code> value. <code>RAMAN</code> is VedAstro's canonical default. Other supported values: <code>LAHIRI</code>, <code>KRISHNAMURTI</code>, <code>YUKTESHWAR</code>.</p>

<h2>4. Authentication</h2>
<table class="param-table">
  <thead><tr><th>Tier</th><th>Access</th><th>Rate limit</th></tr></thead>
  <tbody>
    <tr><td>Free</td><td>No API key needed</td><td>5 requests/minute</td></tr>
    <tr><td>Unlimited</td><td><code>sk_live_...</code> API key ($1/mo)</td><td>Unlimited</td></tr>
  </tbody>
</table>
<p>Send the key via <code>x-api-key</code>, <code>APIKey</code>, or <code>Authorization: Bearer</code>. Subscribe at <a href="https://vedastro.org/Pricing.html" target="_blank" rel="noopener">vedastro.org/Pricing.html</a> — the same key works for the MCP server too.</p>

<h2>5. Getting started with the Python library</h2>
<p>Prefer Python over raw HTTP? The official <a href="https://github.com/VedAstro/VedAstro.Python" target="_blank" rel="noopener">VedAstro.Python</a> library (PyPI package <code>vedastro</code>, MIT licensed) is a thin wrapper around this REST API — no ephemeris files, no C extensions, no local calculation. It just calls the cloud API for you, so everything documented above (envelope, <code>StdTime</code>, <code>Ayanamsa</code>, rate limits) still applies underneath.</p>
<pre><code>pip install vedastro</code></pre>
<p>Set your key once, then build a <code>Time</code> from a <code>GeoLocation</code> and call any calculator:</p>
<pre><code>from vedastro import *

Calculate.SetAPIKey('your-api-key')  # or 'FreeAPIUser' for the free tier

geo = GeoLocation("Tokyo, Japan", 139.83, 35.65)
birth_time = Time(hour=23, minute=40, day=31, month=12, year=2010, offset="+08:00", geolocation=geo)

result = Calculate.AllPlanetData(PlanetName.Sun, birth_time)
Tools.Print(result)</code></pre>
<p>Compatibility / match report between two people:</p>
<pre><code>from vedastro import *

Calculate.SetAPIKey('your-api-key')

romeo = Time("23:40 31/12/1996 +08:00", GeoLocation("Tokyo, Japan", 139.83, 35.65))
juliet = Time("14:30 15/06/1997 -05:00", GeoLocation("New York, USA", -74.006, 40.7128))

match = Calculate.MatchReport(romeo, juliet)
Tools.Print(match)</code></pre>
<p>Dasa periods over a date range:</p>
<pre><code>from vedastro import *
import json

Calculate.SetAPIKey('your-api-key')

geo = GeoLocation("Tokyo, Japan", 139.83, 35.65)
birth_time = Time("23:40 31/12/2010 +08:00", geo)
start = Time("00:00 01/01/2020 +08:00", geo)
end   = Time("23:59 31/12/2025 +08:00", geo)

dasa = Calculate.DasaAtRange(birth_time, start, end, levels=3, precision_hours=100)
print(json.dumps(dasa, indent=4))</code></pre>
<p>Switch Ayanamsa globally:</p>
<pre><code>Calculate.SetAyanamsa(Ayanamsa.Lahiri)
Calculate.SetAyanamsa(Ayanamsa.Fagan_Bradley)
Calculate.SetAyanamsa(Ayanamsa.Krishnamurti)</code></pre>
<p>More demos (planet data as JSON/CSV, bhava charts, custom Ayanamsa, horoscope predictions, match checking) live in the <a href="https://github.com/VedAstro/VedAstro.Python" target="_blank" rel="noopener">VedAstro.Python repo</a>. Method names in Python mirror the <a href="../methods/index.html">652 Calculate methods</a> documented on this site.</p>

<h2>6. Runnable examples</h2>
<p>See <a href="https://github.com/VedAstro/vedastro-api-examples" target="_blank" rel="noopener">vedastro-api-examples</a> for verified, runnable curl/Python/JavaScript quickstarts against the raw REST API.</p>

<h2>7. Prefer MCP tool-calling?</h2>
<p>VedAstro runs a production MCP server with typed tools wrapping the raw REST quirks above: <code>https://mcp.vedastro.org/api/mcp</code>.</p>`;
}

async function main() {
  console.log("Fetching live method list from", API_BASE);
  const methods = await fetchMethods();
  console.log(`Fetched ${methods.length} methods`);

  const categorized = methods.map((m) => ({ ...m, _category: categorize(m.MethodInfo.Name) }));

  // Some method names are overloaded (same name, different parameter signatures).
  // Disambiguate their slugs so each overload gets its own page instead of overwriting.
  const nameCounts = new Map();
  for (const m of categorized) nameCounts.set(m.MethodInfo.Name, (nameCounts.get(m.MethodInfo.Name) || 0) + 1);
  const seenSoFar = new Map();
  for (const m of categorized) {
    const name = m.MethodInfo.Name;
    if (nameCounts.get(name) > 1) {
      const n = (seenSoFar.get(name) || 0) + 1;
      seenSoFar.set(name, n);
      m._slug = `${slugify(name)}-${n}`;
    } else {
      m._slug = slugify(name);
    }
  }
  const categoryMap = new Map();
  for (const m of categorized) {
    if (!categoryMap.has(m._category)) categoryMap.set(m._category, []);
    categoryMap.get(m._category).push(m);
  }
  const categories = [...categoryMap.entries()]
    .map(([name, methods]) => ({ name, methods }))
    .sort((a, b) => b.methods.length - a.methods.length);

  await rm(DIST, { recursive: true, force: true });
  await mkdir(DIST, { recursive: true });
  await mkdir(path.join(DIST, "static"), { recursive: true });
  await cp(path.join(ROOT, "static"), path.join(DIST, "static"), { recursive: true });

  // Home
  await writeFile(
    path.join(DIST, "index.html"),
    page({
      title: "VedAstro API Documentation",
      description: "Non-profit, open-source Vedic astrology API: 650+ methods, MCP server, classical-text RAG, health reports, dasa & muhurtha systems, Python library. Free at 5 calls/min, or $1/month unlimited.",
      depth: 0,
      body: homeBody(methods, categories),
    })
  );

  // Guide
  await mkdir(path.join(DIST, "guide"), { recursive: true });
  await writeFile(
    path.join(DIST, "guide", "index.html"),
    page({
      title: "Getting Started — VedAstro API Docs",
      description: "Response envelope, time format, Ayanamsa, and auth conventions for the VedAstro API — plus a real Python quickstart using the official vedastro PyPI library.",
      depth: 1,
      activeNav: "guide",
      body: guideBody(),
    })
  );

  // Categories
  await mkdir(path.join(DIST, "categories"), { recursive: true });
  await writeFile(
    path.join(DIST, "categories", "index.html"),
    page({
      title: "Categories — VedAstro API Docs",
      description: "Browse VedAstro API methods by category.",
      depth: 1,
      activeNav: "categories",
      body: categoriesIndexBody(categories),
    })
  );
  for (const c of categories) {
    await writeFile(
      path.join(DIST, "categories", `${slugify(c.name)}.html`),
      page({
        title: `${c.name} — VedAstro API Docs`,
        description: `VedAstro API methods in the ${c.name} category.`,
        depth: 1,
        activeNav: "categories",
        body: categoryPageBody(c.name, c.methods),
      })
    );
  }

  // All methods index
  await mkdir(path.join(DIST, "methods"), { recursive: true });
  await writeFile(
    path.join(DIST, "methods", "index.html"),
    page({
      title: "All Methods — VedAstro API Docs",
      description: "Full alphabetical list of all VedAstro API methods.",
      depth: 1,
      activeNav: "methods",
      body: allMethodsBody(categorized),
    })
  );

  // Per-method pages
  for (const m of categorized) {
    const dir = path.join(DIST, "methods", m._slug);
    await mkdir(dir, { recursive: true });
    await writeFile(
      path.join(dir, "index.html"),
      page({
        title: `${m.MethodInfo.Name} — VedAstro API Docs`,
        description: (m.Description || `VedAstro API method ${m.MethodInfo.Name}`).slice(0, 160),
        depth: 2,
        activeNav: "methods",
        body: methodPageBody(m, m._category),
      })
    );
  }

  // Search index
  const searchIndex = categorized.map((m) => ({
    name: m.MethodInfo.Name,
    description: (m.Description || "").trim().slice(0, 160),
    category: m._category,
    url: `methods/${m._slug}/index.html`,
  }));
  await writeFile(path.join(DIST, "search-index.json"), JSON.stringify(searchIndex));

  console.log(`Built ${methods.length} method pages across ${categories.length} categories into dist/`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
