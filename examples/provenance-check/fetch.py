#!/usr/bin/env python3
"""Download the source files used by run.py, and record where and when.

Run only to refresh the data: sources get revised, so a new download can change the results.
"""
import datetime
import hashlib
import json
import pathlib
import subprocess

HERE = pathlib.Path(__file__).resolve().parent
ALFRED = "https://alfred.stlouisfed.org/graph/alfredgraph.csv?id=GDPC1&cosd=2020-01-01&coed=2023-07-01&vintage_date="
METEO = ("https://archive-api.open-meteo.com/v1/archive?start_date=2023-06-01&end_date=2023-06-30"
         "&daily=temperature_2m_mean&timezone=UTC&latitude={}&longitude={}")
SOURCES = {
    "gdp_as_of_2024-01-25.csv": ALFRED + "2024-01-25",
    "gdp_as_of_2026-12-01.csv": ALFRED + "2026-12-01",
    "cpi.csv": "https://fred.stlouisfed.org/graph/fredgraph.csv?id=CPIAUCSL&cosd=2022-01-01&coed=2023-12-01",
    "population.json": "https://api.worldbank.org/v2/country/ISL;NZL/indicator/SP.POP.TOTL?date=2000:2022&format=json&per_page=100",
    "weather_first.json": METEO.format("51.48", "-0.45"),
    "weather_second.json": METEO.format("51.48", "-0.45"),
    "weather_other_place.json": METEO.format("55.95", "-3.19"),
}

manifest = {}
(HERE / "sources").mkdir(exist_ok=True)
for name, url in SOURCES.items():
    # curl, so the machine's own certificate store is used; verification stays on.
    body = subprocess.run(["curl", "--fail", "--silent", "--show-error", "--max-time", "30", url],
                          check=True, capture_output=True).stdout
    (HERE / "sources" / name).write_bytes(body)
    manifest[name] = {"url": url, "downloaded": datetime.date.today().isoformat(),
                      "sha256": hashlib.sha256(body).hexdigest()}
(HERE / "sources/manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
print(f"downloaded {len(manifest)} files")
