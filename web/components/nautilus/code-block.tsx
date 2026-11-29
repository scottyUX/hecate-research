"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

/** Dark code panel with a language label and a copy button. */
export function CodeBlock({ code, lang, file }: { code: string; lang: string; file?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard can be blocked (insecure origin, permissions); the text stays selectable.
    }
  }

  return (
    <div className="overflow-hidden rounded-lg bg-[var(--hc-ink)] text-[13px] text-white/90">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-2 font-mono text-[11px] text-white/50">
        <span>{file ?? lang}</span>
        <button
          type="button"
          onClick={copy}
          aria-label={copied ? "Copied" : "Copy code"}
          className="flex items-center gap-1.5 rounded px-1.5 py-0.5 transition-colors hover:bg-white/10 hover:text-white"
        >
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto px-4 py-3.5 leading-relaxed">
        <code className="font-mono">{code}</code>
      </pre>
    </div>
  );
}
