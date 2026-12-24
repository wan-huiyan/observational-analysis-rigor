# With and without the skill

| Test | Model | With the skill | Without | Out of |
|---|---|---|---|---|
| [leads-and-reminders](leads-and-reminders/) | Sonnet 5.6 | 10.8 | 10.7 | 11 |
| [leads-and-reminders](leads-and-reminders/) | Opus 5.6 | 11.0 | 10.3 | 11 |

Each score is the average of three runs, each marked by two markers. With three runs a side, a gap under a point can be chance.

## How it was run

- 24 December 2026, in Claude Code subagents that do not load the author's own settings.
- Both sides got the same task and files. The only difference: one side was first told to read `SKILL.md` as of commit `c161bec`, as "a guide for this kind of work, use what helps".
- The scoring sheet was written before any run. It was written by an agent that had read the skill, so it may favour what the skill looks for.
- Two Opus 5.6 agents marked the answers without being told which side wrote them. They got the answers in opposite orders.
- Every run is published here, whichever way it went. An earlier round on a smaller model is left out, because it is no longer the kind of model people use for this.
- The figures are invented. Question 1 compares two lead sources that were not assigned at random; question 2 is a random split.
- After the test, one line was added to the skill: the protocol does not apply when groups were assigned at random. The scores are from before that change.

## What is in each folder

- `task/`: what both sides were given
- `scoring-sheet.md`: the sheet the markers used
- `answers/`: all answers, named by model, side and run
- `marks.csv`: every score from both markers
