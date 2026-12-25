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
VERSION = "1"                               # raise it when brand.css or a picture changes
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
def page(url, title, description, body, image="cover", extra=""):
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
<meta name="theme-color" content="#1F3C88">
<link rel="icon" type="image/svg+xml" href="{BASE}/img/logo.svg">
<link rel="preload" href="{BASE}/fonts/libre-franklin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{BASE}/brand.css?v={VERSION}">
{extra}
</head>
<body>
<a class="skip" href="#main">Skip to the content</a>
<header class="top">
  <a class="logo" href="{BASE}"><img src="{BASE}/img/logo.svg" alt="" width="38" height="38">afgeohub</a>
  <nav aria-label="Main">
    <a href="{BASE}/kabul">Data</a>
    <a href="{BASE}/map">Map</a>
    <a href="{BASE}#about">About</a>
  </nav>
</header>
<main id="main">
{body}
</main>
<footer class="collar">
  <p><strong>afgeohub</strong> is made in Kabul by <a href="{PORTFOLIO}">{AUTHOR}</a>.<br><span lang="fa-AF" dir="rtl">افگ‌جیوهاب، ساختهٔ {AUTHOR_FA}، کابل</span></p>
  <p>The maps here are for study and planning. They do not prove who owns a plot or where a legal border runs.</p>
  <p>Found a mistake, or have data to share? <a href="mailto:hoorzhian@gmail.com">Write to Ahmad</a>.<br>Shown on <a href="{SITE}">spatialwhere.com</a>.</p>
</footer>
</body>
</html>
"""

# ---------- parts used on more than one page ----------
def data_table(city, items):
    rows = "".join(f"""
    <tr>
      <td class="thumb"><a href="{data_url(city, d)}" tabindex="-1" aria-hidden="true"><img src="{picture(d['slug'])}" alt="" width="1200" height="800" loading="lazy"></a></td>
      <th scope="row"><a href="{data_url(city, d)}">{e(d['name'])}</a><span>{e(d['summary'])}</span></th>
      <td class="src"><b>Source</b> {e(d['source'])}</td>
      <td class="size"><b>Shapefile</b> {e(d['size'])}</td>
    </tr>""" for d in items)
    return f"""<table class="index">
    <thead><tr><td></td><th scope="col">Dataset</th><th scope="col">Source</th><th scope="col">Shapefile</th></tr></thead>
    <tbody>{rows}
    </tbody>
  </table>"""

def grouped_tables(city):
    groups = {}
    for d in city["datasets"]:
        groups.setdefault(d["group"], []).append(d)
    return "".join(f'\n  <h3>{e(name)}</h3>\n  {data_table(city, items)}' for name, items in groups.items())

# ---------- the pages ----------
def home():
    title = f"afgeohub: Free GIS Data for Afghanistan by {AUTHOR}"
    description = f"afgeohub is a free map and data library for Afghanistan, made in Kabul by {AUTHOR}. Download parcels, streets, BRT lines, zoning and more."
    cities = "".join(f"""
<section class="wrap" id="{c['slug']}">
  <h2>{e(c['name'])}</h2>
  <p class="lead">Kabul comes first, and other cities will follow. Open a dataset to see what is inside, where it comes from and how you may use it.</p>{grouped_tables(c)}
</section>""" for c in CITIES)
    profiles = ", ".join(f'<a href="{url}">{name}</a>' for name, url in PROFILES.items())
    body = f"""<section class="hero">
  <div class="title-block">
    <h1>Explore free, open-access geospatial data for Afghanistan</h1>
    <p>Look at it on the map, measure it, and take the Shapefile into your own GIS. No account needed. Made in Kabul by <a href="#about">{AUTHOR}</a>.</p>
    <p class="buttons"><a class="button" href="{BASE}/map">Open the map</a><a class="button plain" href="{BASE}/kabul">See the data</a></p>
    <p class="fa" lang="fa-AF" dir="rtl">دسترسی رایگان به دیتاهای مکانی، برای آموزش، تحقیق و پلانگذاری</p>
  </div>
  <figure class="sheet">
    <a href="{BASE}/map" aria-label="Open the map"><img src="{picture('kabul-sheet')}" srcset="{picture('kabul-sheet-small')} 950w, {picture('kabul-sheet')} 1900w" sizes="(max-width: 900px) 100vw, 62vw" alt="Map sheet of central Kabul with districts, blocks and streets" width="1900" height="1300" fetchpriority="high"></a>
    <figcaption>Central Kabul, drawn only from the data on afgeohub: blocks in pink, main streets in red, district lines in brown.</figcaption>
  </figure>
