"use client";

import { useState } from "react";
import { AgeResponse } from "@/lib/schemas";
import { formatAgeGyr, formatAgeWithErrors, intervalText } from "@/lib/format-age";
import { posteriorToCsv } from "@/lib/csv";
import { downloadCsv, slugify } from "@/lib/download";
import { PosteriorChart } from "./posterior-chart";
import { CopyLinkButton } from "./copy-link";
import { RotationMap } from "./rotation-map";

/** Result card + posterior chart for a single-star estimate. */
export function AgeResult({ result }: { result: AgeResponse }) {
  const { summary, posterior, input } = result;
  const stem = slugify(input.source_id?.trim() || "emberflow-star");
  const fmt = formatAgeWithErrors(
    summary.p50_gyr,
    summary.p50_gyr - summary.p16_gyr,
    summary.p84_gyr - summary.p50_gyr,
  );
  const name = input.source_id?.trim() || null;
  const [view, setView] = useState<"posterior" | "map">("posterior");

  return (
    <div className="result-in">
      <section className="card result-hero" aria-live="polite">
        <div className="label">Estimated age</div>
        {name && <div className="star-name">{name}</div>}
        <div className="estimate">
          {fmt.value}
          <span className="unit">{fmt.unit}</span>
        </div>
        <div className="uncertainty">
          −{fmt.errLo} / +{fmt.errHi} {fmt.unit}
        </div>

        <div className="result-details rows">
          <div className="detail-item">
            <div className="k">
              Posterior mode
              <span
                className="info-tip info-tip-right"
                tabIndex={0}
                role="note"
                aria-label="The single most likely age, at the peak of the model's posterior distribution."
                data-tip="The single most likely age, at the peak of the model's posterior distribution."
              >
                i
              </span>
            </div>
            <div className="v">{formatAgeGyr(summary.mode_gyr).text}</div>
          </div>
          <div className="detail-item">
            <div className="k">
              68% interval
              <span
                className="info-tip info-tip-right"
                tabIndex={0}
                role="note"
                aria-label="The 16th to 84th percentile of the posterior: the age lies in this range with 68% probability."
                data-tip="The 16th to 84th percentile of the posterior: the age lies in this range with 68% probability."
              >
                i
              </span>
            </div>
            <div className="v">{intervalText(summary.p16_gyr, summary.p84_gyr)}</div>
          </div>
        </div>
      </section>

      <section className="card" style={{ marginTop: "1.25rem" }}>
        <div className="card-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={view === "posterior"}
            className={view === "posterior" ? "active" : ""}
            onClick={() => setView("posterior")}
          >
            Age posterior
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === "map"}
            className={view === "map" ? "active" : ""}
            onClick={() => setView("map")}
          >
            Rotation map
          </button>
        </div>
        <div className="card-tab-math">
          {view === "posterior" ? (
            <>p(log₁₀ τ | P<sub>rot</sub>, M<sub>★</sub>, σ<sub>M</sub>)</>
          ) : (
            <>
              p(log₁₀ P<sub>rot</sub> | τ, M<sub>★</sub>) at your star&apos;s median age,{" "}
              {formatAgeGyr(summary.p50_gyr).text}
            </>
          )}
        </div>
        {view === "posterior" ? (
          <div className="chart-box">
            <PosteriorChart
              posterior={posterior}
              p16Gyr={summary.p16_gyr}
              p50Gyr={summary.p50_gyr}
              p84Gyr={summary.p84_gyr}
            />
          </div>
        ) : (
          <RotationMap
            bare
            ageGyr={summary.p50_gyr}
            massMsun={input.mass_msun}
            massMsunErr={input.mass_msun_err}
            starProtDays={input.prot_days}
            caption={null}
          />
        )}
        <div className="btn-row" style={{ marginTop: "0.8rem" }}>
          <span
            style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
          >
            <button
              className="btn btn-secondary btn-sm"
              onClick={() =>
                downloadCsv(`${stem}_posterior.csv`, posteriorToCsv(posterior))
              }
            >
              Posterior CSV
            </button>
            <span
              className="info-tip info-tip-right"
              tabIndex={0}
              role="note"
              aria-label="Download the age posterior: 1,000 candidate ages evaluated by the flow."
              data-tip="Download the age posterior: 1,000 candidate ages evaluated by the flow."
            >
              i
            </span>
          </span>
          <CopyLinkButton />
        </div>
      </section>

    </div>
  );
}

