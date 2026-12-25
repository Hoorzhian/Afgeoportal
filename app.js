/* ============================================================
   afgeohub — app.js
   1. Config (basemaps) + state
   2. Catalog (datasets + metadata)
   3. Map init + controls + pmtiles protocol
   4. i18n + language switch
   5. Active-layer registry (GeoJSON + tiled/PMTiles)
   6. Catalog UI + detail/download hub
   7. Active-layers panel (toggle / opacity / reorder)
   8. Identify
   9. Map tools (measure, AOI export, coordinates)
   10. UI wiring
   ============================================================ */

/* ---------- 1. Config + state ---------- */
function rasterStyle(tiles, attribution){
  return {
    version:8,
    sources:{ r:{ type:"raster", tiles:[tiles], tileSize:256, attribution } },
    layers:[{ id:"r", type:"raster", source:"r" }]
  };
}

const BASEMAPS = {
  dark:    { label:{en:"Dark",fa:"تیره"},      sw:"#0d1726", style:"https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json" },
  light:   { label:{en:"Light",fa:"روشن"},     sw:"#e8eef6", style:"https://basemaps.cartocdn.com/gl/positron-gl-style/style.json" },
  voyager: { label:{en:"Streets",fa:"خیابان"}, sw:"#b9c6cf", style:"https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json" },
  sat:     { label:{en:"Satellite",fa:"ماهواره"}, sw:"#3a4a2a", style:rasterStyle(
              "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", "Tiles © Esri") }
};

// remember the visitor's language (some browsers block storage, so never rely on it)
function savedLang(){ try{ return localStorage.getItem("lang") === "fa" ? "fa" : "en"; }catch(e){ return "en"; } }

const state = { lang:savedLang(), basemap:"sat", tool:null, aoiGeoJSON:null, detail:null, info:null };

/* ---------- 2. Catalog ----------
   geometry:  "line" | "fill" | "circle"   (auto-detected if omitted). No 3D for now.
   tiled:true        -> PMTiles vector layer (needs sourceLayer, optional bounds) — used for heavy data.
   classify:true     -> colour each polygon by its zoning land-use class (GeoJSON only).
   downloadOnly:true -> not drawn on the map (e.g. .gdb, TIN); the card offers download only.
   fields            -> attributes shown when a feature is clicked, with their labels.
   download          -> path to the downloadable source (Shapefile .shp or File Geodatabase .gdb).
   page              -> the dataset's page on spatialwhere; the Download button opens it.
--------------------------------------------------------------------- */
const catalog = [];
const addToCatalog = (entry)=>{ catalog.push(entry); return entry; };

/* ---- where the data lives -------------------------------------------------
   Leave both as-is to serve from this same site (files sit next to the app).
   To offload volume, point them at your host and nothing else changes:
     DATA_BASE -> folder holding the .pmtiles / .geojson the MAP fetches
                  (host MUST support HTTP range requests + CORS, e.g. GitHub Pages)
     DL_BASE   -> folder holding the downloadable .shp / .gdb zips
                  (only needs a direct link, e.g. GitHub Releases)
   Any entry whose path is already a full https:// URL is used untouched.      */
const DATA_BASE = "display/";     // local: map files live in ./display/  — swap for "https://<user>.github.io/<repo>/" to go live
const DL_BASE   = "load/";        // local: download zips live in ./load/ — swap for "https://github.com/<user>/<repo>/releases/latest/download/"

const isURL = (p)=> /^https?:\/\//i.test(p);
const DATA_V = "2";          // raise this whenever a file in display/ changes, so browsers do not reuse the old one
const DATA  = (p)=> isURL(p) ? p : DATA_BASE + p + "?v=" + DATA_V;   // resolve a display file
const DL    = (name)=> isURL(name) ? name : DL_BASE + name; // resolve a download
const PAGE = (path)=> "https://www.spatialwhere.com/afgeo/" + path;   // the dataset's own page, where visitors download it
const KBOUNDS = [68.85, 34.30, 69.55, 34.75];   // Kabul extent

/* --- Transport --- */
addToCatalog({ file:"brt.geojson",
  title:{en:"BRT Line",fa:"خط بی‌آر‌تی"},
  description:{en:"Bus Rapid Transit corridor in Kabul.",fa:"کریدور حمل‌ونقل سریع اتوبوس در کابل."},
  category:{en:"Transport",fa:"حمل‌ونقل"},
  geometry:"line", color:"#e07b2a", width:3,
  source:{en:"Kabul Municipality",fa:"شاروالی کابل"},
  license:"CC-BY 4.0", formats:["Shapefile"], download:DL("KabulBRT.zip"), page:PAGE("kabul/brt-lines"),
  fields:{ Route_Name:{en:"Route",fa:"مسیر"}, Length_Km:{en:"Length (km)",fa:"طول (کیلومتر)"} } });

addToCatalog({ file:"brtStp.geojson",
  title:{en:"BRT Stops",fa:"ایستگاه‌های بی‌آر‌تی"},
  description:{en:"Bus Rapid Transit stations along the corridor.",fa:"ایستگاه‌های حمل‌ونقل سریع اتوبوس در مسیر."},
  category:{en:"Transport",fa:"حمل‌ونقل"},
  geometry:"circle", color:"#e0a93a",
  source:{en:"Kabul Municipality",fa:"شاروالی کابل"},
  license:"CC-BY 4.0", formats:["Shapefile"], download:DL("KabulBRTStops.zip"), page:PAGE("kabul/brt-stops"),
  fields:{ Route_Name:{en:"Route",fa:"مسیر"} } });

addToCatalog({ file:"streets.pmtiles", tiled:true, sourceLayer:"streets", bounds:[68.879, 34.255, 69.507, 34.681],
  title:{en:"Street Network",fa:"شبکهٔ خیابان‌ها"},
  description:{en:"Road and street centerlines.",fa:"محور خیابان‌ها و جاده‌ها."},
  category:{en:"Transport",fa:"حمل‌ونقل"},
  geometry:"line", color:"#19b5d8", width:1.2,
  source:{en:"OpenStreetMap",fa:"اوپن‌استریت‌مپ"},
  license:"ODbL", formats:["Shapefile"], download:DL("KabulStreets.zip"), page:PAGE("kabul/streets"),
  fields:{ Street_Typ:{en:"Street type",fa:"نوع سرک"}, Length_M:{en:"Length (m)",fa:"طول (متر)"} } });

