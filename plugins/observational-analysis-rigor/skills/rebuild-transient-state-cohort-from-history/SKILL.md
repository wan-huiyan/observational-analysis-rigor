---
name: rebuild-transient-state-cohort-from-history
description: |
  Use when a rate is read from a current-state snapshot. Main case: a "records CURRENTLY in a
  pending state -> did they advance?" cohort built with `WHERE status = X` comes back implausibly
  near zero (leads 'contacted' -> converted, tickets 'in progress' -> resolved, trials 'active' ->
  paid). A snapshot only keeps records still in X, so filtering on it conditions on the outcome not
  having happened. Fix: rebuild the cohort as ever-entered-X from the status-history or event log.
  Also use when: an accept, win or conversion rate comes from an upserted table that drops losers
  faster than winners (a rate that looks suspiciously high or clean); "X% never convert" figures
  disagree wildly, or "95% never move" is used as a baseline; a per-stage cohort takes each
  entity's first row in a daily panel and the effect comes out flipped or null.
author: wan-huiyan + Claude Code
version: 2.0.0
---

# A snapshot "currently in state X" cohort censors its own outcome — use ever-entered-X from history

## Problem
You want a panel for a mid-funnel step: "of the records in transient state **X**, which advanced to the
next state?" The obvious build is `WHERE snapshot.status = 'X'`, outcome = "reached the next state."
The outcome rate comes back **~0** (e.g. 1-3%), and you're tempted to conclude "almost nobody advances
from X" or "the data is broken."

Neither is true. **A snapshot only contains records that are STILL in X right now.** A record still in X
is, by definition, one that **hasn't resolved yet** — everything that entered X and then advanced has
*left* X and no longer matches `status = 'X'`. So filtering the snapshot on the transient state
**conditions on the outcome not having happened** (survivorship / right-censoring). The cohort is
structurally incapable of showing the advance you're measuring.

## Context / Trigger Conditions
- Cohort defined off **today's status field** of a snapshot table, where the status is a **transient /
  pending / in-flight** state (in-review, in-process, awaiting-X, contacted, trialing, pending), not a
  terminal one.
- Outcome = "did they move to the *next* state?" and the rate is implausibly low / near-zero.
- (Bitemporal tell) the question is "as-of when they were in X, did they go on to resolve?" but the data
  source only knows "are they in X *now*."

## Solution
1. **Reconstruct the cohort as EVER-ENTERED-X from the status-history / CDC / event-log table**, not the
   snapshot. The history table records transitions; select the records that ever had a transition
   *into* X (e.g. `New_Value = 'X'`, `to_status = 'X'`, an event `entered_X`). DISTINCT on the entity id.
2. **Join that cohort to the (immutable) outcome** — the terminal fact (decided / converted / resolved /
   paid), which is durable and not censored.
3. Now the cohort contains *both* the records that entered X and resolved *and* those still pending — a
   real outcome-bearing panel. The advance rate becomes plausible and the N is far larger than the
   snapshot-still-in-X count.
4. If no history/CDC table exists, you cannot build this cohort honestly from a snapshot — say so (don't
   report the censored ~0), and treat it as a data-availability bound.

## Verification
- The ever-entered-X advance rate matches the funnel's known base rates (sane, not ~0).
- N(ever-entered-X) ≫ N(snapshot status = X) — the gap is exactly the records that already resolved.
- Spot-check: a handful of records with `status != 'X'` *today* but a history row entering X, and confirm
  they have a real outcome.

## Notes
- This is the **cohort-definition** cousin of snapshot-feature point-in-time leakage: that trap is "a
  snapshot *feature* leaks the future"; this trap is "a snapshot *cohort filter on a transient state*
  erases the future." Both come from using today's snapshot to answer an as-of-then question.
- Terminal-state filters are fine (`status = 'paid'` is not censored — paid is an endpoint). The trap is
  specific to **transient** states records pass through.
- The same shape appears in sales pipelines (`stage = 'negotiation'`), support
  (`status = 'in_progress'`), subscriptions (`state = 'trialing'`), order fulfilment (`in_transit`).
- Sister traps, each with its own reference file:
  [one outcome class churns out of the snapshot](references/snapshot-churns-out-one-outcome-class-biases-the-rate.md),
  [the residue of a fast-draining state](references/near-absorbing-state-rate-deflated-by-snapshot-residue.md),
  [first appearance in a daily panel](references/pit-panel-first-appearance-left-truncation-incident-anchor.md).
  Also [NULL bucket hides progressors](../measure-snapshot-feature-pit-leak-rate-from-history/references/null-bucket-hides-progressors-in-snapshot-training.md).
  A NULL or blank status may mean "stalled part-way", not "never started": check before bucketing.
