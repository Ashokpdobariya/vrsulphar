import { useEffect, useState } from "react";
import api, { errMsg } from "../api";
import LineChart from "../components/LineChart.jsx";

const fmt = (v, d = 2) =>
  v === null || v === undefined || v === ""
    ? "—"
    : Number(v).toLocaleString("en-IN", { maximumFractionDigits: d });

const NAMES = {
  heat_temp: "Heat (હીટ)",
  moisture_percent: "Moisture (મોઇશ્ચર)",
  fineness_value: "Fineness (કણનું કદ)",
  suspensibility_percent: "Suspensibility (સસ્પેન્સિબિલિટી)",
  bulk_density: "Bulk density (ઘનતા)",
  ph: "pH (પીએચ)",
  raw_material_kg: "Raw material used (વપરાયેલો કાચો માલ)",
  duration_hours: "Time taken for the batch (બેચમાં લાગેલો સમય)",
  lab_sulphur_percent: "Sulphur content, lab (લેબ સલ્ફર %)",
};
const DEC = { heat_temp: 1, moisture_percent: 2, fineness_value: 1, suspensibility_percent: 1, bulk_density: 2, ph: 2, raw_material_kg: 0, duration_hours: 2 };

// short advice for every parameter: [English, ગુજરાતી]
const HINTS = {
  heat_temp: {
    high: ["Heat was higher than in the passed batches. Too much heat can make lumps or spoil the product. Check the temperature control and the heating time.", "હીટ સામાન્ય કરતાં વધુ રહી. તાપમાન નિયંત્રણ અને સમય તપાસો."],
    low: ["Heat was lower than in the passed batches. Some moisture may remain in the product. Check the heater and the heating time.", "હીટ સામાન્ય કરતાં ઓછી રહી. હીટર અને સમય તપાસો."],
  },
  moisture_percent: {
    high: ["Moisture was higher than usual. Extra moisture can cause lumps, poor flow and low suspensibility. Check the drying and the humidity of the raw material.", "મોઇશ્ચર વધુ છે. ગઠ્ઠા અને ઓછી suspensibility થઈ શકે. ડ્રાયિંગ અને કાચા માલની ભીનાશ તપાસો."],
    low: ["Moisture was lower than usual. This is rarely the cause. Please also check the test reading.", "મોઇશ્ચર ઓછું છે. આ ભાગ્યે જ કારણ હોય, ટેસ્ટ રીડિંગ પણ તપાસો."],
  },
  fineness_micron: {
    high: ["The particles are coarser than in the passed batches. Coarse particles settle fast and can lower the suspensibility. Check the mill, the screen and the grinding time.", "કણ વધુ જાડા છે. મિલ, ચાળણી અને grinding સમય તપાસો."],
    low: ["The powder is finer than usual. Please check the test reading; very fine powder can also form lumps.", "પાવડર વધુ ઝીણો છે. રીડિંગ તપાસો."],
  },
  fineness_mesh: {
    high: ["The powder is finer than usual (higher mesh). Please check the test reading; very fine powder can also form lumps.", "પાવડર વધુ ઝીણો છે (mesh વધુ). રીડિંગ તપાસો."],
    low: ["The particles are coarser than in the passed batches (lower mesh). Check the mill, the screen and the grinding time.", "કણ વધુ જાડા છે (mesh ઓછો). મિલ, ચાળણી અને grinding સમય તપાસો."],
  },
  suspensibility_percent: {
    low: ["Suspensibility was lower than in the passed batches. Common causes are coarse particles, extra moisture or too little dispersing agent. Check these first.", "Suspensibility ઓછી છે. જાડા કણ, વધુ મોઇશ્ચર કે ડિસ્પર્સિંગ એજન્ટ ઓછું હોવાનું શક્ય છે."],
    high: ["Suspensibility was higher than usual. This is rarely the cause. Please check the test reading.", "Suspensibility વધુ છે. આ ભાગ્યે જ કારણ હોય, રીડિંગ તપાસો."],
  },
  bulk_density: {
    high: ["Bulk density was higher than usual. This can mean a different raw material, a different filler ratio or packing differences. Check the lot and the mixing.", "ઘનતા વધુ છે. કાચો માલ, ફિલરનું પ્રમાણ અને મિક્સિંગ તપાસો."],
    low: ["Bulk density was lower than usual. This can mean a different raw material, a different filler ratio or loose packing. Check the lot and the mixing.", "ઘનતા ઓછી છે. કાચો માલ, ફિલરનું પ્રમાણ અને મિક્સિંગ તપાસો."],
  },
  ph: {
    high: ["pH was higher than in the passed batches. Check the filler, the water and the additives used in this batch.", "pH વધુ છે. ફિલર, પાણી અને ઉમેરેલા ઘટકો તપાસો."],
    low: ["pH was lower than in the passed batches (more acidic). Check the raw sulphur lot and the additives used in this batch.", "pH ઓછો (વધુ એસિડિક) છે. કાચા સલ્ફરનો લોટ અને ઉમેરેલા ઘટકો તપાસો."],
  },
  raw_material_kg: {
    high: ["More raw material was used than in the passed batches. A heavier load can reduce the grinding and heating efficiency (coarser powder, uneven heat). Check the load of the mill.", "આ વખતે કાચો માલ વધુ વપરાયો. વધુ ભાર હોય તો grinding અને હીટ બરાબર ન થાય. મિલનો ભાર તપાસો."],
    low: ["Less raw material was used than usual. Check that the quantity entered is correct and that the ratio of filler and agents stayed the same.", "કાચો માલ ઓછો વપરાયો. આંકડો સાચો છે અને ફિલર/એજન્ટનું પ્રમાણ તે જ રહ્યું તે તપાસો."],
  },
  duration_hours: {
    high: ["The batch took longer than usual. A long run can overheat the product or point to a machine or raw material problem. Check the stoppages and the heat of this batch.", "બેચમાં સામાન્ય કરતાં વધુ સમય લાગ્યો. મશીન અટક્યું કે હીટ વધુ રહી તે તપાસો."],
    low: ["The batch was finished faster than usual. The grinding or drying time may have been too short. Check the fineness and the moisture of this batch.", "બેચ સામાન્ય કરતાં ઝડપથી પૂરો થયો. grinding કે drying સમય ઓછો રહ્યો હોઈ શકે. fineness અને moisture તપાસો."],
  },
  lab_sulphur_percent: {
    low: ["The lab result is below the grade. Check the purity of the raw sulphur and how much filler or wetting agent was mixed in.", "લેબ પરિણામ ગ્રેડ કરતાં ઓછું છે. કાચા સલ્ફરની શુદ્ધતા અને ફિલર/વેટિંગ એજન્ટનું પ્રમાણ તપાસો."],
  },
};
const hintFor = (r, unit) => {
  const key = r.key === "fineness_value" ? `fineness_${unit}` : r.key;
  return HINTS[key]?.[r.direction] || null;
};

