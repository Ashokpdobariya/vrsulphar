import { useCallback, useEffect, useState } from 'react';
import api, { errMsg } from '../api';
import { useAuth } from '../auth.jsx';
import { Pager, StatusPill } from '../components/ui.jsx';

const STATUSES = ['pending', 'confirmed', 'dispatched', 'delivered', 'cancelled'];
const inr = (n) => '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });

export default function Orders() {
  const { isStaff } = useAuth();
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(null);
  const [err, setErr] = useState('');
  const [toast, setToast] = useState('');

  const load = useCallback(() => {
    api.get('/orders', { params: { status, q, page } }).then((r) => { setRows(r.data.data); setMeta(r.data); });
  }, [status, q, page]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  const newOrder = async () => {
    const { data } = await api.get('/products');
    setProducts(data); setErr('');
    setForm({ product_id: data[0]?.id || '', quantity: '', notes: '' });
  };
  const place = async (e) => {
    e.preventDefault(); setErr('');
    try { await api.post('/orders', form); setForm(null); load(); } catch (x) { setErr(errMsg(x)); }
  };
  const update = async (o, patch) => {
    setToast('');
    try { await api.patch(`/orders/${o.id}`, { status: o.status, ...patch }); } catch (x) { setToast(errMsg(x)); }
    load();
  };

  // PDF comes back as a blob, so errors need to be read out of the blob
  const invoice = async (o) => {
    setToast('');
    try {
      const r = await api.get(`/orders/${o.id}/invoice`, { responseType: 'blob' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(r.data); a.download = `invoice-${o.order_no}.pdf`; a.click();
      URL.revokeObjectURL(a.href); load();
    } catch (x) {
      try { setToast(JSON.parse(await x.response.data.text()).message); } catch { setToast('Could not create the invoice.'); }
    }
  };

  const chosen = products.find((p) => String(p.id) === String(form?.product_id));
  const estimate = chosen && form.quantity ? form.quantity * chosen.price : 0;

  return (
    <>
      <div className="head"><h1>Orders</h1>{!isStaff && <button className="btn" onClick={newOrder}>New order</button>}</div>
      {toast && <p className="note bad">{toast}</p>}
      <div className="row filters">
        <input placeholder="Search order no. or product" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      <table className="table">
        <thead><tr><th>Order</th>{isStaff && <th>Customer</th>}<th>Product</th><th>Quantity</th><th>Rate</th><th>Amount (excl. GST)</th><th>Status</th><th>Invoice</th></tr></thead>
        <tbody>
          {rows.map((o) => {
            const billable = !['pending', 'cancelled'].includes(o.status);
            return (
              <tr key={o.id}>
                <td data-label="Order">{o.order_no}<br /><small>{new Date(o.created_at).toLocaleDateString('en-IN')}</small></td>
                {isStaff && <td data-label="Customer">{o.user?.company_name || o.user?.name}<br /><small>{o.user?.mobile}</small></td>}
                <td data-label="Product">{o.product}</td>
                <td data-label="Quantity">{Number(o.quantity)} {o.unit}</td>
                <td data-label="Rate">{isStaff && !o.invoice_no
                  ? <input className="amt" type="number" min="0" step="any" defaultValue={o.rate ?? ''} onBlur={(e) => e.target.value !== String(o.rate ?? '') && e.target.value && update(o, { rate: e.target.value })} />
                  : o.rate ? inr(o.rate) : '—'}</td>
                <td data-label="Amount">{o.amount ? inr(o.amount) : '—'}</td>
                <td data-label="Status">{isStaff
                  ? <select value={o.status} onChange={(e) => update(o, { status: e.target.value })}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
                  : <StatusPill s={o.status} />}</td>
                <td data-label="Invoice">{billable ? <button className="btn ghost sm" onClick={() => invoice(o)}>{o.invoice_no || 'Get invoice'}</button> : <small className="muted">After confirmation</small>}</td>
              </tr>
            );
          })}
          {rows.length === 0 && <tr><td colSpan={8} className="muted">No orders yet.</td></tr>}
        </tbody>
      </table>
      <Pager meta={meta} onPage={setPage} />

      {form && (
        <div className="modal" onClick={() => setForm(null)}>
          <form className="card modal-box" onClick={(e) => e.stopPropagation()} onSubmit={place}>
            <h2>New order</h2>
            {err && <p className="note bad">{err}</p>}
            <label>Product
              <select value={form.product_id} onChange={(e) => setForm({ ...form, product_id: e.target.value })}>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name} — {inr(p.price)}/{p.unit}{p.in_stock ? '' : ' (out of stock)'}</option>)}
              </select>
            </label>
            {chosen?.image_url && <img className="order-img" src={chosen.image_url} alt={chosen.name} />}
            <label>Quantity{chosen && ` (${chosen.unit})`}<input type="number" step="any" min="0" required value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} /></label>
            {chosen && estimate > 0 && <p className="note ok">Amount {inr(estimate)} + {Number(chosen.gst_percent)}% GST = {inr(estimate * (1 + chosen.gst_percent / 100))}</p>}
            {chosen && !chosen.in_stock && <p className="note bad">This product is out of stock. Your order will wait until new stock is ready.</p>}
            <label>Notes<textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></label>
            <div className="row"><button className="btn">Place order</button><button type="button" className="btn ghost" onClick={() => setForm(null)}>Cancel</button></div>
          </form>
        </div>
      )}
    </>
  );
}
