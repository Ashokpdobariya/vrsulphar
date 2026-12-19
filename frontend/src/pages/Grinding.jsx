import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import api, { errMsg } from "../api";
import { useAuth } from "../auth.jsx";
import { Pager } from "../components/ui.jsx";

const today = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
const FIELDS = [
  "batch_no",
  "batch_date",
  "grade",
  "product_type",
  "machine_no",
  "operator",
  "packing_type",
  "started_at",
  "ended_at",
  "raw_material_kg",
  "heat_temp",
  "moisture_percent",
  "suspension_qty",
  "suspension_unit",
  "bags_filled",
  "bag_weight_kg",
  "output_kg",
  "sulphur_kg",
  "bentonite_kg",
  "wetting_agent_kg",
  "dispersing_agent_kg",
  "supplier",
  "raw_lot_no",
  "lab_sulphur_percent",
  "qc_status",
  "fineness_value",
  "fineness_unit",
  "suspensibility_percent",
  "wettability_sec",
  "wet_sieve_residue_percent",
  "ph",
  "bulk_density",
  "appearance",
  "mfg_date",
  "expiry_date",
  "notes",
];
const blank = () => {
  const f = Object.fromEntries(FIELDS.map((k) => [k, ""]));
  return {
    ...f,
    batch_date: today(),
    suspension_unit: "kg",
    fineness_unit: "micron",
    qc_status: "hold",
    retention_sample: false,
  };
};
const fmt = (v, d = 2) =>
  v === null || v === undefined || v === ""
    ? "—"
    : Number(v).toLocaleString("en-IN", { maximumFractionDigits: d });

// start / end time helpers (values are plain "YYYY-MM-DD HH:MM:SS", no timezone)
const toLocalInput = (v) => (v ? String(v).replace(" ", "T").slice(0, 16) : "");
const nowLocal = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
const duration = (start, end) => {
  if (!start || !end) return null;
  const mins = Math.round((new Date(end) - new Date(start)) / 60000);
  if (isNaN(mins) || mins < 0) return null;
  return `${Math.floor(mins / 60)} h ${mins % 60} min`;
};
const timeSpan = (b) => {
  const a = toLocalInput(b.started_at);
  const z = toLocalInput(b.ended_at);
  if (!a) return null;
  const end = !z
    ? "in progress"
    : z.slice(0, 10) === a.slice(0, 10)
      ? z.slice(11)
      : `${z.slice(8, 10)}/${z.slice(5, 7)} ${z.slice(11)}`;
  const d = duration(a, z);
  return `${a.slice(11)} → ${end}${d ? ` (${d})` : ""}`;
};

// A batch has 5 steps = the 5 sections of the form. A step is "done" when all its fields are filled.
const filled = (v) => v !== null && v !== undefined && v !== "";
const STEPS = [
  ["Batch", ["grade", "machine_no", "operator", "packing_type"]],
  [
    "Process",
    [
      "started_at",
      "ended_at",
      "raw_material_kg",
      "heat_temp",
      "moisture_percent",
      "bags_filled",
      "bag_weight_kg",
      "output_kg",
    ],
  ],
  [
    "Formulation",
    [
      "sulphur_kg",
      "bentonite_kg",
      "wetting_agent_kg",
      "dispersing_agent_kg",
      "supplier",
      "raw_lot_no",
    ],
  ],
  [
    "Quality check",
    [
      "lab_sulphur_percent",
      "fineness_value",
      "suspensibility_percent",
      "wettability_sec",
      "wet_sieve_residue_percent",
      "ph",
      "bulk_density",
      "appearance",
      "qc_status",
    ],
  ],
  ["Compliance", ["mfg_date", "expiry_date", "report_file"]],
];
const stepDone = (b, fields) =>
  fields.every((k) =>
    k === "bags_filled"
      ? Number(b[k]) > 0
      : k === "qc_status"
        ? b[k] === "pass" || b[k] === "fail"
        : filled(b[k]),
  );

