import { useCallback, useEffect, useMemo, useState } from 'react';
import api, { errMsg } from '../api';
import { useAuth } from '../auth.jsx';

const blank = { name: '', sku: '', category: 'Sulphur', hsn_code: '2503', unit: 'kg', price: '', gst_percent: 5, stock_qty: '', min_stock: '', is_active: true };
const fmt = (n) => Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });

export default function Products() {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [form, setForm] = useState(null);
  const [stock, setStock] = useState(null); // { product, type, quantity, note, history }
  const [err, setErr] = useState('');
  const [file, setFile] = useState(null);       // newly chosen photo
  const [removeImg, setRemoveImg] = useState(false);
  const filePreview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);

  const load = useCallback(() => { api.get('/products', { params: { q, category: cat } }).then((r) => setRows(r.data)); }, [q, cat]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  const save = async (e) => {
    e.preventDefault(); setErr('');
    const fd = new FormData();   // FormData is needed because a photo file is sent
    ['name', 'sku', 'category', 'hsn_code', 'unit', 'price', 'gst_percent', 'min_stock'].forEach((k) => fd.append(k, form[k] ?? ''));
    if (!form.id) fd.append('stock_qty', form.stock_qty ?? '');
    fd.append('is_active', form.is_active ? 1 : 0);
    if (file) fd.append('image', file);
    if (removeImg && !file) fd.append('remove_image', 1);
    try {
      if (form.id) { fd.append('_method', 'PUT'); await api.post(`/products/${form.id}`, fd); }
      else await api.post('/products', fd);
      setForm(null); setFile(null); load();
    } catch (x) { setErr(errMsg(x)); }
  };
  const pick = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (f.size > 2 * 1024 * 1024) { setErr('The photo must be smaller than 2 MB.'); e.target.value = ''; return; }
    setErr(''); setFile(f); setRemoveImg(false);
  };
  const remove = async (p) => { if (confirm(`Delete ${p.name}? Old orders keep their product name.`)) { await api.delete(`/products/${p.id}`); load(); } };

  const openStock = async (p) => {
    setErr('');
    const { data } = await api.get(`/products/${p.id}/movements`);
    setStock({ product: p, type: 'in', quantity: '', note: '', history: data });
  };
  const saveStock = async (e) => {
    e.preventDefault(); setErr('');
    try {
      await api.post(`/products/${stock.product.id}/stock`, { type: stock.type, quantity: stock.quantity, note: stock.note });
      setStock(null); load();
    } catch (x) { setErr(errMsg(x)); }
  };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <>
      <div className="head"><h1>Products & stock</h1><button className="btn" onClick={() => { setForm(blank); setFile(null); setRemoveImg(false); setErr(''); }}>Add product</button></div>
      <div className="row filters">
        <input placeholder="Search name or SKU" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option><option>Sulphur</option><option>Pesticide</option><option>Other</option></select>
      </div>

      <table className="table">
        <thead><tr><th>Photo</th><th>Product</th><th>Category</th><th>Price (excl. GST)</th><th>GST</th><th>Stock</th><th>Status</th><th /></tr></thead>
        <tbody>
          {rows.map((p) => {
            const low = Number(p.stock_qty) <= Number(p.min_stock);
            return (
              <tr key={p.id}>
                <td data-label="Photo">{p.image_url ? <img className="thumb" src={p.image_url} alt={p.name} /> : <span className="thumb empty">No photo</span>}</td>
                <td data-label="Product">{p.name}<br /><small>{p.sku} {p.hsn_code && `· HSN ${p.hsn_code}`}</small></td>
                <td data-label="Category">{p.category}</td>
                <td data-label="Price">₹{fmt(p.price)} / {p.unit}</td>
                <td data-label="GST">{Number(p.gst_percent)}%</td>
                <td data-label="Stock" className={low ? 'low' : ''}>{fmt(p.stock_qty)} {p.unit}{low && <><br /><small>Low stock (min {fmt(p.min_stock)})</small></>}</td>
                <td data-label="Status">{p.is_active ? 'Active' : 'Hidden'}</td>
                <td className="actions">
                  <button className="btn sm" onClick={() => openStock(p)}>Stock</button>
                  <button className="btn ghost sm" onClick={() => { setForm({ ...p, hsn_code: p.hsn_code || '', sku: p.sku || '' }); setFile(null); setRemoveImg(false); setErr(''); }}>Edit</button>
                  {isAdmin && <button className="btn danger sm" onClick={() => remove(p)}>Delete</button>}
                </td>
              </tr>
            );
          })}
          {rows.length === 0 && <tr><td colSpan={8} className="muted">No products yet. Add your first product.</td></tr>}
        </tbody>
      </table>

      {form && (
        <div className="modal" onClick={() => setForm(null)}>
          <form className="card modal-box" onClick={(e) => e.stopPropagation()} onSubmit={save}>
            <h2>{form.id ? 'Edit product' : 'Add product'}</h2>
            {err && <p className="note bad">{err}</p>}
            <label>Product name<input required value={form.name} onChange={set('name')} /></label>
            <div className="grid2">
              <label>SKU / code<input value={form.sku} onChange={set('sku')} /></label>
              <label>Category<select value={form.category} onChange={set('category')}><option>Sulphur</option><option>Pesticide</option><option>Other</option></select></label>
              <label>HSN code<input value={form.hsn_code} onChange={set('hsn_code')} /></label>
              <label>Unit<select value={form.unit} onChange={set('unit')}><option>kg</option><option>ton</option><option>litre</option><option>bag</option><option>box</option></select></label>
              <label>Price per unit (₹, excl. GST)<input type="number" step="any" min="0" required value={form.price} onChange={set('price')} /></label>
              <label>GST %<input type="number" step="any" min="0" max="28" required value={form.gst_percent} onChange={set('gst_percent')} /></label>
              {!form.id && <label>Opening stock<input type="number" step="any" min="0" value={form.stock_qty} onChange={set('stock_qty')} /></label>}
              <label>Low-stock alert at<input type="number" step="any" min="0" value={form.min_stock} onChange={set('min_stock')} /></label>
            </div>
            <label>Product photo (JPG, PNG or WebP, up to 2 MB)
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} />
            </label>
            {(filePreview || (!removeImg && form.image_url)) && (
              <div className="photo-prev">
                <img src={filePreview || form.image_url} alt="Preview" />
                {!file && <button type="button" className="btn ghost sm" onClick={() => setRemoveImg(true)}>Remove photo</button>}
              </div>
            )}
            <label className="check"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /> Show to customers</label>
            <div className="row"><button className="btn">Save product</button><button type="button" className="btn ghost" onClick={() => setForm(null)}>Cancel</button></div>
          </form>
        </div>
      )}

      {stock && (
        <div className="modal" onClick={() => setStock(null)}>
          <form className="card modal-box" onClick={(e) => e.stopPropagation()} onSubmit={saveStock}>
            <h2>{stock.product.name}</h2>
            <p>In stock now: <b>{fmt(stock.product.stock_qty)} {stock.product.unit}</b></p>
            {err && <p className="note bad">{err}</p>}
            <div className="grid2">
              <label>Action<select value={stock.type} onChange={(e) => setStock({ ...stock, type: e.target.value })}><option value="in">Add stock (production / purchase)</option><option value="out">Remove stock (damage / sample)</option></select></label>
              <label>Quantity ({stock.product.unit})<input type="number" step="any" min="0" required value={stock.quantity} onChange={(e) => setStock({ ...stock, quantity: e.target.value })} /></label>
            </div>
            <label>Note<input placeholder="e.g. Batch 24-117 produced" value={stock.note} onChange={(e) => setStock({ ...stock, note: e.target.value })} /></label>
            <div className="row"><button className="btn">Update stock</button><button type="button" className="btn ghost" onClick={() => setStock(null)}>Close</button></div>
            <h3>Recent movements</h3>
            {stock.history.length === 0 ? <p className="muted">No movements yet.</p> : stock.history.map((m) => (
              <div className="line" key={m.id}>
                <span>{m.note || (m.type === 'in' ? 'Stock added' : 'Stock removed')}<br /><small>{new Date(m.created_at).toLocaleDateString('en-IN')} · {m.user?.name}</small></span>
                <b className={m.type === 'in' ? 'plus' : 'minus'}>{m.type === 'in' ? '+' : '−'}{fmt(m.quantity)}</b>
              </div>
            ))}
          </form>
        </div>
      )}
    </>
  );
}