/* --- Boundaries & administrative --- */
addToCatalog({ file:"KabulBoundary.geojson",
  title:{en:"Kabul Boundary",fa:"مرز کابل"},
  description:{en:"Administrative boundary of Kabul.",fa:"مرز اداری شهر کابل."},
  category:{en:"Boundaries",fa:"مرزها"},
  geometry:"fill", color:"#2f9e76", width:2,
  source:{en:"Kabul Municipality",fa:"شاروالی کابل"},
  license:"CC-BY 4.0", formats:["Shapefile"], download:DL("KabulBoundary.zip"), page:PAGE("kabul/boundary"),
  fields:{ Area_km2:{en:"Area (km²)",fa:"مساحت (کیلومتر مربع)"} } });

addToCatalog({ file:"KabulGozars.geojson",
  title:{en:"Gozars (Neighborhood Units)",fa:"گذرها"},
  description:{en:"Gozar-level neighborhood units of Kabul.",fa:"واحدهای محله‌ای (گذر) کابل."},
  category:{en:"Administrative",fa:"اداری"},
  geometry:"fill", color:"#9b6bd6", width:1,
  source:{en:"Kabul Municipality",fa:"شاروالی کابل"},
  license:"CC-BY 4.0", formats:["Shapefile"], download:DL("KabulGozars.zip"), page:PAGE("kabul/gozars"),
  fields:{ District:{en:"District",fa:"ناحیه"}, Gozar:{en:"Gozar",fa:"گذر"}, Area_ha:{en:"Area (ha)",fa:"مساحت (هکتار)"} } });

addToCatalog({ file:"KabulBlocks.pmtiles", tiled:true, sourceLayer:"blocks", bounds:KBOUNDS,
  title:{en:"Kabul Blocks",fa:"بلاک‌های کابل"},
  description:{en:"City blocks of Kabul (vector tiles for fast display).",fa:"بلاک‌های شهری کابل (کاشی برداری)."},
  category:{en:"Administrative",fa:"اداری"},
  geometry:"fill", color:"#e0b32a",
  source:{en:"Kabul Municipality",fa:"شاروالی کابل"},
  license:"CC-BY 4.0", formats:["Shapefile"], download:DL("KabulBlocks.zip"), page:PAGE("kabul/blocks"),
  fields:{ District:{en:"District",fa:"ناحیه"}, Gozar:{en:"Gozar",fa:"گذر"}, Block:{en:"Block",fa:"بلاک"}, Area_m2:{en:"Area (m²)",fa:"مساحت (متر مربع)"} } });

addToCatalog({ file:"kabulParcels.pmtiles", tiled:true, sourceLayer:"parcels", bounds:KBOUNDS,
  title:{en:"Kabul Parcels",fa:"نمرات کابل"},
  description:{en:"Kabul city parcels, surveyed by UN-Habitat (2019).",fa:"نمرات شهر کابل، سروی هبیتات ۲۰۱۹."},
  category:{en:"Administrative",fa:"اداری"},
  geometry:"fill", color:"#389e2f",
  source:{en:"UN-Habitat",fa:"هبیتات"},
  license:"CC-BY 4.0", formats:["Shapefile"], download:DL("KabulParcels.zip"), page:PAGE("kabul/parcels") });

/* --- Zoning (districts available so far) --- */
addToCatalog({ file:"kmplan_D4_zoning.geojson", classify:true,
  title:{en:"District 4 Zoning",fa:"پلان تفکیکی ناحیه ۴"},
  description:{en:"Zoning / land-use plan for Kabul District 4.",fa:"پلان تفکیکی و کاربری زمین ناحیه ۴ کابل."},
  category:{en:"Zoning (by district)",fa:"پلان تفکیکی (به تفکیک ناحیه)"},
  geometry:"fill", color:"#e8c24a",
  source:{en:"Kabul Municipality",fa:"شاروالی کابل"},
  license:"© Kabul Municipality", formats:["Shapefile"], download:DL("zoningD4.zip"), page:PAGE("kabul/zoning-district-4"),
  fields:{ zcat_en:{en:"Land use",fa:"کاربری"}, zcat_fa:{en:"Land use",fa:"کاربری"}, zoning:{en:"Zoning code",fa:"کد زون"}, floors:{en:"Floors",fa:"منزل"} } });

addToCatalog({ file:"kmplan_D16_zoning.geojson", classify:true,
  title:{en:"District 16 Zoning",fa:"پلان تفکیکی ناحیه ۱۶"},
  description:{en:"Zoning / land-use plan for Kabul District 16.",fa:"پلان تفکیکی و کاربری زمین ناحیه ۱۶ کابل."},
  category:{en:"Zoning (by district)",fa:"پلان تفکیکی (به تفکیک ناحیه)"},
  geometry:"fill", color:"#6b8fd6",
  source:{en:"Kabul Municipality",fa:"شاروالی کابل"},
  license:"© Kabul Municipality", formats:["Shapefile"], download:DL("zoningD16.zip"), page:PAGE("kabul/zoning-district-16"),
  fields:{ zcat_en:{en:"Land use",fa:"کاربری"}, zcat_fa:{en:"Land use",fa:"کاربری"}, zoning:{en:"Zoning code",fa:"کد زون"}, floors:{en:"Floors",fa:"منزل"} } });

/* ---------- 3. Map init ---------- */
// without WebGL the map cannot start: say so instead of spinning forever
if (!document.createElement("canvas").getContext("webgl2") && !document.createElement("canvas").getContext("webgl")){
  document.getElementById("loading").innerHTML =
    '<p class="fatal">This browser cannot show the map. Please try another browser or device.<br>'+
    '<span lang="fa" dir="rtl">این مرورگر نمی‌تواند نقشه را نشان دهد. لطفاً مرورگر یا دستگاه دیگری را امتحان کنید.</span></p>';
  throw new Error("WebGL is not available");
}

const map = new maplibregl.Map({
  container:"map",
  style:BASEMAPS[state.basemap].style,
  center:[69.17, 34.52],
  zoom:10, hash:true,
  attributionControl:{ compact:true }
});
map.addControl(new maplibregl.NavigationControl({ visualizePitch:true }), "top-right");
map.addControl(new maplibregl.GeolocateControl({ trackUserLocation:true }), "top-right");
map.addControl(new maplibregl.FullscreenControl(), "top-right");
map.addControl(new maplibregl.ScaleControl({ unit:"metric" }), "bottom-left");

