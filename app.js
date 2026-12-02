// --- basemap style definitions ---
const basemaps = {
  topo:    { version: 8, sources: { base: { type: "raster", tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}"],  tileSize: 256 } }, layers: [{ id: "base", type: "raster", source: "base" }] },
  imagery: { version: 8, sources: { base: { type: "raster", tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],    tileSize: 256 } }, layers: [{ id: "base", type: "raster", source: "base" }] },
  streets: { version: 8, sources: { base: { type: "raster", tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}"], tileSize: 256 } }, layers: [{ id: "base", type: "raster", source: "base" }] }
};

// --- create the map ---
const map = new maplibregl.Map({
  container: "map",
  style: basemaps["imagery"],   // default basemap
  center: [69.17, 34.52],
  zoom: 11
});

// --- basemap switcher ---
const buttons = document.querySelectorAll(".basemaps button");
for (const btn of buttons) {
  btn.addEventListener("click", () => {
    map.setStyle(basemaps[btn.dataset.base]);
    for (const b of buttons) b.classList.remove("active");
    btn.classList.add("active");
  });
}

// --- the catalog: single source of truth ---
const catalog = [
  {
    file: "brt.geojson",
    title: "Kabul BRT Routes",
    description: "9 bus rapid transit corridors",
    geometry: "line",
    color: "#f2a93b",
    width: 3,
    popField: "Route_Name",
    telegram: "TODO"
  },
  {
    file: "streets.geojson",
    title: "Kabul Street Network",
    description: "City road centerlines",
    geometry: "line",
    color: "#5fec34",
    width: 1,
    popField: null,
    telegram: "TODO"
  }
];

// --- register a new dataset (store only) ---
function addToCatalog(file, title, geometry, color, width, popField, telegram, description) {
  if (!file || !title) { console.error("addToCatalog: 'file' and 'title' are required"); return; }
  const d = { file, title, geometry, color, width, popField, telegram, description };
  catalog.push(d);
}

// --- draw one dataset (robust to timing + basemap switches) ---
function addDataset(d) {
  const sourceID = d.file;
  const layerID  = d.file + "-layer";

  function draw() {
    if (!map.getSource(sourceID)) {
      map.addSource(sourceID, { type: "geojson", data: d.file });
      map.addLayer({
        id: layerID,
        type: "line",
        source: sourceID,
        paint: { "line-width": d.width, "line-color": d.color }
      });
    }
  }

  if (map.isStyleLoaded()) draw();   // map already loaded? draw now
  map.on("styledata", draw);         // re-add after every basemap switch

  // click → popup card
  map.on("click", layerID, (e) => {
    const props = e.features[0].properties;
    let html = "<b>" + d.title + "</b>";
    if (d.popField && props[d.popField]) html += "<br>" + props[d.popField];
    if (d.telegram && d.telegram !== "TODO")
      html += "<br><a href='" + d.telegram + "' target='_blank'>⬇ Get it on Telegram</a>";
    new maplibregl.Popup().setLngLat(e.lngLat).setHTML(html).addTo(map);
  });
}

// --- load every dataset in the catalog ---
for (const d of catalog) {
  addDataset(d);
}

// --- build the legend from the catalog ---
function buildLegend() {
  const legend = document.getElementById("legend");
  legend.innerHTML = "";

  for (const d of catalog) {
    const row = document.createElement("div");
    row.className = "legend-row";
    row.innerHTML =
      "<span class='swatch' style='background:" + d.color + "'></span>" +
      "<span>" + d.title + "</span>";







    // -----------------------------------------------click the row → toggle its layer on/off
    row.addEventListener("click", () => {
      const layerID = d.file + "-layer";
      const isVisible = map.getLayoutProperty(layerID, "visibility") !== "none";

      let newValue;                    // declared in the OUTER scope
      if (isVisible) {
        newValue = "none";             // it's on  → hide it
      } else {
        newValue = "visible";          // it's off → show it
      }
      map.setLayoutProperty(layerID, "visibility", newValue);

      row.classList.toggle("off");     // dim/undim the sidebar row
    });

    legend.appendChild(row);
  }
}
//-----------------------------------------------------------------------------------------------


buildLegend();
// --- map controls ---
map.addControl(new maplibregl.NavigationControl(), "top-right");  // zoom + / − and compass
map.addControl(new maplibregl.ScaleControl());                    // distance scale bar