const STATUS = {
  normal: ["Normal", "pass"],
  high: ["Higher than usual", "fail"],
  low: ["Lower than usual", "fail"],
  no_data: ["No data", "hold"],
  few_data: ["Too few passed batches", "hold"],
};

export default function Analysis() {
  const [list, setList] = useState(null);
  const [selId, setSelId] = useState(null);
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [chartType, setChartType] = useState("line"); // "line" or "bar"

  useEffect(() => {
    api
      .get("/analysis/failed-batches")
      .then((r) => {
        setList(r.data);
        if (r.data[0]) setSelId(r.data[0].id);
      })
      .catch((x) => setErr(errMsg(x)));
  }, []);

  useEffect(() => {
    if (!selId) return;
    setData(null);
    setErr("");
    api
      .get(`/analysis/batches/${selId}`)
      .then((r) => setData(r.data))
      .catch((x) => setErr(errMsg(x)));
  }, [selId]);

  const g = data?.group;
  const unit = data?.batch.fineness_unit;

  return (
    <>
      <h1>Analysis (વિશ્લેષણ)</h1>
      <h2>Failed batch comparison (ફેલ થયેલા batch ની સરખામણી)</h2>
      {err && <p className="note bad">{err}</p>}

      {list === null ? (
        <p>Loading…</p>
      ) : list.length === 0 ? (
        <div className="card">
          <p>No failed batch yet. When a batch is saved with QC status "Fail" in Grinding batches, it will appear here.</p>
        </div>
      ) : (
        <>
          <p className="muted">Select a failed batch (ફેલ batch પસંદ કરો):</p>
          <div className="fail-list">
            {list.map((b) => (
              <button
                type="button"
                key={b.id}
                className={`fail-item ${b.id === selId ? "on" : ""}`}
                onClick={() => setSelId(b.id)}
              >
                <b>{b.batch_no}</b>
                <br />
                <small>
                  {new Date(b.batch_date).toLocaleDateString("en-IN")} · {b.grade ? `Grade ${b.grade}%` : "No grade"}
                  {b.product_type ? ` · ${b.product_type}` : ""}
                </small>
                <br />
                <small>Lab sulphur: {b.lab_sulphur_percent === null ? "—" : `${fmt(b.lab_sulphur_percent)} %`}</small>
              </button>
            ))}
          </div>
        </>
      )}

      {selId && !data && !err && <p>Loading analysis…</p>}

      {data && (
        <>
          <div className="card analysis-head">
            <h2>
              {data.batch.batch_no} <span className="pill fail">fail</span>
            </h2>
            <p>
              Compared with the last <b>{g.count}</b> passed batches of{" "}
              <b>
                {g.grade ? `grade ${g.grade}%` : "all grades"}
                {g.product_type ? ` · ${g.product_type}` : ""}
              </b>
              {g.fallback && " (fewer than 3 earlier batches were found, so the latest passed batches of any date are used)"}.
            </p>
            {!g.product_type && (
              <p className="note bad">
                The product type (WP, WDG, ...) of this batch is not entered, so batches of every product type with the same grade are compared. Enter the product type in Grinding batches for a more exact comparison.
              </p>
            )}
            {g.count < 3 && (
              <p className="note bad">There are fewer than 3 passed batches to compare with. The charts are shown, but the reasons below cannot be calculated.</p>
            )}
            {data.context.length > 0 && (
              <ul className="context">
                {data.context.map((c) => (
                  <li key={c.label} className={c.passed_with_same === 0 && c.passed_total > 0 ? "low" : ""}>
                    {c.label}: <b>{c.value}</b>{" "}
                    {c.passed_total > 0 && (c.passed_with_same === 0
                      ? `was not used in any of the ${c.passed_total} passed batches`
                      : `was used in ${c.passed_with_same} of ${c.passed_total} passed batches`)}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <h2>Charts (ચાર્ટ)</h2>
          <div className="row chips">
            <button type="button" className={`chip ${chartType === "line" ? "on" : ""}`} onClick={() => setChartType("line")}>
              Line chart (લાઇન ચાર્ટ)
            </button>
            <button type="button" className={`chip ${chartType === "bar" ? "on" : ""}`} onClick={() => setChartType("bar")}>
              Bar chart (બાર ચાર્ટ)
            </button>
          </div>
          <div className="legend">
            <span><i style={{ background: "#1b6b3a" }} />Passed batch</span>
            <span><i style={{ background: "#b3261e" }} />This failed batch</span>
            <span>- - - Average of passed batches</span>
          </div>
          <div className="chart-grid">
            {data.metrics.map((m) => {
              const items = [
                ...m.series.map((p) => ({ label: p.batch_no, value: p.value })),
                { label: data.batch.batch_no, value: m.failed_value, failed: true },
              ];
              return (
                <div className="card chart-card" key={m.key}>
                  <h3>
                    {NAMES[m.key]}
                    {m.unit ? ` · ${m.unit}` : ""}
                  </h3>
                  {m.failed_value === null ? (
                    <p className="muted">
                      {m.key === "duration_hours"
                        ? "The start time and the end time are not entered for the failed batch."
                        : "This value was not entered for the failed batch."}
                    </p>
                  ) : m.n === 0 ? (
                    <p className="muted">
                      {m.key === "duration_hours"
                        ? "None of the passed batches has a start time and an end time."
                        : `None of the passed batches has this value${m.key === "fineness_value" ? ` in ${m.unit}` : ""}.`}
                    </p>
                  ) : (
                    <LineChart items={items} mean={m.mean} decimals={DEC[m.key]} name={NAMES[m.key]} type={chartType} />
                  )}
                </div>
              );
            })}
          </div>

          <h2>Values compared (સરખામણી)</h2>
          <table className="table">
            <thead>
              <tr><th>Parameter</th><th>This batch</th><th>Average of passed</th><th>Range of passed</th><th>Result</th></tr>
            </thead>
            <tbody>
              {data.metrics.map((m) => (
                <tr key={m.key}>
                  <td data-label="Parameter">{NAMES[m.key]}</td>
                  <td data-label="This batch"><b>{fmt(m.failed_value)}</b> {m.unit}</td>
                  <td data-label="Average of passed">{m.mean === null ? "—" : `${fmt(m.mean)} ${m.unit}`} <small>({m.n} batches)</small></td>
                  <td data-label="Range of passed">{m.min === null ? "—" : `${fmt(m.min)} to ${fmt(m.max)}`}</td>
                  <td data-label="Result"><span className={`pill ${STATUS[m.status][1]}`}>{STATUS[m.status][0]}</span></td>
                </tr>
              ))}
            </tbody>
          </table>

          <h2>Probable reasons for the failure (ફેલ થવાના સંભવિત કારણો)</h2>
          <div className="card">
            {data.reasons.length === 0 ? (
              <p>
                No parameter is clearly outside the normal range of the passed batches
                {g.count < 3 ? " (or there are too few passed batches to say)" : ""}. The cause may be something that is not recorded here (raw material quality, the formulation, the test method) or a mistake in a test reading. Check the lab test once more.
              </p>
            ) : (
              data.reasons.map((r) => {
                const h = hintFor(r, unit);
                return (
                  <div key={r.key} className="reason">
                    <div className="prob-row">
                      <b>{NAMES[r.key] || r.label}</b>
                      <div className="prob-bar"><span style={{ width: `${r.probability}%` }} /></div>
                      <b>{r.probability}%</b>
                    </div>
                    <small>
                      {r.key === "lab_sulphur_percent"
                        ? `Lab result ${fmt(r.value)}% against grade ${fmt(r.reference)}%.`
                        : `This batch ${fmt(r.value)} against an average of ${fmt(r.reference)} in the passed batches (${r.direction === "high" ? "higher" : "lower"}).`}
                    </small>
                    {h && (
                      <p className="hint">
                        {h[0]}
                        <br />
                        <span>{h[1]}</span>
                      </p>
                    )}
                  </div>
                );
              })
            )}
            <p className="muted small-print">
              How to read this: the percentage is a relative score, not a proven probability. It shows how far each value of the failed batch is from the usual values of the passed batches (a normal spread is about 1 unit; a value 2 or more units away is a strong sign). The shares are added up to 100%. Confidence: <b>{data.confidence}</b> ({g.count} passed batches). Use it as a list of what to check first, not as proof of the cause.
            </p>
          </div>
        </>
      )}
    </>
  );
}
