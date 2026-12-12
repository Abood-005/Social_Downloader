"use client";

import { Downloader } from "@/components/downloader";
import { apiClient } from "@/lib/api/client";

export default function Home() {
  return <Downloader client={apiClient} />;
}
