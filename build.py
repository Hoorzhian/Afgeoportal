"""Builds the afgeohub pages from datasets.py.

Run it from this folder after you change datasets.py:   python build.py
It writes the home page, one page per city, one page per dataset, and sitemap.xml.
The map (afgeohub/map) is not touched: edit map/app.js by hand.
"""
import json
from html import escape
from pathlib import Path

from datasets import CITIES

# ---------- settings ----------
OUT = Path(__file__).parent / "afgeohub"
SITE = "https://www.spatialwhere.com"      # the domain that shows afgeohub
BASE = "/afgeohub"                          # the folder on that domain
VERSION = "3"                               # raise it when brand.css or a picture changes
AUTHOR = "Ahmad Mobasher Zhian"
AUTHOR_FA = "احمد مبشر ژیان"
PORTFOLIO = f"{SITE}/portfolio/mobasher-zhian"
PROFILES = {
    "GitHub": "https://github.com/Hoorzhian",
    "LinkedIn": "https://www.linkedin.com/in/ahmad-mobasher-zhian",
    "ORCID": "https://orcid.org/0009-0005-0113-6617",
}
PERSON = {
    "@type": "Person", "@id": f"{PORTFOLIO}#person", "name": AUTHOR, "alternateName": AUTHOR_FA,
    "jobTitle": "Urban planner and GIS specialist", "url": PORTFOLIO, "sameAs": list(PROFILES.values()),
}

# ---------- small helpers ----------
def e(text):
    return escape(str(text), quote=True)

def city_url(city):
    return f"{BASE}/{city['slug']}"

def data_url(city, item):
    return f"{BASE}/{city['slug']}/{item['slug']}"

def picture(name):
    return f"{BASE}/img/{name}.jpg?v={VERSION}"

def json_ld(data):
    text = json.dumps({"@context": "https://schema.org", **data}, ensure_ascii=False).replace("<", "\\u003c")
    return f'<script type="application/ld+json">{text}</script>'

def crumbs_ld(steps):
    return json_ld({"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i, "name": name, "item": SITE + url} for i, (name, url) in enumerate(steps, 1)]})

def save(url, html):
    folder = OUT / url.removeprefix(BASE).strip("/")
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "index.html").write_text(html, encoding="utf-8")

# ---------- the frame around every page ----------
ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 7h10v10M7 17 17 7"/></svg>'
SAVE_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11m-5-5 5 5 5-5M4 20h16"/></svg>'
ICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%231f3c88'/%3E%3C/svg%3E"
MAP_BUTTON = f'<a class="button" href="{BASE}/map">Open the map{ARROW}</a>'

def nav_link(url, name, current):
    here = ' aria-current="page"' if url == current else ""
    return f'<a href="{url}"{here}>{name}</a>'

def page(url, title, description, body, image="cover", extra=""):
    menu = "".join(nav_link(u, n, url) for u, n in [(BASE, "Home"), (f"{BASE}/kabul", "Data"), (f"{BASE}/map", "Map")])
    profiles = "".join(f'<a href="{u}">{n}</a>' for n, u in PROFILES.items())
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(description)}">
<meta name="author" content="{AUTHOR}">
<link rel="canonical" href="{SITE}{url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="afgeohub">
<meta property="og:url" content="{SITE}{url}">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(description)}">
<meta property="og:image" content="{SITE}{picture(image)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#1f3c88">
<link rel="icon" href="{ICON}">
<link rel="preload" href="{BASE}/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{BASE}/brand.css?v={VERSION}">
{extra}
</head>
<body>
<a class="skip" href="#main">Skip to the content</a>
<div class="topline"><div class="shell"><span>Free geospatial data for Afghanistan</span><a href="{PORTFOLIO}">By {AUTHOR}</a></div></div>
<header class="site-header"><div class="shell">
  <a class="word" href="{BASE}">afgeohub</a>
  <nav aria-label="Main">{menu}</nav>
  {MAP_BUTTON}
</div></header>
<main id="main">
{body}
</main>
<footer class="site-footer">
  <div class="shell main">
    <div>
      <a class="word" href="{BASE}">afgeohub</a>
      <p>Made in Kabul by {AUTHOR}, urban planner and GIS specialist.</p>
      <p lang="fa-AF" dir="rtl">افگ‌جیوهاب، ساختهٔ {AUTHOR_FA}، کابل</p>
    </div>
    <div class="links">
      <div><b>Explore</b><a href="{BASE}/map">Map</a><a href="{BASE}/kabul">Kabul data</a><a href="{SITE}">spatialwhere</a></div>
      <div><b>Developer</b><a href="{PORTFOLIO}">Portfolio</a>{profiles}</div>
      <div><b>Contact</b><a href="mailto:hoorzhian@gmail.com">hoorzhian@gmail.com</a><span>Kabul, Afghanistan</span></div>
    </div>
  </div>
  <div class="shell bottom"><span>© 2026 {AUTHOR}</span><span>For study and planning. The maps do not prove who owns a plot or where a legal border runs.</span></div>
