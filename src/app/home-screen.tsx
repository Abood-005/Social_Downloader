"use client";

import type { ReactNode } from "react";
import { Downloader } from "@/components/downloader";
import { apiClient } from "@/lib/api/client";

export function HomeScreen(props: { notice: ReactNode; footer: ReactNode }) {
  return <Downloader client={apiClient} {...props} />;
}
