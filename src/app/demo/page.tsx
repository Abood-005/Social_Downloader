import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DemoScreen } from "./demo-screen";

export const metadata: Metadata = { title: "Demo | Social Downloader" };

/** Development only. The same screen on fake data, so every situation can be tried and tested. */
export default function DemoPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <DemoScreen />;
}
