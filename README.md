# Observational analysis rigor

[![license](https://img.shields.io/github/license/wan-huiyan/observational-analysis-rigor)](LICENSE) [![Claude Code](https://img.shields.io/badge/Claude_Code-plugin-orange)](https://claude.com/claude-code)

**Nine checks before you say people who do X convert more.** A Claude Code plugin for analysts and
product people who read conversion, retention or cohort rates from data nobody randomised. It looks
for leaks, mix effects and reversed timing before a finding reaches anyone.

| # | Check | The trap |
|---|---|---|
| 1 | Rebuild each record as it was on the date, from history | today's values leaking into the past |
| 2 | Look at outcome date minus anchor date | the outcome came before the "cause" |
| 3 | Split pooled rates by the main structural axis | a mix effect (Simpson's paradox) |
| 4 | Adjust for it, with intervals | composition read as effect |
| 5 | Marker or lever? | intent sold as something you can push |
| 6 | Test a partial join for bias | the rows you cannot see are different |
| 7 | Re-derive each headline a second way | one construction, taken as fact |
| 8 | Keep a ledger: retire, reframe, reproduces | old figures still circulating |
| 9 | Fix every place the figure is shown | a corrected caption over an old chart |

## What check 3 looks like

UC Berkeley graduate admissions, 1973, the six largest departments (public data). Pooled, men are
admitted far more often. Split by department, that gap goes away:

```text
men    1198 of 2691 admitted =  44.5%
women   557 of 1835 admitted =  30.4%
gap (men minus women) = +14.2 points
women's admission rate is higher in 4 of 6 departments: A, B, D, F
common odds ratio (Mantel-Haenszel) = 0.90  (95% interval 0.77 to 1.06)
same department mix for both: men 38.7%, women 43.0%, gap -4.3 points  (95% interval -7.9 to -0.7)
4. Does one department carry that result? Leave department A out
same-mix gap = -0.1 points  (95% interval -4.1 to +3.9)
```

This is not a clean reversal: women's small lead after adjustment rests on one department.
Full report: [output.txt](examples/berkeley/output.txt). Run it yourself with
`python3 examples/berkeley/analyze.py` (standard library only; [data source](examples/berkeley/PROVENANCE.md)).

The script is a worked example of checks 3 and 4. It does **not** show that Claude answers better with the plugin than
without it. For that, see [With and without the skill](#with-and-without-the-skill): close to a tie.

## Install

In Claude Code, as two separate commands:

```
/plugin marketplace add wan-huiyan/observational-analysis-rigor
/plugin install observational-analysis-rigor@wan-huiyan-observational-analysis-rigor
```

Without plugins (copies all ten skills):

```bash
git clone --depth 1 https://github.com/wan-huiyan/observational-analysis-rigor.git /tmp/observational-analysis-rigor
mkdir -p ~/.claude/skills && cp -R /tmp/observational-analysis-rigor/plugins/observational-analysis-rigor/skills/. ~/.claude/skills/
```

Then ask: "check this cohort analysis before I send it", or "people who do X convert 3x more, is
that real?".

## Moving from the copy in overnight-workflows

This repository is now the only home of the plugin. The overnight-workflows marketplace installs it
from here: `claude plugin update observational-analysis-rigor@wan-huiyan-overnight-workflows` in a
terminal moves an old install to this version. To install it straight from this repository
instead, give the full name with `@` (the plugin has the same name in both). In Claude Code, one
command at a time:

```
/plugin marketplace add wan-huiyan/observational-analysis-rigor
/plugin install observational-analysis-rigor@wan-huiyan-observational-analysis-rigor
/plugin uninstall observational-analysis-rigor@wan-huiyan-overnight-workflows
```

If you installed the standalone data provenance verifier, it is included here too:

```
/plugin uninstall data-provenance-verifier@wan-huiyan-data-provenance-verifier
```

The overnight workflow plugins are separate and are not affected.

## The ten skills

| Skill | Use it for |
|---|---|
| [observational-analysis-rigor](plugins/observational-analysis-rigor/skills/observational-analysis-rigor/SKILL.md) | the nine checks; start here |
| [finding-verification-live-bq-triple-probe](plugins/observational-analysis-rigor/skills/finding-verification-live-bq-triple-probe/SKILL.md) | re-checking a published finding or a retraction |
| [funnel-lever-vs-predictor-deleaked-forward-gap](plugins/observational-analysis-rigor/skills/funnel-lever-vs-predictor-deleaked-forward-gap/SKILL.md) | what to **do** to move users to the next stage |
| [cohort-milestone-lift-is-funnel-position-not-effect](plugins/observational-analysis-rigor/skills/cohort-milestone-lift-is-funnel-position-not-effect/SKILL.md) | "completers convert far more" |
| [two-lever-synergy-scale-dependent-and-simpson-ceiling](plugins/observational-analysis-rigor/skills/two-lever-synergy-scale-dependent-and-simpson-ceiling/SKILL.md) | "do A and B work better together?" |
| [rebuild-transient-state-cohort-from-history](plugins/observational-analysis-rigor/skills/rebuild-transient-state-cohort-from-history/SKILL.md) | rates read off current status |
| [measure-snapshot-feature-pit-leak-rate-from-history](plugins/observational-analysis-rigor/skills/measure-snapshot-feature-pit-leak-rate-from-history/SKILL.md) | how much a "static" training feature leaks |
| [target-leakage-guard-misses-transforms-of-the-target](plugins/observational-analysis-rigor/skills/target-leakage-guard-misses-transforms-of-the-target/SKILL.md) | the outcome sneaking back in as a covariate |
| [observational-version-comparison-confounded-by-time](plugins/observational-analysis-rigor/skills/observational-version-comparison-confounded-by-time/SKILL.md) | "is the new version better?" from usage logs |
| [data-provenance-verifier](plugins/observational-analysis-rigor/skills/data-provenance-verifier/SKILL.md) | is this data file what it claims to be? |

Other deep dives are reference files under these skills. [Where each old skill went](docs/moves.md).

## The data file check

`data-provenance-verifier` includes a read-only script that compares a CSV or JSON file with a copy
from its source and answers **matches** (exit 0), **differs** (exit 1) or **cannot tell** (exit 3).
It always verifies certificates and never changes a file.

In [20 checks on 17 files built from public data](examples/provenance-check/README.md), 10 checks on
planted files caught 5, missed 2 and could not tell on 3. Of 10 checks on genuine files, 3 said
"differs": a revised series, a rounded copy and a re-based index. So "differs" is a reason to look, not proof.

## With and without the skill

Two questions, the first on the UC Berkeley admissions counts relabelled as sales leads, the second on invented figures: should budget move to the lead source with the higher close rate (no: the gap comes
from the regions each source covers), and should a subject line that won a random test go to everyone (yes)? Three runs
each, marked blind, out of 11:

| Model | With the skill | Without |
|---|---|---|
| Opus 5.6 | 11.0 | 10.3 |
| Sonnet 5.6 | 10.8 | 10.7 |

Close to a tie: current models spot this trap without help. The other checks were not tested this way.
[Task, answers and scores](proof/with-and-without/).

## Limits

- Much of the method assumes you can query event history, not only today's snapshot.
- The SQL examples are written for BigQuery.
- The checks find reasons to doubt a finding. Passing them does not make it causal; only an experiment does.

## Tests

`npm test` covers versions, skill frontmatter, links, the moves table, the example output and the
provenance script. It needs `python3` and `openssl`.

## License

MIT. The example data keeps [its own terms](examples/berkeley/PROVENANCE.md). History: [CHANGELOG.md](CHANGELOG.md).
