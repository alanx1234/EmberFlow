"use client";

import { useRef, useState } from "react";
import { postRotation } from "@/lib/api";
import { RotationResponse } from "@/lib/schemas";
import { formatAgeGyr, sigFigs } from "@/lib/format-age";
import { Msun } from "@/components/msun";

interface AgeSliderProps {
  massMsun: number;
  massMsunErr: number;
  initialAgeGyr: number;
  minGyr: number;
  maxGyr: number;
  onResult: (res: RotationResponse) => void;
  /** called on every slider move, before the density request */
  onAgeChange?: (ageGyr: number) => void;
}

/** Log-scaled age slider that live-updates the forward-model density at a
 * fixed mass. Calls are debounced and stamped so out-of-order responses from
 * a fast drag are discarded. */
export function AgeSlider({
  massMsun,
  massMsunErr,
  initialAgeGyr,
  minGyr,
  maxGyr,
  onResult,
  onAgeChange,
}: AgeSliderProps) {
  const [ageGyr, setAgeGyr] = useState(initialAgeGyr);
  // in-flight coalescing: at most one request at a time; while it runs we keep
  // only the latest age and fire it on completion, so updates stay continuous
  // and self-pace to whatever speed the server can actually manage.
  const inFlight = useRef(false);
  const pending = useRef<number | null>(null);
  const seq = useRef(0);

  const logMin = Math.log10(minGyr);
  const logMax = Math.log10(maxGyr);
  const t = (Math.log10(ageGyr) - logMin) / (logMax - logMin);

  const fire = async (newAge: number) => {
    inFlight.current = true;
    const id = ++seq.current;
    try {
      const res = await postRotation({
        age_gyr: newAge,
        mass_msun: massMsun,
        mass_msun_err: massMsunErr,
        n_samples: 0,
      });
      if (id === seq.current) onResult(res);
    } catch {
      /* transient failure during a drag — keep the last good density */
    } finally {
      inFlight.current = false;
      if (pending.current !== null) {
        const next = pending.current;
        pending.current = null;
        void fire(next);
      }
    }
  };

  const onSlide = (value: number) => {
    const newAge = 10 ** (logMin + value * (logMax - logMin));
    setAgeGyr(newAge);
    onAgeChange?.(newAge);
    if (inFlight.current) {
      pending.current = newAge;
    } else {
      void fire(newAge);
    }
  };

  const pct = Math.min(1, Math.max(0, t));
  // decade ticks inside the trained range
  const ticks = [0.001, 0.01, 0.1, 1, 10]
    .filter((g) => g >= minGyr && g <= maxGyr)
    .map((g) => ({ g, x: (Math.log10(g) - logMin) / (logMax - logMin) }));

  return (
    <section className="card explore" style={{ marginTop: "1.25rem" }}>
      <div className="explore-head">
        <div className="card-title" style={{ margin: 0 }}>Explore age</div>
        <div className="mass-chip" title="Mass is held fixed while you drag">
          <span className="mass-chip-label">fixed mass</span>
          <span className="mass-chip-value">
            {sigFigs(massMsun)}
            {massMsunErr > 0 && <> ± {sigFigs(massMsunErr)}</>} <Msun />
          </span>
        </div>
      </div>

      <div className="explore-readout">
        <span className="explore-age">{formatAgeGyr(ageGyr).text}</span>
      </div>

      <input
        className="age-slider"
        type="range"
        min={0}
        max={1}
        step={0.002}
        value={pct}
        onChange={(e) => onSlide(Number(e.target.value))}
        aria-label="Age"
        style={{ "--fill": `${pct * 100}%` } as React.CSSProperties}
      />
      <div className="age-slider-scale">
        {ticks.map(({ g, x }) => (
          <span key={g} style={{ left: `${x * 100}%` }}>
            {formatAgeGyr(g).text}
          </span>
        ))}
      </div>
      <p className="card-caption">
        Drag to see how the learned rotation period distribution changes with age.
      </p>
    </section>
  );
}
