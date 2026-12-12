import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import path from "node:path";
import { EngineError } from "./errors";

const windows = process.platform === "win32";

function treeKill(pid: number): [string, string[]] {
  const system = process.env.SystemRoot ?? "C:\\Windows";
  return [path.join(system, "System32", "taskkill.exe"), ["/PID", String(pid), "/T", "/F"]];
}

/** Stops a program and everything it started, for example yt-dlp and its ffmpeg. */
export function stopTree(child: ChildProcess, now = false) {
  if (child.pid === undefined || child.exitCode !== null || child.signalCode !== null) return;
  if (windows) {
    const [command, args] = treeKill(child.pid);
    if (now) spawnSync(/* turbopackIgnore: true */ command, args, { windowsHide: true, stdio: "ignore" });
    else spawn(/* turbopackIgnore: true */ command, args, { windowsHide: true, stdio: "ignore" }).on("error", () => child.kill());
    return;
  }
  try {
    process.kill(-child.pid, "SIGKILL");
  } catch {
    child.kill("SIGKILL");
  }
}

type RunOptions = {
  onLine?: (line: string) => void;
  onStart?: (child: ChildProcess) => void;
  signal?: AbortSignal;
  timeout: number;
  /** Most characters of output to keep. More than this stops the program. */
  maxOutput?: number;
};

export type RunResult = { exitCode: number | null; stdout: string; stderr: string };

const maxErrorOutput = 100_000;

/**
 * Runs a program without a shell, so nothing in the arguments can become a command.
 * Resolves with any exit code. Rejects when the program is missing, stopped or too slow.
 */
export function run(command: string, args: string[], options: RunOptions): Promise<RunResult> {
  const { onLine, onStart, signal, timeout, maxOutput = 50_000_000 } = options;

  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason);
      return;
    }

    const child = spawn(/* turbopackIgnore: true */ command, args, {
      shell: false,
      windowsHide: true,
      detached: !windows,
      stdio: ["ignore", "pipe", "pipe"],
    });
    onStart?.(child);

    let stdout = "";
    let stderr = "";
    let rest = "";
    let failure: unknown = null;

    const stop = (reason: unknown) => {
      failure ??= reason;
      stopTree(child);
    };
    const onAbort = () => stop(signal?.reason);
    const timer = setTimeout(() => stop(new EngineError("TIMED_OUT")), timeout);
    signal?.addEventListener("abort", onAbort, { once: true });
    const finish = () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
    };

    child.stdout.setEncoding("utf8").on("data", (text: string) => {
      if (!onLine) {
        stdout += text;
        if (stdout.length > maxOutput) stop(new EngineError("FAILED", "Too much output"));
        return;
      }
      const lines = (rest + text).split(/\r?\n/);
      rest = lines.pop() ?? "";
      lines.forEach(onLine);
    });
    child.stderr.setEncoding("utf8").on("data", (text: string) => {
      stderr = (stderr + text).slice(-maxErrorOutput);
    });

    child.on("error", (error: NodeJS.ErrnoException) => {
      finish();
      const missing = error.code === "ENOENT" || error.code === "EACCES";
      reject(failure ?? new EngineError(missing ? "TOOL_MISSING" : "FAILED", error.message));
    });
    child.on("close", (exitCode) => {
      finish();
      if (failure !== null) {
        reject(failure);
        return;
      }
      if (onLine && rest) onLine(rest);
      resolve({ exitCode, stdout, stderr });
    });
  });
}