</footer>
</body>
</html>
"""

# ---------- parts used on more than one page ----------
def hero(label, title, intro, button=""):
    return f"""<section class="page-hero"><div class="shell">
  <div><span class="eyebrow">{e(label)}</span><h1>{e(title)}</h1></div>
  <div><p>{e(intro)}</p>{button}</div>
</div></section>"""

def heading(label, title, side=""):
    return f'<div class="heading"><div><span class="eyebrow">{e(label)}</span><h2>{e(title)}</h2></div><div>{side}</div></div>'

def cards(city, items):
    return '<ul class="cards">' + "".join(f"""
  <li><a href="{data_url(city, d)}"><img src="{picture(d['slug'])}" alt="{e(d['image_alt'])}" width="1200" height="800" loading="lazy"><h3>{e(d['name'])}</h3><p>{e(d['summary'])}</p></a></li>""" for d in items) + "\n</ul>"

# ---------- the pages ----------
FEATURES = {
    "Browse": "Search the dataset list and switch layers on and off.",
    "Inspect": "Click any feature to see its attributes.",
    "Measure": "Measure distance and area directly on the map.",
    "Export": "Draw an area of interest and export it as GeoJSON.",
    "Download": "Download the source data as Shapefile.",
}

def home():
    title = f"afgeohub: Free GIS Data for Afghanistan by {AUTHOR}"
    description = f"afgeohub is a free map and data library for Afghanistan, made in Kabul by {AUTHOR}. Download parcels, streets, BRT lines, zoning and more."
    features = "".join(f"<li><h3>{name}</h3><p>{text}</p></li>" for name, text in FEATURES.items())
    starts = "".join(f'<p>Starting with <a class="text-link" href="{city_url(c)}">{e(c["name"])}: boundary, gozars, blocks, parcels, streets, BRT and zoning</a></p>' for c in CITIES[:1])
    body = hero("afgeohub", "Explore free, open-access geospatial data for Afghanistan",
                "Finding reliable spatial data in Afghanistan is hard. afgeohub gathers scarce geospatial data for Afghanistan in one place.", MAP_BUTTON) + f"""
<section class="shell section">
  <a class="shot" href="{BASE}/map"><img src="{picture('map')}" alt="afgeohub web map showing satellite imagery of Kabul and a list of datasets" width="1364" height="593" fetchpriority="high"></a>
</section>
<section class="shell block">
  {heading("The map", "What you can do")}
  <ul class="features">{features}</ul>
</section>
<section class="shell block">{starts}</section>
<section class="shell block dari" lang="fa-AF" dir="rtl"><h2>دسترسی رایگان به دیتاهای مکانی، برای آموزش، تحقیق و پلانگذاری</h2></section>
<section class="shell end"><p>Developed by <a href="{PORTFOLIO}">{AUTHOR}</a></p>{MAP_BUTTON}</section>"""
    catalog = json_ld({"@type": "DataCatalog", "name": "afgeohub", "description": description, "url": SITE + BASE, "creator": PERSON})
    save(BASE, page(BASE, title, description, body, extra=catalog))

def city_page(city):
    url = city_url(city)
    title = f"{city['name']} GIS Data: Free Shapefiles | afgeohub by {AUTHOR}"
    description = f"Free GIS data for {city['name']}, Afghanistan: parcels, blocks, gozars, streets, BRT and zoning as Shapefiles. Prepared for afgeohub by {AUTHOR}."
    body = hero("afgeohub", f"Free GIS data for {city['name']}, Afghanistan", f"From the city boundary down to single parcels, prepared by {AUTHOR}. Look at each dataset on the map, then take the Shapefile.", MAP_BUTTON) + f"""
<nav class="shell crumbs" aria-label="Breadcrumb"><a href="{BASE}">afgeohub</a> / {e(city['name'])}</nav>
<section class="shell block">
  {heading("The data", f"{len(city['datasets'])} datasets for {city['name']}", "<p>Each page shows what the data holds, its source and its license.</p>")}
  {cards(city, city['datasets'])}
