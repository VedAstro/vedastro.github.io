(function () {
  const script = document.currentScript;
  const root = script.getAttribute("data-root") || "./";
  const input = document.getElementById("global-search");
  const results = document.getElementById("global-search-results");
  if (!input || !results) return;

  let index = null;
  async function loadIndex() {
    if (index) return index;
    const res = await fetch(`${root}search-index.json`);
    index = await res.json();
    return index;
  }

  function render(matches) {
    if (matches.length === 0) {
      results.innerHTML = `<div class="sr-desc" style="padding:0.6rem 0.75rem;">No matches</div>`;
      results.classList.add("show");
      return;
    }
    results.innerHTML = matches
      .slice(0, 25)
      .map(
        (m) =>
          `<a href="${root}${m.url}"><strong>${m.name}</strong> <span class="sr-desc">${m.category}</span><div class="sr-desc">${(m.description || "").slice(0, 90)}</div></a>`
      )
      .join("");
    results.classList.add("show");
  }

  input.addEventListener("input", async () => {
    const q = input.value.trim().toLowerCase();
    if (!q) {
      results.classList.remove("show");
      return;
    }
    const data = await loadIndex();
    const matches = data.filter(
      (m) => m.name.toLowerCase().includes(q) || m.description.toLowerCase().includes(q) || m.category.toLowerCase().includes(q)
    );
    render(matches);
  });

  document.addEventListener("click", (e) => {
    if (!results.contains(e.target) && e.target !== input) {
      results.classList.remove("show");
    }
  });
})();
