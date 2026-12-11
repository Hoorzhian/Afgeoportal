

// Build a raster basemap style object from a tile URL.
function rasterStyle(tiles, attribution) {
  const style = {
    version: 8,
    sources: {
      r: { type: "raster", tiles: [tiles], tileSize: 256, attribution: attribution }
    },
    layers: [
      { id: "r", type: "raster", source: "r" }
    ]
  };
  return style;
}

const BASEMAPS = {
  dark: {
    label: { en: "Dark", fa: "تیره" },
    sw: "#0d1726",
    style: "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json"
  },
  light: {
    label: { en: "Light", fa: "روشن" },
    sw: "#e8eef6",
    style: "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json"
  },
  voyager: {
    label: { en: "Streets", fa: "خیابان" },
    sw: "#b9c6cf",
    style: "https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json"
  },
  sat: {
    label: { en: "Satellite", fa: "ماهواره" },
    sw: "#3a4a2a",
    style: rasterStyle(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      "Tiles © Esri"
    )
  }
};

const state = {
  lang: "en",
  basemap: "dark",
  tool: null,          // null | "line" | "area" | "aoi"
  aoiGeoJSON: null
};

/* ---------- 2. Catalog ---------- */
// geometry: "line" | "fill" | "circle"  (auto-detected if left out)

const catalog = [];

function addToCatalog(entry) {
  catalog.push(entry);
  return entry;
}

addToCatalog({
  file: "brt.geojson",
  title: { en: "BRT Line", fa: "خط بی‌آر‌تی" },
  description: { en: "Bus Rapid Transit corridor in Kabul.", fa: "کریدور حمل‌ونقل سریع اتوبوس در کابل." },
  category: { en: "Transport", fa: "حمل‌ونقل" },
  geometry: "line", color: "#e07b2a", width: 3, popField: "name",
  source: { en: "Afghanistan GeoUrban Lab", fa: "آزمایشگاه جیو-اربن افغانستان" },
  license: "CC-BY 4.0", formats: ["GeoJSON"], download: ""
});

addToCatalog({
  file: "streets.geojson",
  title: { en: "Street Network", fa: "شبکهٔ خیابان‌ها" },
  description: { en: "Road and street centerlines.", fa: "محور خیابان‌ها و جاده‌ها." },
  category: { en: "Transport", fa: "حمل‌ونقل" },
  geometry: "line", color: "#4aa3ff", width: 1.2, popField: "name",
  source: { en: "OpenStreetMap", fa: "اوپن‌استریت‌مپ" },
  license: "ODbL", formats: ["GeoJSON"], download: "https://www.openstreetmap.org"
});

addToCatalog({
  file: "geojson/kabulBoundary.geojson",
  title: { en: "Kabul Boundary", fa: "مرز کابل" },
  description: { en: "Administrative boundary of Kabul.", fa: "مرز اداری شهر کابل." },
  category: { en: "Boundaries", fa: "مرزها" },
  geometry: "fill", color: "#2f9e76", width: 2, popField: "name",
  source: { en: "Afghanistan GeoUrban Lab", fa: "آزمایشگاه جیو-اربن افغانستان" },
  license: "CC-BY 4.0", formats: ["GeoJSON"], download: ""
});

addToCatalog({
  file: "geojson/kabulGozars.geojson",
  title: { en: "Gozars (Neighborhood Units)", fa: "گذرها" },
  description: { en: "Gozar-level neighborhood units of Kabul.", fa: "واحدهای محله‌ای (گذر) کابل." },
  category: { en: "Administrative", fa: "اداری" },
  geometry: "fill", color: "#9b6bd6", width: 1, popField: "name",
  source: { en: "Afghanistan GeoUrban Lab", fa: "آزمایشگاه جیو-اربن افغانستان" },
  license: "CC-BY 4.0", formats: ["GeoJSON"], download: ""
});

/* ---------- 3. Map init ---------- */

const map = new maplibregl.Map({
  container: "map",
  style: BASEMAPS[state.basemap].style,
  center: [69.17, 34.52],
  zoom: 10,
  hash: true,
  attributionControl: { compact: true }
});

map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");
map.addControl(new maplibregl.GeolocateControl({ trackUserLocation: true }), "top-right");
map.addControl(new maplibregl.FullscreenControl(), "top-right");
map.addControl(new maplibregl.ScaleControl({ unit: "metric" }), "bottom-left");

/* ---------- 4. i18n ---------- */

// Return the text for the current language, falling back to English.
function L(field) {
  if (!field) {
    return "";
  }
  if (field[state.lang]) {
    return field[state.lang];
  }
  if (field.en) {
    return field.en;
  }
  return "";
}

