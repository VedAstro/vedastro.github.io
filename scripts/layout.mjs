export function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function page({ title, description, depth = 0, activeNav = "", body }) {
  const root = depth === 0 ? "./" : "../".repeat(depth);
  return `<!doctype html>
<html lang="en" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
<link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>%E2%9C%A8</text></svg>">
<link rel="stylesheet" href="${root}static/css/style.css">
</head>
<body>
<header class="site-header">
  <a class="brand" href="${root}index.html">VedAstro API Docs</a>
  <nav>
    <a href="${root}guide/index.html" class="${activeNav === "guide" ? "active" : ""}">Getting Started</a>
    <a href="${root}categories/index.html" class="${activeNav === "categories" ? "active" : ""}">Categories</a>
    <a href="${root}methods/index.html" class="${activeNav === "methods" ? "active" : ""}">All Methods</a>
    <a href="https://github.com/VedAstro/vedastro-api-examples" target="_blank" rel="noopener">Examples Repo</a>
    <a href="https://vedastro.org/Pricing.html" target="_blank" rel="noopener">Pricing</a>
    <a href="https://vedastro.org" target="_blank" rel="noopener">vedastro.org</a>
  </nav>
  <div class="search-box">
    <input id="global-search" type="search" placeholder="Search 650+ methods…" autocomplete="off">
    <div id="global-search-results" class="search-results"></div>
  </div>
</header>
<main>
${body}
</main>
<footer class="site-footer">
  <p>Auto-generated from the live VedAstro API (<code>/api/ListAllCalls</code>). Source: <a href="https://github.com/VedAstro/vedastro.github.io">VedAstro/vedastro.github.io</a>.</p>
</footer>
<script src="${root}static/js/search.js" data-root="${root}"></script>
<script src="${root}static/js/try-it.js"></script>
</body>
</html>`;
}
