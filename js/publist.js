// Shared client-side renderer for the publications database.
// Every page loads data/publications.json and renders through these helpers,
// so adding a publication means editing one JSON file only.

const PUB_AREAS = {
  "sustainability": "Sustainability, Environment & Resilience",
  "ai-ml": "Artificial Intelligence & Machine Learning",
  "time-series": "Time Series, Forecasting & Signal Detection",
  "geospatial": "GIS, Remote Sensing & Geospatial Analytics",
  "tectonics": "Earthquakes, Tectonics & Geodesy",
  "volcano": "Volcano Monitoring & Hazards",
  "water": "Floods, Groundwater & Water Resources",
  "climate": "Climate & Solar Signals",
  "petrology": "Petrology, Geochemistry & Thermochronology",
  "biomedical": "Biomedical Signal Analysis",
  "business": "Business & Financial Analytics",
  "education": "Geoscience & AI Education"
};

const PUB_SECTIONS = {
  "journal": "Journal Article",
  "proceedings": "Conference Proceedings",
  "abstract": "Conference Abstract",
  "book": "Book / Chapter",
  "thesis": "Thesis",
  "hs": "High School Research"
};

function loadPubs() {
  return fetch("data/publications.json").then(r => r.json());
}

function pubItemHtml(p) {
  let badges = "";
  // "both" = a multilevel-team paper with a high-school AND a university student
  // co-author, so it earns both badges and belongs on both research pages.
  if (p.students === "hs" || p.students === "both") {
    badges += ' <span class="pub-badge pub-badge-hs">High School</span>';
  }
  if (p.students === "university" || p.students === "both") {
    badges += ' <span class="pub-badge pub-badge-uni">Student co-authored</span>';
  }
  let links = "";
  const order = ["doi", "paper", "abstract", "poster", "presentation"];
  const keys = Object.keys(p.links).sort(
    (a, b) => order.indexOf(a) - order.indexOf(b));
  for (const k of keys) {
    const ext = p.links[k].startsWith("http") ? ' target="_blank" rel="noopener"' : ' target="_blank"';
    // Link keys name the FILE a visitor gets (paper, poster, presentation).
    // For a book or chapter entry the "paper" PDF is the chapter itself.
    const label = (k === "paper" && p.section === "book") ? "chapter" : k;
    links += `<a href="${p.links[k]}"${ext}>${label}</a>`;
  }
  if (links) links = `<div class="pub-links">${links}</div>`;
  return `<div class="pub-item">${p.citation_html}${badges}${links}</div>`;
}

// Render a list grouped by year (descending) into the element with id elId.
function renderPubList(elId, pubs, opts) {
  opts = opts || {};
  const el = document.getElementById(elId);
  if (!el) return;
  if (!pubs.length) {
    el.innerHTML = '<p class="text-muted">No publications match the current filters.</p>';
    return;
  }
  // Newest year first; within a year, records that carry an exact "date"
  // (YYYY-MM-DD) come first, latest first.
  pubs = [...pubs].sort((a, b) => (b.year || 0) - (a.year || 0) ||
    (b.date || "").localeCompare(a.date || ""));
  let html = "", lastYear = null;
  for (const p of pubs) {
    if (!opts.noYearHeadings && p.year !== lastYear) {
      html += `<h3 class="pub-year-heading">${p.year || "Undated"}</h3>`;
      lastYear = p.year;
    }
    html += pubItemHtml(p);
  }
  el.innerHTML = html;
}

// Hover preview: pointing at any "poster" link shows that poster over the
// whole screen; moving the mouse off the link closes it. A click still opens
// the PDF. Images come from data/poster_wall.json (the Poster Wall's files).
// Devices without a mouse (phones, tablets) keep the plain link.
(function () {
  if (!window.matchMedia || !window.matchMedia("(hover: hover)").matches) return;
  let images = {}, box = null;
  fetch("data/poster_wall.json").then(r => r.json()).then(d => { images = d; });

  function hide() {
    if (box) box.style.display = "none";
  }
  function show(src) {
    if (!box) {
      box = document.createElement("div");
      // pointer-events:none keeps the mouse on the link underneath, so the
      // preview does not flicker and leaving the link is enough to close it.
      box.style.cssText = "position:fixed;inset:0;z-index:5000;pointer-events:none;" +
        "background:rgba(10,20,40,0.92);align-items:center;justify-content:center";
      box.innerHTML = '<img alt="Poster preview" style="max-width:96vw;max-height:96vh">';
      document.body.appendChild(box);
    }
    box.firstChild.src = src;
    box.style.display = "flex";
  }
  function posterImage(el) {
    const a = el.closest && el.closest("a[href]");
    // Match on the path, because Quarto rewrites some hrefs to full addresses.
    const path = a ? decodeURIComponent(a.pathname || "") : "";
    const key = a && Object.keys(images).find(k => path.endsWith("/" + decodeURIComponent(k)));
    const item = key && images[key];
    return item && a.textContent.trim().toLowerCase().startsWith("poster") &&
      !a.textContent.includes("JPG") ? { a: a, src: item.full } : null;
  }
  document.addEventListener("mouseover", e => {
    const hit = posterImage(e.target);
    if (hit) show(hit.src);
  });
  document.addEventListener("mouseout", e => {
    const hit = posterImage(e.target);
    if (hit && !hit.a.contains(e.relatedTarget)) hide();
  });
  // Safety exits: Escape, scrolling, or clicking the link.
  document.addEventListener("keydown", e => { if (e.key === "Escape") hide(); });
  document.addEventListener("click", hide);
  window.addEventListener("scroll", hide, { passive: true });
  window.addEventListener("blur", hide);
})();
