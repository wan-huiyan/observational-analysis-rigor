#!/usr/bin/env python3
"""The pooled gap against the within-department gap: UC Berkeley admissions, 1973.

Standard library only. Reads ucb_admissions.csv beside this file and prints the
report that is committed as output.txt. Exit 3 if the data is not what
PROVENANCE.md describes, so a damaged file never produces a result.
"""
import csv
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
# Totals stated in R's documentation for the UCBAdmissions data set.
EXPECTED = {"Male": (1198, 2691), "Female": (557, 1835)}
Z = 1.959964


def load(path):
    """Return {dept: {sex: (admitted, applied)}}."""
    counts = {}
    with open(path, newline="", encoding="utf-8") as fh:
        for row in csv.DictReader(fh):
            cell = counts.setdefault(row["Dept"], {}).setdefault(row["Gender"], [0, 0])
            n = int(row["Freq"])
            cell[1] += n
            if row["Admit"] == "Admitted":
                cell[0] += n
    return {d: {s: tuple(v) for s, v in by_sex.items()} for d, by_sex in counts.items()}


def check(data):
    if sorted(data) != list("ABCDEF"):
        return False
    for sex, (admitted, applied) in EXPECTED.items():
        got = [data[d].get(sex, (0, 0)) for d in data]
        if (sum(a for a, _ in got), sum(n for _, n in got)) != (admitted, applied):
            return False
    return True


def odds_ratio(a, n1, c, n2):
    """Odds of admission, men over women, with a Woolf 95% interval."""
    b, d = n1 - a, n2 - c
    value = (a * d) / (b * c)
    se = math.sqrt(1 / a + 1 / b + 1 / c + 1 / d)
    return value, value * math.exp(-Z * se), value * math.exp(Z * se)


def mantel_haenszel(data):
    """Common odds ratio across departments, Robins-Breslow-Greenland interval."""
    r_sum = s_sum = pr = ps_qr = qs = 0.0
    for dept in sorted(data):
        a, n1 = data[dept]["Male"]
        c, n2 = data[dept]["Female"]
        b, d, n = n1 - a, n2 - c, n1 + n2
        r, s = a * d / n, b * c / n
        p, q = (a + d) / n, (b + c) / n
        r_sum += r
        s_sum += s
        pr += p * r
        ps_qr += p * s + q * r
        qs += q * s
    value = r_sum / s_sum
    var = pr / (2 * r_sum ** 2) + ps_qr / (2 * r_sum * s_sum) + qs / (2 * s_sum ** 2)
    se = math.sqrt(var)
    return value, value * math.exp(-Z * se), value * math.exp(Z * se)


def standardised_gap(data):
    """Men minus women, both re-weighted to the same department mix."""
    total = sum(n for by_sex in data.values() for _, n in by_sex.values())
    rates = {"Male": 0.0, "Female": 0.0}
    var = 0.0
    for by_sex in data.values():
        weight = sum(n for _, n in by_sex.values()) / total
        for sex, (a, n) in by_sex.items():
            p = a / n
            rates[sex] += weight * p
            var += weight ** 2 * p * (1 - p) / n
    gap = rates["Male"] - rates["Female"]
    return rates, gap, gap - Z * math.sqrt(var), gap + Z * math.sqrt(var)


def report(data):
    out = []
    men = [data[d]["Male"] for d in data]
    women = [data[d]["Female"] for d in data]
    a, n1 = sum(x for x, _ in men), sum(n for _, n in men)
    c, n2 = sum(x for x, _ in women), sum(n for _, n in women)
    value, low, high = odds_ratio(a, n1, c, n2)
    out += [
        "UC Berkeley graduate admissions, 1973, six largest departments",
        "",
        "1. Pooled: the finding as it is usually first stated",
        f"   men    {a:4d} of {n1:4d} admitted = {a / n1:6.1%}",
        f"   women  {c:4d} of {n2:4d} admitted = {c / n2:6.1%}",
        f"   gap (men minus women) = {(a / n1 - c / n2) * 100:+.1f} points",
        f"   odds ratio = {value:.2f}  (95% interval {low:.2f} to {high:.2f})",
        "",
        "2. Within each department (check 3: split by the main structural axis)",
        "   dept  applicants  men apply  women apply  men admitted  women admitted    gap",
    ]
    women_ahead = []
    for dept in sorted(data):
        am, nm = data[dept]["Male"]
        aw, nw = data[dept]["Female"]
        gap = (am / nm - aw / nw) * 100
        if gap < 0:
            women_ahead.append(dept)
        out.append(
            f"   {dept}     {nm + nw:6d}      {nm / n1:6.1%}      {nw / n2:6.1%}"
            f"        {am / nm:6.1%}          {aw / nw:6.1%}  {gap:+6.1f}"
        )
    value, low, high = mantel_haenszel(data)
    rates, gap, g_low, g_high = standardised_gap(data)
    out += [
        "   ('men apply' is the share of all male applicants who chose that department)",
        "",
        f"   women's admission rate is higher in {len(women_ahead)} of {len(data)} departments:"
        f" {', '.join(women_ahead)}",
        "",
        "3. Adjusted for department (check 4)",
        f"   common odds ratio (Mantel-Haenszel) = {value:.2f}  (95% interval {low:.2f} to {high:.2f})",
        f"   same department mix for both: men {rates['Male']:.1%}, women {rates['Female']:.1%},"
        f" gap {gap * 100:+.1f} points  (95% interval {g_low * 100:+.1f} to {g_high * 100:+.1f})",
        "",
        "4. Does one department carry that result? Leave department A out",
    ]
    rest = {d: v for d, v in data.items() if d != "A"}
    o_rest, o_low, o_high = mantel_haenszel(rest)
    _, gap_rest, r_low, r_high = standardised_gap(rest)
    out += [
        f"   common odds ratio = {o_rest:.2f}  (95% interval {o_low:.2f} to {o_high:.2f})",
        f"   same-mix gap = {gap_rest * 100:+.1f} points  (95% interval {r_low * 100:+.1f} to {r_high * 100:+.1f})",
        "",
        "What this supports",
        "   The pooled gap in favour of men does not survive the split by department.",
        f"   Women have the higher rate in {len(women_ahead)} departments of {len(data)}. The two adjusted summaries",
        "   disagree on whether women are ahead overall (the odds ratio interval includes no",
        "   difference, the same-mix gap interval does not), and that lead depends on",
        "   department A: without it both summaries sit at about no difference.",
        "   So: not 'men are favoured', and not a firm 'women are favoured' either.",
        "",
        "What it does not settle",
        "   Choice of department may itself be shaped by things these counts do not record.",
    ]
    return "\n".join(out) + "\n"


def main(argv):
    path = argv[1] if len(argv) > 1 else os.path.join(HERE, "ucb_admissions.csv")
    try:
        data = load(path)
        ok = check(data)
    except (OSError, KeyError, ValueError, csv.Error) as exc:
        print(f"could not read {path}: {exc}", file=sys.stderr)
        return 3
    if not ok:
        print(f"{path} does not match the documented totals; no result", file=sys.stderr)
        return 3
    sys.stdout.write(report(data))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
