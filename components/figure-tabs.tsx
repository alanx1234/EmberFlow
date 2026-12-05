"use client";

import { useState } from "react";

export interface TabbedFigure {
  label: string;
  src: string;
  alt: string;
  width: number;
  height: number;
  caption: React.ReactNode;
}

/** Paper figures shown one at a time behind small-caps tabs. */
export function FigureTabs({ figures }: { figures: TabbedFigure[] }) {
  const [i, setI] = useState(0);
  const fig = figures[i];
  return (
    <figure className="docs-figure">
      <div className="card-tabs" role="tablist" style={{ marginBottom: "0.8rem" }}>
        {figures.map((f, k) => (
          <button
            key={f.label}
            type="button"
            role="tab"
            aria-selected={k === i}
            className={k === i ? "active" : ""}
            onClick={() => setI(k)}
          >
            {f.label}
          </button>
        ))}
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={fig.src} alt={fig.alt} width={fig.width} height={fig.height} loading="lazy" />
      <figcaption>{fig.caption}</figcaption>
    </figure>
  );
}