// teach MapLibre to read .pmtiles (once)
const pmtilesProtocol = new pmtiles.Protocol();
maplibregl.addProtocol("pmtiles", pmtilesProtocol.tile);

/* ---------- 4. i18n ---------- */
const L = (field)=> (field && (field[state.lang] || field.en)) || "";

function applyI18n(){
  const fa = state.lang === "fa";
  document.documentElement.lang = fa ? "fa" : "en";
  document.documentElement.dir  = fa ? "rtl" : "ltr";
  document.querySelectorAll("[data-en]").forEach(el=> el.textContent = fa ? el.dataset.fa : el.dataset.en);
  document.querySelectorAll("[data-en-ph]").forEach(el=> el.placeholder = fa ? el.dataset.faPh : el.dataset.enPh);
  document.querySelectorAll("[data-en-t]").forEach(el=>{
    el.title = fa ? el.dataset.faT : el.dataset.enT;
    el.setAttribute("aria-label", el.title);
  });
  document.querySelectorAll(".lang-switch button").forEach(b=> b.classList.toggle("active", b.dataset.lang === state.lang));
  buildCatalog(document.getElementById("search").value);
  buildActiveLayers();
  buildGallery();
  if (state.info) showInfo(state.info);
  setHintText(sketch.type);
  updateMeasureResult();
}
function setLanguage(next){
  state.lang = next;
  try{ localStorage.setItem("lang", next); }catch(e){}
  applyI18n();
}

/* ---------- 5. Active-layer registry ---------- */
const active = new Map();
let layerSeq = 0;
const pending = new Set();   // entries whose layer is being fetched/added RIGHT NOW (in-flight)

// resolves once the layer's data has really arrived for the area on screen.
// "source loaded" alone is not enough: it is also true before the first tile has been requested.
function whenSourceLoaded(srcId){
  return new Promise((resolve, reject)=>{
    let gotTile = false;
    const finish = (err)=>{
      map.off("sourcedata", onData); map.off("moveend", check); map.off("idle", done); map.off("error", onError);
      clearTimeout(timer);
      err ? reject(err) : resolve();
    };
    const done  = ()=> finish();
    const check = ()=>{ if (!map.getSource(srcId) || (gotTile && !map.isMoving() && map.isSourceLoaded(srcId))) finish(); };
    const onData  = (e)=>{ if (e.sourceId !== srcId) return; if (e.tile) gotTile = true; check(); };
    const onError = (e)=>{ if (e.sourceId === srcId) finish(e.error || new Error("tiles failed")); };
    const timer = setTimeout(done, 45000);          // never stay on "Adding…" forever
    map.on("sourcedata", onData);
    map.on("moveend", check);
    map.on("idle", done);
    map.on("error", onError);
  });
}

async function addLayerFromCatalog(entry){
  // already on the map → just fly to it
  const existing = isActive(entry);
  if (existing){ zoomTo(existing); return existing; }
  // already being added (fetch OR tiles still loading) → ignore the repeat click
  if (pending.has(entry)) return;

  pending.add(entry);                                         // reserve the slot SYNCHRONOUSLY, before any await
  buildCatalog(document.getElementById("search").value);     // card → "Adding…"

  const id = "lyr_" + (layerSeq++);
  try {
    let rec;
    if (entry.tiled){
      // tiled (PMTiles) — registers instantly, but its TILES stream in afterward (slow when zoomed out)
      rec = { entry, data:null, geom:entry.geometry||"fill", opacity: entry.geometry==="line"?0.9:0.45, visible:true, srcId:"src_"+id, layerId:id };
      active.set(id, rec);
      drawRec(rec); zoomTo(rec);
    } else {
      // GeoJSON — fetch the file
      const data = await fetch(DATA(entry.file)).then(r=>{ if(!r.ok) throw new Error(entry.file+" "+r.status); return r.json(); });
      const geom = entry.geometry || detectGeom(data);
      if (entry.classify) addHeights(data);   // stamp land-use colour (zcolor) on each polygon
      rec = { entry, data, geom, opacity: geom==="fill"?0.45:0.9, visible:true, srcId:"src_"+id, layerId:id };
      active.set(id, rec);
      drawRec(rec); zoomTo(rec);
    }
    buildActiveLayers();                 // it IS registered → show it in the Layers panel right away
    await whenSourceLoaded(rec.srcId);   // ...but keep "Adding…" until the tiles/data are truly on screen
    return rec;
  } finally {
    pending.delete(entry);               // release the slot (success OR error)
    buildActiveLayers();
    buildCatalog(document.getElementById("search").value);   // card → "Remove" once visible (or back to "Add" on error)
  }
}

function detectGeom(fc){
  const t = (fc.features && fc.features[0] && fc.features[0].geometry && fc.features[0].geometry.type) || "";
  if (t.includes("Polygon")) return "fill";
  if (t.includes("Line"))    return "line";
  return "circle";
}

