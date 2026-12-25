<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>afgeohub map: free GIS data for Kabul</title>
<meta name="description" content="Explore, measure and download free GIS data for Kabul: boundaries, blocks, parcels, streets, BRT and zoning.">
<link rel="canonical" href="https://www.spatialwhere.com/afgeo/map/main.html">
<meta name="theme-color" content="#1f5130">
<meta property="og:title" content="afgeohub map: free GIS data for Kabul">
<meta property="og:description" content="Explore, measure and download free GIS data for Kabul.">
<meta property="og:image" content="https://www.spatialwhere.com/afgeo-map.png">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%231f5130'/%3E%3Cpath d='M16 6a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7z' fill='%23fff'/%3E%3Ccircle cx='16' cy='13' r='2.8' fill='%23e0882c'/%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preconnect" href="https://server.arcgisonline.com" crossorigin>
<link href="vendor/maplibre-gl.css?v=4.7.1" rel="stylesheet">
<link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;500;600;700&display=swap" rel="stylesheet">
<link href="styler.css?v=10" rel="stylesheet">
<script src="vendor/maplibre-gl.js?v=4.7.1" defer></script>
<script src="vendor/pmtiles.js?v=3.2.1" defer></script>
<script src="app.js?v=10" defer></script>
</head>
<body>

<!-- ===== Loading overlay ===== -->
<div id="loading"><div class="spinner"></div></div>

<!-- ===== Top bar ===== -->
<div id="topbar">
  <a href="index.html" class="icon-btn" title="Home" data-en-t="Home" data-fa-t="صفحهٔ اصلی" style="text-decoration:none;display:inline-flex;align-items:center;justify-content:center">&#8962;</a>
  <button id="sidebarToggle" class="icon-btn" title="Toggle panel" data-en-t="Show or hide the panel" data-fa-t="نمایش یا پنهان کردن پنل">&#9776;</button>
  <div class="top-brand">afgeohub</div>
  <div class="top-spacer"></div>
  <button id="basemapBtn" class="icon-btn" title="Basemap" data-en-t="Change the basemap" data-fa-t="تغییر نقشهٔ پایه">&#9635;</button>
  <div class="lang-switch">
    <button data-lang="en" class="active">EN</button>
    <button data-lang="fa">دری</button>
  </div>
</div>

<!-- ===== App body ===== -->
<div id="app">

  <!-- Sidebar -->
  <aside id="sidebar">
    <div class="tabs">
      <button class="tab active" data-tab="catalog" data-en="Catalog" data-fa="فهرست">Catalog</button>
      <button class="tab" data-tab="layers" data-en="Layers" data-fa="لایه‌ها">Layers</button>
      <button class="tab" data-tab="about" data-en="About" data-fa="درباره">About</button>
    </div>

    <div class="tab-panel active" id="tab-catalog">
      <div class="search-wrap">
        <input id="search" type="text" placeholder="Search datasets…" data-en-ph="Search datasets…" data-fa-ph="جستجوی داده‌ها…">
      </div>
      <div id="catalog"></div>
    </div>

    <div class="tab-panel" id="tab-layers">
      <div class="panel-hint" data-en="Active layers on the map. Toggle, fade, reorder." data-fa="لایه‌های فعال روی نقشه. روشن/خاموش، شفافیت، ترتیب.">Active layers on the map. Toggle, fade, reorder.</div>
      <div id="activeLayers"><div class="empty" data-en="No layers added yet." data-fa="هنوز لایه‌ای افزوده نشده.">No layers added yet.</div></div>
    </div>

    <div class="tab-panel" id="tab-about">
      <h3 data-en="About afgeohub" data-fa="درباره افگ‌جیوهاب">About afgeohub</h3>
      <p data-en="afgeohub is an open geoportal for Afghanistan — a single place to discover, preview and download free geospatial data, and to run light analysis in the browser." data-fa="افگ‌جیوهاب یک جیوپورتال باز برای افغانستان است — جایی برای یافتن، پیش‌نمایش و دانلود دادهٔ مکانی رایگان و انجام تحلیل سبک در مرورگر.">afgeohub is an open geoportal for Afghanistan…</p>
      <h4 data-en="Tools" data-fa="ابزارها">Tools</h4>
      <ul class="about-list">
        <li data-en="Click any feature to identify it" data-fa="برای شناسایی، روی هر عارضه کلیک کنید">Click any feature to identify it</li>
        <li data-en="Measure distance and area" data-fa="اندازه‌گیری فاصله و مساحت">Measure distance and area</li>
        <li data-en="Draw an area of interest and export it as GeoJSON" data-fa="ترسیم محدودهٔ موردنظر و خروجی GeoJSON">Draw an area of interest and export it as GeoJSON</li>
      </ul>
      <div class="about-credit">
        <strong>Ahmad Mobasher Zhian</strong>
        <span data-en="Lead Developer &amp; Founder — Kabul, Afghanistan" data-fa="توسعه‌دهنده و بنیان‌گذار — کابل، افغانستان">Lead Developer &amp; Founder — Kabul, Afghanistan</span>
      </div>
    </div>
  </aside>

  <!-- Map + overlays -->
  <div id="map-wrap">
    <div id="map"></div>

    <!-- Basemap gallery -->
    <div id="basemapGallery" class="hidden"></div>

    <!-- Custom tools toolbar -->
    <div id="mapTools">
      <button class="tool-btn" data-tool="line" title="Measure distance" data-en-t="Measure distance" data-fa-t="اندازه‌گیری فاصله">&#128207;</button>
      <button class="tool-btn" data-tool="area" title="Measure area" data-en-t="Measure area" data-fa-t="اندازه‌گیری مساحت">&#9633;</button>
      <button class="tool-btn" data-tool="aoi" title="Draw area of interest" data-en-t="Draw AOI" data-fa-t="ترسیم محدوده">&#9641;</button>
    </div>

    <!-- Tool hint / result banner -->
    <div id="toolHint" class="hidden">
      <span id="toolHintText"></span>
      <span id="toolResult"></span>
      <button id="toolExport" class="mini-btn hidden" data-en="Export GeoJSON" data-fa="خروجی GeoJSON">Export GeoJSON</button>
      <button id="toolFinish" class="mini-btn" data-en="Finish" data-fa="پایان">Finish</button>
      <button id="toolCancel" class="mini-btn ghost" data-en="Cancel" data-fa="لغو">Cancel</button>
    </div>

    <!-- Identify / feature info -->
    <div id="infoPanel" class="hidden">
      <div class="info-head">
        <span data-en="Feature info" data-fa="اطلاعات عارضه">Feature info</span>
        <button id="infoClose" class="icon-btn sm" data-en-t="Close" data-fa-t="بستن">&times;</button>
      </div>
      <div id="infoBody"></div>
    </div>

    <!-- Dataset detail / download hub -->
    <div id="detailPanel" class="hidden">
      <div class="detail-head">
        <h3 id="detailTitle"></h3>
        <button id="detailClose" class="icon-btn sm" data-en-t="Close" data-fa-t="بستن">&times;</button>
      </div>
      <div id="detailBody"></div>
    </div>

    <!-- Coordinate readout -->
    <div id="toast" class="hidden" role="status"></div>
    <div id="coordbar"><span id="coordText">—</span></div>
  </div>
</div>
</body>
</html>
