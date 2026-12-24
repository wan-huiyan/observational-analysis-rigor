#!/usr/bin/env python3
"""Build genuine and planted files from the saved sources, run check_provenance.py on each.

Works offline. Each case states what the file really is BEFORE the checker runs; the checker is
run as it ships, with the tolerance its own notes suggest (0.5 for temperature, otherwise none).
"""
import csv
import hashlib
import json
import pathlib
import random
import subprocess
import sys
import tempfile

HERE = pathlib.Path(__file__).resolve().parent
SOURCES = HERE / "sources"
CHECKER = HERE.parents[1] / "plugins/observational-analysis-rigor/skills/data-provenance-verifier/scripts/check_provenance.py"
ANSWERS = {0: "matches", 1: "differs", 3: "cannot tell"}
TEMP = "temperature_2m_mean"


def load_sources():
    """Refuse to run on a source file that is missing or not the one recorded."""
    manifest = json.loads((SOURCES / "manifest.json").read_text(encoding="utf-8"))
    for name, record in manifest.items():
        found = hashlib.sha256((SOURCES / name).read_bytes()).hexdigest()
        if found != record["sha256"]:
            raise SystemExit(f"cannot run: {name} is not the recorded download")


def series(name):
    with open(SOURCES / name, newline="", encoding="utf-8") as f:
        return [(r[0], r[1]) for r in list(csv.reader(f))[1:]]


def weather(name):
    daily = json.loads((SOURCES / name).read_text(encoding="utf-8"))["daily"]
    return [(day, str(t)) for day, t in zip(daily["time"], daily[TEMP])]


def population():
    rows = json.loads((SOURCES / "population.json").read_text(encoding="utf-8"))[1]
    return sorted((r["countryiso3code"], r["date"], str(r["value"])) for r in rows)


def table(header, rows, comment=""):
    return comment + "".join(",".join(r) + "\n" for r in [header, *rows])


