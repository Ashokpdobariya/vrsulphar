import { useCallback, useEffect, useState } from 'react';
import api from '../api';
import { Pager } from '../components/ui.jsx';

export default function Enquiries() {
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [status, setStatus] = useState('new');
  const [page, setPage] = useState(1);

  const load = useCallback(() => { api.get('/enquiries', { params: { status, page } }).then((r) => { setRows(r.data.data); setMeta(r.data); }); }, [status, page]);
  useEffect(load, [load]);
  const toggle = async (e) => { await api.patch(`/enquiries/${e.id}`, { status: e.status === 'new' ? 'done' : 'new' }); load(); };

  return (
    <>
      <h1>Website enquiries</h1>
      <div className="row filters">
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="new">New</option><option value="done">Done</option><option value="">All</option>
        </select>
      </div>
      <table className="table">
        <thead><tr><th>Date</th><th>Name</th><th>Contact</th><th>Company</th><th>Message</th><th /></tr></thead>
        <tbody>
          {rows.map((e) => (
            <tr key={e.id}>
              <td data-label="Date">{new Date(e.created_at).toLocaleDateString('en-IN')}</td>
              <td data-label="Name">{e.name}</td>
              <td data-label="Contact"><a href={`tel:${e.mobile}`}>{e.mobile}</a><br /><small>{e.email}</small></td>
              <td data-label="Company">{e.company_name || '—'}</td>
              <td data-label="Message">{e.message}</td>
              <td className="actions"><button className="btn ghost sm" onClick={() => toggle(e)}>{e.status === 'new' ? 'Mark done' : 'Reopen'}</button></td>
            </tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={6} className="muted">No enquiries here.</td></tr>}
        </tbody>
      </table>
      <Pager meta={meta} onPage={setPage} />
    </>
  );
}
