# My dear python, I missed you so much, welcome back!
from pathlib import Path 
import json 
folder = Path(r"E:\project\webmapping\geojson")


with open('list.txt', 'w') as writer:
    for geojson in folder.iterdir():
        writer.write(geojson.name + "\n")  