// A job that installs no packages can load only Node's own modules and this repo's files. An import added to lib/indexnow.ts that
// reaches a package some files further on would stop the daily Bing/Yandex submission while every check stays green, because the
// checks run with the packages installed: that is what happened on MTG Compare, 23 to 25 December 2026. So each script such a job
// runs is loaded here from a copy of scripts/ and src/ with no node_modules above it, which is what the job has. Loaded, never run.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const WORKFLOWS = fileURLToPath(new URL("../../../.github/workflows", import.meta.url));

/** Every script a workflow of this app starts with `npx --yes tsx` and no install step of its own. */
const jobs = readdirSync(WORKFLOWS)
  .map((file) => ({ file, text: readFileSync(join(WORKFLOWS, file), "utf8").replace(/^\s*#.*$/gm, "") }))
  .filter(({ text }) => /working-directory: apps\/dexcompare-sealed\b/.test(text) && !/\bnpm (?:ci|install|i)\b/.test(text))
  .flatMap(({ file, text }) => [...text.matchAll(/\bnpx (?:--yes|-y) tsx (scripts\/[\w./-]+\.ts)/g)].map((m) => ({ file, script: m[1]! })));

test("a script whose job installs no packages loads without them", () => {
  assert.ok(jobs.some((j) => j.script === "scripts/indexnow-submit.ts"), "the daily IndexNow job is one of them");
  const dir = mkdtempSync(join(tmpdir(), "no-install-"));
  try {
    for (const name of ["scripts", "src", "package.json", "tsconfig.json"]) cpSync(join(ROOT, name), join(dir, name), { recursive: true });
    const tsx = pathToFileURL(createRequire(import.meta.url).resolve("tsx")).href;
    const load = join(dir, "load.mjs");
    for (const { file, script } of jobs) {
      assert.match(readFileSync(join(ROOT, script), "utf8"), /^if \(process\.argv\[1\]\?\.endsWith\(/m, `${script} must run only as the command itself, or loading it here would run it`);
      writeFileSync(load, `await import("./${script}");\n`);
      const r = spawnSync(process.execPath, ["--import", tsx, load], { cwd: dir, encoding: "utf8", timeout: 60_000, env: { ...process.env, NODE_PATH: "" } });
      assert.equal(r.status, 0, `${file} runs ${script} with no packages installed, and it needs one:\n${r.stderr.slice(0, 1500)}`);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
