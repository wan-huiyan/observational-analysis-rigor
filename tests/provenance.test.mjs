/**
 * check_provenance.py: matches (exit 0), differs (exit 1), cannot tell (exit 3).
 * All data here is synthetic. Needs python3 and openssl; a missing tool fails
 * the test rather than skipping it.
 */
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFile, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = join(ROOT, "plugins/observational-analysis-rigor/skills/data-provenance-verifier/scripts/check_provenance.py");
const [MATCHES, DIFFERS, CANNOT] = [0, 1, 3];

let dir;
const write = (name, text) => {
  const path = join(dir, name);
  writeFileSync(path, text);
  return path;
};
const run = (args, env = {}) =>
  new Promise((done) => {
    execFile(
      "python3", [SCRIPT, ...args],
      { env: { ...process.env, NO_PROXY: "*", no_proxy: "*", ...env }, timeout: 40000 },
      (error, stdout, stderr) => done({ code: error ? error.code : 0, out: stdout + stderr }),
    );
  });
const csv = (values) => "day,temp\n" + values.map((v, i) => `d${i + 1},${v}`).join("\n") + "\n";
const TWELVE = [1.5, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const listen = (server) => new Promise((done) => server.listen(0, "127.0.0.1", () => done(server.address().port)));

before(() => { dir = mkdtempSync(join(tmpdir(), "provenance-")); });
after(() => { rmSync(dir, { recursive: true, force: true }); });

async function expect(code, local, source, extra = [], name = "case") {
  const data = write(`${name}-local.csv`, local);
  const ref = write(`${name}-source.csv`, source);
  const result = await run([data, "--reference", ref, "--key", "day", ...extra]);
  assert.equal(result.code, code, result.out);
  return result.out;
}

describe("matches", () => {
  it("identical values", async () => {
    assert.match(await expect(MATCHES, csv(TWELVE), csv(TWELVE)), /RESULT: matches[\s\S]*12 of 12/);
  });
  it("within tolerance", async () => {
    await expect(MATCHES, csv(TWELVE), csv(TWELVE.map((v) => v + 0.4)), ["--tolerance", "0.5"]);
  });
  it("a deliberate window with --spot-check", async () => {
    await expect(MATCHES, csv(TWELVE), csv(TWELVE.slice(0, 10)), ["--spot-check"]);
  });
  it("the same decimal written with float noise, and an unusual line separator inside a value", async () => {
    await expect(MATCHES, "day,temp\nd1,0.3\n", "day,temp\nd1,0.30000000000000004\n");
    await expect(MATCHES, "day,temp\nd1,a\u2028b\n", "day,temp\nd1,a\u2028b\n");
  });
  it("columnar JSON inside a section, and a CSV header comment", async () => {
    const data = write("h.csv", "# Source: synthetic\n" + csv([1, 2]));
    const ref = write("h.json", JSON.stringify({ daily: { day: ["d1", "d2"], temp: [1.0, 2.0] } }));
    const result = await run([data, "--reference", ref, "--key", "day", "--reference-json-path", "daily"]);
    assert.equal(result.code, MATCHES, result.out);
  });
});

describe("differs", () => {
  it("one changed value, and the file is left exactly as it was", async () => {
    const data = write("d.csv", csv(TWELVE));
    const ref = write("d-source.csv", csv(TWELVE.map((v, i) => (i === 3 ? 99 : v))));
    const hash = () => createHash("sha256").update(readFileSync(data)).digest("hex");
    const [before_, files] = [hash(), readdirSync(dir).sort()];
    const result = await run([data, "--reference", ref, "--key", "day"]);
    assert.equal(result.code, DIFFERS, result.out);
    assert.match(result.out, /RESULT: differs[\s\S]*d4 {2}temp: file 4, source 99/);
    assert.equal(hash(), before_, "the checked file changed");
    assert.deepEqual(readdirSync(dir).sort(), files, "a file was created, renamed or removed");
  });
  it("a gap larger than the noise band", async () => {
    await expect(DIFFERS, csv([10, 20]), csv([10, 29]), ["--noise", "3"]);
  });
  for (const [label, local, source] of [
    ["very small numbers", "1e-13", "9e-13"],
    ["long whole numbers one apart", "9007199254740993", "9007199254740992"],
    ["a code that lost its leading zero", "2134", "02134"],
  ]) {
    it(label, async () => { await expect(DIFFERS, `day,temp\nd1,${local}\n`, `day,temp\nd1,${source}\n`); });
  }
  it("a blank in the file where the source has a value", async () => {
    await expect(DIFFERS, "day,temp\nd1,\n", csv([1]));
  });
});

describe("cannot tell", () => {
  it("a small gap in a sampled source", async () => {
    assert.match(await expect(CANNOT, csv([10, 20]), csv([10, 22]), ["--noise", "3"]), /cannot tell/);
  });
  const good = csv(TWELVE);
  const cases = [
    ["empty source", good, ""],
    ["empty file", "", good],
    ["header only", "day,temp\n", good],
    ["source cut inside a row", good, "day,temp\nd1,1.5\nd2"],
    ["source cut inside a quote", good, 'day,temp\nd1,"1.5'],
    ["source cut between rows", good, csv(TWELVE.slice(0, 5))],
    ["file cut between rows", csv(TWELVE.slice(0, 5)), good],
    ["nothing but NaN", "day,temp\nd1,NaN\n", "day,temp\nd1,NaN\n"],
    ["no rows in common", good, "day,temp\nz1,1\n"],
    ["missing column", good, "day,other\nd1,1\n"],
    ["repeated key", good, "day,temp\nd1,1\nd1,2\n"],
    ["broken JSON", good, '[{"day": "d1", "temp": 1'],
    ["JSON that repeats a key", good, '[{"day": "d1", "temp": 1, "temp": 2}]'],
    ["an error page", good, "<html><body>Not found</body></html>\n"],
    ["blank source value", csv([1]), "day,temp\nd1,\n"],
    ["nothing but blanks", "day,temp\nd1,\n", "day,temp\nd1,\n"],
  ];
  for (const [label, local, source] of cases) {
    it(label, async () => { await expect(CANNOT, local, source); });
  }
  it("a spot check with too few rows", async () => {
    await expect(CANNOT, csv(TWELVE), csv(TWELVE.slice(0, 3)), ["--spot-check"]);
  });
  it("a file that is not there", async () => {
    const ref = write("r.csv", good);
    assert.equal((await run([join(dir, "nope.csv"), "--reference", ref, "--key", "day"])).code, CANNOT);
  });
  it("the file compared with itself", async () => {
    const data = write("self.csv", good);
    assert.equal((await run([data, "--reference", data, "--key", "day"])).code, CANNOT);
  });
  it("plain http to another machine", async () => {
    const data = write("p.csv", good);
    const result = await run([data, "--url", "http://example.invalid/x.csv", "--key", "day"]);
    assert.equal(result.code, CANNOT, result.out);
    assert.match(result.out, /https/);
  });
});

describe("fetching", () => {
  let server, port;
  before(async () => {
    server = http.createServer((req, res) => {
      const body = csv(TWELVE);
      if (req.url === "/ok") { res.writeHead(200, { "Content-Length": body.length }); res.end(body); }
      else if (req.url === "/chunked") { res.writeHead(200); res.write(body); res.end(); }
      else if (req.url === "/away") { res.writeHead(302, { Location: "http://example.invalid/x" }); res.end(); }
      else { res.writeHead(404); res.end("no"); }
    });
    port = await listen(server);
  });
  after(() => server.close());
  const at = async (path) => run([write("f.csv", csv(TWELVE)), "--url", `http://127.0.0.1:${port}${path}`, "--key", "day"]);

  it("reads a complete reply", async () => { assert.equal((await at("/ok")).code, MATCHES); });
  it("reads a chunked reply", async () => { assert.equal((await at("/chunked")).code, MATCHES); });
  it("cannot tell on an HTTP error", async () => { assert.equal((await at("/missing")).code, CANNOT); });
  it("will not follow a redirect off https", async () => {
    const result = await at("/away");
    assert.equal(result.code, CANNOT);
    assert.match(result.out, /non-HTTPS/);
  });

  for (const [label, head] of [
    ["a reply shorter than its declared length", "HTTP/1.1 200 OK\r\nContent-Length: 500\r\nConnection: close\r\n\r\n"],
    ["a reply with no length at all", "HTTP/1.1 200 OK\r\nConnection: close\r\n\r\n"],
  ]) {
    it(`cannot tell on ${label}`, async () => {
      const raw = net.createServer((socket) => socket.once("data", () => socket.end(head + csv(TWELVE))));
      const rawPort = await listen(raw);
      const result = await run([write("t.csv", csv(TWELVE)), "--url", `http://127.0.0.1:${rawPort}/`, "--key", "day"]);
      raw.close();
      assert.equal(result.code, CANNOT, result.out);
    });
  }
});

describe("certificates", () => {
  let server, port, cert;
  before(async () => {
    cert = join(dir, "cert.pem");
    const key = join(dir, "key.pem");
    execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1", "-subj", "/CN=localhost",
      "-addext", "subjectAltName=DNS:localhost,IP:127.0.0.1", "-keyout", key, "-out", cert], { stdio: "ignore" });
    server = https.createServer({ key: readFileSync(key), cert: readFileSync(cert) }, (req, res) => {
      const body = csv(TWELVE);
      res.writeHead(200, { "Content-Length": body.length });
      res.end(body);
    });
    port = await listen(server);
  });
  after(() => server.close());
  const fetchWith = (env) =>
    run([write("s.csv", csv(TWELVE)), "--url", `https://localhost:${port}/x.csv`, "--key", "day"], env);

  it("rejects a certificate nobody signed", async () => {
    const result = await fetchWith({});
    assert.equal(result.code, CANNOT, result.out);
    assert.match(result.out, /CERTIFICATE_VERIFY_FAILED/);
  });
  it("accepts the same server once its certificate is trusted (control)", async () => {
    const result = await fetchWith({ SSL_CERT_FILE: cert });
    assert.equal(result.code, MATCHES, result.out);
  });
});
