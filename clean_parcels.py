"""Makes a clean KabulParcels.zip:  python3 clean_parcels.py old.zip new.zip

Keeps only the 7 columns in KEEP, so "Remark" and the other 34 are gone. The shapes are not touched.
"""
import struct
import sys
import zipfile

KEEP = ["District", "Gozar", "Block", "Parcel", "Code", "Area", "Usage_Type"]


def clean_table(source, target):
    """Copy a .dbf table (the columns of a Shapefile) with only the KEEP columns."""
    start = source.read(32)
    count, header_size, row_size = struct.unpack("<IHH", start[4:12])
    header = source.read(header_size - 32)

    kept, position = {}, 1                       # byte 0 of every row is the "deleted" flag
    for i in range((header_size - 33) // 32):
        field = header[i * 32 : i * 32 + 32]     # 32 bytes describe one column
        name = field[:11].split(b"\0")[0].decode()
        if name in KEEP:
            kept[name] = (field, position, position + field[16])
        position += field[16]
    assert list(kept) == KEEP, f"columns not as expected: {list(kept)}"

    new_row_size = 1 + sum(end - begin for _, begin, end in kept.values())
    sizes = struct.pack("<IHH", count, 32 + 32 * len(kept) + 1, new_row_size)
    target.write(start[:4] + sizes + start[12:])
    target.write(b"".join(field for field, _, _ in kept.values()) + b"\r")

    for _ in range(count):
        row = source.read(row_size)
        assert len(row) == row_size, "the table ends too early"
        target.write(row[:1] + b"".join(row[begin:end] for _, begin, end in kept.values()))
    target.write(b"\x1a")
    return count


def main(old_path, new_path):
    with zipfile.ZipFile(old_path) as old, zipfile.ZipFile(new_path, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as new:
        files = {name.rsplit(".", 1)[-1].lower(): name for name in old.namelist() if not name.endswith(".xml")}
        for kind in ("shp", "shx", "prj", "cpg"):
            with old.open(files[kind]) as a, new.open(f"KabulParcels.{kind}", "w") as b:
                while piece := a.read(1 << 20):
                    b.write(piece)
        with old.open(files["dbf"]) as a, new.open("KabulParcels.dbf", "w") as b:
            count = clean_table(a, b)
    print(f"{count:,} parcels kept, columns: {', '.join(KEEP)}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