function applyI18n() {
  const isFa = (state.lang === "fa");

  if (isFa) {
    document.documentElement.lang = "fa";
    document.documentElement.dir = "rtl";
  } else {
    document.documentElement.lang = "en";
    document.documentElement.dir = "ltr";
  }

  // Text content
  const textNodes = document.querySelectorAll("[data-en]");
  textNodes.forEach(function (el) {
    if (isFa) {
      el.textContent = el.dataset.fa;
    } else {
      el.textContent = el.dataset.en;
    }
  });

  // Placeholders
  const phNodes = document.querySelectorAll("[data-en-ph]");
  phNodes.forEach(function (el) {
    if (isFa) {
      el.placeholder = el.dataset.faPh;
    } else {
      el.placeholder = el.dataset.enPh;
    }
  });

  // Tooltips (title attribute)
  const titleNodes = document.querySelectorAll("[data-en-t]");
  titleNodes.forEach(function (el) {
    if (isFa) {
      el.title = el.dataset.faT;
    } else {
      el.title = el.dataset.enT;
    }
  });

  buildCatalog(document.getElementById("search").value);
  buildActiveLayers();
}

function setLanguage(next) {
  state.lang = next;
  const buttons = document.querySelectorAll(".lang-switch button");
  buttons.forEach(function (b) {
    if (b.dataset.lang === next) {
      b.classList.add("active");
    } else {
      b.classList.remove("active");
    }
  });
  applyI18n();
}

/* ---------- 5. Active-layer registry ---------- */
// Each active layer is one record stored in this Map:
// { entry, data, geom, opacity, visible, srcId, layerId, bound }

const active = new Map();
let layerSeq = 0;

// Add a dataset to the map (or just zoom to it if already added).
async function addLayerFromCatalog(entry) {
  // Is it already on the map?
  let existing = null;
  active.forEach(function (rec) {
    if (rec.entry === entry) {
      existing = rec;
    }
  });
  if (existing) {
    zoomTo(existing);
    return existing;
  }

  // Fetch the GeoJSON file.
  const response = await fetch(entry.file);
  if (!response.ok) {
    throw new Error(entry.file + " " + response.status);
  }
  const data = await response.json();

  // Decide the geometry type.
  let geom = entry.geometry;
  if (!geom) {
    geom = detectGeom(data);
  }

  // Build the record.
  const id = "lyr_" + layerSeq;
  layerSeq = layerSeq + 1;

  let startOpacity = 0.9;
  if (geom === "fill") {
    startOpacity = 0.35;
  }

  const rec = {
    entry: entry,
    data: data,
    geom: geom,
    opacity: startOpacity,
    visible: true,
    srcId: "src_" + id,
    layerId: id,
    bound: false
  };

  active.set(id, rec);
  drawRec(rec);
  zoomTo(rec);
  buildActiveLayers();
  buildCatalog(document.getElementById("search").value);
  return rec;
}

// Look at the first feature to guess the geometry type.
function detectGeom(fc) {
  let features = [];
  if (fc.features) {
    features = fc.features;
  }
  const first = features[0];

  let type = "";
  if (first && first.geometry && first.geometry.type) {
    type = first.geometry.type;
  }

  if (type.indexOf("Polygon") !== -1) {
    return "fill";
  }
  if (type.indexOf("Line") !== -1) {
    return "line";
  }
  return "circle";
}

// Draw one record's source + layer. Safe to call again after a basemap switch.
function drawRec(rec) {
  // Add the source if it is missing.
  if (!map.getSource(rec.srcId)) {
    map.addSource(rec.srcId, { type: "geojson", data: rec.data });
  }

  // Add the layer if it is missing.
  if (!map.getLayer(rec.layerId)) {
    let color = rec.entry.color;
    if (!color) {
      color = "#2f9e76";
    }

    let layer;
    if (rec.geom === "fill") {
      layer = {
        id: rec.layerId,
        type: "fill",
        source: rec.srcId,
        paint: {
          "fill-color": color,
          "fill-opacity": rec.opacity,
          "fill-outline-color": color
        }
      };
    } else if (rec.geom === "line") {
      let width = rec.entry.width;
      if (!width) {
        width = 2;
      }
      layer = {
        id: rec.layerId,
        type: "line",
        source: rec.srcId,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": color,
          "line-width": width,
          "line-opacity": rec.opacity
        }
      };
    } else {
      layer = {
        id: rec.layerId,
        type: "circle",
        source: rec.srcId,
        paint: {
          "circle-color": color,
          "circle-radius": 5,
          "circle-opacity": rec.opacity,
          "circle-stroke-width": 1,
          "circle-stroke-color": "#0d1726"
        }
      };
    }
    map.addLayer(layer);
  }

  // Bind the popup once (so it is not re-bound on every basemap redraw).
  if (!rec.bound) {
    bindLayerPopup(rec);
    rec.bound = true;
  }

  setRecVisible(rec, rec.visible);
}

