/** Manifests, every skill's frontmatter, every link, and the table of old skill names. */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const NAME = "observational-analysis-rigor";
const PLUGIN = join(ROOT, "plugins", NAME);
const SKILLS = join(PLUGIN, "skills");
const json = (p) => JSON.parse(readFileSync(join(ROOT, p), "utf8"));
const skills = readdirSync(SKILLS);
const markdown = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? markdown(join(dir, e.name)) : e.name.endsWith(".md") ? [join(dir, e.name)] : [],
  );

// The 36 names the skills had in the old plugin (both spellings of the two renamed ones).
const OLD_NAMES = `amplifying-an-existing-number-is-a-provenance-recheck-trigger
blind-rederive-pass-when-orchestrator-already-read-the-answer cohort-broadening-event-source-scope-leak
cohort-milestone-lift-is-funnel-position-not-effect conditional-funnel-by-segment-within-level
coverage-limited-join-validate-unbiased-before-trusting data-provenance-verifier
differentiator-scoping-by-provenance-not-signal finding-verification-live-bq-triple-probe
frozen-cohort-rebucket-newer-model-contemporaneity-leak funnel-lever-vs-predictor-deleaked-forward-gap
funnel-stage-lift-needs-downstream-capacity-check held-out-cut-tuned-on-its-own-errors-manufactures-the-lift
measure-snapshot-feature-pit-leak-rate-from-history metric-window-spec-needs-event-time-distribution-probe
ml-feature-pit-derive-from-anchor-else-ablation-upper-bound near-absorbing-state-rate-deflated-by-snapshot-residue
null-bucket-hides-progressors-in-snapshot-training numeric-rederive-confirms-value-not-label-or-cohort
observational-analysis-rigor observational-version-comparison-confounded-by-time
pit-history-reconstruction-needs-canonical-code-source-of-truth
pit-panel-first-appearance-left-truncation-incident-anchor rebuild-transient-state-cohort-from-history
ship-the-correction-to-every-rendered-surface single-anchor-point-estimate-needs-range-framing
sister-cohort-high-overlap-inflates-aggregate-sum snapshot-churns-out-one-outcome-class-biases-the-rate
snapshot-feature-pit-leak-rate-measure-history-change-after-target
snapshot-transient-state-cohort-censors-outcome-use-ever-entered-from-history
stability-across-a-nuisance-sweep-selects-on-the-outcome target-leakage-guard-misses-transforms-of-the-target
two-lever-synergy-scale-dependent-and-simpson-ceiling two-quantities-compared-must-share-a-frame
verifier-rederive-from-raw-not-the-checked-artifact within-stratum-residual-event-floor-anchor-split`.split(/\s+/);

describe("versions and names", () => {
  const plugin = json(`plugins/${NAME}/.claude-plugin/plugin.json`);
  const market = json(".claude-plugin/marketplace.json");

  it("keeps the names existing commands use", () => {
    assert.equal(plugin.name, NAME);
    assert.equal(market.name, `wan-huiyan-${NAME}`);
    assert.equal(market.plugins[0].name, NAME);
  });

  it("has one version everywhere", () => {
    assert.equal(market.plugins[0].version, plugin.version);
    assert.equal(json("package.json").version, plugin.version);
    assert.match(readFileSync(join(ROOT, "CHANGELOG.md"), "utf8"), new RegExp(`\\| ${plugin.version.replaceAll(".", "\\.")} \\|`));
    for (const skill of skills) {
      const text = readFileSync(join(SKILLS, skill, "SKILL.md"), "utf8");
      assert.equal(text.match(/^version: (.+)$/m)?.[1], plugin.version, skill);
    }
  });
});

describe("skills", () => {
  it("there are ten", () => assert.equal(skills.length, 10, skills.join(", ")));

  for (const skill of skills) {
    it(`${skill}: frontmatter`, () => {
      const front = readFileSync(join(SKILLS, skill, "SKILL.md"), "utf8").match(/^---\n([\s\S]*?)\n---\n/)?.[1];
      assert.ok(front, "no frontmatter");
      assert.equal(front.match(/^name: (.+)$/m)?.[1], skill);
      assert.ok(skill.length <= 64, "name over 64 characters");
      assert.match(front, /^description: \|$/m);
      assert.doesNotMatch(front, /disable-model-invocation/, "a hidden skill cannot be routed to");
    });
  }

  it("descriptions fit the listing cap and none is broken by a line wrap", () => {
    const result = spawnSync("python3", [join(ROOT, "scripts/check_skill_descriptions.py"), ROOT, "--no-color"], { encoding: "utf8" });
    assert.equal(result.status, 0, result.stdout + result.stderr);
  });
});

describe("links", () => {
  const files = [...markdown(PLUGIN), join(ROOT, "README.md"), join(ROOT, "docs/moves.md")];
  const linked = new Set();

  it("every relative link points at a file", () => {
    let count = 0;
    for (const file of files) {
      for (const [, target] of readFileSync(file, "utf8").matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)) {
        if (/^https?:/.test(target)) continue;
        const path = resolve(dirname(file), target);
        assert.ok(existsSync(path), `${file.slice(ROOT.length + 1)} -> ${target}`);
        if (!file.endsWith("moves.md")) linked.add(path);
        count += 1;
      }
    }
    assert.ok(count > 40, `only ${count} links found`);
  });

  it("every reference file is linked from a skill or another reference", () => {
    const references = markdown(SKILLS).filter((f) => f.includes("/references/"));
    assert.ok(references.length >= 24);
    for (const file of references) assert.ok(linked.has(file), `not linked: ${file.slice(ROOT.length + 1)}`);
  });
});

describe("docs/moves.md", () => {
  const rows = [...readFileSync(join(ROOT, "docs/moves.md"), "utf8").matchAll(/^\| `([^`]+)` \|.*\[open\]\(([^)]+)\)/gm)];

  it("says where each of the 36 old names went", () => {
    assert.deepEqual(rows.map((r) => r[1]).sort(), [...OLD_NAMES].sort());
    for (const [, name, target] of rows) assert.ok(existsSync(join(ROOT, "docs", target)), name);
  });
});
