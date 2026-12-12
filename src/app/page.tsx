"use client";

import { Downloader } from "@/components/downloader";
import { demoLinks, mockClient } from "@/lib/mock-client";

export default function Home() {
  return <Downloader client={mockClient} demoLinks={demoLinks} />;
}