// Remove one record from the map and the registry.
function removeRec(id) {
  const rec = active.get(id);
  if (!rec) {
    return;
  }
  if (map.getLayer(rec.layerId)) {
    map.removeLayer(rec.layerId);
  }
  if (map.getSource(rec.srcId)) {
    map.removeSource(rec.srcId);
  }
  active.delete(id);
  buildActiveLayers();
  buildCatalog(document.getElementById("search").value);
}

// When the basemap style is replaced, every layer is wiped. Re-add them all.
map.on("styledata", function () {
  if (!map.isStyleLoaded()) {
    return;
  }
  active.forEach(function (rec) {
    drawRec(rec);
  });
  if (sketch.coords.length > 0 || state.aoiGeoJSON) {
    refreshSketchLayers();
  }
});

function setRecVisible(rec, vis) {
  rec.visible = vis;
  if (!map.getLayer(rec.layerId)) {
    return;
  }
  if (vis) {
    map.setLayoutProperty(rec.layerId, "visibility", "visible");
  } else {
    map.setLayoutProperty(rec.layerId, "visibility", "none");
  }
}

function setRecOpacity(rec, op) {
  rec.opacity = op;
  if (!map.getLayer(rec.layerId)) {
    return;
  }
  let prop;
  if (rec.geom === "fill") {
    prop = "fill-opacity";
  } else if (rec.geom === "line") {
    prop = "line-opacity";
  } else {
    prop = "circle-opacity";
  }
  map.setPaintProperty(rec.layerId, prop, op);
}

function zoomTo(rec) {
  try {
    const bb = turf.bbox(rec.data);
    map.fitBounds(
      [[bb[0], bb[1]], [bb[2], bb[3]]],
      { padding: 60, maxZoom: 15, duration: 700 }
    );
  } catch (e) {
    // ignore bbox errors on odd geometries
  }
}

// Clicking a feature shows a small popup with its name.
function bindLayerPopup(rec) {
  map.on("click", rec.layerId, function (e) {
    if (state.tool) {
      return;                 // tools take priority
    }
    const f = e.features[0];
    if (!f) {
      return;
    }
    let props = f.properties;
    if (!props) {
      props = {};
    }
    let title = props[rec.entry.popField];
    if (!title) {
      title = L(rec.entry.title);
    }
    const popup = new maplibregl.Popup();
    popup.setLngLat(e.lngLat);
    popup.setHTML("<b>" + esc(title) + "</b>");
    popup.addTo(map);
  });

  map.on("mouseenter", rec.layerId, function () {
    if (!state.tool) {
      map.getCanvas().style.cursor = "pointer";
    }
  });
  map.on("mouseleave", rec.layerId, function () {
    if (!state.tool) {
      map.getCanvas().style.cursor = "";
    }
  });
}

/* ---------- 6. Catalog UI + detail hub ---------- */

// Return the record if this entry is currently on the map, else null.
function isActive(entry) {
  let found = null;
  active.forEach(function (rec) {
    if (rec.entry === entry) {
      found = rec;
    }
  });
  return found;
}

function buildCatalog(filter) {
  if (filter === undefined) {
    filter = "";
  }
  const box = document.getElementById("catalog");
  box.innerHTML = "";

  const q = filter.trim().toLowerCase();

  // Group the matching datasets by category.
  const groups = {};
  catalog.forEach(function (d) {
    const hay = (L(d.title) + " " + L(d.description) + " " + L(d.category)).toLowerCase();
    if (q !== "" && hay.indexOf(q) === -1) {
      return;
    }
    const g = L(d.category);
    if (!groups[g]) {
      groups[g] = [];
    }
    groups[g].push(d);
  });

  const keys = Object.keys(groups);
  if (keys.length === 0) {
    box.innerHTML = '<div class="empty">—</div>';
    return;
  }

  keys.forEach(function (g) {
    const groupDiv = document.createElement("div");
    groupDiv.className = "cat-group";
    groupDiv.innerHTML = "<h4>" + esc(g) + "</h4>";
    groups[g].forEach(function (d) {
      groupDiv.appendChild(buildCard(d));
    });
    box.appendChild(groupDiv);
  });
}