</section>"""
    save(url, page(url, title, description, body, extra=crumbs_ld([("afgeohub", BASE), (city["name"], url)])))

def dataset_page(city, d):
    url = data_url(city, d)
    download = f"{BASE}/load/{d['download']}"
    license_name, license_url = d["license"]
    license_html = f'<a href="{license_url}">{e(license_name)}</a>' if license_url else e(license_name)
    title = f"{d['name']} Shapefile: Free Download | afgeohub"
    description = f"{d['summary']} Free Shapefile, prepared by {AUTHOR}."
    facts = {**d["facts"], "Source": d["source"]}
    facts_html = "".join(f"<div><dt>{e(k)}</dt><dd>{e(v)}</dd></div>" for k, v in facts.items())
    fields_html = "".join(f"<div><dt>{e(k)}</dt><dd>{e(v)}</dd></div>" for k, v in d["fields"].items())
    fields_block = f'<h2>Main fields</h2><dl class="facts">{fields_html}</dl>' if fields_html else ""
    others = [x for x in city["datasets"] if x is not d]
    at = city["datasets"].index(d)
    others = (others[at:] + others[:at])[:3]
    west, south, east, north = d["bbox"]
    more = f'<a class="text-link" href="{city_url(city)}">All {e(city["name"])} datasets</a>'
    body = hero("afgeohub dataset", d["name"], d["summary"]) + f"""
<nav class="shell crumbs" aria-label="Breadcrumb"><a href="{BASE}">afgeohub</a> / <a href="{city_url(city)}">{e(city['name'])}</a> / {e(d['name'])}</nav>
<section class="shell block detail">
  <img src="{picture(d['slug'])}" alt="{e(d['image_alt'])}" width="1200" height="800" fetchpriority="high">
  <div>
    <h2>About this data</h2>
    <p>{e(d['about'])}</p>
    <div class="actions"><a class="button" href="{download}" download>Download Shapefile ({e(d['size'])}){SAVE_ICON}</a><a class="button plain" href="{BASE}/map">Open the map{ARROW}</a></div>
    <h2>Details</h2>
    <dl class="facts">{facts_html}<div><dt>Prepared by</dt><dd><a href="{PORTFOLIO}">{AUTHOR}</a></dd></div><div><dt>License</dt><dd>{license_html}</dd></div></dl>
    {fields_block}
    <h2>How to cite</h2>
    <p>Zhian, A. M. (2026). {e(d['name'])} [Data set]. afgeohub. Source: {e(d['source'])}. {SITE}{url}</p>
  </div>
</section>
<section class="shell block dari" lang="fa-AF" dir="rtl"><h2>{e(d['name_fa'])}</h2><p>{e(d['summary_fa'])}</p><a class="button plain" href="{download}" download>دانلود</a></section>
<section class="shell block">
  {heading("More data", f"More GIS data for {city['name']}", more)}
  {cards(city, others)}
</section>"""
    record = {
        "@type": "Dataset", "name": d["name"], "alternateName": d["name_fa"], "description": f"{d['summary']} {d['about']}",
        "url": SITE + url, "image": SITE + picture(d["slug"]), "isAccessibleForFree": True,
        "creator": {"@type": "Organization", "name": d["source"]}, "maintainer": PERSON,
        "includedInDataCatalog": {"@type": "DataCatalog", "name": "afgeohub", "url": SITE + BASE},
        "distribution": {"@type": "DataDownload", "encodingFormat": "application/zip", "contentUrl": SITE + download},
        "spatialCoverage": {"@type": "Place", "name": f"{city['name']}, Afghanistan",
                            "geo": {"@type": "GeoShape", "box": f"{south} {west} {north} {east}"}},
    }
    if license_url:
        record["license"] = license_url
    extra = json_ld(record) + "\n" + crumbs_ld([("afgeohub", BASE), (city["name"], city_url(city)), (d["name"], url)])
    save(url, page(url, title, description, body, image=d["slug"], extra=extra))

def sitemap():
    urls = [BASE, f"{BASE}/map"]
    for city in CITIES:
        urls += [city_url(city)] + [data_url(city, d) for d in city["datasets"]]
    lines = "".join(f"  <url><loc>{SITE}{u}</loc></url>\n" for u in urls)
    (OUT / "sitemap.xml").write_text(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{lines}</urlset>\n', encoding="utf-8")
    return len(urls)

# ---------- run ----------
if __name__ == "__main__":
    home()
    for city in CITIES:
        city_page(city)
        for item in city["datasets"]:
            dataset_page(city, item)
    print(f"Done: {sitemap()} pages in the sitemap.")