function Steps({ b, onOpen }) {
  const done = STEPS.map(([, fields]) => stepDone(b, fields));
  if (done.every(Boolean))
    return <small className="steps-ok">✓ All 5 steps complete</small>;
  const current = done.indexOf(false);
  const pending = STEPS.filter((_, i) => !done[i]).map(([name]) => name);
  return (
    <button
      type="button"
      className="steps5"
      onClick={onOpen}
      title="Click to complete this batch"
    >
      <span className="steps5-row">
        {STEPS.map(([name], i) => (
          <Fragment key={name}>
            {i > 0 && <span className={`line5 ${done[i - 1] ? "done" : ""}`} />}
            <span
              className={`step5 ${done[i] ? "done" : i === current ? "now" : ""}`}
              title={`${i + 1}. ${name} - ${done[i] ? "done" : "pending"}`}
            >
              {done[i] ? "✓" : i + 1}
            </span>
          </Fragment>
        ))}
      </span>
      <small>Pending: {pending.join(", ")}</small>
    </button>
  );
}

export default function Grinding() {
  const { user } = useAuth();
  const isAdmin = user.role === "admin";
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [grade, setGrade] = useState("");
  const [qc, setQc] = useState("");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null);
  const [file, setFile] = useState(null);
  const [removeReport, setRemoveReport] = useState(false);
  const [err, setErr] = useState("");

  const load = useCallback(() => {
    api
      .get("/grinding", { params: { q, from, to, grade, qc, page } })
      .then((r) => {
        setRows(r.data.data);
        setMeta(r.data);
      });
  }, [q, from, to, grade, qc, page]);
  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const filter = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };
  const open = (f) => {
    setForm(f);
    setFile(null);
    setRemoveReport(false);
    setErr("");
  };
  const edit = (b) => {
    const f = {};
    FIELDS.forEach((k) => {
      f[k] = b[k] ?? "";
    });
    f.started_at = toLocalInput(b.started_at);
    f.ended_at = toLocalInput(b.ended_at);
    open({
      ...f,
      id: b.id,
      retention_sample: !!b.retention_sample,
      report_url: b.report_url,
    });
  };
  const pick = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (f.size > 2 * 1024 * 1024) {
      setErr("The report file must be smaller than 2 MB.");
      e.target.value = "";
      return;
    }
    setErr("");
    setFile(f);
    setRemoveReport(false);
  };
  const save = async (e) => {
    e.preventDefault();
    setErr("");
    const fd = new FormData(); // FormData because a lab report file can be attached
    FIELDS.forEach((k) => fd.append(k, form[k] ?? ""));
    fd.append("retention_sample", form.retention_sample ? 1 : 0);
    if (file) fd.append("report", file);
    if (removeReport && !file) fd.append("remove_report", 1);
    try {
      if (form.id) {
        fd.append("_method", "PUT");
        await api.post(`/grinding/${form.id}`, fd);
      } else await api.post("/grinding", fd);
      setForm(null);
      load();
    } catch (x) {
      setErr(errMsg(x));
    }
  };
  const remove = async (b) => {
    if (confirm(`Delete batch ${b.batch_no}?`)) {
      await api.delete(`/grinding/${b.id}`);
      load();
    }
  };

  const s = meta?.summary;
  const packed =
    form && form.bags_filled && form.bag_weight_kg
      ? form.bags_filled * form.bag_weight_kg
      : null;
  const belowGrade =
    form &&
    form.grade &&
    form.lab_sulphur_percent !== "" &&
    Number(form.lab_sulphur_percent) < Number(form.grade);
  const reportName = useMemo(() => (file ? file.name : null), [file]);

  const Num = (k, label, extra = {}) => (
    <label>
      {label}
      <input
        type="number"
        step="any"
        min="0"
        value={form[k]}
        onChange={set(k)}
        {...extra}
      />
    </label>
  );

  return (
    <>
      <div className="head">
        <h1>Sulphur grinding batches</h1>
        <button className="btn" onClick={() => open(blank())}>
          Add batch
        </button>
      </div>

      {s && (
        <div className="stats">
          {[
            ["Batches", s.batches],
            ["Raw material (kg)", fmt(s.raw_kg)],
            ["Ready sulphur, QC passed (kg)", fmt(s.pass_kg)],
            ["Bags filled", fmt(s.bags, 0)],
          ].map(([k, v]) => (
            <div className="card stat" key={k}>
              <span>{k}</span>
              <b>{v}</b>
            </div>
          ))}
        </div>
      )}
      {meta?.by_grade?.length > 0 && (
        <p className="gradeline">
          {meta.by_grade.map((g) => (
            <span key={g.grade} className="chip on">
              Grade {g.grade}%: {fmt(g.kg)} kg ({g.batches} batches)
            </span>
          ))}
        </p>
      )}

      <div className="row filters">
        <input
          placeholder="Search batch, operator, machine, notes"
          value={q}
          onChange={filter(setQ)}
        />
        <select value={grade} onChange={filter(setGrade)}>
          <option value="">All grades</option>
          <option value="80">80%</option>
          <option value="90">90%</option>
          <option value="95">95%</option>
        </select>
        <select value={qc} onChange={filter(setQc)}>
          <option value="">All QC status</option>
          <option value="pass">Pass</option>
          <option value="hold">Hold</option>
          <option value="fail">Fail</option>
        </select>
        <label className="inline">
          From <input type="date" value={from} onChange={filter(setFrom)} />
        </label>
        <label className="inline">
          To <input type="date" value={to} onChange={filter(setTo)} />
        </label>
      </div>

      <table className="table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Batch / grade</th>
            <th>Raw material</th>
            <th>Heat / moisture</th>
            <th>bags</th>
            <th>Ready / yield</th>
            <th>Lab % / QC</th>
            <th>Machine / operator</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((b) => (
            <tr key={b.id}>
              <td data-label="Date">
                {new Date(b.batch_date).toLocaleDateString("en-IN")}
                {timeSpan(b) && (
                  <>
                    <br />
                    <small>{timeSpan(b)}</small>
                  </>
                )}
              </td>
              <td data-label="Batch / grade">
                <b>{b.batch_no}</b>
                <br />
                <small>
                  {b.grade ? `Grade ${b.grade}%` : "No grade"}
                  {b.product_type ? ` · ${b.product_type}` : ""}
                </small>
                {b.notes && (
                  <>
                    <br />
                    <small>{b.notes}</small>
                  </>
                )}
                <Steps b={b} onOpen={() => edit(b)} />
              </td>
              <td data-label="Raw material">{fmt(b.raw_material_kg)} kg</td>
              <td data-label="Heat / moisture">
                {b.heat_temp === null ? "—" : `${fmt(b.heat_temp, 1)} °C`}
                <br />
                <small>
                  {b.moisture_percent === null
                    ? "—"
                    : `${fmt(b.moisture_percent)} % moisture`}
                </small>
              </td>
              <td data-label="Suspension / bags">
                {b.suspension_qty === null
                  ? "—"
                  : `${fmt(b.suspension_qty)} ${b.suspension_unit}`}
                <br />
                <small>
                  {fmt(b.bags_filled, 0)} bags
                  {b.packed_kg !== null && ` (${fmt(b.packed_kg)} kg)`}
                </small>
              </td>
              <td data-label="Ready / yield">
                {b.output_kg === null ? "—" : `${fmt(b.output_kg)} kg`}
                <br />
                <small>
                  {b.yield_percent === null
                    ? "—"
                    : `${b.yield_percent} % yield`}
                </small>
              </td>
              <td data-label="Lab % / QC">
                <span className={b.below_grade ? "low" : ""}>
                  {b.lab_sulphur_percent === null
                    ? "—"
                    : `${fmt(b.lab_sulphur_percent)} %`}
                  {b.below_grade && " (below grade)"}
                </span>
                <br />
                <span className={`pill ${b.qc_status}`}>{b.qc_status}</span>
                {b.report_url && (
                  <>
                    {" "}
                    <a href={b.report_url} target="_blank" rel="noreferrer">
                      Report
                    </a>
                  </>
                )}
              </td>
              <td data-label="Machine / operator">
                {b.machine_no || "—"}
                <br />
                <small>{b.operator || "—"}</small>
              </td>
              <td className="actions">
                <button className="btn ghost sm" onClick={() => edit(b)}>
                  Edit
                </button>
                {isAdmin && (
                  <button className="btn danger sm" onClick={() => remove(b)}>
                    Delete
                  </button>
                )}
              </td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={9} className="muted">
                No batches yet. Press "Add batch".
              </td>
            </tr>
          )}
        </tbody>
      </table>
      <Pager meta={meta} onPage={setPage} />

      {form && (
        <div className="modal" onClick={() => setForm(null)}>
          <form
            className="card modal-box wide"
            onClick={(e) => e.stopPropagation()}
            onSubmit={save}
          >
            <h2>{form.id ? "Edit batch" : "Add grinding batch"}</h2>
            {err && <p className="note bad">{err}</p>}

            <h3 className="sec">1. Batch (બેચની વિગત)</h3>
            <div className="grid2">
              <label>
                Batch no. (બેચ નંબર)
                <input
                  placeholder="Blank = automatic"
                  value={form.batch_no}
                  onChange={set("batch_no")}
                />
              </label>
              <label>
                Date (તારીખ)
                <input
                  type="date"
                  required
                  value={form.batch_date}
                  onChange={set("batch_date")}
                />
              </label>
              <label>
                Grade (ગ્રેડ)
                <select value={form.grade} onChange={set("grade")}>
                  <option value="">Select</option>
                  <option value="80">80%</option>
                  <option value="90">90%</option>
                  <option value="95">95%</option>
                </select>
              </label>
              <label>
                Product type (પ્રોડક્ટ પ્રકાર)
                <select
                  value={form.product_type}
                  onChange={set("product_type")}
                >
                  <option value="">Select</option>
                  <option value="WP">WP (Wettable Powder)</option>
                  <option value="WDG">WDG (Water Dispersible Granule)</option>
                  <option value="SC">SC (Suspension Concentrate)</option>
                  <option value="DP">DP (Dust Powder)</option>
                  <option value="Micronized">Micronized</option>
                  <option value="Bentonite">Bentonite Sulphur</option>
                  <option value="Other">Other</option>
                </select>
              </label>
              <label>
                Packing type (પેકિંગ)
                <input
                  placeholder="e.g. 25 kg bag"
                  value={form.packing_type}
                  onChange={set("packing_type")}
                />
              </label>
              <label>
                Machine / mill no. (મશીન નંબર)
                <input value={form.machine_no} onChange={set("machine_no")} />
              </label>
              <label>
                Operator (ઓપરેટર)
                <input value={form.operator} onChange={set("operator")} />
              </label>
            </div>

            <h3 className="sec">2. Process (પ્રક્રિયા)</h3>
            <div className="grid2">
              <label>
                Batch start time (બેચ શરૂ થયાનો સમય)
                <input
                  type="datetime-local"
                  value={form.started_at}
                  onChange={set("started_at")}
                />
              </label>
              <label>
                Batch end time (બેચ પૂરો થયાનો સમય)
                <input
                  type="datetime-local"
                  min={form.started_at || undefined}
                  value={form.ended_at}
                  onChange={set("ended_at")}
                />
              </label>
              {Num("raw_material_kg", "Raw material, kg (કાચો માલ)", {
                required: true,
              })}
              {Num("heat_temp", "Heat, °C (હીટ)")}
              {Num("moisture_percent", "Moisture, % (મોઇશ્ચર)", { max: 100 })}
              {/* {Num("suspension_qty", "Suspension quantity (સસ્પેન્શન કેટલું)")}
              <label>
                Suspension unit (એકમ)
                <select
                  value={form.suspension_unit}
                  onChange={set("suspension_unit")}
                >
                  <option value="kg">kg</option>
                  <option value="litre">litre</option>
                </select>
              </label> */}

              {Num("bags_filled", "Bags filled (ભરેલી બેગ)", { step: 1 })}
              {Num("bag_weight_kg", "Weight of one bag, kg (એક બેગનું વજન)")}
              {Num("output_kg", "Ready sulphur, kg (તૈયાર માલ / stock)")}
            </div>
            <div className="row">
              <button
                type="button"
                className="btn ghost sm"
                onClick={() => setForm({ ...form, started_at: nowLocal() })}
              >
                Start = now (હમણાં શરૂ)
              </button>
              <button
                type="button"
                className="btn ghost sm"
                onClick={() => setForm({ ...form, ended_at: nowLocal() })}
              >
                End = now (હમણાં પૂરો)
              </button>
            </div>
            {duration(form.started_at, form.ended_at) && (
              <p className="note ok">
                Batch time (કુલ સમય): {duration(form.started_at, form.ended_at)}
              </p>
            )}
            {packed !== null && (
              <p className="note ok">Bags x weight = {fmt(packed)} kg packed</p>
            )}

            <h3 className="sec">3. Formulation (રેસીપી)</h3>
            <div className="grid2">
              {Num("sulphur_kg", "Sulphur, kg (સલ્ફર)")}
              {Num(
                "bentonite_kg",
                "Bentonite / filler, kg (બેન્ટોનાઇટ / ફિલર)",
              )}
              {Num("wetting_agent_kg", "Wetting agent, kg (વેટિંગ એજન્ટ)")}
              {Num(
                "dispersing_agent_kg",
                "Dispersing agent, kg (ડિસ્પર્સિંગ એજન્ટ)",
              )}
              <label>
                Raw material supplier (સપ્લાયર)
                <input value={form.supplier} onChange={set("supplier")} />
              </label>
              <label>
                Raw material lot no. (લોટ નંબર)
                <input value={form.raw_lot_no} onChange={set("raw_lot_no")} />
              </label>
            </div>

            <h3 className="sec">4. Quality check (ગુણવત્તા ચકાસણી)</h3>
            <div className="grid2">
              {Num("lab_sulphur_percent", "Lab result: sulphur % (લેબ ટેસ્ટ)", {
                max: 100,
              })}
              <label>
                QC status (ગુણવત્તા સ્થિતિ)
                <select value={form.qc_status} onChange={set("qc_status")}>
                  <option value="hold">Hold (રોકેલ)</option>
                  <option value="pass">Pass (પાસ)</option>
                  <option value="fail">Fail (ફેલ)</option>
                </select>
              </label>
              {Num("fineness_value", "Fineness (કણનું કદ)")}
              <label>
                Fineness unit (એકમ)
                <select
                  value={form.fineness_unit}
                  onChange={set("fineness_unit")}
                >
                  <option value="micron">micron</option>
                  <option value="mesh">mesh</option>
                </select>
              </label>
              {Num(
                "suspensibility_percent",
                "Suspensibility, % (પાણીમાં તરતો રહેવાનું પ્રમાણ)",
                { max: 100 },
              )}
              {Num("wettability_sec", "Wettability, seconds (ભીનું થવાનો સમય)")}
              {Num(
                "wet_sieve_residue_percent",
                "Wet sieve residue, % (ચાળણી પર રહેલો માલ)",
                {
                  max: 100,
                },
              )}
              {Num("ph", "pH (પીએચ)", { max: 14 })}
              {Num("bulk_density", "Bulk density (બલ્ક ડેન્સિટી)")}
              <label>
                Colour / appearance (રંગ)
                <input value={form.appearance} onChange={set("appearance")} />
              </label>
            </div>
            {belowGrade && (
              <p className="note bad">
                The lab result ({form.lab_sulphur_percent}%) is below the grade
                ({form.grade}%).
              </p>
            )}

            <h3 className="sec">5. Compliance (રેકોર્ડ)</h3>
            <div className="grid2">
              <label>
                Manufacturing date (બનાવ્યાની તારીખ)
                <input
                  type="date"
                  value={form.mfg_date}
                  onChange={set("mfg_date")}
                />
              </label>
              <label>
                Expiry date (સમાપ્તિ તારીખ)
                <input
                  type="date"
                  min={form.mfg_date || undefined}
                  value={form.expiry_date}
                  onChange={set("expiry_date")}
                />
              </label>
            </div>
            <label className="check">
              <input
                type="checkbox"
                checked={form.retention_sample}
                onChange={(e) =>
                  setForm({ ...form, retention_sample: e.target.checked })
                }
              />{" "}
              Retention sample kept (નમૂનો રાખ્યો)
            </label>
            <label>
              Lab report (લેબ રિપોર્ટ): PDF, JPG or PNG, up to 2 MB
              <input
                type="file"
                accept="application/pdf,image/jpeg,image/png,image/webp"
                onChange={pick}
              />
            </label>
            {reportName && <p className="muted">Selected: {reportName}</p>}
            {!file && !removeReport && form.report_url && (
              <p>
                <a href={form.report_url} target="_blank" rel="noreferrer">
                  View current report
                </a>{" "}
                <button
                  type="button"
                  className="btn ghost sm"
                  onClick={() => setRemoveReport(true)}
                >
                  Remove report
                </button>
              </p>
            )}
            <label>
              Notes (નોંધ)
              <textarea rows={2} value={form.notes} onChange={set("notes")} />
            </label>

            <div className="row">
              <button className="btn">Save batch</button>
              <button
                type="button"
                className="btn ghost"
                onClick={() => setForm(null)}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
