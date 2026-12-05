"use client";

import { useState } from "react";

/** Code block with a copy button. */
export function CodeBlock({ code, className }: { code: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable; nothing to do */
    }
  };
  return (
    <div className="code-block">
      <pre className={className}>
        <code>{code}</code>
      </pre>
      <button type="button" className="copy-btn" onClick={copy} aria-label="Copy code">
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}
