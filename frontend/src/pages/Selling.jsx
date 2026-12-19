import { useCallback, useEffect, useState } from "react";
import api, { errMsg } from "../api";
import { useAuth } from "../auth.jsx";
import { Pager } from "../components/ui.jsx";

const today = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
const FIELDS = [
  "sale_date",
  "company_name",
  "owner_name",
  "mobile",
  "gst_no",
  "batch_no",
  "grade",
  "bags",
  "total_kg",
  "vehicle_no",
  "driver_name",
  "driver_mobile",
  "transporter_name",
  "transporter_mobile",
  "notes",
];
const blank = () => ({
  ...Object.fromEntries(FIELDS.map((k) => [k, ""])),
  sale_date: today(),
});
const fmt = (v, d = 2) =>
  v === null || v === undefined || v === ""
    ? "—"
    : Number(v).toLocaleString("en-IN", { maximumFractionDigits: d });

export default function Selling() {
  const { user } = useAuth();
  const isAdmin = user.role === "admin";
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [grade, setGrade] = useState("");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null);
  const [file, setFile] = useState(null);
  const [removeChallan, setRemoveChallan] = useState(false);
  const [err, setErr] = useState("");
  const [batches, setBatches] = useState([]); // grinding batches with remaining kg
  const [manualBatch, setManualBatch] = useState(false);
  const [customers, setCustomers] = useState([]); // registered customers (suggestions)

  const load = useCallback(() => {
    api
      .get("/sales", { params: { q, from, to, grade, page } })
      .then((r) => {
        setRows(r.data.data);
        setMeta(r.data);
      });
  }, [q, from, to, grade, page]);
  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  // company name suggestions from registered customers
  const companyText = form ? form.company_name : null;
  useEffect(() => {
    if (companyText === null) return;
    const t = setTimeout(() => {
      api
        .get("/sales/customers", { params: { q: companyText } })
        .then((r) => setCustomers(r.data))
        .catch(() => {});
    }, 250);
    return () => clearTimeout(t);
  }, [companyText]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const setUpper = (k) => (e) =>
    setForm({ ...form, [k]: e.target.value.toUpperCase().replace(/\s/g, "") });
  const filter = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };
  const open = (f) => {
    setForm(f);
    setFile(null);
    setRemoveChallan(false);
    setErr("");
    setManualBatch(false);
    api
      .get("/sales/batch-options", { params: { exclude: f.id } })
      .then((r) => {
        setBatches(r.data);
        if (f.batch_no && !r.data.some((b) => b.batch_no === f.batch_no))
          setManualBatch(true); // old / manual batch number
      })
      .catch(() => setBatches([]));
  };
  const edit = (b) => {
    const f = {};
    FIELDS.forEach((k) => {
      f[k] = b[k] ?? "";
    });
    open({ ...f, id: b.id, challan_url: b.challan_url });
  };
  const pick = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (f.size > 2 * 1024 * 1024) {
      setErr("The challan file must be smaller than 2 MB.");
      e.target.value = "";
      return;
    }
    setErr("");
    setFile(f);
    setRemoveChallan(false);
  };
  const save = async (e) => {
    e.preventDefault();
    setErr("");
    const fd = new FormData(); // FormData because a challan file can be attached
    FIELDS.forEach((k) => fd.append(k, form[k] ?? ""));
    if (file) fd.append("challan", file);
    if (removeChallan && !file) fd.append("remove_challan", 1);
    try {
      if (form.id) {
        fd.append("_method", "PUT");
        await api.post(`/sales/${form.id}`, fd);
      } else await api.post("/sales", fd);
      setForm(null);
      load();
    } catch (x) {
      setErr(errMsg(x));
    }
  };
  // picking a registered customer fills owner, mobile and GST
  const onCompany = (e) => {
    const v = e.target.value;
    const c = customers.find(
      (x) => x.company_name.toLowerCase() === v.toLowerCase(),
    );
    setForm({
      ...form,
      company_name: v,
      ...(c
        ? {
            owner_name: c.owner_name || "",
            mobile: c.mobile || "",
            gst_no: c.gst_no || "",
          }
        : {}),
    });
  };
  // picking a grinding batch fills the grade
  const pickBatch = (e) => {
    const v = e.target.value;
    if (v === "__manual") {
      setManualBatch(true);
      setForm({ ...form, batch_no: "" });
      return;
    }
    setManualBatch(false);
    const b = batches.find((x) => x.batch_no === v);
    setForm({ ...form, batch_no: v, grade: b?.grade || form.grade });
  };
  const pdf = async (b) => {
    try {
      const r = await api.get(`/sales/${b.id}/pdf`, { responseType: "blob" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(r.data);
      a.download = `challan-${b.sale_no}.pdf`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch {
      alert("Could not create the PDF.");
    }
  };
  const remove = async (b) => {
    if (confirm(`Delete sale ${b.sale_no} (${b.company_name})?`)) {
      await api.delete(`/sales/${b.id}`);
      load();
    }
  };

  const s = meta?.summary;
  const selected = form ? batches.find((b) => b.batch_no === form.batch_no) : null;
  const leftAfter = selected
    ? selected.remaining_kg - Number(form.total_kg || 0)
    : null;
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
  const Txt = (k, label, extra = {}) => (
    <label>
      {label}
      <input value={form[k]} onChange={set(k)} {...extra} />
    </label>
  );

  return (
    <>
      <div className="head">
        <h1>Selling (વેચાણ)</h1>
        <button className="btn" onClick={() => open(blank())}>
          Add sale
        </button>
      </div>

      {s && (
        <div className="stats">
          {[
            ["Sales", s.sales],
            ["Bags sold", fmt(s.bags, 0)],
            ["Total quantity (kg)", fmt(s.total_kg)],
            ["Total quantity (ton)", fmt(s.total_kg / 1000, 3)],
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
              Grade {g.grade}%: {fmt(g.kg)} kg ({g.sales} sales)
            </span>
          ))}
        </p>
      )}

      <div className="row filters">
        <input
          placeholder="Search company, owner, mobile, GST, batch, vehicle"
          value={q}
          onChange={filter(setQ)}
        />
        <select value={grade} onChange={filter(setGrade)}>
          <option value="">All grades</option>
          <option value="80">80%</option>
          <option value="90">90%</option>
          <option value="95">95%</option>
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
            <th>Date / sale no.</th>
            <th>Sold to</th>
            <th>Batch / grade</th>
            <th>Bags / quantity</th>
            <th>Vehicle / driver</th>
            <th>Transporter</th>
            <th>Challan</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((b) => (
            <tr key={b.id}>
              <td data-label="Date / sale no.">
                {new Date(b.sale_date).toLocaleDateString("en-IN")}
                <br />
                <small>{b.sale_no}</small>
              </td>
              <td data-label="Sold to">
                <b>{b.company_name}</b>
                {b.owner_name && (
                  <>
                    <br />
                    <small>{b.owner_name}</small>
                  </>
                )}
                {b.mobile && (
                  <>
                    <br />
                    <small>
                      <a href={`tel:${b.mobile}`}>{b.mobile}</a>
                    </small>
                  </>
                )}
                {b.gst_no && (
                  <>
                    <br />
                    <small>GST: {b.gst_no}</small>
                  </>
                )}
              </td>
              <td data-label="Batch / grade">
                {b.batch_no || "—"}
                <br />
                <small>{b.grade ? `Grade ${b.grade}%` : "No grade"}</small>
              </td>
              <td data-label="Bags / quantity">
                {fmt(b.bags, 0)} bags
                <br />
                <small>
                  {fmt(b.total_kg)} kg ({fmt(b.total_ton, 3)} ton)
                </small>
              </td>
              <td data-label="Vehicle / driver">
                <b>{b.vehicle_no || "—"}</b>
                <br />
                <small>{b.driver_name || "—"}</small>
                {b.driver_mobile && (
                  <>
                    <br />
                    <small>
                      <a href={`tel:${b.driver_mobile}`}>{b.driver_mobile}</a>
                    </small>
                  </>
                )}
              </td>
              <td data-label="Transporter">
                {b.transporter_name || "—"}
                {b.transporter_mobile && (
                  <>
                    <br />
                    <small>
                      <a href={`tel:${b.transporter_mobile}`}>
                        {b.transporter_mobile}
                      </a>
                    </small>
                  </>
                )}
              </td>
              <td data-label="Challan">
                {b.challan_url ? (
                  <a href={b.challan_url} target="_blank" rel="noreferrer">
                    View challan
                  </a>
                ) : (
                  <span className="pill hold">Challan pending</span>
                )}
              </td>
              <td className="actions">
                <button className="btn ghost sm" onClick={() => pdf(b)}>
                  PDF
                </button>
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
              <td colSpan={8} className="muted">
                No sales yet. Press "Add sale".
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
            <h2>{form.id ? "Edit sale" : "Add sale"}</h2>
            {err && <p className="note bad">{err}</p>}

            <h3 className="sec">1. Sale details (કોને વેચ્યું)</h3>
            <div className="grid2">
              <label>
                Date (તારીખ)
                <input
                  type="date"
                  required
                  value={form.sale_date}
                  onChange={set("sale_date")}
                />
              </label>
              <label>
                Company name (કંપનીનું નામ)
                <input
                  required
                  list="customer-list"
                  autoComplete="off"
                  placeholder="Type to pick a registered customer"
                  value={form.company_name}
                  onChange={onCompany}
                />
                <datalist id="customer-list">
                  {customers.map((c) => (
                    <option key={c.id} value={c.company_name}>
                      {c.owner_name} {c.mobile}
                    </option>
                  ))}
                </datalist>
              </label>
              {Txt("owner_name", "Owner name (માલિકનું નામ)")}
              {Txt("mobile", "Mobile no. (મોબાઇલ નંબર)", {
                inputMode: "numeric",
                maxLength: 10,
              })}
              <label>
                Company GST no. (કંપનીનો GST નંબર)
                <input
                  maxLength={15}
                  placeholder="24ABCDE1234F1Z5"
                  value={form.gst_no}
                  onChange={setUpper("gst_no")}
                />
              </label>
              <label>
                Batch no. (બેચ નંબર)
                <select
                  value={manualBatch ? "__manual" : form.batch_no}
                  onChange={pickBatch}
                >
                  <option value="">Select a grinding batch</option>
                  {batches.map((b) => (
                    <option
                      key={b.batch_no}
                      value={b.batch_no}
                      disabled={b.qc_status === "fail"}
                    >
                      {b.batch_no} · {b.grade ? `${b.grade}%` : "no grade"} ·{" "}
                      {fmt(b.remaining_kg)} kg left
                      {b.qc_status !== "pass" ? ` · QC ${b.qc_status}` : ""}
                    </option>
                  ))}
                  <option value="__manual">Other / not in list (type it)</option>
                </select>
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
              {Num("bags", "Bags (કેટલી બેગ)", { step: 1 })}
              {Num("total_kg", "Total quantity, kg (કુલ વજન)", {
                required: true,
              })}
            </div>
            {manualBatch && (
              <label>
                Batch no., typed (બેચ નંબર લખો)
                <input value={form.batch_no} onChange={set("batch_no")} />
              </label>
            )}
            {selected && (
              <>
                <p className="note ok">
                  Batch {selected.batch_no}: ready {fmt(selected.ready_kg)} kg,
                  already sold {fmt(selected.sold_kg)} kg, remaining{" "}
                  <b>{fmt(selected.remaining_kg)} kg</b> (બાકી માલ)
                  {leftAfter !== null && Number(form.total_kg) > 0 && (
                    <> · after this sale: {fmt(leftAfter)} kg</>
                  )}
                </p>
                {leftAfter !== null && leftAfter < 0 && (
                  <p className="note bad">
                    This sale is {fmt(-leftAfter)} kg more than the remaining
                    quantity of the batch.
                  </p>
                )}
                {selected.qc_status !== "pass" && (
                  <p className="note bad">
                    The quality check of this batch is "{selected.qc_status}", not
                    "pass" yet.
                  </p>
                )}
              </>
            )}
            {form.total_kg !== "" && Number(form.total_kg) > 0 && (
              <p className="note ok">
                {fmt(form.total_kg)} kg = {fmt(form.total_kg / 1000, 3)} ton
              </p>
            )}

            <h3 className="sec">2. Vehicle and transport (વાહન અને પરિવહન)</h3>
            <div className="grid2">
              <label>
                Vehicle no. (ગાડી નંબર)
                <input
                  placeholder="GJ01AB1234"
                  value={form.vehicle_no}
                  onChange={setUpper("vehicle_no")}
                />
              </label>
              {Txt("driver_name", "Driver name (ડ્રાઇવરનું નામ)")}
              {Txt("driver_mobile", "Driver mobile (ડ્રાઇવરનો મોબાઇલ)", {
                inputMode: "numeric",
                maxLength: 10,
              })}
              {Txt(
                "transporter_name",
                "Transporter owner / company (ટ્રાન્સપોર્ટરનું નામ)",
              )}
              {Txt(
                "transporter_mobile",
                "Transporter mobile (ટ્રાન્સપોર્ટરનો મોબાઇલ)",
                { inputMode: "numeric", maxLength: 10 },
              )}
            </div>
            <label>
              Challan upload (ચલણ અપલોડ): PDF, JPG or PNG, up to 2 MB
              <input
                type="file"
                accept="application/pdf,image/jpeg,image/png,image/webp"
                onChange={pick}
              />
            </label>
            {file && <p className="muted">Selected: {file.name}</p>}
            {!file && !removeChallan && form.challan_url && (
              <p>
                <a href={form.challan_url} target="_blank" rel="noreferrer">
                  View current challan
                </a>{" "}
                <button
                  type="button"
                  className="btn ghost sm"
                  onClick={() => setRemoveChallan(true)}
                >
                  Remove challan
                </button>
              </p>
            )}
            <label>
              Notes (નોંધ)
              <textarea rows={2} value={form.notes} onChange={set("notes")} />
            </label>

            <div className="row">
              <button className="btn">Save sale</button>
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
