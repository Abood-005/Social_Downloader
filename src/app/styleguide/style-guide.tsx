"use client";

import { useState, type ReactNode } from "react";
import { Button, ButtonLink } from "@/components/button";
import { ChoiceGroup } from "@/components/choice-group";
import { LinkField } from "@/components/link-field";
import { Message } from "@/components/message";
import { Progress } from "@/components/progress";
import { Section } from "@/components/section";
import { SectionLabel } from "@/components/section-label";
import { ThumbnailFrame } from "@/components/thumbnail-frame";
import { Wordmark } from "@/components/wordmark";

const qualities = [
  { value: "best", label: "Best quality", detail: "Highest resolution available" },
  { value: "small", label: "Plays anywhere", detail: "H.264, up to 720p" },
  { value: "audio", label: "Audio only", detail: "M4A, no picture" },
] as const;

type Quality = (typeof qualities)[number]["value"];

const samplePicture =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><rect width="400" height="500" fill="#4e4841"/><circle cx="270" cy="170" r="70" fill="#eb471e"/><path d="M0 360 130 250l90 80 70-50 110 90v130H0z" fill="#11100d"/></svg>`,
  );

function Example({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="mb-4 font-mono text-label uppercase text-soft">{name}</p>
      {children}
    </div>
  );
}

function Buttons() {
  return (
    <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
      {(["normal", "hover", "focus", "disabled", "busy"] as const).map((state) => {
        const props = {
          "data-show": state,
          disabled: state === "disabled",
          busy: state === "busy",
        };
        return (
          <Example key={state} name={state}>
            <div className="flex flex-col items-start gap-4">
              <Button icon="arrow" {...props}>
                {state === "busy" ? "Checking" : "Get video"}
              </Button>
              <Button look="outline" {...props}>
                Cancel
              </Button>
              <Button look="quiet" {...props}>
                Clear history
              </Button>
            </div>
          </Example>
        );
      })}
    </div>
  );
}

function Fields() {
  const [value, setValue] = useState("");
  const link = "https://www.tiktok.com/@studio/video/7301";
  const ignore = () => {};
  return (
    <div className="grid gap-x-16 gap-y-10 lg:grid-cols-2">
      <Example name="Normal, try it">
        <LinkField value={value} onChange={setValue} onSubmit={ignore} />
      </Example>
      <Example name="Focus, site recognised">
        <LinkField value={link} onChange={ignore} onSubmit={ignore} site="TikTok" show="focus" />
      </Example>
      <Example name="Checking">
        <LinkField value={link} onChange={ignore} onSubmit={ignore} onCancel={ignore} site="TikTok" checking />
      </Example>
      <Example name="Error">
        <LinkField
          value="https://example.com/video"
          onChange={ignore}
          onSubmit={ignore}
          error="This link is not from Instagram, TikTok or Facebook."
        />
      </Example>
      <Example name="Disabled">
        <LinkField value="" onChange={ignore} onSubmit={ignore} disabled />
      </Example>
    </div>
  );
}

function Choices({ disabled }: { disabled?: boolean }) {
  const [quality, setQuality] = useState<Quality>("best");
  return (
    <ChoiceGroup label="Quality" choices={[...qualities]} value={quality} onChange={setQuality} disabled={disabled} />
  );
}

function ProgressStates() {
  const [percent, setPercent] = useState(42);
  return (
    <div className="grid gap-20">
      <div>
        <Progress
          percent={percent}
          status="Downloading"
          details={[
            { label: "Speed", value: "2.1 MB/s" },
            { label: "Time left", value: "0:05" },
            { label: "Saved", value: "8.5 MB" },
          ]}
          action={<Button look="outline">Cancel</Button>}
        />
        <label className="mt-6 block max-w-sm font-mono text-label uppercase text-soft">
          Move to test
          <input
            type="range"
            min={0}
            max={100}
            value={percent}
            onChange={(event) => setPercent(Number(event.target.value))}
            className="mt-2 block w-full accent-ember"
          />
        </label>
      </div>
      <Progress percent={null} status="Size unknown" details={[{ label: "Saved", value: "3.2 MB" }]} />
      <Progress percent={100} status="Joining video and audio" />
      <Progress percent={63} status="Stopped" stopped />
    </div>
  );
}

function Messages() {
  return (
    <div className="grid gap-14 lg:grid-cols-3">
      <Message kind="error" title="This video is private or needs a login." action={<Button look="outline">Try again</Button>}>
        Open the link in a private browser window. If you cannot see the video there, the app cannot either.
      </Message>
      <Message
        kind="done"
        title="Morning at the harbour"
        action={
          <ButtonLink href="#messages" icon="down">
            Save file
          </ButtonLink>
        }
      >
        MP4, 18.4 MB
      </Message>
      <Message kind="note" title="yt-dlp is 60 days old.">
        Update it if downloads start failing.
      </Message>
    </div>
  );
}

function Thumbnails() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6 md:grid-cols-4">
      <Example name="Loaded">
        <ThumbnailFrame src={samplePicture} alt="Sample picture" length="0:42" />
      </Example>
      <Example name="Loading">
        <ThumbnailFrame src={null} alt="" loading />
      </Example>
      <Example name="No picture">
        <ThumbnailFrame src={null} alt="" length="1:07" />
      </Example>
      <Example name="Broken link">
        <ThumbnailFrame src="data:image/png,broken" alt="" length="1:07" />
      </Example>
    </div>
  );
}

function Group({ title, id, children }: { title: string; id?: string; children: ReactNode }) {
  return (
    <div id={id} className="border-t border-line pt-8 pb-20">
      <h2 className="mb-10 font-display text-4xl tracking-[-0.01em]">{title}</h2>
      {children}
    </div>
  );
}

export function StyleGuide() {
  return (
    <main>
      <Section tone="ink">
        <Wordmark />
        <h1 className="mt-20 font-display text-[clamp(3.25rem,11vw,9.5rem)] leading-[0.95] tracking-[-0.025em]">
          Paste a link. <em className="block text-ember">Keep the video.</em>
        </h1>
        <div className="mt-12 mb-16 max-w-4xl">
          <LinkField value="" onChange={() => {}} onSubmit={() => {}} />
        </div>
      </Section>

      <Section tone="paper">
        <div className="grid gap-12 py-12 md:grid-cols-[minmax(0,320px)_1fr] md:gap-16">
          <ThumbnailFrame src={samplePicture} alt="Sample picture" length="0:42" />
          <div>
            <SectionLabel number="02">Choose</SectionLabel>
            <p className="mt-5 font-display text-5xl leading-[1.02] tracking-[-0.015em] text-balance md:text-6xl">
              Morning at the harbour
            </p>
            <p className="mt-4 mb-10 text-soft">By studio, on TikTok</p>
            <Choices />
            <Button icon="down" className="mt-10">
              Download
            </Button>
          </div>
        </div>
      </Section>

      {(["ink", "paper"] as const).map((tone) => (
        <Section key={tone} tone={tone}>
          <div className="py-12">
            <p className="mb-16 font-display text-6xl tracking-[-0.015em]">
              Parts on <em className="text-ember">{tone}</em>
            </p>
            <Group title="Buttons">
              <Buttons />
            </Group>
            <Group title="Link field">
              <Fields />
            </Group>
            <Group title="Choices">
              <div className="grid gap-10">
                <Choices />
                <Choices disabled />
              </div>
            </Group>
            <Group title="Progress">
              <ProgressStates />
            </Group>
            <Group title="Messages" id={tone === "ink" ? "messages" : undefined}>
              <Messages />
            </Group>
            <Group title="Thumbnails">
              <Thumbnails />
            </Group>
          </div>
        </Section>
      ))}
    </main>
  );
}