function buildCard(d) {
  const rec = isActive(d);

  const el = document.createElement("div");
  el.className = "card";
  el.innerHTML =
    '<div class="ct"><span class="dot" style="background:' + d.color + '"></span>' +
    '<div><div class="ctitle">' + esc(L(d.title)) + '</div>' +
    '<div class="cdesc">' + esc(L(d.description)) + '</div></div></div>';

  const btns = document.createElement("div");
  btns.className = "cbtns";

  // Add / Remove button
  const addBtn = document.createElement("button");
  if (rec) {
    addBtn.className = "mini-btn on";
    if (state.lang === "fa") {
      addBtn.textContent = "حذف";
    } else {
      addBtn.textContent = "Remove";
    }
  } else {
    addBtn.className = "mini-btn";
    if (state.lang === "fa") {
      addBtn.textContent = "افزودن";
    } else {
      addBtn.textContent = "Add";
    }
  }
  addBtn.onclick = function () {
    if (rec) {
      removeRecByEntry(d);
    } else {
      addLayerFromCatalog(d).catch(function (err) {
        alert(err.message);
      });
    }
  };
  btns.appendChild(addBtn);

  // Details button
  const detBtn = document.createElement("button");
  detBtn.className = "mini-btn ghost";
  if (state.lang === "fa") {
    detBtn.textContent = "جزئیات";
  } else {
    detBtn.textContent = "Details";
  }
  detBtn.onclick = function () {
    openDetail(d);
  };
  btns.appendChild(detBtn);

  el.appendChild(btns);
  return el;
}

function removeRecByEntry(entry) {
  let targetId = null;
  active.forEach(function (rec, id) {
    if (rec.entry === entry) {
      targetId = id;
    }
  });
  if (targetId !== null) {
    removeRec(targetId);
  }
}

// Small helper: pick English or Dari text.
function tr(en, fa) {
  if (state.lang === "fa") {
    return fa;
  }
  return en;
}

function openDetail(d) {
  document.getElementById("detailTitle").textContent = L(d.title);

  const body = document.getElementById("detailBody");
  const rec = isActive(d);

  // Format chips for the formats list.
  let formatsHtml = "";
  const formats = d.formats || [];
  formats.forEach(function (f) {
    formatsHtml = formatsHtml + '<span class="fmt">' + esc(f) + "</span>";
  });

  let licenseText = d.license;
  if (!licenseText) {
    licenseText = "—";
  }

  body.innerHTML =
    row(tr("Description", "توضیح"), esc(L(d.description))) +
    row(tr("Category", "دسته"), esc(L(d.category))) +
    row(tr("Source", "منبع"), esc(L(d.source))) +
    row(tr("License", "مجوز"), esc(licenseText)) +
    row(tr("Formats", "قالب‌ها"), formatsHtml);

  const act = document.createElement("div");
  act.className = "detail-actions";

  // Add / Remove
  const addBtn = document.createElement("button");
  if (rec) {
    addBtn.className = "mini-btn on";
    addBtn.textContent = tr("Remove from map", "حذف از نقشه");
  } else {
    addBtn.className = "mini-btn";
    addBtn.textContent = tr("Add to map", "افزودن به نقشه");
  }
  addBtn.onclick = function () {
    if (rec) {
      removeRecByEntry(d);
    } else {
      addLayerFromCatalog(d);
    }
    openDetail(d);
  };
  act.appendChild(addBtn);

  // Zoom to extent (only if the layer is on the map)
  if (rec) {
    const zoomBtn = document.createElement("button");
    zoomBtn.className = "mini-btn ghost";
    zoomBtn.textContent = tr("Zoom to extent", "بزرگ‌نمایی به محدوده");
    zoomBtn.onclick = function () {
      zoomTo(rec);
    };
    act.appendChild(zoomBtn);
  }

  // Download source (only if an external link is set)
  if (d.download) {
    const dl = document.createElement("a");
    dl.className = "mini-btn btn-download";
    dl.textContent = tr("Download source ↗", "دانلود از منبع ↗");
    dl.href = d.download;
    dl.target = "_blank";
    dl.rel = "noopener";
    act.appendChild(dl);
  }

  body.appendChild(act);
  document.getElementById("detailPanel").classList.remove("hidden");
}

function row(label, val) {
  return '<div class="drow"><div class="dlabel">' + esc(label) + '</div><div class="dval">' + val + "</div></div>";
}

document.getElementById("detailClose").onclick = function () {
  document.getElementById("detailPanel").classList.add("hidden");
};

/* ---------- 7. Active-layers panel ---------- */

