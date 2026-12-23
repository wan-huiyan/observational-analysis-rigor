# Re-deriving a number to the digit confirms its value, not its meaning

**Read this when** your recomputed number matches exactly and you are about to call the claim verified.

## Problem
You independently recompute a subagent's (or doc's, or PR's) number from raw, it matches **exactly**,
and you mark the finding verified. But every failure mode in a numbers-heavy analysis is not arithmetic —
it is **semantic**: the value is right, the **label / cohort / conditioning / denominator** attached to it
is wrong. Re-derive-to-the-digit is built to catch arithmetic; it **cannot** catch "correct number, wrong
meaning," because when you reproduce the value you reproduce it *under the producer's framing* — you confirm
the framing instead of testing it.

## Context / Trigger conditions
- You re-ran the query/computation, got the same value, and are about to call it confirmed.
- Verifying analysis findings, fairness/subgroup stats, dashboard chart values, funnel/conversion rates —
  anything where a number is paired with a noun-phrase.
- Folding subagent-reported numbers into a ledger, dashboard, or client-facing deliverable.
- A re-derivation matched, but an adversarial reader (advisor / second subagent / the user) reads the same
  number to mean something different.

## Solution
For each number you're about to trust, verify the **meaning**, not just the value, against the source:
1. **Label** — does the noun-phrase match what was computed? (e.g. `~30%` was reported as an *engagement
   rate*; the source query computed *purchase-rate-among-the-engaged* — same digits, opposite meaning.)
2. **Cohort** — over what population? (e.g. an "early-cohort" purchase figure paired in one sentence with an
   "all-cohort" engagement figure — a **cohort seam**; the subgroup `n` that doesn't reconcile is the tell.)
3. **Conditioning / denominator** — rate of what over what? `X|Y` vs `X|Z`; marginal vs within-stratum;
   forward-only vs gross; not-engaged→engaged progression vs a single rate.
4. **Provenance** — is the label traceable to the source query/CSV, or only to the producer's prose summary?
   Prose summaries are where the relabel happens; read the analyze.py / SQL / state CSV, not the README's
   one-line gloss.
5. Treat **disagreement from any adversarial reader** as a meaning-bug until reconciled — don't assume your
   matching digits settle it.

## Verification
You've actually verified the claim (not just the arithmetic) when you can state, from the source: the exact
label, the cohort/filters, and the conditioning/denominator — and they match how the number is used on the
surface it lands. If you can only say "the value reproduces," you have verified nothing about the claim.

## Notes
- This is the structural complement to [verifier re-derives from raw](verifier-rederive-from-raw-not-the-checked-artifact.md): that one says
  *re-derive from raw, not the artifact under test*; this one says *even a from-raw match only proves the
  value — separately interrogate the label/cohort/conditioning.*
- Strongest catch mechanism is an **adversarial reader who interprets the number independently** (advisor,
  a second subagent given the question not the number, the user). Convergence on a value ≠ convergence on
  meaning.
- Cheapest preventive: when a subagent reports `X% = <phrase>`, open its committed SQL/CSV and confirm the
  GROUP BY / WHERE / numerator-denominator literally produce that phrase before you propagate it.
