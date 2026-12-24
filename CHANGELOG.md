# Changelog

| Version | Date | Changes |
|---|---|---|
| 2.0.1 | 2026-12-24 | The protocol now starts by asking whether the groups were assigned at random, and stops there if they were. Adds an example of the data file check (20 checks on 17 real and planted files) and a blind test with and without the skill. |
| 2.0.0 | 2026-12-23 | First release in its own repository. Ten skills; the other 24 deep dives are reference files under them ([moves table](docs/moves.md)). No skill is hidden from Claude any more. Examples rewritten to be generic. Two long names shortened to fit the 64-character limit. Adds the held-out-cut deep dive. The data provenance verifier now keeps certificate checks on, never replaces or overwrites a file, and answers matches, differs or cannot tell with a tested script. New public-data example (UC Berkeley admissions). |
| 1.x | 2026 | Lived in [overnight-workflows](https://github.com/wan-huiyan/overnight-workflows) as the `observational-analysis-rigor` plugin. |
