import { useState } from "react";
import api, { errMsg } from "../../api";
import { site } from "../../siteConfig.js";

const blank = {
  name: "",
  mobile: "",
  email: "",
  company_name: "",
  message: "",
  website: "",
};

export default function Contact() {
  const [f, setF] = useState(blank);
  const [done, setDone] = useState("");
  const [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    try {
      const { data } = await api.post("/enquiries", f);
      setDone(data.message);
      setF(blank);
    } catch (x) {
      setErr(errMsg(x));
    }
  };

  return (
    <section className="wrap section contact">
      <div>
        <h1>Contact us</h1>
        <p>
          <b>Factory Address</b>
          <br />
          {site.address}
        </p>
        <p>
          <b>Office Address</b>
          <br />
          {site.office}
        </p>
        <p>
          <b>Phone</b>
          <br />
          <a href={`tel:${site.phone.replace(/\s/g, "")}`}>{site.phone}</a>
        </p>
        <p>
          <b>Email</b>
          <br />
          <a href={`mailto:${site.email}`}>{site.email}</a>
        </p>
        <p>
          <b>Hours</b>
          <br />
          {site.hours}
        </p>
      </div>

      <form className="card" onSubmit={submit}>
        <h2>Send an enquiry</h2>
        {done && <p className="note ok">{done}</p>}
        {err && <p className="note bad">{err}</p>}
        <div className="grid2">
          <label>
            Your name
            <input required value={f.name} onChange={set("name")} />
          </label>
          <label>
            Mobile no.
            <input
              required
              inputMode="numeric"
              maxLength={10}
              value={f.mobile}
              onChange={set("mobile")}
            />
          </label>
          <label>
            Email (optional)
            <input type="email" value={f.email} onChange={set("email")} />
          </label>
          <label>
            Company (optional)
            <input value={f.company_name} onChange={set("company_name")} />
          </label>
        </div>
        <label>
          What do you need?
          <textarea
            required
            rows={4}
            placeholder="Product, quantity, delivery location"
            value={f.message}
            onChange={set("message")}
          />
        </label>
        <input
          className="hp"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          value={f.website}
          onChange={set("website")}
        />
        <button className="btn">Send enquiry</button>
      </form>
    </section>
  );
}
