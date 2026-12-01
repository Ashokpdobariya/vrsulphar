import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../auth.jsx';
import { StatusPill } from '../components/ui.jsx';

export default function Dashboard() {
  const { user, isStaff } = useAuth();
  const [s, setS] = useState(null);
  const [hasCompany, setHasCompany] = useState(true);

  useEffect(() => {
    if (isStaff) api.get('/admin/stats').then((r) => setS(r.data));
    else api.get('/company').then((r) => setHasCompany(!!r.data.id));
  }, [isStaff]);

  if (!isStaff) return (
    <>
      <h1>Welcome, {user.name}</h1>
      {!hasCompany && (
        <div className="note bad">Your company details are not filled in yet. We need them for invoices (GST, address, licence). <Link to="/app/company">Add company details</Link></div>
      )}
      <div className="card">
        <p>Keep your company details up to date, then place your sulphur or pesticide orders.</p>
        <div className="row">
          <Link className="btn" to="/app/company">Company details</Link>
          <Link className="btn ghost" to="/app/orders">My orders</Link>
        </div>
      </div>
    </>
  );

  if (!s) return <p>Loading…</p>;
  const stats = [['Customers', s.users], ['Staff', s.staff], ['Orders', s.orders], ['Pending orders', s.pending],
    ['Low-stock products', s.low_stock], ['New enquiries', s.enquiries], ['Confirmed revenue', '₹' + s.revenue.toLocaleString('en-IN')]];
  return (
    <>
      <h1>Dashboard</h1>
      <div className="stats">{stats.map(([k, v]) => <div className="card stat" key={k}><span>{k}</span><b>{v}</b></div>)}</div>
      <h2>Latest orders</h2>
      <div className="card">
        {s.recent.length === 0 ? <p className="muted">No orders yet.</p> : s.recent.map((o) => (
          <div className="line" key={o.id}>
            <span><b>{o.order_no}</b> · {o.product} · {o.quantity} {o.unit}<br /><small>{o.user?.company_name || o.user?.name}</small></span>
            <StatusPill s={o.status} />
          </div>
        ))}
      </div>
    </>
  );
}
