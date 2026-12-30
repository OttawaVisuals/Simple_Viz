"""Adds average years of schooling (UNDP, via Our World in Data) to public/data/countries.json for the mystery country clues.

    python -X utf8 scripts/add-schooling.py          (from scripts/atlas-play; reuses the download in data/raw)

It is kept outside `metrics` on purpose: a new entry there would join every question style and change the questions behind
daily trails and links that people already have.
"""
import csv, json, urllib.request
from pathlib import Path

YEAR = "2023"
SOURCE = "https://ourworldindata.org/grapher/years-of-schooling"
raw, target = Path("data/raw/clue-schooling.csv"), Path("public/data/countries.json")
if not raw.exists():
    raw.parent.mkdir(parents=True, exist_ok=True)
    request = urllib.request.Request(SOURCE + ".csv?csvType=full&useColumnShortNames=true", headers={"User-Agent": "Mozilla/5.0"})
    raw.write_bytes(urllib.request.urlopen(request, timeout=90).read())
values = {row["code"]: float(row["mys__sex_total"]) for row in csv.DictReader(raw.open(encoding="utf-8")) if row["year"] == YEAR and row["mys__sex_total"]}
data = json.loads(target.read_text(encoding="utf-8"))
missing = [c["id"] for c in data["countries"] if c["id"] not in values]
assert not missing, f"No {YEAR} value for {missing}"
for c in data["countries"]:
    c["schooling"] = round(values[c["id"]], 2)
data["clueSources"] = {"schooling": {"label": "Average years of schooling", "unit": "years", "year": YEAR, "source": "UNDP via Our World in Data", "url": SOURCE,
    "definition": "Average number of years of formal education among adults aged 25 and older, both sexes, not counting repeated years. From the Human Development Report 2026. Used only as a clue in “Which country is this?”."}}
target.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8", newline="\n")
print(len(data["countries"]), "countries, from", min(values[c["id"]] for c in data["countries"]), "to", max(values[c["id"]] for c in data["countries"]), "years")
