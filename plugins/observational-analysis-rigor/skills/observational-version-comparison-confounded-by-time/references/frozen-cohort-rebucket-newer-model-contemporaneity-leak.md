# Re-bucketing a frozen cohort with a newer model leaks through timing

**Read this when** two model versions are compared by re-scoring the same past cohort, or a new model's top bucket converts at about 100%.

## Problem

A **frozen-cohort matrix** fixes each record's score bucket at its first score after a start date,
then grades each bucket on a later transition (progression, purchase, renewal). The old model sorts
some steps weakly, so someone proposes: re-bucket the same cohort with the new model and recompute.

Done naively the new model looks spectacular: top bucket about **100%** on every forward step,
bottom about 0%. It is not predicting the outcome. It is reading it.

## Why it is a leak

The switch between versions happened once, on a date, so they scored in **near-disjoint windows**.
The old model scored early, a real forecast. The new model only ever scored late, at the same time
as or after the outcome it is graded on. If it reads current-state or point-in-time features that
record the outcome (payment status, conversion flag, stage reached), a record that already converted
scores high **because** it converted.

Three problems stack, and any one breaks the comparison:

1. **Disjoint windows:** "old against new" is partly "early against late".
2. **Prediction horizon of about zero:** the old bucket forecasts months ahead; the new one is
   graded on an outcome it can already see.
3. **Survivorship:** the newer cohort is usually a smaller subset (closed records no longer scored),
   with a different stage mix.

## The tell

- A forward rate of about 100% (or 0%) on a real population. A smooth gradient such as
  1.00 / 0.90 / 0.30 / 0.02 (made-up numbers) is a leak gradient, not sorting power.
- Print `MIN/MAX(score_date)` per `model_version`: they will not overlap.
- Direct check: what share of the new top bucket was **already at the outcome** on its new scoring
  date? About 100% means it is reading status.

## What to do

1. **Refuse the naive re-bucket as a version comparison.** Do not ship "the new model sorts the
   middle of the funnel better" from it.
2. **Keep the old model's columns.** Early score against later outcome is a clean forward measure.
   Weak sorting there is a real finding that motivates the question without answering it.
3. **Before blaming the model, separate the causes of flat columns:** steps almost everyone passes
   (say 98%) cannot be sorted by any model; steps decided by someone else (a manual approval) are
   expected to be weakly sorted; the step the model is meant to predict, with real variance, is where
   the question is still open, and where the leaky re-bucket cannot answer it.
4. **Run a matched-horizon backtest.** Score both versions at the **same** information cut-off, with
   a real forward window, on the population for which the step is defined, against the realised
   outcome from a closed period. Compare top-to-bottom spread, monotonicity and AUC. If the new model
   uses point-in-time features you can rebuild the early features and score it offline.

## Verification

- Score-date ranges per version are printed and shown to be disjoint.
- No forward rate of about 100% or 0% is treated as skill.
- The "already at the outcome when scored" share is reported.
- Any claim that one version is better comes from the matched-horizon backtest.

## Notes

- The same point-in-time features that leak when scored **late** are what make the clean backtest
  possible when scored **early**.
- Run the backtest as offline scoring only. Do not rebuild a training table or retrain to run it if a
  scheduler can promote models automatically.
- Parent: [version comparisons are confounded by time](../SKILL.md). A different problem is comparing
  two **cohorts** by predicted score, which can flip on realised outcomes because the model
  overweights an earlier version's feature pattern.
