"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Data, Layout } from "plotly.js";
import { postRotationMap } from "@/lib/api";
import { RotationMapResponse } from "@/lib/schemas";
import { formatAgeGyr, sigFigs } from "@/lib/format-age";
import { PlotlyChart } from "./plotly-chart";
import { Msun } from "@/components/msun";

interface RotationMapProps {
  ageGyr: number;
  massMsun: number;
  massMsunErr: number;
  /** mark a star at (massMsun, starProtDays) instead of drawing a mass line */
  starProtDays?: number;
  caption?: React.ReactNode;
  /** render only the chart and legend, for embedding in another card */
  bare?: boolean;
}

// paper-to-ember: low density fades into the page, high density is deep plum
const COLORSCALE: [number, string][] = [
  [0, "#faf8f3"],
  [0.3, "#f6d5b3"],
  [0.55, "#f4a259"],
  [0.75, "#f15a35"],
  [0.9, "#a63a5e"],
  [1, "#5c1a72"],
];
const LOG_FLOOR = -2.5; // dex below which the map is blank
const FONT = { family: "var(--font-poppins), 'Poppins', sans-serif", size: 12.5, color: "#555555" };
const PROT_TICKS = [0.1, 1, 10, 100];

/** Live map of p(log P_rot | age, M) across the trained mass range at one age.
 * Requests are coalesced like the age slider: at most one in flight, and the
 * latest age is fetched when it finishes. */
export function RotationMap({
  ageGyr,
  massMsun,
  massMsunErr,
  starProtDays,
  caption,
  bare = false,
}: RotationMapProps) {
  const [map, setMap] = useState<RotationMapResponse | null>(null);
  const [failed, setFailed] = useState(false);
  const inFlight = useRef(false);
  const pending = useRef<number | null>(null);

  useEffect(() => {
    const fire = async (age: number) => {
      inFlight.current = true;
      try {
        setMap(await postRotationMap({ age_gyr: age, mass_msun_err: massMsunErr }));
        setFailed(false);
      } catch {
        setFailed(true);
      } finally {
        inFlight.current = false;
        if (pending.current !== null) {
          const next = pending.current;
          pending.current = null;
          void fire(next);
        }
      }
    };
    if (inFlight.current) pending.current = ageGyr;
    else void fire(ageGyr);
  }, [ageGyr, massMsunErr]);

  const data = useMemo<Data[]>(() => {
    if (!map) return [];
    const z = map.density_per_dex.map((row) =>
      row.map((v) => Math.max(LOG_FLOOR, Math.log10(Math.max(v, 1e-12)))),
    );
    const prot = map.log_prot.map((l) => 10 ** l);
    return [
      {
        type: "heatmap",
        x: map.mass_msun,
        y: map.log_prot,
        z,
        zmin: LOG_FLOOR,
        colorscale: COLORSCALE,
        zsmooth: "best",
        showscale: false,
        customdata: prot.map((p) => map.mass_msun.map(() => p)),
        hovertemplate: "M = %{x:.2f} M☉<br>P<sub>rot</sub> = %{customdata:.3g} d<extra></extra>",
      } as Data,
      ...(starProtDays
        ? [
            {
              type: "scatter",
              mode: "markers",
              x: [massMsun],
              y: [Math.log10(starProtDays)],
              marker: {
                size: 13,
                color: "#ffffff",
                symbol: "star",
                line: { color: "#111111", width: 1.5 },
              },
              hovertemplate: `Your star<br>M = %{x:.3g} M☉<br>P<sub>rot</sub> = ${starProtDays.toPrecision(3)} d<extra></extra>`,
              showlegend: false,
            } as Data,
          ]
        : []),
    ];
  }, [map, massMsun, starProtDays]);

  const layout = useMemo<Partial<Layout>>(
    () => ({
      height: 380,
      margin: { l: 58, r: 16, t: 24, b: 48 },
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "#faf8f3",
      font: FONT,
      xaxis: {
        title: { text: "Stellar mass (M☉)", font: FONT, standoff: 8 },
        ticks: "outside",
        tickcolor: "#d4cdbf",
        showgrid: false,
        zeroline: false,
        fixedrange: true,
      },
      yaxis: {
        title: { text: "Rotation period", font: FONT, standoff: 6 },
        tickvals: PROT_TICKS.map(Math.log10),
        ticktext: PROT_TICKS.map((p) => `${p} d`),
        ticks: "outside",
        tickcolor: "#d4cdbf",
        showgrid: false,
        zeroline: false,
        fixedrange: true,
      },
      shapes: starProtDays ? [] : [
        {
          type: "line",
          xref: "x",
          yref: "paper",
          x0: massMsun,
          x1: massMsun,
          y0: 0,
          y1: 1,
          line: { color: "#111111", width: 1.5, dash: "dot" },
        },
      ],
      annotations: starProtDays ? [] : [
        {
          x: massMsun,
          y: 1,
          xref: "x",
          yref: "paper",
          yanchor: "bottom",
          text: `${sigFigs(massMsun)} M☉`,
          showarrow: false,
          font: { ...FONT, size: 11.5, color: "#111111" },
        },
      ],
      hoverlabel: {
        bgcolor: "#fffdf9",
        bordercolor: "#d4cdbf",
        font: { ...FONT, color: "#111111" },
      },
    }),
    [massMsun, starProtDays],
  );

  const body = (
    <>
      {failed && !map ? (
        <p className="note">Could not load the map. Try moving the slider again.</p>
      ) : (
        <div className="chart-box map-box">
          <PlotlyChart
            data={data}
            layout={layout}
            height={380}
            ariaLabel={`Learned rotation period distribution across stellar mass at ${formatAgeGyr(ageGyr).text}`}
          />
        </div>
      )}
      <div className="map-legend">
        <span className="map-legend-item">
          <span className="map-legend-label">less likely</span>
          <span
            className="map-legend-ramp"
            style={{
              background: `linear-gradient(90deg, ${COLORSCALE.map(([t, c]) => `${c} ${t * 100}%`).join(", ")})`,
            }}
            aria-hidden
          />
          <span className="map-legend-label">more likely</span>
        </span>
        <span className="map-legend-item">
          {starProtDays ? (
            <span className="map-legend-star" aria-hidden>★</span>
          ) : (
            <span className="map-legend-line" aria-hidden />
          )}
          <span className="map-legend-label">
            your star, {sigFigs(massMsun)} <Msun />
            {starProtDays ? `, ${sigFigs(starProtDays)} d` : ""}
          </span>
        </span>
      </div>
      {caption !== null && (
        <p className="card-caption">
          {caption ?? (
            <>
              At each mass, the colours show which rotation periods are most likely.
              Drag the age slider above to watch the stars spin down.
            </>
          )}
        </p>
      )}
    </>
  );

  if (bare) return body;

  return (
    <section className="card" style={{ marginTop: "1.25rem" }}>
      <div className="card-title">
        Rotation period map
        <span className="title-math">
          p(log₁₀ P<sub>rot</sub> | τ, M<sub>★</sub>) at {formatAgeGyr(ageGyr).text}
        </span>
      </div>
      {body}
    </section>
  );
}
