import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Social Downloader",
  description: "Save videos from Instagram, TikTok and Facebook links.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
