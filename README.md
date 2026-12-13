# Social Downloader

A web app for saving videos from Instagram, TikTok and Facebook share links. It runs on your own computer.

![The start screen of Social Downloader](docs/screenshots/start.png)

## How it works

1. You paste a share link.
2. The app shows the video's thumbnail, title, author and length.
3. You choose best quality, a version that plays anywhere, or audio only.
4. You save the file.

| Choose the quality | Downloading | Finished |
| --- | --- | --- |
| ![A video with the quality choices](docs/screenshots/choose.png) | ![A download at 49 percent](docs/screenshots/downloading.png) | ![A finished download, ready to save](docs/screenshots/finished.png) |

There is no account and no hosted version. The server only accepts connections from the computer it runs on.

## Requirements

- [Node.js](https://nodejs.org) 22.13 or newer. Use an even-numbered release.
- [yt-dlp](https://github.com/yt-dlp/yt-dlp/wiki/Installation) 2026.12.06 or newer
- [ffmpeg](https://ffmpeg.org/download.html)

On Windows, install yt-dlp and ffmpeg with winget:

```powershell
winget install --id yt-dlp.yt-dlp --exact
winget install --id yt-dlp.FFmpeg --exact
```

Only tested on Windows 11.

If PowerShell says that running scripts is disabled, type `npm.cmd` instead of `npm`.

## Run it

```powershell
git clone https://github.com/Abood-005/Social_Downloader.git
cd Social_Downloader
npm install
npm run dev
```

Then open http://127.0.0.1:3000.

## Settings

All settings are optional. To change one, copy `.env.example` to `.env.local` and edit the copy. Git ignores `.env.local`.

| Name | What it sets |
| --- | --- |
| `DOWNLOAD_DIR` | Folder for files the app is working on. Defaults to `downloads` in the project. Emptied after an hour, so use Save file to keep a video. |
| `YTDLP_PATH` | Full path to yt-dlp, if it is not found by name. |
| `FFMPEG_PATH` | Full path to ffmpeg, if it is not found by name. |
| `COOKIES_FROM_BROWSER` | Browser to read login cookies from, for example `firefox`. |

Cookies give access to your account. Never commit them or share them in an issue.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the app for development |
| `npm run build` | Builds the app |
| `npm run start` | Runs the built app |
| `npm run lint` | Checks the code style |
| `npm run test` | Runs the unit tests |
| `npm run test:e2e` | Runs the browser tests. Needs Microsoft Edge |

## Limits

- Private videos, and posts that need a login, only work with cookies from an account that can see them.
- Instagram, TikTok and Facebook change their sites often. If downloads stop working, update yt-dlp.

## Fair use

Only save videos you own or have permission to save. Not affiliated with Instagram, TikTok or Facebook.

## Privacy

Your list of recent downloads stays in your own browser. There is no tracking and no database.

Built by [SparkWebDigital](https://www.sparkwebdigital.ca/).