function buildActiveLayers() {
  const box = document.getElementById("activeLayers");
  box.innerHTML = "";

  if (active.size === 0) {
    if (state.lang === "fa") {
      box.innerHTML = '<div class="empty">هنوز لایه‌ای افزوده نشده.</div>';
    } else {
      box.innerHTML = '<div class="empty">No layers added yet.</div>';
    }
    return;
  }

  // Top of the list = top of the map, so reverse the draw order.
  const ids = Array.from(active.keys()).reverse();

  ids.forEach(function (id, i) {
    const rec = active.get(id);

    const row = document.createElement("div");
    row.className = "layer-row";

    // Top line: color dot + name + controls
    const top = document.createElement("div");
    top.className = "lr-top";
    top.innerHTML =
      '<span class="dot" style="background:' + rec.entry.color + '"></span>' +
      '<span class="lname">' + esc(L(rec.entry.title)) + "</span>";

    const ctrls = document.createElement("div");
    ctrls.className = "lr-ctrls";

    const up = document.createElement("button");
    up.className = "ord-btn";
    up.textContent = "↑";
    up.onclick = function () {
      reorder(id, 1);
    };

    const down = document.createElement("button");
    down.className = "ord-btn";
    down.textContent = "↓";
    down.onclick = function () {
      reorder(id, -1);
    };

    if (i === 0) {
      up.disabled = true;
    }
    if (i === ids.length - 1) {
      down.disabled = true;
    }

    const chk = document.createElement("input");
    chk.type = "checkbox";
    chk.className = "chk";
    chk.checked = rec.visible;
    chk.onchange = function () {
      setRecVisible(rec, chk.checked);
    };

    const rm = document.createElement("button");
    rm.className = "ord-btn";
    rm.textContent = "×";
    rm.onclick = function () {
      removeRec(id);
    };

    ctrls.appendChild(up);
    ctrls.appendChild(down);
    ctrls.appendChild(chk);
    ctrls.appendChild(rm);
    top.appendChild(ctrls);
    row.appendChild(top);

    // Opacity slider
    const opa = document.createElement("div");
    opa.className = "opa";

    const slider = document.createElement("input");
    slider.type = "range";
    slider.min = 0;
    slider.max = 1;
    slider.step = 0.05;
    slider.value = rec.opacity;

    const val = document.createElement("span");
    val.textContent = Math.round(rec.opacity * 100) + "%";

    slider.oninput = function () {
      const op = Number(slider.value);
      setRecOpacity(rec, op);
      val.textContent = Math.round(op * 100) + "%";
    };

    opa.appendChild(slider);
    opa.appendChild(val);
    row.appendChild(opa);

    box.appendChild(row);
  });
}

// Move a layer up (dir = 1, toward the front) or down (dir = -1) in draw order.
function reorder(id, dir) {
  const order = Array.from(active.keys());   // draw order: last = front
  const idx = order.indexOf(id);
  const swap = idx + dir;

  if (swap < 0 || swap >= order.length) {
    return;
  }

  // Swap the two ids in the order array.
  const tmp = order[idx];
  order[idx] = order[swap];
  order[swap] = tmp;

  // Rebuild the registry Map in the new order.
  const rebuilt = new Map();
  order.forEach(function (k) {
    rebuilt.set(k, active.get(k));
  });
  active.clear();
  order.forEach(function (k) {
    active.set(k, rebuilt.get(k));
  });

  // Apply on the map: move each layer to the front, in order.
  order.forEach(function (k) {
    const rec = active.get(k);
    if (map.getLayer(rec.layerId)) {
      map.moveLayer(rec.layerId);
    }
  });

  buildActiveLayers();
}

/* ---------- 8. Identify ---------- */

map.on("click", function (e) {
  if (state.tool) {
    return;                 // tools own the clicks
  }

  // Collect the ids of visible active layers.
  const layerIds = [];
  active.forEach(function (rec) {
    if (rec.visible && map.getLayer(rec.layerId)) {
      layerIds.push(rec.layerId);
    }
  });
  if (layerIds.length === 0) {
    return;
  }

  // Ask the map which features are under the click point.
  const feats = map.queryRenderedFeatures(e.point, { layers: layerIds });
  if (feats.length === 0) {
    document.getElementById("infoPanel").classList.add("hidden");
    return;
  }

  showInfo(feats.slice(0, 5));
});

