"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { errorText } from "@/lib/error-text";
import { formatBytes, formatDuration } from "@/lib/format";
import { useHistory } from "@/lib/history";
import { platformNames, readLink } from "@/lib/links";
import type { DownloaderClient, Quality } from "@/lib/types";
import { selectedItem, useDownloader, type Choice, type DownloaderState } from "@/lib/use-downloader";
import { Button, ButtonLink } from "./button";
import { ChoiceGroup } from "./choice-group";
import { HistoryList } from "./history-list";
import { BackIcon } from "./icons";
import { ItemPicker } from "./item-picker";
import { LinkField } from "./link-field";
import { Message } from "./message";
import { Progress } from "./progress";
import { Section } from "./section";
import { Signature } from "./signature";
import { ThumbnailFrame } from "./thumbnail-frame";
import { Wordmark } from "./wordmark";

const qualities: { value: Quality; label: string; detail: string }[] = [
  { value: "best", label: "Best quality", detail: "Highest resolution available" },
  { value: "small", label: "Plays anywhere", detail: "H.264, up to 720p" },
  { value: "audio", label: "Audio only", detail: "M4A, no picture" },
];

type DownloaderProps = {
  client: DownloaderClient;
  /** Only set while the app runs on fake data. */
  demoLinks?: { label: string; url: string }[];
  /** Shown under the link field, for example when yt-dlp is missing. */
  notice?: ReactNode;
  /** Shown in the footer, for example the yt-dlp version. */
  footer?: ReactNode;
};

/** Short updates for screen readers. Progress is read out every 25 percent. */
function announcement(state: DownloaderState): string {
  switch (state.stage) {
    case "working": {
      if (state.phase === "processing") return "Download complete, preparing the file";
      const quarter = Math.floor((state.progress?.percent ?? 0) / 25) * 25;
      return quarter > 0 ? `${quarter} percent` : "Download started";
    }
    case "done":
      return "Finished. The file is ready to save.";
    case "ready":
      return state.cancelled ? "Download cancelled" : `Found ${selectedItem(state).title}`;
    default:
      return "";
  }
}

function VideoPanel({ state, children }: { state: Choice; children: ReactNode }) {
  const item = selectedItem(state);
  const facts = [
    item.author ? `By ${item.author}` : null,
    platformNames[state.info.platform],
    item.width && item.height ? `${item.width} x ${item.height}` : null,
  ].filter(Boolean);
  const long = item.title.length > 60;

  return (
    <div className="grid gap-8 py-8 md:grid-cols-[minmax(0,300px)_minmax(0,1fr)] md:gap-16 md:py-12">
      <div className="max-w-44 md:max-w-none">
        <ThumbnailFrame
          src={item.thumbnailUrl}
          alt=""
          length={item.durationSeconds === null ? undefined : formatDuration(item.durationSeconds)}
        />
      </div>
      <div className="min-w-0">
        <h2
          dir="auto"
          className={`line-clamp-4 pb-1 font-display tracking-[-0.015em] text-balance wrap-anywhere ${long ? "text-3xl leading-tight md:text-4xl" : "text-5xl leading-[1.05] md:text-6xl"}`}
        >
          {item.title || "Untitled video"}
        </h2>
        <p className="mt-3 text-soft">{facts.join(", ")}</p>
        {children}
      </div>
    </div>
  );
}

