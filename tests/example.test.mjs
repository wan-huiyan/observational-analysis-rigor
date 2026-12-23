/** The committed example output is what the committed script prints from the committed data. */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DIR = join(ROOT, "examples/berkeley");
const run = (...args) => spawnSync("python3", ["-B", join(DIR, "analyze.py"), ...args], { encoding: "utf8" });

describe("Berkeley example", () => {
  it("reproduces output.txt", () => {
    const result = run();
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, readFileSync(join(DIR, "output.txt"), "utf8"));
  });

  it("is quoted correctly in the README", () => {
    const readme = readFileSync(join(ROOT, "README.md"), "utf8");
    const output = readFileSync(join(DIR, "output.txt"), "utf8").split("\n").map((l) => l.trim());
    const block = readme.match(/```text\n([\s\S]*?)```/);
    assert.ok(block, "README must quote the output in a text block");
    const lines = block[1].split("\n").map((l) => l.trim()).filter(Boolean);
    assert.ok(lines.length >= 6);
    for (const line of lines) assert.ok(output.includes(line), `not in output.txt: ${line}`);
  });

  for (const [label, damage] of [
    ["a cut-off file", (t) => t.split("\n").slice(0, 12).join("\n")],
    ["an empty file", () => ""],
    ["a changed count", (t) => t.replace(",512", ",513")],
  ]) {
    it(`exits 3 with no result on ${label}`, () => {
      const tmp = mkdtempSync(join(tmpdir(), "berkeley-"));
      const bad = join(tmp, "bad.csv");
      writeFileSync(bad, damage(readFileSync(join(DIR, "ucb_admissions.csv"), "utf8")));
      const result = run(bad);
      rmSync(tmp, { recursive: true, force: true });
      assert.equal(result.status, 3, result.stdout + result.stderr);
      assert.equal(result.stdout, "");
    });
  }
});
