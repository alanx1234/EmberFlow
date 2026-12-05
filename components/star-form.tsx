"use client";

import { FormEvent, useState } from "react";
import { AgeRequest, ModelInfo } from "@/lib/schemas";
import { sigFigs } from "@/lib/format-age";
import { Msun } from "@/components/msun";

interface StarFormProps {
  onSubmit: (req: AgeRequest) => void;
  busy: boolean;
  modelInfo: ModelInfo | null;
  /** prefill, e.g. from a shared link */
  initial?: { name?: string; prot?: string; mass?: string; massErr?: string };
}

/** Input form for the single-star estimator. */
export function StarForm({ onSubmit, busy, modelInfo, initial }: StarFormProps) {
  const [name, setName] = useState(initial?.name ?? "");
  const [prot, setProt] = useState(initial?.prot ?? "");
  const [mass, setMass] = useState(initial?.mass ?? "");
  const [massErr, setMassErr] = useState(initial?.massErr ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const range = modelInfo?.training_range;

  const parse = (v: string): number | null => {
    const n = Number(v.trim());
    return v.trim() !== "" && Number.isFinite(n) ? n : null;
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const p = parse(prot);
    const m = parse(mass);
    const me = massErr.trim() === "" ? 0 : parse(massErr);
    if (p === null || p <= 0) errs.prot = "Enter a positive period in days.";
    if (m === null || m <= 0) errs.mass = "Enter a positive mass in M☉.";
    if (me === null || me < 0) errs.massErr = "Enter a non-negative uncertainty.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    onSubmit({
      source_id: name.trim() || null,
      prot_days: p!,
      mass_msun: m!,
      mass_msun_err: me!,
      prior: "flat_in_log_age",
    });
  };

  const outOfRange =
    range &&
    (() => {
      const p = parse(prot);
      const notes: string[] = [];
      if (p !== null && (p < range.prot_days[0] || p > range.prot_days[1]))
        notes.push(
          `period outside ${sigFigs(range.prot_days[0])}–${sigFigs(range.prot_days[1])} days`,
        );
      return notes;
    })();

  return (
    <form onSubmit={submit} noValidate>
      <div className="field">
        <label htmlFor="star-name">
          Star name or ID <span className="hint">optional</span>
        </label>
        <input
          id="star-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Gaia DR3 123…"
          autoComplete="off"
        />
      </div>

      <div className="field">
        <label htmlFor="prot">
          Rotation period
        </label>
        <div className="input-unit">
          <input
            id="prot"
            type="number"
            inputMode="decimal"
            step="any"
            min="0"
            value={prot}
            onChange={(e) => setProt(e.target.value)}
            placeholder="e.g. 20"
            aria-invalid={!!errors.prot}
          />
          <span className="unit">days</span>
        </div>
        {errors.prot && <div className="error-text">{errors.prot}</div>}
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="mass">
            Stellar mass
            {range && (
              <span
                className="info-tip"
                tabIndex={0}
                role="note"
                aria-label={`Trained on masses ${sigFigs(range.mass_msun[0])}–${sigFigs(range.mass_msun[1])} M☉, so predictions outside this range are extrapolated.`}
                data-tip={`Trained on masses ${sigFigs(range.mass_msun[0])}–${sigFigs(range.mass_msun[1])} M☉, so predictions outside this range are extrapolated.`}
              >
                i
              </span>
            )}
          </label>
          <div className="input-unit">
            <input
              id="mass"
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              value={mass}
              onChange={(e) => setMass(e.target.value)}
              placeholder="e.g. 0.55"
              aria-invalid={!!errors.mass}
            />
            <span className="unit"><Msun /></span>
          </div>
          {errors.mass && <div className="error-text">{errors.mass}</div>}
        </div>
        <div className="field">
          <label htmlFor="mass-err">
            Mass uncertainty
            <span
              className="info-tip info-tip-right"
              tabIndex={0}
              role="note"
              aria-label="Use a symmetric mass uncertainty, or the average of the lower and upper uncertainties if they differ."
              data-tip="Use a symmetric mass uncertainty, or the average of the lower and upper uncertainties if they differ."
            >
              i
            </span>
          </label>
          <div className="input-unit">
            <input
              id="mass-err"
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              value={massErr}
              onChange={(e) => setMassErr(e.target.value)}
              placeholder="e.g. 0.02"
              aria-invalid={!!errors.massErr}
            />
            <span className="unit"><Msun /></span>
          </div>
          {errors.massErr && <div className="error-text">{errors.massErr}</div>}
        </div>
      </div>

      {outOfRange && outOfRange.length > 0 && (
        <p className="note" style={{ marginBottom: "0.9rem" }}>
          Heads-up: {outOfRange.join("; ")}. The model will extrapolate beyond
          its training range.
        </p>
      )}

      <div className="btn-row">
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy && <span className="spinner light" aria-hidden />}
          {busy ? "Estimating…" : "Estimate age"}
        </button>
      </div>
    </form>
  );
}