// allowed building height (metres) for a zoning polygon.
// uses the explicit "floors" field if present, else the number inside the zoning
// code (R4 -> 4, M15 -> 15, R6-M9 -> 9); zones with no number (Green, Mosque...) = 0.
const METRES_PER_FLOOR = 3;
function zoningHeight(props){
  props = props || {};
  let floors = null;
  if (props.floors != null && !isNaN(props.floors)) {
    floors = Number(props.floors);
  } else {
    const code = String(props.zoning || props.name || "");
    const nums = code.match(/\d+/g);
    floors = nums ? Math.max.apply(null, nums.map(Number)) : 0;
  }
  return floors * METRES_PER_FLOOR;
}
// classify a zoning code (English or Dari) into a land-use family + colour
function zoningClass(code){
  const s = String(code || "");
  const t = (en,fa,color)=>({en,fa,color});
  if (/parking|پارکینگ/i.test(s))                         return t("Parking","پارکینگ","#9e9e9e");
  if (/agricult|زراعت/i.test(s))                          return t("Agriculture","زراعتی","#9fbf5a");
  if (/green|ساحه\s*سبز|سبز/i.test(s))                     return t("Green space","ساحه سبز","#4c9a4c");
  if (/park|پارک/i.test(s))                               return t("Park","پارک","#5bb85e");
  if (/mosque|مسجد/i.test(s))                             return t("Mosque","مسجد","#8e6fc7");
  if (/school|مکتب|kinder|پوهنتون|universit/i.test(s))     return t("Education","آموزشی","#4f86c6");
  if (/clinic|health|صحت|شفاخانه/i.test(s))               return t("Health","صحی","#e57373");
  if (/admin|govern|دولتی/i.test(s))                      return t("Government","دولتی","#c0504d");
  if (/cultur|فرهنگی/i.test(s))                           return t("Cultural","فرهنگی","#b05fd0");
  if (/sport|cricket|stadium|studium|ورزش/i.test(s))      return t("Sport","ورزشی","#26a69a");
  if (/industr|صنعت/i.test(s))                            return t("Industrial","صنعتی","#8d6e63");
  if (/milit|نظامی/i.test(s))                            return t("Military","نظامی","#6d7b3a");
  if (/m\s?\d/i.test(s))                                  return t("Mixed-use","مختلط","#e0862f");   // M6, IM8, R6-M9...
  if (/r\s?\d/i.test(s))                                  return t("Residential","مسکونی","#e8c24a"); // R4, IR3...
  if (/special|planned|town|شهرک/i.test(s))              return t("Special / planned","خاص","#b39ddb");
  return t("Other","سایر","#bdbdbd");
}
// stamp height_m, category and colour on every feature (extrusion reads these)
function addHeights(fc){
  if (fc && fc.features) fc.features.forEach(f=>{
    f.properties = f.properties || {};
    const cls = zoningClass(f.properties.zoning || f.properties.name);
    f.properties.height_m = zoningHeight(f.properties);
    f.properties.zcolor   = cls.color;
    f.properties.zcat_en  = cls.en;
    f.properties.zcat_fa  = cls.fa;
  });
  return fc;
}

// idempotent — safe to call again after a basemap switch
function drawRec(rec){
  const e = rec.entry;

  if (!styleReady) return;                       // a basemap is loading: "style.load" draws every layer afterwards
  const attribution = esc(e.source.en);

  if (e.tiled){
    if (!map.getSource(rec.srcId)) map.addSource(rec.srcId, { type:"vector", url:"pmtiles://"+DATA(e.file), attribution });
    if (!map.getLayer(rec.layerId)){
      const c = e.color || "#1f5130";
      if (rec.geom === "line"){
        map.addLayer({ id:rec.layerId, type:"line", source:rec.srcId, "source-layer":e.sourceLayer,
          layout:{ "line-cap":"round", "line-join":"round" },
          paint:{ "line-color":c, "line-width":e.width||1.2, "line-opacity":rec.opacity } });
      } else if (rec.geom === "circle"){
        map.addLayer({ id:rec.layerId, type:"circle", source:rec.srcId, "source-layer":e.sourceLayer,
          paint:{ "circle-color":c, "circle-radius":5, "circle-opacity":rec.opacity,
                  "circle-stroke-width":1.2, "circle-stroke-color":"#ffffff" } });
      } else {
        map.addLayer({ id:rec.layerId, type:"fill", source:rec.srcId, "source-layer":e.sourceLayer,
          paint:{ "fill-color":["coalesce",["get","zcolor"],c], "fill-opacity":rec.opacity, "fill-outline-color":c } });
      }
    }
    finishRec(rec);
    return;
  }

  if (!map.getSource(rec.srcId)) map.addSource(rec.srcId, { type:"geojson", data:rec.data, attribution });
  if (!map.getLayer(rec.layerId)){
    const c = e.color || "#1f5130";
    let layer;
    if (rec.geom === "fill"){
      layer = { id:rec.layerId, type:"fill", source:rec.srcId,
        paint:{ "fill-color":["coalesce",["get","zcolor"],c], "fill-opacity":rec.opacity, "fill-outline-color":c } };
    } else if (rec.geom === "line"){
      layer = { id:rec.layerId, type:"line", source:rec.srcId,
        layout:{ "line-cap":"round", "line-join":"round" },
        paint:{ "line-color":c, "line-width":e.width||2, "line-opacity":rec.opacity } };
    } else {
      layer = { id:rec.layerId, type:"circle", source:rec.srcId,
        paint:{ "circle-color":c, "circle-radius":5, "circle-opacity":rec.opacity,
                "circle-stroke-width":1.2, "circle-stroke-color":"#ffffff" } };
    }
    map.addLayer(layer);
  }
  finishRec(rec);
}
// last steps shared by every layer
function finishRec(rec){
  if (!rec.bound){ bindLayerCursor(rec); rec.bound = true; }
  setRecVisible(rec, rec.visible);
  raiseSketch();
}
// measurements and the drawn area always stay above the data
function raiseSketch(){
  ["sketch-fill","sketch-line","sketch-pts"].forEach(id=>{ if (map.getLayer(id)) map.moveLayer(id); });
}

function removeRec(id){
  const rec = active.get(id); if(!rec) return;
  if (map.getLayer(rec.layerId)) map.removeLayer(rec.layerId);
  if (map.getSource(rec.srcId))  map.removeSource(rec.srcId);
  active.delete(id);
  if (!state.tool) map.getCanvas().style.cursor = "";
  hideInfo();
  buildActiveLayers(); buildCatalog(document.getElementById("search").value);
}

// a new basemap wipes every added layer, so draw them again once it is ready
let styleReady = false;
map.on("style.load", ()=>{
  styleReady = true;
  hideLoading();
  active.forEach(rec => drawRec(rec));
  if (sketch.coords.length || state.aoiGeoJSON) refreshSketchLayers();
});

function setRecVisible(rec, vis){
  rec.visible = vis;
  if (map.getLayer(rec.layerId)) map.setLayoutProperty(rec.layerId, "visibility", vis ? "visible" : "none");
}
function setRecOpacity(rec, op){
  rec.opacity = op;
  if (!map.getLayer(rec.layerId)) return;
  const prop = rec.geom==="fill"      ? "fill-opacity"
             : rec.geom==="line"      ? "line-opacity"
             : rec.geom==="extrusion" ? "fill-extrusion-opacity"
             :                          "circle-opacity";
  map.setPaintProperty(rec.layerId, prop, op);
}
function zoomTo(rec){
  if (rec.entry.bounds){ map.fitBounds(rec.entry.bounds, { padding:zoomPad(), maxZoom:15, duration:700 }); return; }
  const bb = bboxOf(rec.data);
  if (bb) map.fitBounds(bb, { padding:zoomPad(), maxZoom:15, duration:700 });
}
// less empty margin on small screens
const zoomPad = ()=> Math.min(60, Math.round(map.getContainer().clientWidth * .08));

