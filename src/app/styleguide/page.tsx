import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StyleGuide } from "./style-guide";

export const metadata: Metadata = { title: "Style guide | Social Downloader" };

/** Development only. The built app answers with a 404. */
export default function StyleGuidePage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <StyleGuide />;
}
