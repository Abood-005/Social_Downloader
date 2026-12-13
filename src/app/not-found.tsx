import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/button";
import { Section } from "@/components/section";
import { Signature } from "@/components/signature";
import { Wordmark } from "@/components/wordmark";

export const metadata: Metadata = { title: "Page not found | Social Downloader" };

export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col">
      <main className="flex grow flex-col">
        <Section tone="ink" className="grow">
          <Link href="/" className="inline-block outline-offset-3 outline-ember-text focus-visible:outline-2">
            <Wordmark />
          </Link>
          <p className="mt-16 font-mono text-label uppercase text-ember-text md:mt-20">404</p>
          <h1 className="mt-4 font-display text-[clamp(3rem,9vw,7.5rem)] leading-[0.95] tracking-[-0.025em] text-balance">
            This page <em className="text-ember">does not exist.</em>
          </h1>
          <p className="mt-8 max-w-[52ch] text-soft">The link may be wrong, or the page was moved.</p>
          <ButtonLink href="/" icon="arrow" className="mt-10 mb-16">
            Back to the downloader
          </ButtonLink>
        </Section>
      </main>
      <Signature />
    </div>
  );
}