function bindLayerCursor(rec){
  map.on("mouseenter", rec.layerId, ()=>{ if(!state.tool) map.getCanvas().style.cursor="pointer"; });
  map.on("mouseleave", rec.layerId, ()=>{ if(!state.tool) map.getCanvas().style.cursor=""; });
}

/* ---------- 6. Catalog UI + detail hub ---------- */
function isActive(entry){ for (const rec of active.values()) if (rec.entry===entry) return rec; return null; }

function buildCatalog(filter=""){
  const box = document.getElementById("catalog");
  box.innerHTML = "";
  if (state.detail) openDetail(state.detail);       // keep the open details panel in step
  const q = filter.trim().toLowerCase();
  const groups = {};
  catalog.forEach(d=>{
    const hay = (L(d.title)+" "+L(d.description)+" "+L(d.category)).toLowerCase();
    if (q && !hay.includes(q)) return;
    const g = L(d.category);
    (groups[g] = groups[g] || []).push(d);
  });
  const keys = Object.keys(groups);
  if (!keys.length){ box.innerHTML = '<div class="empty">'+(state.lang==="fa"?"چیزی پیدا نشد.":"Nothing found.")+'</div>'; return; }
  keys.forEach(g=>{
    const gd = document.createElement("div"); gd.className="cat-group";
    gd.innerHTML = "<h4>"+esc(g)+"</h4>";
    groups[g].forEach(d=> gd.appendChild(buildCard(d)));
    box.appendChild(gd);
  });
}

function buildCard(d){
  const rec = isActive(d);
  const isPending = pending.has(d);
  const el = document.createElement("div"); el.className="card";
  el.innerHTML =
    '<div class="ct"><span class="dot" style="background:'+d.color+'"></span>'+
      '<div><div class="ctitle">'+esc(L(d.title))+'</div>'+
      '<div class="cdesc">'+esc(L(d.description))+'</div></div></div>';
  const btns = document.createElement("div"); btns.className="cbtns";

  if (d.downloadOnly){
    const dl = document.createElement("a");
    dl.className = "mini-btn btn-download";
    dl.textContent = state.lang==="fa" ? "دانلود" : "Download";
    dl.href = d.download || "#"; dl.setAttribute("download",""); dl.target="_blank"; dl.rel="noopener";
    btns.appendChild(dl);
  } else {
    const add = document.createElement("button");
    add.className = "mini-btn" + (rec ? " on" : "") + (isPending ? " loading" : "");
    add.textContent = isPending ? (state.lang==="fa"?"در حال افزودن…":"Adding…")
                    : rec       ? (state.lang==="fa"?"حذف":"Remove")
                                : (state.lang==="fa"?"افزودن":"Add");
    add.disabled = isPending;
    add.onclick = ()=> rec ? removeRecByEntry(d) : addLayerFromCatalog(d).catch(addFailed);
    btns.appendChild(add);
  }

  const det = document.createElement("button");
  det.className = "mini-btn ghost";
  det.textContent = state.lang==="fa" ? "جزئیات" : "Details";
  det.onclick = ()=> openDetail(d);
  btns.appendChild(det);

  el.appendChild(btns);
  return el;
}

function removeRecByEntry(entry){ for (const [id,rec] of active) if (rec.entry===entry){ removeRec(id); return; } }

function addFailed(err){
  console.error(err);
  toast(state.lang==="fa" ? "این لایه بارگذاری نشد. اتصال اینترنت را بررسی کنید و دوباره امتحان کنید." : "This layer could not be loaded. Check your connection and try again.");
}

function openDetail(d){
  state.detail = d;
  document.getElementById("detailTitle").textContent = L(d.title);
  const body = document.getElementById("detailBody");
  const rec = isActive(d);
  const t = (en,fa)=> state.lang==="fa"?fa:en;
  body.innerHTML =
    row(t("Description","توضیح"), esc(L(d.description))) +
    row(t("Category","دسته"),   esc(L(d.category))) +
    row(t("Source","منبع"),     esc(L(d.source))) +
    row(t("License","مجوز"),    esc(d.license||"—")) +
    row(t("Formats","قالب‌ها"), (d.formats||[]).map(f=>'<span class="fmt">'+esc(f)+'</span>').join(""));
  const act = document.createElement("div"); act.className="detail-actions";

  if (!d.downloadOnly){
    const addBtn = document.createElement("button");
    addBtn.className = "mini-btn" + (rec?" on":"");
    addBtn.disabled = pending.has(d);
    addBtn.textContent = pending.has(d) ? t("Adding…","در حال افزودن…") : rec ? t("Remove from map","حذف از نقشه") : t("Add to map","افزودن به نقشه");
    addBtn.onclick = ()=> rec ? removeRecByEntry(d) : addLayerFromCatalog(d).catch(addFailed);
    act.appendChild(addBtn);

    if (rec){
      const zb = document.createElement("button");
      zb.className="mini-btn ghost"; zb.textContent = t("Zoom to extent","بزرگ‌نمایی به محدوده");
      zb.onclick = ()=> zoomTo(rec);
      act.appendChild(zb);
    }
  }

  // copy the link of the dataset's page
  const copy = document.createElement("button");
  copy.className="mini-btn ghost"; copy.textContent = t("Copy link","کپی لینک");
  copy.onclick = ()=>{
    navigator.clipboard.writeText(new URL(d.page || d.download || DATA(d.file || ""), location.href).href).then(()=>{
      copy.textContent = t("Copied ✓","کپی شد ✓");
      setTimeout(()=> copy.textContent = t("Copy link","کپی لینک"), 1500);
    }).catch(()=> toast(t("The link could not be copied.","لینک کپی نشد.")));
  };
  act.appendChild(copy);

  if (d.download){
    const dl = document.createElement("a");
    dl.className="mini-btn btn-download"; dl.textContent = t("Download","دانلود");
    dl.href = d.page || d.download;
    if (d.page) dl.target = "_blank";       // open the dataset's page and keep the map as it is
    else dl.setAttribute("download","");    // no page yet: download the file directly
    act.appendChild(dl);
  }

  body.appendChild(act);
  document.getElementById("detailPanel").classList.remove("hidden");
}
const row = (label,val)=> '<div class="drow"><div class="dlabel">'+esc(label)+'</div><div class="dval">'+val+'</div></div>';
function closeDetail(){ state.detail = null; document.getElementById("detailPanel").classList.add("hidden"); }
document.getElementById("detailClose").onclick = closeDetail;

