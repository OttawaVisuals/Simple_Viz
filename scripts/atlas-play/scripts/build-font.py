"""Cuts Cinzel Bold (SIL Open Font Licence) down to the letters of European languages, for assets/atlas/.

    python scripts/build-font.py path/to/Cinzel      (the folder with static/Cinzel-Bold.ttf and OFL.txt)
"""
import json, sys
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

source, here = Path(sys.argv[1]), Path(__file__).resolve().parent
out = here.parents[2] / "assets" / "atlas"
out.mkdir(parents=True, exist_ok=True)
font = TTFont(source / "static/Cinzel-Bold.ttf")
cut = subset.Subsetter(subset.Options(layout_features=["*"]))
cut.populate(unicodes=[*range(0x20, 0x7F), *range(0xA0, 0x180), 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2026, 0x2212, 0xD7, 0xF7])
cut.subset(font)
font.flavor = "woff"
font.save(out / "cinzel-bold.woff")
(out / "cinzel-OFL.txt").write_text((source / "OFL.txt").read_text(encoding="utf-8"), encoding="utf-8")
names = {ch for c in json.loads((here.parent / "public/data/countries.json").read_text(encoding="utf-8"))["countries"] for ch in c["name"]}
print((out / "cinzel-bold.woff").stat().st_size // 1024, "KB. Letters missing from the font:", sorted(ch for ch in names if ord(ch) not in font.getBestCmap()))