</section>
{cities}
<section class="wrap about" id="about">
  <h2>Who makes afgeohub</h2>
  <div>
    <p>I am {AUTHOR}, an urban planner and GIS specialist in Kabul. Good spatial data on Afghanistan is hard to find, and I kept running into that in my own work. So I built afgeohub to keep what exists in one place, free for everyone.</p>
    <p>You can see my other work in my <a href="{PORTFOLIO}">portfolio</a>, or find me on {profiles}.</p>
    <p lang="fa-AF" dir="rtl">من {AUTHOR_FA} هستم، پلان‌گذار شهری و متخصص GIS در کابل. پیدا کردن دادهٔ مکانی خوب در افغانستان آسان نیست، به همین دلیل افگ‌جیوهاب را ساختم تا این داده‌ها در یک جا و رایگان در دسترس همه باشد.</p>
  </div>
</section>"""
    catalog = json_ld({"@type": "DataCatalog", "name": "afgeohub", "description": description, "url": SITE + BASE, "creator": PERSON})
    save(BASE, page(BASE, title, description, body, extra=catalog))

def city_page(city):
    url = city_url(city)
    title = f"{city['name']} GIS Data: Free Shapefiles | afgeohub by {AUTHOR}"
    description = f"Free GIS data for {city['name']}, Afghanistan: parcels, blocks, gozars, streets, BRT and zoning as Shapefiles. Prepared for afgeohub by {AUTHOR}."
    body = f"""<section class="wrap first">
  <p class="crumbs"><a href="{BASE}">afgeohub</a> / {e(city['name'])}</p>
  <h1>Free GIS data for {e(city['name'])}</h1>
  <p class="lead">{len(city['datasets'])} datasets, from the city boundary down to single parcels, prepared by {AUTHOR}. Look at them on the map first, then take the Shapefile.</p>
  <p class="buttons"><a class="button" href="{BASE}/map">Open the map</a></p>{grouped_tables(city)}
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
    fields_block = f"<h2>Fields</h2><dl>{fields_html}</dl>" if fields_html else ""
    others = [x for x in city["datasets"] if x is not d]
    at = city["datasets"].index(d)
    others = (others[at:] + others[:at])[:3]
    west, south, east, north = d["bbox"]
    body = f"""<article class="wrap first">
  <p class="crumbs"><a href="{BASE}">afgeohub</a> / <a href="{city_url(city)}">{e(city['name'])}</a> / {e(d['name'])}</p>
  <h1>{e(d['name'])}</h1>
  <p class="lead">{e(d['summary'])}</p>
  <div class="record">
    <div>
      <figure class="sheet"><img src="{picture(d['slug'])}" alt="{e(d['image_alt'])}" width="1200" height="800" fetchpriority="high"></figure>
      <p class="about-data">{e(d['about'])}</p>
      <div class="fa" lang="fa-AF" dir="rtl"><h2>{e(d['name_fa'])}</h2><p>{e(d['summary_fa'])}</p></div>
    </div>
    <div>
      <p class="buttons"><a class="button" href="{download}" download>Download Shapefile ({e(d['size'])})</a><a class="button plain" href="{BASE}/map">Open the map</a></p>
      <h2>Details</h2>
      <dl>{facts_html}<div><dt>Prepared by</dt><dd><a href="{PORTFOLIO}">{AUTHOR}</a></dd></div><div><dt>License</dt><dd>{license_html}</dd></div></dl>
      {fields_block}
      <h2>How to cite</h2>
      <p class="cite">Zhian, A. M. (2026). {e(d['name'])} [Data set]. afgeohub. Source: {e(d['source'])}. {SITE}{url}</p>
    </div>
  </div>
  <h2>More data for {e(city['name'])}</h2>
  {data_table(city, others)}
</article>"""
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