export function Downloader({ client, demoLinks, notice, footer }: DownloaderProps) {
  const { url, state, check, backToStart, changeUrl, choose, download, cancelDownload, backToChoice, reset } =
    useDownloader(client);
  const history = useHistory();

  const field = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const problem = useRef<HTMLDivElement>(null);
  const previousStage = useRef(state.stage);

  // The control that was pressed often disappears, so move focus to what replaced it.
  useEffect(() => {
    const previous = previousStage.current;
    previousStage.current = state.stage;
    if (previous === state.stage) return;
    if (state.stage === "idle") (problem.current ?? field.current)?.focus();
    else if (state.stage !== "checking") panel.current?.focus();
  }, [state.stage]);

  const link = readLink(url);
  const error = state.stage === "idle" ? state.error : null;
  const fieldError = error === "INVALID_LINK" || error === "UNSUPPORTED_SITE" ? errorText[error] : null;
  const start = state.stage === "idle" || state.stage === "checking";
  const showHistory = start && history.length > 0;

  return (
    <div className="flex min-h-svh flex-col">
      <main className="flex grow flex-col">
        <Section tone="ink" className={start && !showHistory ? "grow" : ""}>
          <div className="flex items-baseline justify-between gap-6">
            <Wordmark />
            {demoLinks && <p className="font-mono text-label uppercase text-ember-text">Demo data</p>}
          </div>

          <h1
            className={`font-display leading-[0.95] tracking-[-0.025em] ${start ? "mt-16 text-[clamp(3.25rem,11vw,9.5rem)] md:mt-20" : "mt-10 text-4xl md:text-5xl"}`}
          >
            Paste a link. <em className={`text-ember ${start ? "block" : "inline-block"}`}>Keep the video.</em>
          </h1>

          <div className={`max-w-4xl ${start ? "mt-12" : "mt-8"}`}>
            <LinkField
              inputRef={field}
              value={url}
              onChange={changeUrl}
              onSubmit={() => check(url)}
              onPaste={(text) => {
                // A pasted link is checked right away. Other text is pasted as usual.
                if (!/https?:\/\//i.test(text)) return false;
                check(text);
                return true;
              }}
              onCancel={backToStart}
              checking={state.stage === "checking"}
              disabled={state.stage === "working"}
              site={link.ok ? platformNames[link.platform] : undefined}
              error={fieldError ? `${fieldError.title} ${fieldError.next}` : undefined}
            />

            {error && !fieldError && (
              <div ref={problem} tabIndex={-1} className="mt-6 mb-10 outline-none">
                <Message
                  kind="error"
                  title={errorText[error].title}
                  action={
                    <Button look="outline" onClick={() => check(url)}>
                      Try again
                    </Button>
                  }
                >
                  {errorText[error].next}
                </Message>
              </div>
            )}

            {notice}

            {demoLinks && start && (
              <div className="mt-4 flex flex-wrap items-center gap-x-6">
                <p className="font-mono text-label uppercase text-soft">Try</p>
                {demoLinks.map((demo) => (
                  <Button
                    key={demo.url}
                    look="quiet"
                    disabled={state.stage === "checking"}
                    onClick={() => check(demo.url)}
                  >
                    {demo.label}
                  </Button>
                ))}
              </div>
            )}
          </div>
        </Section>

        <p role="status" className="sr-only">
          {announcement(state)}
        </p>

        {state.stage !== "idle" && state.stage !== "checking" && (
          <Section tone="paper" className="grow">
            <div ref={panel} tabIndex={-1} role="group" aria-label="Video" className="outline-none">
              {/* One step back. During a download, Cancel does this job. */}
              {state.stage !== "working" && (
                <Button look="quiet" onClick={state.stage === "ready" ? backToStart : backToChoice}>
                  <BackIcon />
                  Back
                </Button>
              )}
              <VideoPanel state={state}>
                {state.stage === "ready" && (
                  <div className="mt-10 grid gap-10">
                    {state.info.items.length > 1 && (
                      <ItemPicker
                        items={state.info.items}
                        value={state.itemIndex}
                        onChange={(itemIndex) => choose({ itemIndex })}
                      />
                    )}
                    <ChoiceGroup
                      label="Quality"
                      choices={qualities}
                      value={state.quality}
                      onChange={(quality) => choose({ quality })}
                    />
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                      <Button icon="down" onClick={() => download(state)}>
                        Download
                      </Button>
                      {state.cancelled && <p className="text-soft">Download cancelled.</p>}
                    </div>
                  </div>
                )}

                {state.stage === "working" && (
                  <div className="mt-12">
                    <Progress
                      percent={state.phase === "processing" ? 100 : (state.progress?.percent ?? null)}
                      word={state.phase === "queued" ? "Starting" : "Working"}
                      status={
                        state.phase === "queued"
                          ? "Waiting for the site"
                          : state.phase === "progress"
                            ? "Downloading"
                            : state.quality === "audio"
                              ? "Preparing the audio"
                              : "Joining video and audio"
                      }
                      details={
                        state.phase === "progress" && state.progress
                          ? [
                              ...(state.progress.speedBytesPerSecond === null
                                ? []
                                : [{ label: "Speed", value: `${formatBytes(state.progress.speedBytesPerSecond)}/s` }]),
                              ...(state.progress.etaSeconds === null
                                ? []
                                : [{ label: "Time left", value: formatDuration(state.progress.etaSeconds) }]),
                              { label: "Saved", value: formatBytes(state.progress.downloadedBytes) },
                            ]
                          : []
                      }
                      action={
                        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                          <Button
                            look="outline"
                            busy={state.jobId === null || state.cancel === "asked"}
                            onClick={cancelDownload}
                          >
                            {state.cancel === "asked" ? "Cancelling" : "Cancel"}
                          </Button>
                          {state.cancel === "failed" && (
                            <p role="alert" className="text-danger">
                              Could not cancel. Try again.
                            </p>
                          )}
                        </div>
                      }
                    />
                  </div>
                )}

                {state.stage === "failed" && (
                  <div className="mt-12 grid gap-12">
                    {state.percent !== null && <Progress percent={state.percent} status="Stopped" stopped />}
                    <Message
                      kind="error"
                      title={errorText[state.code].title}
                      action={
                        <div className="flex flex-wrap gap-3">
                          <Button onClick={() => download(state)}>Try again</Button>
                          <Button look="outline" onClick={backToChoice}>
                            Change quality
                          </Button>
                        </div>
                      }
                    >
                      {errorText[state.code].next}
                    </Message>
                  </div>
                )}

                {state.stage === "done" && (
                  <div className="mt-12">
                    <Message
                      kind="done"
                      title={state.quality === "audio" ? "Your audio is ready." : "Your video is ready."}
                      action={
                        <div className="flex flex-wrap gap-3">
                          <ButtonLink href={state.fileUrl} download icon="down">
                            Save file
                          </ButtonLink>
                          <Button look="outline" onClick={reset}>
                            Download another
                          </Button>
                        </div>
                      }
                    >
                      <span className="wrap-anywhere">{state.fileName}</span>, {formatBytes(state.sizeBytes)}
                    </Message>
                  </div>
                )}
              </VideoPanel>
            </div>
          </Section>
        )}

        {showHistory && (
          <Section tone="paper" className="grow">
            <HistoryList entries={history} onPick={check} disabled={state.stage === "checking"} />
          </Section>
        )}
      </main>
      <Signature extra={footer} />
    </div>
  );
}
