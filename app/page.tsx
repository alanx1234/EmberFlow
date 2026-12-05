"use client";

import { useEffect, useState } from "react";
import { getModelInfo, postAge, ApiError } from "@/lib/api";
import { AgeRequest, AgeResponse, ModelInfo } from "@/lib/schemas";
import { StarForm } from "@/components/star-form";
import { AgeResult } from "@/components/age-result";
import { numParam, readParams, writeParams } from "@/lib/share";

export default function EstimatePage() {
  const [modelInfo, setModelInfo] = useState<ModelInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AgeResponse | null>(null);
  const [initial, setInitial] = useState<{
    key: number;
    values: { name?: string; prot?: string; mass?: string; massErr?: string };
  }>({ key: 0, values: {} });

  // a shared link (?prot=…&mass=…&err=…&name=…) fills the form and runs it
  useEffect(() => {
    const p = readParams();
    const prot = numParam(p, "prot");
    const mass = numParam(p, "mass");
    if (prot === null || mass === null || prot <= 0 || mass <= 0) return;
    const err = numParam(p, "err") ?? 0;
    const name = p.get("name")?.trim() || null;
    setInitial({
      key: 1,
      values: {
        name: name ?? "",
        prot: `${prot}`,
        mass: `${mass}`,
        massErr: err ? `${err}` : "",
      },
    });
    void run({
      source_id: name,
      prot_days: prot,
      mass_msun: mass,
      mass_msun_err: err,
      prior: "flat_in_log_age",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    getModelInfo().then(setModelInfo).catch(() => {
      /* range hints are optional; inference errors surface on submit */
    });
  }, []);

  const run = async (req: AgeRequest) => {
    setBusy(true);
    setError(null);
    try {
      setResult(await postAge(req));
      writeParams({
        prot: req.prot_days,
        mass: req.mass_msun,
        err: req.mass_msun_err || null,
        name: req.source_id,
      });
    } catch (e) {
      setResult(null);
      setError(e instanceof ApiError ? e.message : "Something went wrong running inference.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container page">
      <div className="page-head">
        <h1>
          <span className="title-glyph" aria-hidden>✦</span>
          Estimate a stellar age
        </h1>
        <p className="lede">
          Generate a full Bayesian age posterior for a single M dwarf based on
          its rotation period and mass.
        </p>
      </div>

      <div className="two-col">
        <section className="card">
          <div className="card-title">Star inputs</div>
          <StarForm
            key={initial.key}
            initial={initial.values}
            onSubmit={run}
            busy={busy}
            modelInfo={modelInfo}
          />
        </section>

        <div>
          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}
          {!result && !busy && !error && (
            <div className="card empty-state">
              <div className="glyph" aria-hidden>✦</div>
              <h3>No estimate yet</h3>
              <p>
                Enter a rotation period and mass to see a full posterior
              </p>
            </div>
          )}
          {busy && !result && (
            <div className="card empty-state is-loading">
              <div className="glyph" aria-hidden>✦</div>
              <h3>Running inference…</h3>
              <p>Producing the age posterior</p>
            </div>
          )}
          {result && <AgeResult result={result} />}
        </div>
      </div>
    </div>
  );
}
