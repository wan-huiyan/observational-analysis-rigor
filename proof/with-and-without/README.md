# With and without the skill

| Test | Model | With the skill | Without | Out of |
|---|---|---|---|---|
| [leads-and-reminders](leads-and-reminders/) | Sonnet 5.6 | 10.8 | 10.7 | 11 |
| [leads-and-reminders](leads-and-reminders/) | Opus 5.6 | 11.0 | 10.3 | 11 |

Each score is the average of three runs, each marked by two markers. With three runs a side, a gap under a point can be chance.

## How it was run

- 24 December 2026, in Claude Code subagents that do not load the author's own settings.
- Both sides got the same task and files. The only difference: one side was first told to read `SKILL.md` as it was in version 2.0.0, as "a guide for this kind of work, use what helps".
- The scoring sheet was written before any of the runs published here. It was written by an agent that had read the skill, so it may favour what the skill looks for.
- Two Opus 5.6 agents marked the answers without being told which side wrote them. They got the answers in opposite orders.
- Every finished and marked run on these two models with this wording is published here, whichever way it went. A first round is not: its folder was named after the trap, which gave the answer away to both sides (Sonnet 5.6: 10.3 with the skill, 10.7 without; a smaller model: 8.7 and 9.7). A later round on the smaller model was stopped before it was marked.
- Question 1 compares two lead sources that were not assigned at random. Its figures are the public UC Berkeley 1973 admissions data with new labels. That is a well-known example, so a model may have seen it. Question 2 is a random split with invented figures.
- After the test, one line was added to the skill: the protocol does not apply when groups were assigned at random. The scores are from before that change.

## What is in each folder

- `task/`: what both sides were given
- `scoring-sheet.md`: the sheet the markers used
- `answers/`: all answers, named by model, side and run
- `marks.csv`: every score from both markers, in total and point by point, in the order of the scoring sheet
