import { Link } from "react-router-dom";
import { site } from "../../siteConfig.js";

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div>
            <h1>Sulphur and pesticides, made and supplied by {site.name}</h1>
            <p>
              Register as a dealer or customer, keep your company details on
              file, place orders online and download GST invoices.
            </p>
            <div className="row">
              <Link className="btn" to="/register">
                Register your company
              </Link>
              <Link className="btn ghost light" to="/products">
                See our products
              </Link>
              <Link className="btn ghost light" to="/contact">
                Send an enquiry
              </Link>
            </div>
          </div>
          <div className="hero-card">
            <h2>What we make</h2>
            <ul>
              {site.range.map(([t]) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            <small style={{ color: "green" }}>{site.address}</small>
          </div>
        </div>
      </section>

      <section className="wrap section">
        <h2>Our range</h2>
        <div className="range">
          {site.range.map(([t, d]) => (
            <div className="card" key={t}>
              <h3>{t}</h3>
              <p>{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="wrap section">
        <h2>How ordering works</h2>
        <ol className="steps">
          <li>
            <b>Register</b>Create an account and verify your email.
          </li>
          <li>
            <b>Add company details</b>Company name, address, GST and licence
            number.
          </li>
          <li>
            <b>Place an order</b>Pick a product and quantity. Download the
            invoice once we confirm.
          </li>
        </ol>
      </section>

      <section className="cta">
        <div className="wrap row">
          <h2>Need a quote for a bulk order?</h2>
          <Link className="btn" to="/contact">
            Send an enquiry
          </Link>
        </div>
      </section>
    </>
  );
}