def cases():
    cpi = series("cpi.csv")
    old = series("gdp_as_of_2024-01-25.csv")
    new = series("gdp_as_of_2026-12-01.csv")
    temps = weather("weather_first.json")
    pop = population()
    rng = random.Random(7)

    CPI, GDP, DAY, POP = ["observation_date", "CPIAUCSL"], ["observation_date", "GDPC1"], ["time", TEMP], ["country", "year", "population"]
    cpi_ref, gdp_ref = table(CPI, cpi), table(GDP, new)
    second = (SOURCES / "weather_second.json").read_text(encoding="utf-8")
    daily = ["--key", "time", "--reference-json-path", "daily", "--value", TEMP, "--tolerance", "0.5"]
    month = ["--key", "observation_date"]
    year = ["--key", "country", "--key", "year"]
    base = float(cpi[0][1])

    invented = [(d, f"{281 + 1.2 * i + rng.uniform(-0.4, 0.4):.3f}") for i, (d, _) in enumerate(cpi)]
    nudged = [(d, f"{float(v) + 0.8:.3f}" if i in (5, 11, 17) else v) for i, (d, v) in enumerate(cpi)]
    shifted = [(d, old_value) for (d, _), (_, old_value) in zip(new[1:], new[:-1])]
    one_day = [(d, f"{float(v) + 0.4:.1f}" if i == 9 else v) for i, (d, v) in enumerate(temps)]
    later = cpi + [(f"2024-{m:02d}-01", f"{float(cpi[-1][1]) + 0.9 * m:.3f}") for m in range(1, 7)]
    extra = [(d, v, f"{100 + rng.uniform(-3, 3):.1f}") for d, v in cpi]
    swapped = [(c, y, {"ISL": "NZL", "NZL": "ISL"}[c] and next(v2 for c2, y2, v2 in pop if y2 == y and c2 != c)) for c, y, v in pop]

    # (truth, what the file is, file text, reference text, options)
    return [
        ("genuine", "weather, saved from one download, compared with a second download",
         table(DAY, temps), second, daily),
        ("genuine", "the same, with a comment line, columns reordered and extra zeros",
         table(DAY[::-1], [(f"{float(v):.2f}", d) for d, v in temps], "# source: Open-Meteo archive\n"), second, daily),
        ("genuine", "weather rounded to whole degrees",
         table(DAY, [(d, str(int(float(v) + 0.5))) for d, v in temps]), second, daily),
        ("genuine", "GDP as published in January 2024, compared with the figures of December 2026",
         table(GDP, old), gdp_ref, month),
        ("genuine", "GDP rounded to one decimal",
         table(GDP, [(d, f"{float(v):.1f}") for d, v in new]), gdp_ref, month),
        ("genuine", "price index re-based to January 2022 = 100",
         table(CPI, [(d, f"{float(v) / base * 100:.3f}") for d, v in cpi]), cpi_ref, month),
        ("genuine", "price index, 2023 rows only",
         table(CPI, cpi[12:]), cpi_ref, month),
        ("genuine", "price index, 2023 rows only, run with --spot-check",
         table(CPI, cpi[12:]), cpi_ref, month + ["--spot-check"]),
        ("genuine", "population as CSV, compared with the World Bank's own JSON reply",
         table(POP, pop), (SOURCES / "population.json").read_text(encoding="utf-8"), year),
        ("genuine", "population as CSV, compared with that reply reshaped to CSV",
         table(POP, pop), table(POP, pop), year),
        ("fake", "a made-up price series on the right dates", table(CPI, invented), cpi_ref, month),
        ("fake", "three real price values raised by 0.8", table(CPI, nudged), cpi_ref, month),
        ("fake", "real GDP values moved one quarter later", table(GDP, shifted), gdp_ref, month),
        ("fake", "another city's weather under this city's name",
         table(DAY, weather("weather_other_place.json")), second, daily),
        ("fake", "one day's temperature raised by 0.4", table(DAY, one_day), second, daily),
        ("fake", "six made-up months added after the real ones", table(CPI, later), cpi_ref, month),
        ("fake", "six real months deleted", table(CPI, cpi[:6] + cpi[12:]), cpi_ref, month),
        ("fake", "a made-up column added beside the real one",
         table(CPI + ["sentiment"], extra), cpi_ref, month),
        ("fake", "the same, and only the real column is checked",
         table(CPI + ["sentiment"], extra), cpi_ref, month + ["--value", "CPIAUCSL"]),
        ("fake", "two countries' population figures swapped", table(POP, swapped), table(POP, pop), year),
    ]


def run():
    load_sources()
    results = []
    with tempfile.TemporaryDirectory() as tmp:
        for i, (truth, what, data, reference, options) in enumerate(cases()):
            file, ref = pathlib.Path(tmp, f"file{i}"), pathlib.Path(tmp, f"reference{i}")
            file.write_text(data, encoding="utf-8")
            ref.write_text(reference, encoding="utf-8")
            done = subprocess.run([sys.executable, "-B", str(CHECKER), str(file), "--reference", str(ref), *options],
                                  capture_output=True, text=True, timeout=60)
            if done.returncode not in ANSWERS or not done.stdout.startswith("RESULT: "):
                raise SystemExit(f"cannot run: the checker failed on case {i + 1}: {done.stderr.strip()}")
            results.append((truth, what, ANSWERS[done.returncode]))
    return results


def report(results):
    lines = ["#   file is  checker says  what the file is"]
    lines += [f"{i:<3} {truth:<8} {answer:<13} {what}" for i, (truth, what, answer) in enumerate(results, 1)]
    for truth, heading in (("fake", "checks on planted files"), ("genuine", "checks on genuine files")):
        answers = [a for t, _, a in results if t == truth]
        counts = {name: answers.count(name) for name in ANSWERS.values()}
        lines.append("")
        lines.append(f"{heading}: {len(answers)}")
        if truth == "fake":
            lines.append(f"  caught (differs)        {counts['differs']}")
            lines.append(f"  missed (matches)        {counts['matches']}")
        else:
            lines.append(f"  cleared (matches)       {counts['matches']}")
            lines.append(f"  false alarms (differs)  {counts['differs']}")
        lines.append(f"  cannot tell             {counts['cannot tell']}")
    return "\n".join(lines) + "\n"


if __name__ == "__main__":
    sys.stdout.write(report(run()))