/* ---------- 7. Active-layers panel ---------- */
function buildActiveLayers(){
  const box = document.getElementById("activeLayers");
  box.innerHTML = "";
  if (!active.size){
    box.innerHTML = '<div class="empty">'+(state.lang==="fa"?"هنوز لایه‌ای افزوده نشده.":"No layers added yet.")+'</div>';
    return;
  }
  const ids = [...active.keys()].reverse();  // top of list = top of map
  ids.forEach((id,i)=>{
    const rec = active.get(id);
    const row = document.createElement("div"); row.className="layer-row";

    const top = document.createElement("div"); top.className="lr-top";
    const loadingTag = pending.has(rec.entry) ? ' <span class="loading-tag">'+(state.lang==="fa"?"در حال بارگذاری…":"loading…")+'</span>' : '';
    top.innerHTML = '<span class="dot" style="background:'+rec.entry.color+'"></span>'+
                    '<span class="lname">'+esc(L(rec.entry.title))+'</span>'+loadingTag;
    const ctrls = document.createElement("div"); ctrls.className="lr-ctrls";

    const up = document.createElement("button"); up.className="ord-btn"; up.textContent="↑";
    up.onclick = ()=> reorder(id, +1);
    const dn = document.createElement("button"); dn.className="ord-btn"; dn.textContent="↓";
    dn.onclick = ()=> reorder(id, -1);
    if (i===0) up.disabled = true;
    if (i===ids.length-1) dn.disabled = true;

    const chk = document.createElement("input"); chk.type="checkbox"; chk.className="chk"; chk.checked=rec.visible;
    chk.onchange = ()=> setRecVisible(rec, chk.checked);

    const rm = document.createElement("button"); rm.className="ord-btn"; rm.textContent="×";
    rm.onclick = ()=> removeRec(id);

    ctrls.append(up, dn, chk, rm);
    top.appendChild(ctrls);
    row.appendChild(top);

    const opa = document.createElement("div"); opa.className="opa";
    const sl = document.createElement("input"); sl.type="range"; sl.min=0; sl.max=1; sl.step=0.05; sl.value=rec.opacity;
    const val = document.createElement("span"); val.textContent = Math.round(rec.opacity*100)+"%";
    sl.oninput = ()=>{ setRecOpacity(rec, +sl.value); val.textContent = Math.round(sl.value*100)+"%"; };
    opa.append(sl, val);
    row.appendChild(opa);
    if (rec.entry.classify) row.appendChild(buildLegend(rec));

    box.appendChild(row);
  });
}

// what each zoning colour means, listing only the classes present in this layer
function buildLegend(rec){
  const classes = new Map();
  rec.data.features.forEach(({ properties:p })=> classes.set(p.zcolor, state.lang==="fa" ? p.zcat_fa : p.zcat_en));
  const el = document.createElement("div"); el.className = "legend";
  classes.forEach((name, color)=>{
    const item = document.createElement("span");
    item.innerHTML = '<i style="background:'+color+'"></i>'+esc(name);
    el.appendChild(item);
  });
  return el;
}

function reorder(id, dir){
  const order = [...active.keys()];          // last = front
  const idx = order.indexOf(id);
  const swap = idx + dir;
  if (swap < 0 || swap >= order.length) return;
  [order[idx], order[swap]] = [order[swap], order[idx]];
  const rebuilt = new Map();
  order.forEach(k=> rebuilt.set(k, active.get(k)));
  active.clear(); order.forEach(k=> active.set(k, rebuilt.get(k)));
  order.forEach(k=>{ const r=active.get(k); if(map.getLayer(r.layerId)) map.moveLayer(r.layerId); });
  buildActiveLayers();
}

/* ---------- 8. Identify ---------- */
map.on("click", (e)=>{
  if (state.tool) return;
  const layerIds = [...active.values()].filter(r=>r.visible && map.getLayer(r.layerId)).map(r=>r.layerId);
  if (!layerIds.length) return;
  // a small box around the point, so thin lines and small dots are easy to tap
  const p = e.point, feats = map.queryRenderedFeatures([[p.x-5,p.y-5],[p.x+5,p.y+5]], { layers:layerIds });
  const exact = map.queryRenderedFeatures(p, { layers:layerIds });
  const hits = exact.length ? exact : feats;
  if (!hits.length){ hideInfo(); return; }
  showInfo(hits.slice(0,5));
});
function hideInfo(){ state.info = null; document.getElementById("infoPanel").classList.add("hidden"); }
function kvRow(key, val){
  const d = document.createElement("div"); d.className = "kv";
  d.innerHTML = (key ? '<span class="k">'+esc(key)+'</span>' : '')+'<span class="v">'+esc(val)+'</span>';
  return d;
}
function showInfo(feats){
  state.info = feats;
  const body = document.getElementById("infoBody");
  body.innerHTML = "";
  feats.forEach(f=>{
    const rec = active.get(f.layer.id); if (!rec) return;
    const sep = document.createElement("div"); sep.className = "info-feat-sep";
    sep.textContent = L(rec.entry.title);
    body.appendChild(sep);
    const props = f.properties || {}, fields = rec.entry.fields || {};
    // zcat_en / zcat_fa hold the same land use in two languages: show only the current one
    const skip = state.lang==="fa" ? "zcat_en" : "zcat_fa";
    const keys = Object.keys(fields).filter(k=> k!==skip && props[k] != null && props[k] !== "" && props[k] !== "null");
    keys.forEach(k=> body.appendChild(kvRow(L(fields[k]), String(props[k]))));
    if (!keys.length) body.appendChild(kvRow("", state.lang==="fa" ? "معلومات بیشتری ندارد" : "No further information"));
  });
  document.getElementById("infoPanel").classList.remove("hidden");
}
document.getElementById("infoClose").onclick = hideInfo;

/* ---------- 9. Map tools ---------- */
const sketch = { type:null, coords:[] };   // type stays set after drawing ends, so the result survives
const emptyFC = ()=> ({ type:"FeatureCollection", features:[] });

