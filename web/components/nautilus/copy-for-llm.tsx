"use client";

import { Check, Sparkles } from "lucide-react";
import { useState } from "react";

/** Copies the guide, with model instructions, for pasting into an LLM chat. */
export function CopyForLlm({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be blocked (insecure origin, permissions).
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex h-10 items-center gap-2 rounded-full border border-[var(--hc-ink)] px-5 text-sm font-semibold text-[var(--hc-ink)] transition-colors hover:bg-[var(--hc-ink)] hover:text-white"
    >
      {copied ? <Check className="size-4" /> : <Sparkles className="size-4" />}
      {copied ? "Copied — paste into your LLM" : "Copy for LLM"}
    </button>
  );
}