function showInfo(feats) {
  const body = document.getElementById("infoBody");
  body.innerHTML = "";

  feats.forEach(function (f, i) {
    if (feats.length > 1) {
      const sep = document.createElement("div");
      sep.className = "info-feat-sep";
      if (state.lang === "fa") {
        sep.textContent = "عارضهٔ " + (i + 1);
      } else {
        sep.textContent = "Feature " + (i + 1);
      }
      body.appendChild(sep);
    }

    let props = f.properties;
    if (!props) {
      props = {};
    }
    const keys = Object.keys(props);

    if (keys.length === 0) {
      const d = document.createElement("div");
      d.className = "kv";
      if (state.lang === "fa") {
        d.innerHTML = '<span class="v">بدون صفت</span>';
      } else {
        d.innerHTML = '<span class="v">No attributes</span>';
      }
      body.appendChild(d);
    }

    keys.forEach(function (k) {
      const d = document.createElement("div");
      d.className = "kv";
      d.innerHTML =
        '<span class="k">' + esc(k) + '</span>' +
        '<span class="v">' + esc(String(props[k])) + "</span>";
      body.appendChild(d);
    });
  });

  document.getElementById("infoPanel").classList.remove("hidden");
}

document.getElementById("infoClose").onclick = function () {
  document.getElementById("infoPanel").classList.add("hidden");
};

/* ---------- 9. Map tools ---------- */
// One shared "sketch" source drives both measuring and AOI drawing.

const sketch = { coords: [], dragging: false };

function emptyFC() {
  return { type: "FeatureCollection", features: [] };
}

function ensureSketch() {
  if (!map.getSource("sketch-src")) {
    map.addSource("sketch-src", { type: "geojson", data: emptyFC() });
  }
  if (!map.getLayer("sketch-fill")) {
    map.addLayer({
      id: "sketch-fill", type: "fill", source: "sketch-src",
      filter: ["==", "$type", "Polygon"],
      paint: { "fill-color": "#e07b2a", "fill-opacity": 0.15 }
    });
  }
  if (!map.getLayer("sketch-line")) {
    map.addLayer({
      id: "sketch-line", type: "line", source: "sketch-src",
      paint: { "line-color": "#e07b2a", "line-width": 2, "line-dasharray": [2, 1] }
    });
  }
  if (!map.getLayer("sketch-pts")) {
    map.addLayer({
      id: "sketch-pts", type: "circle", source: "sketch-src",
      filter: ["==", "$type", "Point"],
      paint: { "circle-radius": 4, "circle-color": "#fff", "circle-stroke-color": "#e07b2a", "circle-stroke-width": 2 }
    });
  }
}

// Rebuild the sketch features from the current coordinates + AOI.
function refreshSketchLayers() {
  ensureSketch();

  const feats = [];
  const pts = sketch.coords;

  // One point feature per vertex.
  pts.forEach(function (c) {
    feats.push({ type: "Feature", geometry: { type: "Point", coordinates: c }, properties: {} });
  });

  // Measuring a line.
  if (state.tool === "line" && pts.length >= 2) {
    feats.push({ type: "Feature", geometry: { type: "LineString", coordinates: pts }, properties: {} });
  }

  // Measuring an area.
  if (state.tool === "area" && pts.length >= 2) {
    if (pts.length >= 3) {
      const ring = pts.concat([pts[0]]);   // close the ring
      feats.push({ type: "Feature", geometry: { type: "Polygon", coordinates: [ring] }, properties: {} });
    } else {
      feats.push({ type: "Feature", geometry: { type: "LineString", coordinates: pts }, properties: {} });
    }
  }

  // The drawn AOI rectangle.
  if (state.aoiGeoJSON) {
    feats.push(state.aoiGeoJSON);
  }

  map.getSource("sketch-src").setData({ type: "FeatureCollection", features: feats });
}

function startTool(tool) {
  // Clicking the active tool again turns it off.
  if (state.tool === tool) {
    stopTool();
    return;
  }

  stopTool();
  state.tool = tool;
  sketch.coords = [];
  if (tool !== "aoi") {
    state.aoiGeoJSON = null;
  }

  ensureSketch();
  refreshSketchLayers();

  // Highlight the active tool button.
  const toolButtons = document.querySelectorAll(".tool-btn");
  toolButtons.forEach(function (b) {
    if (b.dataset.tool === tool) {
      b.classList.add("active");
    } else {
      b.classList.remove("active");
    }
  });

  map.getCanvas().style.cursor = "crosshair";

  // Show the hint banner.
  const hint = document.getElementById("toolHint");
  hint.classList.remove("hidden");
  document.getElementById("toolResult").textContent = "";

  const exportBtn = document.getElementById("toolExport");
  if (tool === "aoi" && state.aoiGeoJSON) {
    exportBtn.classList.remove("hidden");
  } else {
    exportBtn.classList.add("hidden");
  }

  setHintText(tool);

  // Wire up the right interaction for this tool.
  if (tool === "aoi") {
    map.dragPan.disable();
    map.on("mousedown", aoiDown);
  } else {
    map.on("click", toolClick);
    map.on("dblclick", toolDblClick);
    map.doubleClickZoom.disable();
  }
}

