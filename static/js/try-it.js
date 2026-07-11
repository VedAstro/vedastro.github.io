(function () {
  const el = document.getElementById("try-it");
  if (!el) return;

  const method = el.getAttribute("data-method");
  let params = [];
  try {
    params = JSON.parse(el.getAttribute("data-params") || "[]");
  } catch (e) {
    params = [];
  }

  const API_BASE = "https://api.vedastro.org/api";

  const formFields = params
    .map((p) => `<label>${p}<input type="text" data-param="${p}" placeholder="value for ${p}"></label>`)
    .join("");

  el.innerHTML = `
    <p><strong>Try it</strong> — sends a real POST request to <code>${API_BASE}/Calculate/${method}</code> with a JSON body of <code>{ "${params[0] || "param"}": "...", ... }</code>.</p>
    ${formFields || `<p class="muted">This method takes no parameters.</p>`}
    <button type="button" id="try-it-send">Send request</button>
    <p class="muted" style="margin-top:0.5rem;">If this returns a parse/parameter error, this method may instead expect GET path-segment parameters — see the <a href="../../guide/index.html">Getting Started guide</a>.</p>
    <div class="response"></div>
  `;

  const responseEl = el.querySelector(".response");

  el.querySelector("#try-it-send").addEventListener("click", async () => {
    const body = {};
    el.querySelectorAll("input[data-param]").forEach((input) => {
      if (input.value.trim()) body[input.getAttribute("data-param")] = input.value.trim();
    });
    responseEl.innerHTML = `<p class="muted">Calling…</p>`;
    try {
      const res = await fetch(`${API_BASE}/Calculate/${method}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const text = await res.text();
      responseEl.innerHTML = `<pre><code>${escapeHtml(text)}</code></pre>`;
    } catch (err) {
      responseEl.innerHTML = `<pre><code>Request failed: ${escapeHtml(String(err))}</code></pre>`;
    }
  });

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }
})();
