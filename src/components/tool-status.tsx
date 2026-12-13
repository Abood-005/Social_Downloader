import { connection } from "next/server";
import { ageInDays, getToolStatus, oldAfterDays } from "@/lib/engine";
import { CopyCommand } from "./copy-command";
import { Message } from "./message";

const windows = process.platform === "win32";
const installCommands = ["winget install --id yt-dlp.yt-dlp --exact", "winget install --id yt-dlp.FFmpeg --exact"];
const updateCommand = "winget upgrade --id yt-dlp.yt-dlp --exact";
const installGuide = "https://github.com/yt-dlp/yt-dlp/wiki/Installation";

/** Explains how to install yt-dlp and ffmpeg when either one cannot be found. Nothing otherwise. */
export async function MissingTools() {
  await connection();
  const { ytDlp, ffmpeg } = await getToolStatus();
  const missing = [ytDlp ? null : "yt-dlp", ffmpeg ? null : "ffmpeg"].filter(Boolean);
  if (missing.length === 0) return null;

  return (
    <div className="mt-6 mb-10">
      <Message kind="error" title={`${missing.join(" and ")} ${missing.length > 1 ? "are" : "is"} not installed.`}>
        {windows ? (
          <>
            <p>Run these in a terminal, then restart the app.</p>
            <div className="mt-4 grid max-w-2xl gap-2 text-fg">
              {installCommands.map((command) => (
                <CopyCommand key={command} command={command} />
              ))}
            </div>
          </>
        ) : (
          <p>
            Follow the{" "}
            <a href={installGuide} target="_blank" rel="noopener" className="text-fg underline underline-offset-4">
              yt-dlp installation guide
            </a>
            , install ffmpeg too, then restart the app.
          </p>
        )}
      </Message>
    </div>
  );
}

/** The yt-dlp version, with a reminder to update once it is old. Sites change often and break old versions. */
export async function ToolVersion() {
  await connection();
  const { ytDlp } = await getToolStatus();
  if (!ytDlp) return null;
  const days = ageInDays(ytDlp);
  const old = days !== null && days > oldAfterDays;

  return (
    <div className="grid w-full min-w-0 grid-cols-[minmax(0,1fr)] justify-items-start gap-2 sm:w-auto sm:justify-items-end">
      <p className={`font-mono text-label uppercase ${old ? "text-ember-text" : "text-soft"}`}>
        yt-dlp {ytDlp}
        {old && `, ${days} days old. Update it if downloads fail`}
      </p>
      {old && windows && (
        <div className="w-full max-w-md">
          <CopyCommand command={updateCommand} />
        </div>
      )}
    </div>
  );
}
