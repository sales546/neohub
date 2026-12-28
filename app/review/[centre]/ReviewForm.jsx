"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Shuffle } from "lucide-react";
import { googleReviewUrl, REVIEW_TOPICS, REVIEW_USES, randomWording, reviewDraft, reword, shuffled } from "@/lib/reviews";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

/** options: [value, chip text] */
function Chips({ legend, hint, options, picked, onPick, ref }) {
  return (
    <fieldset ref={ref} className="scroll-mt-5">
      <legend className="mb-2 font-medium">{legend} {hint ? <span className="text-sm font-normal text-muted-foreground">{hint}</span> : null}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([value, label]) => (
          <button key={value} type="button" aria-pressed={picked.includes(value)} onClick={() => onPick(value)}
            className="min-h-11 rounded-full border bg-card px-4 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background">
            {label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export default function ReviewForm({ centre }) {
  const [use, setUse] = useState("");
  const [liked, setLiked] = useState([]);
  const [improve, setImprove] = useState([]);
  const [edited, setEdited] = useState(null); // the customer's own text; picks stop changing it
  // Neither shows until the first tap, so the server's copy of the page still matches.
  const [wording, setWording] = useState(randomWording);
  const [topics] = useState(() => shuffled(REVIEW_TOPICS)); // or everyone picks the first three
  const [copyFailed, setCopyFailed] = useState(false);
  const box = useRef(null);
  const next = useRef(null);
  const text = edited ?? reviewDraft(centre.name, use, liked, improve, wording);
  const url = googleReviewUrl(centre.placeId);

  // A topic is either liked or could be better, never both.
  const pick = (set, clear) => (label) => {
    set((l) => (l.includes(label) ? l.filter((x) => x !== label) : [...l, label]));
    clear((l) => l.filter((x) => x !== label));
  };

  const answered = use !== "";
  useEffect(() => {
    if (answered) next.current.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [answered]);

  async function copyAndGo() {
    try {
      await navigator.clipboard.writeText(text.trim());
    } catch {
      box.current.focus();
      box.current.select();
      // Browsers inside QR scanner apps often block the clipboard API but still allow this.
      if (!document.execCommand("copy")) return setCopyFailed(true);
    }
    // Same tab: phones block a new tab opened after waiting for the copy.
    location.assign(url);
  }

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-md flex-col">
      <div className="grid flex-1 content-start gap-7 px-5 pt-6 pb-8">
        <header className="grid gap-5">
          <img src="/assets/logo_67f6779b.png" alt="NeoHub" width={120} height={28} className="h-7 w-auto" />
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-balance">How was NeoHub {centre.name}?</h1>
            <p className="mt-2 text-muted-foreground">Good or bad, we&apos;d like to know. Tap a few things, or just write your own.</p>
          </div>
        </header>
        <Chips legend="What brought you here?" options={REVIEW_USES.map(([label]) => [label, label])} picked={[use]} onPick={setUse} />
        {answered ? (
          <>
            <Chips ref={next} legend="What did you like?" hint="Only what's true for you" options={topics} picked={liked} onPick={pick(setLiked, setImprove)} />
            <Chips legend="What could be better?" hint="Be honest" options={topics.map(([topic]) => [topic, topic])} picked={improve} onPick={pick(setImprove, setLiked)} />
          </>
        ) : null}
      </div>

      {/* Pinned, so the review visibly grows with every tap. */}
      <section aria-label="Your review" className="sticky bottom-0 grid gap-3 rounded-t-2xl border-t bg-card px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgb(0_0_0/0.08)]">
        <div className="flex items-center justify-between">
          <Label htmlFor="review">Your review <span className="font-normal text-muted-foreground">Edit it freely</span></Label>
          {edited !== null ? <Button type="button" variant="link" className="h-auto p-0" onClick={() => setEdited(null)}>Use my picks instead</Button>
            : text ? <Button type="button" variant="ghost" size="sm" onClick={() => setWording(reword)}><Shuffle /> Reword</Button> : null}
        </div>
        <Textarea id="review" ref={box} value={text} onChange={(e) => setEdited(e.target.value)} className="field-sizing-content max-h-36 min-h-18 bg-background text-base md:text-base" placeholder="Tap above, or write your own" />
        <Button type="button" size="lg" className="h-12 text-base" disabled={!text.trim()} onClick={copyAndGo}>Copy and open Google <ArrowUpRight /></Button>
        <p role="status" className="text-center text-sm text-muted-foreground">
          {copyFailed ? "Copying was blocked. Copy the selected text, then " : "On Google: pick your stars, hold the box and tap Paste. Or "}
          <a href={url} className="text-foreground underline underline-offset-4">{copyFailed ? "open Google" : "write it there yourself"}</a>.
        </p>
      </section>
    </main>
  );
}
