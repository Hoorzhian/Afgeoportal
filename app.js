// ===== language state + dictionaries =====
let lang = "en";

const i18n = {
  en: {
    brand: "AF GeoPortal",
    search: "Search datasets…",
    show: "show",
    download: "download",
    here: "Available here",
    basemaps: { imagery: "Imagery", topo: "Topo", streets: "Streets" }
  },
  fa: {
    brand: "جیوپورتال افغانستان",
    search: "جستجوی داده‌ها…",
    show: "نمایش",
    download: "دانلود",
    here: "داده‌های موجود در این نقطه",
    basemaps: { imagery: "تصاویر ماهواره‌ای", topo: "توپوگرافی", streets: "نقشه سرک‌ها" }
  }
};

// pick the right language from a {en, fa} field (falls back to English)
function L(field) {
  if (field && typeof field === "object") return field[lang] || field.en;
  return field;
}

// ===== basemap style definitions =====
const basemaps = {
  topo:    { version: 8, sources: { base: { type: "raster", tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}"],  tileSize: 256 } }, layers: [{ id: "base", type: "raster", source: "base" }] },
  imagery: { version: 8, sources: { base: { type: "raster", tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],    tileSize: 256 } }, layers: [{ id: "base", type: "raster", source: "base" }] },
  streets: { version: 8, sources: { base: { type: "raster", tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}"], tileSize: 256 } }, layers: [{ id: "base", type: "raster", source: "base" }] }
};

// ===== create the map =====
const map = new maplibregl.Map({
  container: "map",
  style: basemaps["imagery"],
  center: [69.17, 34.52],
  zoom: 11
});

// ===== basemap switcher =====
const buttons = document.querySelectorAll(".basemaps button");
for (const btn of buttons) {
  btn.addEventListener("click", () => {
    map.setStyle(basemaps[btn.dataset.base]);
    for (const b of buttons) b.classList.remove("active");
    btn.classList.add("active");
  });
}

// ===== the catalog: bilingual (en / fa) title, description, category =====
const catalog = [
  { file: "brt.geojson",
    title:       { en: "Kabul BRT Routes",      fa: "خطوط بی‌آرتی کابل" },
    description: { en: "9 bus rapid transit corridors", fa: "۹ کریدور حمل‌ونقل سریع" },
    category:    { en: "Transport",             fa: "ترانسپورت" },
    geometry: "line", color: "#f2a93b", width: 3, popField: "Route_Name", download: null },

  { file: "streets.geojson",
    title:       { en: "Kabul Street Network",  fa: "شبکه سرک‌های کابل" },
    description: { en: "City road centerlines", fa: "سرک‌های اصلی شهر" },
    category:    { en: "Transport",             fa: "ترانسپورت" },
    geometry: "line", color: "#5fec34", width: 1, popField: null, download: null },

  { file: "provinces.geojson",
    title:       { en: "Afghanistan Provinces", fa: "ولایات افغانستان" },
    description: { en: "34 provincial boundaries (geoBoundaries ADM1)", fa: "۳۴ مرز ولایتی" },
    category:    { en: "Boundaries",            fa: "حدود اداری" },
    geometry: "fill", color: "#8e5cf2", width: 1, popField: "shapeName",
    download: "https://data.humdata.org/dataset/geoboundaries-admin-boundaries-for-afghanistan" },

  
];

// ===== add to catalog (object in, entry out) =====
function addToCatalog(entry) {
  if (!entry.file || !entry.title) { console.error("addToCatalog: file and title are required"); return; }
  catalog.push(entry);
  return entry;
}

// ===== draw one dataset (lines / polygons / points) =====
function addDataset(d) {
  const sourceID = d.file;
  const layerID  = d.file + "-layer";

  function draw() {
    if (!map.getSource(sourceID)) {
      map.addSource(sourceID, { type: "geojson", data: d.file });

      if (d.geometry === "fill") {
        map.addLayer({ id: layerID, type: "fill", source: sourceID,
          paint: { "fill-color": d.color, "fill-opacity": 0.4 } });
      } else if (d.geometry === "circle") {
        map.addLayer({ id: layerID, type: "circle", source: sourceID,
          paint: { "circle-radius": 5, "circle-color": d.color,
                   "circle-stroke-width": 1, "circle-stroke-color": "#ffffff" } });
      } else {
        map.addLayer({ id: layerID, type: "line", source: sourceID,
          paint: { "line-width": d.width, "line-color": d.color } });
      }
    }
  }

  if (map.isStyleLoaded()) draw();
  map.on("styledata", draw);

  // click → popup card (per-feature), in the current language
  map.on("click", layerID, (e) => {
    const props = e.features[0].properties;
    let html = "<b>" + L(d.title) + "</b>";
    if (d.popField && props[d.popField]) html += "<br>" + props[d.popField];
    if (d.download) html += "<br><a href='" + d.download + "' target='_blank'>⬇ " + i18n[lang].download + "</a>";
    new maplibregl.Popup().setLngLat(e.lngLat).setHTML(html).addTo(map);
  });
}

// ===== one-call loader: fetch, detect geometry, store, draw, refresh =====
async function loadLayer(file) {
  const response = await fetch(file);
  const data = await response.json();

  const geomType = data.features[0].geometry.type;
  let geometry;
  if (geomType.includes("Polygon"))    geometry = "fill";
  else if (geomType.includes("Point")) geometry = "circle";
  else                                 geometry = "line";

  const name = file.replace(".geojson", "");
  const d = addToCatalog({
    file,
    title:       { en: name, fa: name },
    description: { en: "",   fa: "" },
    category:    { en: "Other", fa: "سایر" },
    geometry,
    color: "#" + Math.floor(Math.random() * 16777215).toString(16).padStart(6, "0"),
    width: 1, popField: null, download: null
  });

  addDataset(d);
  buildCatalog();
}

// ===== build the catalogue, grouped by category, in the current language =====
function buildCatalog(filter = "") {
  const container = document.getElementById("catalog");
  container.innerHTML = "";
  const term = filter.trim().toLowerCase();

  const groups = {};
  for (const d of catalog) {
    const haystack = (L(d.title) + " " + (L(d.description) || "")).toLowerCase();
    if (term && !haystack.includes(term)) continue;
    const key = d.category.en;                 // stable grouping key
    if (!groups[key]) groups[key] = { label: L(d.category), items: [] };
    groups[key].items.push(d);
  }

  for (const key of Object.keys(groups)) {
    const section = document.createElement("div");
    section.className = "cat";

    const header = document.createElement("div");
    header.className = "cat-header";
    header.textContent = groups[key].label;
    header.addEventListener("click", () => section.classList.toggle("collapsed"));
    section.appendChild(header);

    const list = document.createElement("div");
    list.className = "cat-list";
    for (const d of groups[key].items) list.appendChild(buildCard(d));
    section.appendChild(list);

    container.appendChild(section);
  }
}

// ===== build one dataset card =====
function buildCard(d) {
  const layerID = d.file + "-layer";
  const card = document.createElement("div");
  card.className = "card";

  const visible = map.getLayer(layerID)
    ? map.getLayoutProperty(layerID, "visibility") !== "none"
    : true;
  if (!visible) card.classList.add("off");

  const desc = L(d.description);
  card.innerHTML =
    '<div class="card-top">' +
      '<span class="swatch" style="background:' + d.color + '"></span>' +
      '<span class="card-title">' + L(d.title) + '</span>' +
      '<span class="badge">' + d.geometry + '</span>' +
    '</div>' +
    (desc ? '<div class="card-desc">' + desc + '</div>' : '') +
    '<div class="card-actions">' +
      '<label class="toggle"><input type="checkbox" ' + (visible ? "checked" : "") + '> ' + i18n[lang].show + '</label>' +
      (d.download ? '<a class="dl" href="' + d.download + '" target="_blank">⬇ ' + i18n[lang].download + '</a>' : '') +
    '</div>';

  const checkbox = card.querySelector('input[type="checkbox"]');
  checkbox.addEventListener("change", () => {
    if (!map.getLayer(layerID)) return;
    map.setLayoutProperty(layerID, "visibility", checkbox.checked ? "visible" : "none");
    card.classList.toggle("off", !checkbox.checked);
  });

  return card;
}

// ===== switch language: flip direction, re-label the UI, re-render =====
const langButtons = document.querySelectorAll(".langs button");
for (const lb of langButtons) {
  lb.addEventListener("click", () => setLanguage(lb.dataset.lang));
}

function setLanguage(next) {
  lang = next;
  document.documentElement.lang = lang;
  document.documentElement.dir = (lang === "fa") ? "rtl" : "ltr";   // RTL for Dari

  document.querySelector(".brand").textContent = i18n[lang].brand;
  document.getElementById("search").placeholder = i18n[lang].search;
  for (const btn of buttons) btn.textContent = i18n[lang].basemaps[btn.dataset.base];
  for (const lb of langButtons) lb.classList.toggle("active", lb.dataset.lang === lang);

  buildCatalog(document.getElementById("search").value);
}

// ===== search box filters the catalogue =====
document.getElementById("search").addEventListener("input", (e) => {
  buildCatalog(e.target.value);
});

// ===== initial load =====
for (const d of catalog) addDataset(d);
buildCatalog();

// ===== map controls =====
map.addControl(new maplibregl.NavigationControl(), "top-right");
map.addControl(new maplibregl.ScaleControl());

// ===== click anywhere → list which datasets are present =====
map.on("click", (e) => {
  const box = [
    [e.point.x - 5, e.point.y - 5],
    [e.point.x + 5, e.point.y + 5]
  ];
  const hits = map.queryRenderedFeatures(box);

  const sources = [];
  for (const f of hits) sources.push(f.source);

  const unique = [];
  for (const s of sources) if (!unique.includes(s)) unique.push(s);

  const titles = [];
  for (const each of unique) {
    for (const d of catalog) {
      if (each === d.file) titles.push(L(d.title));
    }
  }

  if (titles.length === 0) return;
  const html = "<b>" + i18n[lang].here + ":</b><br>" + titles.join("<br>");
  new maplibregl.Popup().setLngLat(e.lngLat).setHTML(html).addTo(map);
});
