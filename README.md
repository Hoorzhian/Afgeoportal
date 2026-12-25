# afgeohub

A free map and data library for Afghanistan, made in Kabul by **Ahmad Mobasher Zhian**.

Live: https://www.spatialwhere.com/afgeohub

## What is where

| File or folder | What it is |
|---|---|
| `datasets.py` | The facts of every dataset. Edit this one. |
| `build.py` | Makes the pages from `datasets.py`. Run `python build.py`. |
| `afgeohub/brand.css` | Colors, type and layout of the pages |
| `afgeohub/map/` | The map: `index.html`, `app.js`, `map.css` |
| `display/` | Light files that the map draws |
| `load/` | ZIP files that people download |
| `afgeohub/img/` | Logo and pictures |

The pages in `afgeohub/kabul/` and `afgeohub/index.html` are written by `build.py`. Do not edit them by hand.

## See it on your computer

    python serve.py

Then open http://localhost:5500/afgeohub/

## Add a dataset

1. Put the map file in `display/` and the ZIP in `load/`.
2. Add an `addToCatalog({...})` entry in `afgeohub/map/app.js`.
3. Add a `dict(...)` block in `datasets.py` and a picture in `afgeohub/img/` with the same name as its `slug`.
4. Run `python build.py`.

## Rights

© 2026 Ahmad Mobasher Zhian. All rights reserved. The code is public for reading and learning. Please ask before you reuse it: hoorzhian@gmail.com

Each dataset has its own source and license, shown on its page.
