import { useCallback, useEffect, useState } from 'react';
import api, { errMsg } from '../api';
import { useAuth } from '../auth.jsx';
import { Pager } from '../components/ui.jsx';

const blank = { name: '', email: '', mobile: '', company_name: '', address: '', role: 'user', password: '' };

export default function Users() {
  const { user: me } = useAuth();
  const isAdmin = me.role === 'admin';
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null);
  const [err, setErr] = useState('');

  const load = useCallback(() => {
    api.get('/admin/users', { params: { q, role, page } }).then((r) => { setRows(r.data.data); setMeta(r.data); });
  }, [q, role, page]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  const save = async (e) => {
    e.preventDefault(); setErr('');
    try {
      form.id ? await api.put(`/admin/users/${form.id}`, form) : await api.post('/admin/users', form);
      setForm(null); load();
    } catch (x) { setErr(errMsg(x)); }
  };
  const remove = async (u) => { if (confirm(`Delete ${u.name}?`)) { try { await api.delete(`/admin/users/${u.id}`); load(); } catch (x) { alert(errMsg(x)); } } };

  return (
    <>
      <div className="head">
        <h1>Customers & staff</h1>
        {isAdmin && (
          <button
            className="btn"
            onClick={() => {
              setForm(blank);
              setErr("");
            }}
          >
            Add user
          </button>
        )}
      </div>
      <div className="row filters">
        <input
          placeholder="Search name, email, company, mobile"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
        />
        <select
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All roles</option>
          <option value="user">Customers</option>
          <option value="subadmin">Sub admins</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      <table className="table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Mobile</th>
            <th>Company</th>
            <th>GST no.</th>
            <th>Address</th>
            <th>Role</th>
            <th>Verified</th>
            {isAdmin && <th />}
          </tr>
        </thead>
        <tbody>
          {rows.map((u) => (
            <tr key={u.id}>
              <td data-label="Name">{u.name}</td>
              <td data-label="Email">{u.email}</td>
              <td data-label="Mobile">{u.mobile}</td>
              <td data-label="Company">{u.company_name || "—"}</td>
              <td data-label="GST no.">{u.company?.gst_no || "—"}</td>
              <td data-label="Address">{u.address || "—"}</td>
              <td data-label="Role">
                <span className="pill role">{u.role}</span>
              </td>
              <td data-label="Verified">
                {u.email_verified_at ? "Yes" : "No"}
              </td>

              {isAdmin && (
                <td className="actions">
                  <button
                    className="btn ghost sm"
                    onClick={() => {
                      setForm({ ...u, password: "" });
                      setErr("");
                    }}
                  >
                    Edit
                  </button>
                  <button className="btn danger sm" onClick={() => remove(u)}>
                    Delete
                  </button>
                </td>
              )}
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={8} className="muted">
                No users found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
      <Pager meta={meta} onPage={setPage} />

      {form && (
        <div className="modal" onClick={() => setForm(null)}>
          <form
            className="card modal-box"
            onClick={(e) => e.stopPropagation()}
            onSubmit={save}
          >
            <h2>{form.id ? "Edit user" : "Add user"}</h2>
            {err && <p className="note bad">{err}</p>}
            {[
              ["name", "Name"],
              ["email", "Email"],
              ["mobile", "Mobile no."],
              ["company_name", "Company name"],
            ].map(([k, l]) => (
              <label key={k}>
                {l}
                <input
                  required={k !== "company_name"}
                  value={form[k] || ""}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                />
              </label>
            ))}
            <label>
              Address
              <textarea
                rows={2}
                value={form.address || ""}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </label>
            <label>
              Role
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
              >
                <option value="user">Customer</option>
                <option value="subadmin">Sub admin</option>
                <option value="admin">Admin</option>
              </select>
            </label>
            <label>
              {form.id ? "New password (leave blank to keep)" : "Password"}
              <input
                type="password"
                minLength={8}
                required={!form.id}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </label>
            <div className="row">
              <button className="btn">Save user</button>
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