function setHintText(tool) {
  const isFa = (state.lang === "fa");
  let text = "";
  if (tool === "line") {
    if (isFa) {
      text = "روی نقشه کلیک کنید تا مسیر اندازه‌گیری شود. دوبار کلیک = پایان.";
    } else {
      text = "Click to add points. Double-click to finish.";
    }
  } else if (tool === "area") {
    if (isFa) {
      text = "روی نقشه کلیک کنید تا چندضلعی ساخته شود. دوبار کلیک = پایان.";
    } else {
      text = "Click to add polygon points. Double-click to finish.";
    }
  } else if (tool === "aoi") {
    if (isFa) {
      text = "بکشید تا یک مستطیل محدوده ترسیم شود.";
    } else {
      text = "Drag to draw a rectangle AOI.";
    }
  }
  document.getElementById("toolHintText").textContent = text;
}

function stopTool() {
  state.tool = null;
  map.off("click", toolClick);
  map.off("dblclick", toolDblClick);
  map.off("mousedown", aoiDown);
  map.dragPan.enable();
  map.doubleClickZoom.enable();
  map.getCanvas().style.cursor = "";

  const toolButtons = document.querySelectorAll(".tool-btn");
  toolButtons.forEach(function (b) {
    b.classList.remove("active");
  });
}

function clearTool() {
  stopTool();
  sketch.coords = [];
  state.aoiGeoJSON = null;
  if (map.getSource("sketch-src")) {
    map.getSource("sketch-src").setData(emptyFC());
  }
  document.getElementById("toolHint").classList.add("hidden");
}

// --- measuring: each click adds a vertex ---
function toolClick(e) {
  sketch.coords.push([e.lngLat.lng, e.lngLat.lat]);
  refreshSketchLayers();
  updateMeasureResult();
}

function toolDblClick(e) {
  // A double-click also fires a click, so drop that extra point, then finish.
  if (sketch.coords.length > 0) {
    sketch.coords.pop();
  }
  refreshSketchLayers();
  updateMeasureResult();
  stopTool();
}

function updateMeasureResult() {
  const pts = sketch.coords;
  let text = "";

  if (state.tool === "line" && pts.length >= 2) {
    const km = turf.length(turf.lineString(pts), { units: "kilometers" });
    if (state.lang === "fa") {
      text = "طول: " + fmtLen(km);
    } else {
      text = "Length: " + fmtLen(km);
    }
  } else if (state.tool === "area" && pts.length >= 3) {
    const poly = turf.polygon([pts.concat([pts[0]])]);
    const a = turf.area(poly);
    if (state.lang === "fa") {
      text = "مساحت: " + fmtArea(a);
    } else {
      text = "Area: " + fmtArea(a);
    }
  }

  document.getElementById("toolResult").textContent = text;
}

// --- AOI: press, drag, release to draw a rectangle ---
let aoiStart = null;

function aoiDown(e) {
  aoiStart = [e.lngLat.lng, e.lngLat.lat];
  sketch.dragging = true;
  map.on("mousemove", aoiMove);
  map.once("mouseup", aoiUp);
}

function aoiMove(e) {
  if (!sketch.dragging) {
    return;
  }
  state.aoiGeoJSON = bboxPoly(aoiStart, [e.lngLat.lng, e.lngLat.lat]);
  refreshSketchLayers();
}

function aoiUp(e) {
  sketch.dragging = false;
  map.off("mousemove", aoiMove);

  state.aoiGeoJSON = bboxPoly(aoiStart, [e.lngLat.lng, e.lngLat.lat]);
  refreshSketchLayers();

  const a = turf.area(state.aoiGeoJSON);
  if (state.lang === "fa") {
    document.getElementById("toolResult").textContent = "مساحت محدوده: " + fmtArea(a);
  } else {
    document.getElementById("toolResult").textContent = "AOI area: " + fmtArea(a);
  }

  document.getElementById("toolExport").classList.remove("hidden");
  stopTool();
}

// Build a rectangle polygon from two corner points.
function bboxPoly(a, b) {
  const x1 = Math.min(a[0], b[0]);
  const x2 = Math.max(a[0], b[0]);
  const y1 = Math.min(a[1], b[1]);
  const y2 = Math.max(a[1], b[1]);
  return {
    type: "Feature",
    properties: { name: "AOI" },
    geometry: {
      type: "Polygon",
      coordinates: [[[x1, y1], [x2, y1], [x2, y2], [x1, y2], [x1, y1]]]
    }
  };
}

