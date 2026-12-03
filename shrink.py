import geopandas as gpd

files = [
    "geojson/kabulBoundary.geojson",
    "geojson/kabulGozars.geojson",
    "geojson/kabulBlocks.geojson",
]

for f in files:
    gdf = gpd.read_file(f)
    gdf = gdf.to_crs("EPSG:4326")            # web maps need lon/lat
    gdf["geometry"] = gdf.simplify(0.0001)   # ~10 m tolerance; raise to 0.0005 if still big
    gdf.to_file(f, driver="GeoJSON")
    print(f, "→", len(gdf), "features, saved")