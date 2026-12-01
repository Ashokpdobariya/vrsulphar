import { useEffect, useState } from 'react';
import api, { errMsg } from '../api';

const blank = { company_name: '', business_type: 'Sulphur manufacturing', main_products: '', address: '', city: '', state: '', pincode: '', gst_no: '', licence_no: '' };

export default function Company() {
  const [f, setF] = useState(blank);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => { api.get('/company').then((r) => setF({ ...blank, ...Object.fromEntries(Object.entries(r.data).map(([k, v]) => [k, v ?? ''])) })); }, []);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault(); setMsg(''); setErr('');
    try { await api.put('/company', f); setMsg('Company details saved.'); } catch (x) { setErr(errMsg(x)); }
  };

  return (
    <>
      <h1>Company details</h1>
      <form className="card" onSubmit={save}>
        {msg && <p className="note ok">{msg}</p>}{err && <p className="note bad">{err}</p>}
        <div className="grid2">
          <label>Company name<input required value={f.company_name} onChange={set('company_name')} /></label>
          <label>Type of business
            <select value={f.business_type} onChange={set('business_type')}>
              <option>Sulphur manufacturing</option><option>Pesticide manufacturing</option><option>Both</option>
            </select>
          </label>
        </div>
        <label>Main products<input placeholder="e.g. Sulphur 80% WDG, Fungicide" value={f.main_products} onChange={set('main_products')} /></label>
        <label>Address<textarea required rows={2} value={f.address} onChange={set('address')} /></label>
        <div className="grid3">
          <label>City<input value={f.city} onChange={set('city')} /></label>
          <label>State<input value={f.state} onChange={set('state')} /></label>
          <label>Pincode<input inputMode="numeric" maxLength={6} value={f.pincode} onChange={set('pincode')} /></label>
        </div>
        <div className="grid2">
          <label>GST no.<input maxLength={15} value={f.gst_no} onChange={set('gst_no')} /></label>
          <label>Pesticide licence no.<input value={f.licence_no} onChange={set('licence_no')} /></label>
        </div>
        <button className="btn">Save company details</button>
      </form>
    </>
  );
}
