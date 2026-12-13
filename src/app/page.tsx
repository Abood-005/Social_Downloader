import { Suspense } from "react";
import { MissingTools, ToolVersion } from "@/components/tool-status";
import { HomeScreen } from "./home-screen";

export default function Home() {
  // Checking yt-dlp takes a moment, so the page shows first and these follow.
  return (
    <HomeScreen
      notice={
        <Suspense>
          <MissingTools />
        </Suspense>
      }
      footer={
        <Suspense>
          <ToolVersion />
        </Suspense>
      }
    />
  );
}
