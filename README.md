# afgeohub: free GIS data and web map for Afghanistan

**afgeohub** is a free web map and geospatial data library for Afghanistan, starting with Kabul. You can look at land parcels, streets, city blocks, bus rapid transit (BRT) lines and zoning on one map, and download each dataset as a Shapefile. No account needed.

Made in Kabul by **Ahmad Mobasher Zhian**, urban planner and GIS specialist.

**[Open the map](https://www.spatialwhere.com/afgeohub/map)** | **[See all the data](https://www.spatialwhere.com/afgeohub/kabul)** | **[Home page](https://www.spatialwhere.com/afgeohub)**

![afgeohub web map of Kabul, Afghanistan, with satellite imagery and a list of GIS datasets](afgeohub/img/map.jpg)

## Kabul GIS datasets

| Dataset | What is inside | Source | License |
|---|---|---|---|
| [Kabul Parcels](https://www.spatialwhere.com/afgeohub/kabul/parcels) | 553,699 land parcels with area and land use (2019) | UN-Habitat | CC BY 4.0 |
| [Kabul Street Network](https://www.spatialwhere.com/afgeohub/kabul/streets) | 17,500 street centerlines, about 5,650 km | OpenStreetMap | ODbL |
| [Kabul Gozars](https://www.spatialwhere.com/afgeohub/kabul/gozars) | 633 neighborhood boundaries in 22 districts | Kabul Municipality | CC BY 4.0 |
| [Kabul Blocks](https://www.spatialwhere.com/afgeohub/kabul/blocks) | 27,312 city blocks with district, gozar and block codes | Kabul Municipality | CC BY 4.0 |
| [Kabul Boundary](https://www.spatialwhere.com/afgeohub/kabul/boundary) | The city boundary, about 1,030 km² | Kabul Municipality | CC BY 4.0 |
| [Kabul BRT Lines](https://www.spatialwhere.com/afgeohub/kabul/brt-lines) | Seven bus rapid transit corridors, about 240 km | Kabul Municipality | CC BY 4.0 |
| [Kabul BRT Stops](https://www.spatialwhere.com/afgeohub/kabul/brt-stops) | 190 stops along the seven corridors | Kabul Municipality | CC BY 4.0 |
| [Kabul District 4 Zoning](https://www.spatialwhere.com/afgeohub/kabul/zoning-district-4) | Land use plan with 1,668 zoned areas | Kabul Municipality | © Kabul Municipality |
| [Kabul District 16 Zoning](https://www.spatialwhere.com/afgeohub/kabul/zoning-district-16) | Land use plan with 490 zoned areas | Kabul Municipality | © Kabul Municipality |

Other cities in Afghanistan will follow.

## What you can do on the map

- Search the datasets and switch layers on and off
- Click a parcel, street or zone to see its details
- Measure distance and area
- Draw an area and export it as GeoJSON
- Switch between English and Dari

## دری

افگ‌جیوهاب یک نقشه و کتابخانهٔ رایگان دیتاهای مکانی افغانستان است که از کابل شروع شده است: نمرات، سرک‌ها، بلاک‌ها، گذرها، خطوط بس سریع‌السیر و پلان‌های زون‌بندی. ساختهٔ احمد مبشر ژیان، کابل.

## How it is built

MapLibre GL JS and PMTiles draw the map in the browser. Python makes the pages. There is no server to run.

| File or folder | What it is |
|---|---|
| `datasets.py` | The facts of every dataset |
| `build.py` | Makes the pages from `datasets.py` |
| `serve.py` | Shows the site on your own computer |
| `afgeohub/` | The website and the map |
| `display/` | Light files that the map draws |
| `load/` | ZIP files that people download |

To see it on your computer, run `python serve.py` and open http://localhost:5500/afgeohub/

To add a dataset:

1. Put the map file in `display/` and the ZIP in `load/`.
2. Add an `addToCatalog({...})` entry in `afgeohub/map/app.js`.
3. Add a `dict(...)` block in `datasets.py` and a picture in `afgeohub/img/` with the same name as its `slug`.
4. Run `python build.py`.

## How to cite

> Zhian, A. M. (2026). afgeohub: free GIS data for Afghanistan. https://www.spatialwhere.com/afgeohub

Please also name the source of the dataset you use. Each dataset page has its own citation.

## License

**Code, design and text:** © 2026 Ahmad Mobasher Zhian. All rights reserved. You may read the code and learn from it. Please ask before you reuse it.

**Data:** each dataset keeps the license of its source, shown in the table above and on its page.

The full text is in [LICENSE.txt](LICENSE.txt).

The maps are for study and planning. They do not prove who owns a plot or where a legal border runs.

## Developer

**Ahmad Mobasher Zhian**, urban planner and GIS specialist, Kabul, Afghanistan

[Portfolio](https://www.spatialwhere.com/portfolio/mobasher-zhian) | [LinkedIn](https://www.linkedin.com/in/ahmad-mobasher-zhian) | [ORCID](https://orcid.org/0009-0005-0113-6617) | [hoorzhian@gmail.com](mailto:hoorzhian@gmail.com)
