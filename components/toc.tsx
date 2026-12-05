"use client";

import { useEffect, useState } from "react";

/** Docs "on this page" list that highlights the section being read. */
export function Toc({ sections }: { sections: readonly (readonly [string, string])[] }) {
  const [active, setActive] = useState<string>(sections[0]?.[0] ?? "");

  useEffect(() => {
    const onScroll = () => {
      // the active section is the last heading above ~30% of the viewport;
      // at the very bottom, the last section wins
      const line = window.innerHeight * 0.3;
      let current = sections[0]?.[0] ?? "";
      for (const [id] of sections) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom) current = sections[sections.length - 1][0];
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [sections]);

  return (
    <nav className="toc" aria-label="On this page">
      {sections.map(([id, label]) => (
        <a
          key={id}
          href={`#${id}`}
          className={active === id ? "active" : undefined}
          aria-current={active === id ? "location" : undefined}
        >
          {label}
        </a>
      ))}
    </nav>
  );
}
