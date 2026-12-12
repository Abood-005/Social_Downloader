"use client";

import { Downloader } from "@/components/downloader";
import { demoLinks, mockClient } from "@/lib/mock-client";

export function DemoScreen() {
  return <Downloader client={mockClient} demoLinks={demoLinks} />;
}