function ensureSketch(){
  if (!map.getSource("sketch-src")) map.addSource("sketch-src", { type:"geojson", data:emptyFC() });
  if (!map.getLayer("sketch-fill")) map.addLayer({ id:"sketch-fill", type:"fill", source:"sketch-src",
    filter:["==","$type","Polygon"], paint:{ "fill-color":"#e07b2a", "fill-opacity":0.15 } });
  if (!map.getLayer("sketch-line")) map.addLayer({ id:"sketch-line", type:"line", source:"sketch-src",
    paint:{ "line-color":"#e07b2a", "line-width":2, "line-dasharray":[2,1] } });
  if (!map.getLayer("sketch-pts")) map.addLayer({ id:"sketch-pts", type:"circle", source:"sketch-src",
    filter:["==","$type","Point"], paint:{ "circle-radius":4, "circle-color":"#fff", "circle-stroke-color":"#e07b2a", "circle-stroke-width":2 } });
}

function refreshSketchLayers(){
  if (!styleReady) return;
  ensureSketch();
  const feats = [];
  const pts = sketch.coords;
  pts.forEach(c=> feats.push({ type:"Feature", geometry:{ type:"Point", coordinates:c }, properties:{} }));
  if (sketch.type === "line" && pts.length>=2)
    feats.push({ type:"Feature", geometry:{ type:"LineString", coordinates:pts }, properties:{} });
  if (sketch.type === "area" && pts.length>=2){
    const ring = pts.length>=3 ? pts.concat([pts[0]]) : pts;
    feats.push({ type:"Feature",
      geometry: pts.length>=3 ? { type:"Polygon", coordinates:[ring] } : { type:"LineString", coordinates:pts },
      properties:{} });
  }
  if (state.aoiGeoJSON) feats.push(state.aoiGeoJSON);
  map.getSource("sketch-src").setData({ type:"FeatureCollection", features:feats });
}

function startTool(tool){
  if (state.tool === tool){ stopTool(); return; }
  clearTool();
  hideInfo();
  state.tool = sketch.type = tool;
  document.querySelectorAll(".tool-btn").forEach(b=> b.classList.toggle("active", b.dataset.tool===tool));
  map.getCanvas().style.cursor = "crosshair";
  document.getElementById("toolHint").classList.remove("hidden");
  document.getElementById("toolFinish").classList.toggle("hidden", tool==="aoi");
  setHintText(tool);
  if (tool === "aoi"){
    map.dragPan.disable();
    map.on("mousedown", aoiDown);
    map.on("touchstart", aoiDown);
    map.getCanvas().style.touchAction = "none";
  } else {
    map.on("click", toolClick);
    map.on("dblclick", toolDblClick);
    map.doubleClickZoom.disable();
  }
}
function setHintText(tool){
  if (!tool) return;
  const fa = state.lang==="fa";
  const t = { line: fa?"روی نقشه کلیک کنید تا مسیر اندازه‌گیری شود. برای ختم، دوبار کلیک کنید یا «پایان» را بزنید.":"Click to add points. Double-click or press Finish to end.",
              area: fa?"روی نقشه کلیک کنید تا چندضلعی ساخته شود. برای ختم، دوبار کلیک کنید یا «پایان» را بزنید.":"Click to add corners. Double-click or press Finish to end.",
              aoi:  fa?"بکشید تا یک مستطیل محدوده ترسیم شود.":"Drag to draw a rectangle AOI." }[tool];
  document.getElementById("toolHintText").textContent = state.tool ? t : "";     // drawing is over: show only the result
}
function stopTool(){
  state.tool = null;
  map.off("click", toolClick);
  map.off("dblclick", toolDblClick);
  map.off("mousedown", aoiDown);
  map.off("touchstart", aoiDown);
  map.getCanvas().style.touchAction = "";
  document.getElementById("toolFinish").classList.add("hidden");
  map.dragPan.enable();
  map.doubleClickZoom.enable();
  map.getCanvas().style.cursor = "";
  document.querySelectorAll(".tool-btn").forEach(b=> b.classList.remove("active"));
  setHintText(sketch.type);
}
function clearTool(){
  stopTool();
  sketch.type = null;
  sketch.coords = [];
  document.getElementById("toolResult").textContent = "";
  document.getElementById("toolExport").classList.add("hidden");
  state.aoiGeoJSON = null;
  if (map.getSource("sketch-src")) map.getSource("sketch-src").setData(emptyFC());
  document.getElementById("toolHint").classList.add("hidden");
}

function toolClick(e){
  sketch.coords.push([e.lngLat.lng, e.lngLat.lat]);
  refreshSketchLayers();
  updateMeasureResult();
}
function toolDblClick(e){
  if (sketch.coords.length) sketch.coords.pop();
  refreshSketchLayers();
  updateMeasureResult();
  stopTool();
}
function updateMeasureResult(){
  const pts = sketch.coords, fa = state.lang==="fa";
  let txt = "";
  if (sketch.type==="line" && pts.length>=2)      txt = (fa?"طول: ":"Length: ") + fmtLen(lengthKm(pts));
  else if (sketch.type==="area" && pts.length>=3) txt = (fa?"مساحت: ":"Area: ") + fmtArea(ringArea(pts.concat([pts[0]])));
  else if (state.aoiGeoJSON)                      txt = (fa?"مساحت محدوده: ":"AOI area: ") + fmtArea(ringArea(state.aoiGeoJSON.geometry.coordinates[0]));
  document.getElementById("toolResult").textContent = txt;
}

// works with a mouse and with a finger
let aoiStart = null;
function aoiDown(e){
  if (e.originalEvent.touches && e.originalEvent.touches.length > 1) return;    // two fingers = zooming
  aoiStart = [e.lngLat.lng, e.lngLat.lat];
  state.aoiGeoJSON = null;
  map.on("mousemove", aoiMove);
  map.on("touchmove", aoiMove);
  window.addEventListener("mouseup", aoiUp);                                    // on window: the drag may end outside the map
  window.addEventListener("touchend", aoiUp);
  window.addEventListener("touchcancel", aoiUp);
}
function aoiMove(e){
  state.aoiGeoJSON = bboxPoly(aoiStart, [e.lngLat.lng, e.lngLat.lat]);
  refreshSketchLayers();
  updateMeasureResult();
}
function aoiUp(){
  map.off("mousemove", aoiMove);
  map.off("touchmove", aoiMove);
  window.removeEventListener("mouseup", aoiUp);
  window.removeEventListener("touchend", aoiUp);
  window.removeEventListener("touchcancel", aoiUp);
  if (!state.aoiGeoJSON) return;                                                // a click without dragging: keep waiting
  document.getElementById("toolExport").classList.remove("hidden");
  stopTool();
}
function bboxPoly(a,b){
  const x1=Math.min(a[0],b[0]), x2=Math.max(a[0],b[0]);
  const y1=Math.min(a[1],b[1]), y2=Math.max(a[1],b[1]);
  return { type:"Feature", properties:{ name:"AOI" },
    geometry:{ type:"Polygon", coordinates:[[[x1,y1],[x2,y1],[x2,y2],[x1,y2],[x1,y1]]] } };
}

