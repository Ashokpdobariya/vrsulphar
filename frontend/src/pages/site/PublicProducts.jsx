import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api';

export default function PublicProducts() {
  const [items, setItems] = useState(null);
  const [cat, setCat] = useState('');
  useEffect(() => { api.get('/public/products').then((r) => setItems(r.data)).catch(() => setItems([])); }, []);

  const cats = [...new Set((items || []).map((p) => p.category))];
  const shown = (items || []).filter((p) => !cat || p.category === cat);

  return (
    <section className="wrap section">
      <h1>Products</h1>
      <div className="row chips">
        <button className={`chip ${cat === '' ? 'on' : ''}`} onClick={() => setCat('')}>All</button>
        {cats.map((c) => <button key={c} className={`chip ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>{c}</button>)}
      </div>
      {items === null ? <p>Loading…</p> : shown.length === 0 ? <p className="muted">Our product list is being updated. Please send an enquiry.</p> : (
        <div className="range">
          {shown.map((p) => (
            <div className="card pcard" key={p.id}>
              {p.image_url ? <img src={p.image_url} alt={p.name} loading="lazy" /> : <div className="noimg">No photo</div>}
              <h3>{p.name}</h3>
              <p className="muted">{p.category} · sold per {p.unit}</p>
            </div>
          ))}
        </div>
      )}
      <p className="note ok pad">Prices are shown after you <Link to="/login">log in</Link>. New here? <Link to="/register">Register your company</Link>.</p>
    </section>
  );
}
