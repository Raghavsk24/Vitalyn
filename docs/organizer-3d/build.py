"""Build the labelled 3D viewer from the four color STLs in cad/stl.

Usage (from the repository root):  python docs/organizer-3d/build.py
Rerun after the STLs are re-exported. Label positions below follow the
dimensions in cad/src/pill_organizer.scad.
"""

import base64
import json
import pathlib
import re
import struct

HERE = pathlib.Path(__file__).resolve().parent
STL = HERE.parents[1] / "cad" / "stl" / "smart_pill_organizer_full_print"
COLORS = {"blue": "#A7CDEF", "green": "#6EC293", "white": "#FFFFFF", "navy": "#282938"}
SCALE = 150  # stored units per mm (int16)

parts = []
for name, color in COLORS.items():
    text = (STL / f"pill_organizer_{name}.stl").read_text()
    values = [round(float(v) * SCALE)
              for row in re.findall(r"vertex\s+(\S+)\s+(\S+)\s+(\S+)", text)
              for v in row]
    data = base64.b64encode(struct.pack(f"<{len(values)}h", *values)).decode()
    parts.append({"color": color, "data": data})

# name, description, [x, y, z] in mm, views whose still image shows the label
labels = [
    ("Pill compartments (14)", "7 days by morning and evening, each 22 × 25 × 18 mm, with curved floors", [60, 61, 8], ["front"]),
    ("Day labels", "MON to SUN along the back of the tray", [167.2, 79.3, 20.4], ["front"]),
    ("AM / PM row labels", "AM is the back row, PM the front row", [7.3, 34, 20.4], ["front"]),
    ("Logo nameplate", "Raised Vitalyn logo on a white inlay", [90, 8, 20.4], ["front"]),
    ("Tray body", "One printed piece, about 180 mm wide and 144 mm deep", [150, 0, 8], ["front"]),
    ("Phone slot", "18 mm wide, for an iPhone 12 in a thick case", [40, 97, 18], ["front"]),
    ("Phone backrest", "Leans back 20°, 100 mm wide", [125, 123.5, 65], ["front", "back"]),
    ("Charging cable opening", "Drops through the slot floor and runs out the back", [89.9, 143.9, 6], ["back"]),
]
labels = [dict(zip(("name", "note", "at", "views"), row)) for row in labels]

html = (HERE / "template.html").read_text(encoding="utf-8")
html = html.replace("__PARTS__", json.dumps(parts)).replace("__LABELS__", json.dumps(labels))
html = html.replace("__SCALE__", str(SCALE))
(HERE / "pill-organizer.html").write_text(html, encoding="utf-8", newline="\n")
print("wrote", HERE / "pill-organizer.html")