document.querySelectorAll(".tool-btn").forEach(b=> b.onclick = ()=> startTool(b.dataset.tool));
document.getElementById("toolFinish").onclick = ()=>{
  const need = sketch.type==="area" ? 3 : 2;
  sketch.coords.length < need ? clearTool() : stopTool();
};
document.getElementById("toolCancel").onclick = clearTool;
document.getElementById("toolExport").onclick = ()=>{
  if (!state.aoiGeoJSON) return;
  downloadJSON({ type:"FeatureCollection", features:[state.aoiGeoJSON] }, "afgeohub_aoi.geojson");
};

map.on("mousemove", (e)=>{
  document.getElementById("coordText").textContent = e.lngLat.lng.toFixed(5) + ", " + e.lngLat.lat.toFixed(5);
});

/* ---------- helpers ---------- */
const RAD = Math.PI/180, EARTH = 6371008.8;   // metres
// length of a path in km (haversine)
function lengthKm(pts){
  let m = 0;
  for (let i=1; i<pts.length; i++){
    const [x1,y1] = pts[i-1], [x2,y2] = pts[i];
    const h = Math.sin((y2-y1)*RAD/2)**2 + Math.cos(y1*RAD)*Math.cos(y2*RAD)*Math.sin((x2-x1)*RAD/2)**2;
    m += 2*EARTH*Math.asin(Math.sqrt(h));
  }
  return m/1000;
}
// area of a closed ring in m² (on the sphere)
function ringArea(ring){
  let s = 0;
  for (let i=1; i<ring.length; i++){
    const [x1,y1] = ring[i-1], [x2,y2] = ring[i];
    s += (x2-x1)*RAD*(2 + Math.sin(y1*RAD) + Math.sin(y2*RAD));
  }
  return Math.abs(s*EARTH*EARTH/2);
}
// [[west,south],[east,north]] of a GeoJSON collection
function bboxOf(fc){
  const b = [[Infinity,Infinity],[-Infinity,-Infinity]];
  const walk = (c)=>{
    if (typeof c[0] !== "number") return c.forEach(walk);
    b[0][0]=Math.min(b[0][0],c[0]); b[0][1]=Math.min(b[0][1],c[1]);
    b[1][0]=Math.max(b[1][0],c[0]); b[1][1]=Math.max(b[1][1],c[1]);
  };
  fc.features.forEach(f=> f.geometry && walk(f.geometry.coordinates));
  return isFinite(b[0][0]) ? b : null;
}
// short message at the bottom of the map
let toastTimer;
function toast(text){
  const el = document.getElementById("toast");
  el.textContent = text; el.classList.remove("hidden");
  clearTimeout(toastTimer); toastTimer = setTimeout(()=> el.classList.add("hidden"), 5000);
}
const fmtLen = (km)=> km<1 ? Math.round(km*1000)+" m" : km.toFixed(2)+" km";
function fmtArea(m2){
  if (m2 < 1e4) return Math.round(m2)+" m²";
  if (m2 < 1e6) return (m2/1e4).toFixed(2)+" ha";
  return (m2/1e6).toFixed(2)+" km²";
}
function downloadJSON(obj, name){
  const blob = new Blob([JSON.stringify(obj,null,2)], {type:"application/json"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; document.body.appendChild(a); a.click();
  a.remove(); URL.revokeObjectURL(url);
}
const esc = (s)=> String(s).replace(/[&<>"]/g, c=>({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;" }[c]));

/* ---------- 10. UI wiring ---------- */
function hideLoading(){ document.getElementById("loading").classList.add("hidden"); }
setTimeout(hideLoading, 4000);        // the panel is usable even if the basemap is slow
// small screens: start with the map credits folded away
if (window.matchMedia("(max-width:820px)").matches)
  map.once("idle", ()=>{ const a = document.querySelector(".maplibregl-ctrl-attrib"); if (a){ a.classList.remove("maplibregl-compact-show"); a.removeAttribute("open"); } });

document.getElementById("sidebarToggle").onclick = ()=>{
  document.getElementById("sidebar").classList.toggle("collapsed");
  setTimeout(()=> map.resize(), 260);
};
document.querySelectorAll(".tab").forEach(t=> t.onclick = ()=>{
  document.querySelectorAll(".tab").forEach(x=>x.classList.remove("active"));
  document.querySelectorAll(".tab-panel").forEach(x=>x.classList.remove("active"));
  t.classList.add("active");
  document.getElementById("tab-"+t.dataset.tab).classList.add("active");
});
document.getElementById("search").addEventListener("input", (e)=> buildCatalog(e.target.value));
document.querySelectorAll(".lang-switch button").forEach(b=> b.onclick = ()=> setLanguage(b.dataset.lang));

const gal = document.getElementById("basemapGallery");
function buildGallery(){
  gal.innerHTML = "";
  Object.keys(BASEMAPS).forEach(k=>{
    const b = BASEMAPS[k];
    const opt = document.createElement("button");
    opt.className = "bm-opt" + (k===state.basemap?" active":"");
    opt.innerHTML = '<span class="bm-sw" style="background:'+b.sw+'"></span>'+esc(L(b.label));
    opt.onclick = ()=> switchBasemap(k);
    gal.appendChild(opt);
  });
}
function switchBasemap(k){
  if (k===state.basemap){ gal.classList.add("hidden"); return; }
  state.basemap = k;
  styleReady = false;
  map.setStyle(BASEMAPS[k].style, { diff:false });
  buildGallery();
  gal.classList.add("hidden");
}
document.getElementById("basemapBtn").onclick = ()=>{ buildGallery(); gal.classList.toggle("hidden"); };

// Escape closes whatever is open, one thing at a time
document.addEventListener("keydown", (e)=>{
  if (e.key !== "Escape") return;
  if (state.tool || sketch.type) clearTool();
  else if (!gal.classList.contains("hidden")) gal.classList.add("hidden");
  else if (state.detail) closeDetail();
  else hideInfo();
});

applyI18n();
