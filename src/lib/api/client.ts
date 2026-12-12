import { ClientError, type DownloaderClient, type ErrorCode, type JobEvent } from "../types";

const codes: Record<ErrorCode, true> = {
  INVALID_LINK: true,
  UNSUPPORTED_SITE: true,
  LOGIN_REQUIRED: true,
  NOT_FOUND: true,
  NO_VIDEO: true,
  RATE_LIMITED: true,
  TOO_LARGE: true,
  TOOL_MISSING: true,
  TIMED_OUT: true,
  FAILED: true,
};

/** How long a lost connection may take to come back during a download. */
const patience = 10_000;

async function readCode(response: Response): Promise<ErrorCode> {
  try {
    const body = (await response.json()) as { error?: { code?: unknown } } | null;
    const code = body?.error?.code;
    return typeof code === "string" && Object.hasOwn(codes, code) ? (code as ErrorCode) : "FAILED";
  } catch {
    return "FAILED";
  }
}

async function request(path: string, method: "POST" | "DELETE", body?: unknown, signal?: AbortSignal): Promise<Response> {
  const response = await fetch(path, {
    method,
    signal,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) throw new ClientError(await readCode(response));
  return response;
}

const jobPath = (jobId: string) => `/api/jobs/${encodeURIComponent(jobId)}`;

function isLast(event: JobEvent): boolean {
  return event.type === "done" || event.type === "cancelled" || event.type === "error";
}

/** Talks to the API of this app. */
export const apiClient: DownloaderClient = {
  async getInfo(url, signal) {
    return (await request("/api/info", "POST", { url }, signal)).json();
  },

  async startJob(input) {
    return (await request("/api/jobs", "POST", input)).json();
  },

  watchJob(jobId, onEvent) {
    const source = new EventSource(`${jobPath(jobId)}/events`);
    let timer: ReturnType<typeof setTimeout> | undefined;
    let dropped = false;

    const stop = () => {
      clearTimeout(timer);
      source.close();
    };
    const fail = () => {
      stop();
      onEvent({ type: "error", code: "FAILED" });
    };

    source.onmessage = (message: MessageEvent<string>) => {
      clearTimeout(timer);
      timer = undefined;
      let event: JobEvent;
      try {
        event = JSON.parse(message.data) as JobEvent;
      } catch {
        fail();
        return;
      }
      // After a restart the app no longer knows the download. The video itself still exists.
      if (dropped && event.type === "error" && event.code === "NOT_FOUND") {
        fail();
        return;
      }
      dropped = false;
      if (isLast(event)) stop();
      onEvent(event);
    };

    // The browser reconnects by itself, unless the answer was not a stream at all.
    source.onerror = () => {
      dropped = true;
      if (source.readyState === EventSource.CLOSED) fail();
      else timer ??= setTimeout(fail, patience);
    };

    return stop;
  },

  async cancelJob(jobId) {
    await request(jobPath(jobId), "DELETE");
  },

  fileUrl(jobId) {
    return `${jobPath(jobId)}/file`;
  },
};
