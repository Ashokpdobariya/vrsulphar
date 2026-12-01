import { Link } from 'react-router-dom';
import { site } from '../../siteConfig.js';

export default function About() {
  return (
    <section className="wrap section narrow">
      <h1>About {site.name}</h1>
      {site.about.map((p, i) => <p key={i}>{p}</p>)}
      <p><Link className="btn" to="/contact">Talk to us</Link></p>
    </section>
  );
}
