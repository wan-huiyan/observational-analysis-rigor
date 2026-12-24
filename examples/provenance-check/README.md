# Does the data file check catch planted files?

Twenty checks on 17 files built from public data: 10 checks on 8 genuine files and 10 on 9
planted files (three files are checked twice, with other options or another copy of the source).
Each check was run once through `check_provenance.py`. The script is deterministic, so a second
run prints the same table.

```bash
python3 run.py        # offline, standard library only
```

| | Checks on planted files (10) | Checks on genuine files (10) |
|---|---|---|
| Right answer | 5 caught (differs) | 5 cleared (matches) |
| Wrong answer | 2 missed (matches) | 3 false alarms (differs) |
| Cannot tell | 3 | 2 |

Full table: [output.txt](output.txt).

## The misses

- One temperature raised by 0.4 passes, because the tolerance for temperature is 0.5.
- A made-up column passes when the run names only the real column with `--value`.
- Made-up later months, deleted months and a made-up column (with no `--value`) come back
  "cannot tell", not "differs". The script lists what is extra or missing, so read its lines,
  not only the result.

## The false alarms

- GDP as published in January 2024 differs from the December 2026 figures. The agency revised them.
- The same GDP rounded to one decimal differs, because no tolerance was given.
- A price index re-based to another year differs from the published base.

All three are real files. "Differs" means the file and this copy of the source disagree. It does
not mean the file was made up.

Also: the script cannot read the World Bank's JSON reply as it comes (case 9), so that reply has to
be reshaped to CSV first.

## What this does not show

- It tests the script, not whether Claude uses the skill well.
- The planted files were written by the same people who keep the script, with its rules in view.
  Twenty chosen checks are not a catch rate.
- Google Trends, the sampled source where invented data is most likely, is left out: getting a
  genuine download needs a browser.
- `--url` is not used here. `tests/provenance.test.mjs` runs it against a local server.

## Sources

Downloaded 2026-12-24 by [fetch.py](fetch.py). Each address and SHA-256 is in
[sources/manifest.json](sources/manifest.json), and `run.py` refuses to run on a file that differs
from the recorded one.

| File | Source | Terms |
|---|---|---|
| `gdp_as_of_*.csv` | US real GDP (series GDPC1, Bureau of Economic Analysis), two vintages from ALFRED, Federal Reserve Bank of St. Louis | US government data |
| `cpi.csv` | US consumer price index (series CPIAUCSL, Bureau of Labor Statistics), from FRED | US government data |
| `population.json` | World Bank, indicator SP.POP.TOTL, Iceland and New Zealand | CC BY 4.0 |
| `weather_*.json` | [Open-Meteo](https://open-meteo.com/) historical weather; two downloads for one place, one for another | CC BY 4.0 |

The MIT licence of this repository does not cover the files in `sources/`. The planted files are
built in a temporary folder by `run.py` and are not data about anything.
