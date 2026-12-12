import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { run } from "./process";

const node = process.execPath;
let folder = "";

beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), "social-downloader-process-"));
});

afterEach(() => {
  rmSync(folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});

function isRunning(pid: number) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

it("passes arguments on as plain text", async () => {
  const tricky = ["a b", '"quoted"', "& calc", "$(calc)", "%PATH%", "--version"];
  const { stdout } = await run(node, ["-e", "console.log(JSON.stringify(process.argv.slice(1)))", "--", ...tricky], {
    timeout: 10_000,
  });
  expect(JSON.parse(stdout)).toEqual(tricky);
});

it("reads whole lines, also the last one without a line break", async () => {
  const lines: string[] = [];
  await run(node, ["-e", "process.stdout.write('one\\r\\ntwo\\nthree')"], {
    timeout: 10_000,
    onLine: (line) => lines.push(line),
  });
  expect(lines).toEqual(["one", "two", "three"]);
});

it("reports a missing program", async () => {
  await expect(run("no-such-program-here", [], { timeout: 1000 })).rejects.toMatchObject({ code: "TOOL_MISSING" });
});

it("stops a program that takes too long", async () => {
  await expect(run(node, ["-e", "setInterval(() => {}, 1000)"], { timeout: 300 })).rejects.toMatchObject({
    code: "TIMED_OUT",
  });
});

it("also stops the programs that were started by the program", async () => {
  const note = path.join(folder, "pid");
  const inner = "setInterval(() => {}, 1000)";
  const outer = `const c = require("node:child_process").spawn(process.execPath, ["-e", ${JSON.stringify(inner)}], { stdio: "ignore" });
    require("node:fs").writeFileSync(process.argv[1], String(c.pid)); console.log("ready"); setInterval(() => {}, 1000);`;
  const stop = new AbortController();
  const reason = new Error("stopped by the test");
  const running = run(node, ["-e", outer, "--", note], {
    timeout: 20_000,
    signal: stop.signal,
    onLine: () => stop.abort(reason),
  });
  await expect(running).rejects.toBe(reason);
  const pid = Number(readFileSync(note, "utf8"));
  await expect.poll(() => isRunning(pid), { timeout: 5000 }).toBe(false);
});
