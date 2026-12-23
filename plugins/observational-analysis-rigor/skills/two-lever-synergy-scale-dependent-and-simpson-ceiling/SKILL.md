---
name: two-lever-synergy-scale-dependent-and-simpson-ceiling
description: |
  Use when testing whether two binary levers or signals SYNERGIZE: "do A and B together beat the sum
  of their parts", "is the combination super-additive", "do the two signals interact", "do they
  stack / compound", "the interaction dissolves under controls", "joint cell beats the additive
  baseline", on a 2x2 of a binary outcome (convert, retain, click). Two traps flip the verdict:
  synergy depends on the scale (a real gap on the probability scale can be exactly zero on the
  odds scale), and a pooled difference-in-differences that disappears under a control can be a
  Simpson artifact when one stratum sits near a rate ceiling. Fit the odds-scale interaction AND
  report the additive contrast AND stratify before pooling; report the high-yield segment
  separately from the synergy claim.
author: wan-huiyan + Claude Code
version: 2.0.0
---

# Two-lever synergy is scale-dependent — and a pooled DiD can hide a Simpson ceiling

## Problem
You have a 2×2: two binary levers A and B, a binary outcome. The BOTH cell looks high and someone asks "is it
**super-additive** — do A and B synergize?" The naive test (observed BOTH rate minus additive prediction) gives a
positive gap and you're tempted to call it synergy. Two independent traps make that verdict unreliable, and they
pull in opposite directions, so you can talk yourself into *or* out of a real effect.

## Context / Trigger conditions
- A "do two signals/levers stack / compound / synergize / beat the sum of parts / show a super-additive interaction" question.
- A 2×2 (or factorial) on a binary outcome where the BOTH cell is well-populated.
- You're about to report "super-additive synergy" — or about to dismiss it because "it dissolves once I control for X".
- One arm/stratum has a high base rate (≳40–50%) — ceiling territory.

## Solution
1. **Name the scale — synergy is not scale-free.** Compute BOTH:
   - **Additive / risk-difference:** `DiD = (p11 − p10) − (p01 − p00)`, with `SE = sqrt(Σ p(1−p)/n)` over the 4 cells.
   - **Multiplicative / odds:** fit `logit(y ~ A * B)` and read the `A:B` interaction term.
   A positive additive DiD with an odds-scale interaction ≈ 0 means the levers stack **multiplicatively** (independent
   on the odds scale) — that is NOT "super-additive synergy," it's "two independent levers." Sanity check: a
   *no-interaction* logit's predicted BOTH rate will match the observed BOTH rate almost exactly when it's truly multiplicative.
2. **Stratify before you pool — guard against the Simpson ceiling.** Before concluding "the interaction dissolves under
   control for confounder C," fit the interaction WITHIN each level of C. A stratum whose base rate is near a ceiling
   *cannot* stack additively (you can't add the same points to a 50% rate as easily as to a 5% one), so it tends to show a
   **negative** additive interaction that cancels a real positive one from a low-base stratum in the pool. A pooled
   interaction that flips to null under a control, where the control's strata straddle a ceiling, is a Simpson artifact —
   not evidence the synergy is confounded away.
3. **Separate the SEGMENT from the SYNERGY.** The robust, decision-relevant fact is almost always the **segment**: the
   BOTH cell's yield (e.g. "30% against a 10% baseline, holds out of sample"; made-up numbers). Report that as the finding. Report the
   **synergy** (super-additivity) separately and honestly — it is usually borderline and scale-dependent, and you
   rarely need it to act (the targeting list is the value, not the synergy).

## Verification
- Re-fit the no-interaction logit and confirm its predicted BOTH rate ≈ observed BOTH rate (→ multiplicative, odds-interaction ≈ 0).
- Confirm the additive DiD's sign/significance WITHIN the low-base stratum, not just pooled.
- Check whether any stratum's base rate is ≳45% before trusting a pooled "dissolves under control".

## Notes
- This was surfaced by an adversarial verifier re-deriving from raw — exactly the kind of scale/Simpson error a single
  pass misses. When a synergy claim is load-bearing, have an independent agent re-fit on both scales and stratify.
- "Multiplicative" (constant odds ratio for B regardless of A) is the usual null for independent levers; report it as
  "they stack independently," not "no effect."
- The segment can be operationally great even with zero synergy — don't let a null interaction bury a real targeting cohort.