// Wire the tool buttons and banner buttons.
const toolButtons = document.querySelectorAll(".tool-btn");
toolButtons.forEach(function (b) {
  b.onclick = function () {
    startTool(b.dataset.tool);
  };
});

document.getElementById("toolFinish").onclick = function () {
  if (state.tool && state.tool !== "aoi" && sketch.coords.length > 0) {
    updateMeasureResult();
  }
  stopTool();
};

document.getElementById("toolCancel").onclick = clearTool;

document.getElementById("toolExport").onclick = function () {
  if (!state.aoiGeoJSON) {
    return;
  }
  const fc = { type: "FeatureCollection", features: [state.aoiGeoJSON] };
  downloadJSON(fc, "afgeohub_aoi.geojson");
};

// Coordinate readout at the bottom.
map.on("mousemove", function (e) {
  document.getElementById("coordText").textContent =
    e.lngLat.lng.toFixed(5) + ", " + e.lngLat.lat.toFixed(5);
});

/* ---------- helpers ---------- */

function fmtLen(km) {
  if (km < 1) {
    return Math.round(km * 1000) + " m";
  }
  return km.toFixed(2) + " km";
}

function fmtArea(m2) {
  if (m2 < 10000) {
    return Math.round(m2) + " m²";
  }
  if (m2 < 1000000) {
    return (m2 / 10000).toFixed(2) + " ha";
  }
  return (m2 / 1000000).toFixed(2) + " km²";
}

function downloadJSON(obj, name) {
  const text = JSON.stringify(obj, null, 2);
  const blob = new Blob([text], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();

  URL.revokeObjectURL(url);
}

// Escape the four HTML-sensitive characters, one at a time.
function esc(s) {
  s = String(s);
  s = s.replace(/&/g, "&amp;");
  s = s.replace(/</g, "&lt;");
  s = s.replace(/>/g, "&gt;");
  s = s.replace(/"/g, "&quot;");
  return s;
}

/* ---------- 10. UI wiring ---------- */

// Intro -> hide and resize the map.
document.getElementById("introBtn").onclick = function () {
  document.getElementById("intro").classList.add("hidden");
  setTimeout(function () {
    map.resize();
  }, 350);
};

// Loading overlay.
function hideLoading() {
  document.getElementById("loading").classList.add("hidden");
}
map.on("load", function () {
  hideLoading();
  buildCatalog();
  buildActiveLayers();
});
map.on("idle", hideLoading);
setTimeout(hideLoading, 5000);

// Sidebar toggle.
document.getElementById("sidebarToggle").onclick = function () {
  document.getElementById("sidebar").classList.toggle("collapsed");
  setTimeout(function () {
    map.resize();
  }, 260);
};

// Tabs.
const tabButtons = document.querySelectorAll(".tab");
tabButtons.forEach(function (t) {
  t.onclick = function () {
    document.querySelectorAll(".tab").forEach(function (x) {
      x.classList.remove("active");
    });
    document.querySelectorAll(".tab-panel").forEach(function (x) {
      x.classList.remove("active");
    });
    t.classList.add("active");
    document.getElementById("tab-" + t.dataset.tab).classList.add("active");
  };
});

// Search box.
document.getElementById("search").addEventListener("input", function (e) {
  buildCatalog(e.target.value);
});

// Language buttons.
document.querySelectorAll(".lang-switch button").forEach(function (b) {
  b.onclick = function () {
    setLanguage(b.dataset.lang);
  };
});

// Basemap gallery.
const gallery = document.getElementById("basemapGallery");

function buildGallery() {
  gallery.innerHTML = "";
  const keys = Object.keys(BASEMAPS);
  keys.forEach(function (k) {
    const b = BASEMAPS[k];
    const opt = document.createElement("button");
    if (k === state.basemap) {
      opt.className = "bm-opt active";
    } else {
      opt.className = "bm-opt";
    }
    opt.innerHTML = '<span class="bm-sw" style="background:' + b.sw + '"></span>' + esc(L(b.label));
    opt.onclick = function () {
      switchBasemap(k);
    };
    gallery.appendChild(opt);
  });
}

function switchBasemap(k) {
  if (k === state.basemap) {
    gallery.classList.add("hidden");
    return;
  }
  state.basemap = k;
  map.setStyle(BASEMAPS[k].style);   // the styledata handler re-adds active layers
  buildGallery();
  gallery.classList.add("hidden");
}

document.getElementById("basemapBtn").onclick = function () {
  buildGallery();
  gallery.classList.toggle("hidden");
};

// Initial render.
applyI18n();
buildGallery();
