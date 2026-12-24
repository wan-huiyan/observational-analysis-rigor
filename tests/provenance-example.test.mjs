/** The committed table of planted and genuine files is what the committed script prints today. */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { appendFileSync, cpSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DIR = join(ROOT, "examples/provenance-check");
const run = (script) => spawnSync("python3", ["-B", script], { encoding: "utf8" });

describe("provenance check example", () => {
  it("reproduces output.txt", () => {
    const result = run(join(DIR, "run.py"));
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, readFileSync(join(DIR, "output.txt"), "utf8"));
  });

  it("is summarised correctly in both READMEs", () => {
    const output = readFileSync(join(DIR, "output.txt"), "utf8");
    const count = (block, label) => Number(output.split(block)[1].match(new RegExp(`${label}[^\\n]*?(\\d+)`))[1]);
    const caught = count("planted files:", "caught");
    const missed = count("planted files:", "missed");
    const cleared = count("genuine files:", "cleared");
    const alarms = count("genuine files:", "false alarms \\(differs\\)");
    const own = readFileSync(join(DIR, "README.md"), "utf8");
    assert.ok(own.includes(`${caught} caught (differs)`) && own.includes(`${cleared} cleared (matches)`));
    assert.ok(own.includes(`${missed} missed (matches)`) && own.includes(`${alarms} false alarms (differs)`));
    const main = readFileSync(join(ROOT, "README.md"), "utf8").replace(/\s+/g, " ");
    assert.ok(main.includes(`caught ${caught} of 10 planted files, missed ${missed}`), "root README");
    assert.ok(main.includes(`${alarms} of 10 genuine files`), "root README");
  });

  it("refuses to run on a source file that is not the recorded download", () => {
    const tmp = mkdtempSync(join(tmpdir(), "provenance-"));
    const copy = join(tmp, "a/b"); // run.py looks for the checker two levels above its folder
    cpSync(DIR, join(copy, "provenance-check"), { recursive: true });
    appendFileSync(join(copy, "provenance-check/sources/cpi.csv"), "2024-01-01,1\n");
    const result = run(join(copy, "provenance-check/run.py"));
    rmSync(tmp, { recursive: true, force: true });
    assert.notEqual(result.status, 0);
    assert.equal(result.stdout, "");
  });
});
