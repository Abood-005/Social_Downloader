import { useCallback, useEffect, useRef, useState } from "react";
import { addToHistory } from "./history";
import { readLink } from "./links";
import { ClientError, type DownloaderClient, type ErrorCode, type JobEvent, type Quality, type VideoInfo } from "./types";

export type Progress = Extract<JobEvent, { type: "progress" }>;

export type Choice = { info: VideoInfo; itemIndex: number; quality: Quality };

export type DownloaderState =
  | { stage: "idle"; error: ErrorCode | null }
  | { stage: "checking" }
  | ({ stage: "ready"; cancelled: boolean } & Choice)
  | ({
      stage: "working";
      phase: "queued" | "progress" | "processing";
      jobId: string | null;
      progress: Progress | null;
      cancel: "no" | "asked" | "failed";
    } & Choice)
  | ({ stage: "done"; fileUrl: string; fileName: string; sizeBytes: number } & Choice)
  | ({ stage: "failed"; code: ErrorCode; percent: number | null } & Choice);

function codeOf(error: unknown): ErrorCode {
  return error instanceof ClientError ? error.code : "FAILED";
}

function choiceOf({ info, itemIndex, quality }: Choice): Choice {
  return { info, itemIndex, quality };
}

export function selectedItem({ info, itemIndex }: Choice) {
  return info.items.find((item) => item.index === itemIndex) ?? info.items[0];
}

export function useDownloader(client: DownloaderClient) {
  const [url, setUrl] = useState("");
  const [state, setState] = useState<DownloaderState>({ stage: "idle", error: null });

  // Every new check or download gets a number. Answers to older ones are ignored.
  const run = useRef(0);
  const abort = useRef<AbortController | null>(null);
  const stopWatching = useRef<(() => void) | null>(null);

  const begin = useCallback(() => {
    abort.current?.abort();
    abort.current = null;
    stopWatching.current?.();
    stopWatching.current = null;
    run.current += 1;
    return run.current;
  }, []);

  useEffect(() => {
    return () => {
      begin();
    };
  }, [begin]);

  async function check(text: string) {
    const current = begin();
    const link = readLink(text);
    if (!link.ok) {
      setUrl(text);
      setState({ stage: "idle", error: link.code });
      return;
    }

    setUrl(link.url);
    setState({ stage: "checking" });
    const controller = new AbortController();
    abort.current = controller;
    try {
      const info = await client.getInfo(link.url, controller.signal);
      if (current !== run.current) return;
      if (info.items.length === 0) throw new ClientError("NO_VIDEO");
      setState({ stage: "ready", cancelled: false, info, itemIndex: info.items[0].index, quality: "best" });
    } catch (error) {
      if (current === run.current) setState({ stage: "idle", error: codeOf(error) });
    }
  }

  function reset() {
    begin();
    setUrl("");
    setState({ stage: "idle", error: null });
  }

  /** Leaves the link in the field, so it can be changed or checked again. */
  function backToStart() {
    begin();
    setState({ stage: "idle", error: null });
  }

  function changeUrl(text: string) {
    setUrl(text);
    setState((now) => (now.stage === "idle" && now.error ? { stage: "idle", error: null } : now));
  }

  function choose(change: Partial<Pick<Choice, "itemIndex" | "quality">>) {
    setState((now) => (now.stage === "ready" ? { ...now, ...change, cancelled: false } : now));
  }

  function handleEvent(event: JobEvent, jobId: string, choice: Choice) {
    switch (event.type) {
      case "queued":
      case "processing":
        setState((now) => (now.stage === "working" ? { ...now, phase: event.type } : now));
        return;
      case "progress":
        setState((now) => (now.stage === "working" ? { ...now, phase: "progress", progress: event } : now));
        return;
      case "cancelled":
        setState({ stage: "ready", cancelled: true, ...choice });
        return;
      case "error":
        setState((now) => ({
          stage: "failed",
          code: event.code,
          percent: now.stage === "working" ? (now.progress?.percent ?? null) : null,
          ...choice,
        }));
        return;
      case "done":
        setState({
          stage: "done",
          fileUrl: client.fileUrl(jobId),
          fileName: event.fileName,
          sizeBytes: event.sizeBytes,
          ...choice,
        });
        addToHistory({
          title: selectedItem(choice).title,
          platform: choice.info.platform,
          url: choice.info.sourceUrl,
          savedAt: Date.now(),
        });
    }
  }

  async function download(from: Choice) {
    const choice = choiceOf(from);
    const current = begin();
    setState({ stage: "working", phase: "queued", jobId: null, progress: null, cancel: "no", ...choice });
    try {
      const { jobId } = await client.startJob({
        url: choice.info.sourceUrl,
        itemIndex: choice.itemIndex,
        quality: choice.quality,
      });
      if (current !== run.current) {
        // The page moved on while the job was starting, so nobody wants it any more.
        client.cancelJob(jobId).catch(() => {});
        return;
      }
      setState((now) => (now.stage === "working" ? { ...now, jobId } : now));

      let ended = false;
      const stop = client.watchJob(jobId, (event) => {
        if (current !== run.current || ended) return;
        ended = event.type === "done" || event.type === "cancelled" || event.type === "error";
        handleEvent(event, jobId, choice);
        if (ended) stopWatching.current?.();
      });
      // The first event can arrive before watchJob returns.
      if (ended) stop();
      else stopWatching.current = stop;
    } catch (error) {
      if (current === run.current) setState({ stage: "failed", code: codeOf(error), percent: null, ...choice });
    }
  }

  async function cancelDownload() {
    if (state.stage !== "working" || !state.jobId) return;
    const current = run.current;
    const choice = choiceOf(state);
    setState((now) => (now.stage === "working" ? { ...now, cancel: "asked" } : now));
    try {
      await client.cancelJob(state.jobId);
      if (current !== run.current) return;
      begin();
      // If the file finished first, keep the finished file.
      setState((now) => (now.stage === "working" ? { stage: "ready", cancelled: true, ...choice } : now));
    } catch {
      if (current !== run.current) return;
      setState((now) => (now.stage === "working" ? { ...now, cancel: "failed" } : now));
    }
  }

  function backToChoice() {
    setState((now) => (now.stage === "failed" || now.stage === "done" ? { stage: "ready", cancelled: false, ...choiceOf(now) } : now));
  }

  return { url, state, check, backToStart, changeUrl, choose, download, cancelDownload, backToChoice, reset };
}
