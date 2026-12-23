---
name: cohort-milestone-lift-is-funnel-position-not-effect
description: |
  Use when a cohort defined by a LATE-funnel milestone (form completed, trial started, first
  payment made, event attended, document received, onboarding finished) shows a strong raw outcome "lift"
  and someone wants to target or nudge it: "completers convert way higher, let's target them",
  "paid-once users stay at 90% so first payment is our best signal", "event attendees are 5x, build the
  card". The raw gap is usually funnel position plus composition, not effect. Decisive test: hold
  the confounders fixed in BOTH arms; a sign that flips across strata is the fingerprint. Also use
  to break a funnel down by a segment and find WHERE it acts, to check whether a ranking by rate
  has a real within-level residual or just mirrors level / stage / tier, and before turning a real
  early-stage lift into "prioritize this segment" ("these leads convert best, focus on them",
  "but doesn't that product only take a few?").
author: wan-huiyan + Claude Code
version: 2.0.0
---

# A late-funnel milestone cohort's raw "lift" is funnel position and composition, not effect

## Problem

A cohort is defined by a milestone members reach only after progressing down a funnel ("completed
the financing form", "submitted", "made a first payment", "attended the event"). Its raw outcome rate
dwarfs the comparison group, and the tempting action is "these convert higher, prioritise them".
That is almost always wrong: membership is **downstream of** the outcome being credited to it.

## Triggers

- The defining event happens late in the funnel.
- A raw gap that "looks great" and someone wants to ship, feature or nudge on it.
- The comparison group silently includes people who **cannot** have the milestone (a region where
  the form does not exist; records that never reached the step that precedes it).

## The matched-grain test, before any action is framed

1. **Name both confounds.** Composition: does the comparison group contain a group that
   structurally cannot have the milestone? Funnel position: is the milestone reached only after a
   step the cohort therefore over-represents?
2. **Hold them fixed in BOTH arms and recompute.** Restrict cohort and comparison to the same
   composition slice and the same funnel stage. If the gap collapses or flips, it was composition
   or position.
3. **Check the sign across strata.** Compute the within-stage gap at several stages. A sign that
   swings (say -3, -8, +5 points) is the fingerprint of leftover composition, not an effect in any
   direction.
4. **Distrust the flattering cut.** If the only cut that stays positive conditions on a variable
   that exists for the cohort arm alone and nearly stands in for the outcome (a "record is live
   this period" flag), reject it: that is conditioning one arm on the outcome.
5. **Use realised labels, not predicted scores,** and check whether the model already prices the
   milestone. If the matched-grain score gap vanishes or reverses, no new feature is warranted.
6. **Reframe the action.** With no defensible lift, present the cohort as a **process-eligibility
   fact** ("approved, form on file: ready for the next step"), true by construction, needing no
   conversion claim. Copy must not imply "prioritise because they convert". Tighten the cohort to
   the live work queue (current period, not already decided).

## Verification

- Raw gap large, matched-grain gap near zero or unstable in sign: composition confirmed.
- A positive that survives only under one-sided or outcome-adjacent conditioning: reject.
- Realised backtest and predicted-score orderings disagree: cite neither as an effect.

## Example (made-up numbers)

Raw: customers with the financing form completed convert at 20% against 12% without. Hold
eligibility fixed in both arms and the gap is about zero; within a fixed stage its sign flips from
stratum to stratum. Part of the raw gap came from the completed arm being implicitly restricted to
live records, a filter the other arm never received. Verdict: no defensible lift. Say "form on file,
ready for the next step", for open records in the current period.

## Notes

- The two confounds compound: strip composition first, then funnel position.
- "Made a first payment, so 90% complete" is the purest case: the milestone is almost the outcome.
- The opposite trap, where a cohort **definition hides** signal, is
  [a NULL bucket hiding progressors](../measure-snapshot-feature-pit-leak-rate-from-history/references/null-bucket-hides-progressors-in-snapshot-training.md).

## Going further

- [Conditional funnel by segment](references/conditional-funnel-by-segment-within-level.md): find where in the funnel a segment acts.
- [Event floor and anchor split](references/within-stratum-residual-event-floor-anchor-split.md): is there a real residual inside one level?
- [Downstream capacity check](references/funnel-stage-lift-needs-downstream-capacity-check.md): the lift is valid; does it license the decision?
