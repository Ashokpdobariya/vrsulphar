import { useState } from "react";
import { Link } from "react-router-dom";
import api, { errMsg } from "../api";

const empty = {
  name: "",
  email: "",
  mobile: "",
  company_name: "",
  address: "",
  gst_no: "",
  password: "",
  password_confirmation: "",
};

export default function Register() {
  const [f, setF] = useState(empty);
  const [done, setDone] = useState("");
  const [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    try {
      const { data } = await api.post("/register", f);
      setDone(data.message);
    } catch (x) {
      setErr(errMsg(x));
    }
  };

  if (done)
    return (
      <div className="auth">
        <div className="card auth-card">
          <h1>Check your email</h1>
          <p className="note ok">{done}</p>
          <Link className="btn" to="/login">
            Go to log in
          </Link>
        </div>
      </div>
    );

  return (
    <div className="auth">
      <form className="card auth-card wide" onSubmit={submit}>
        <p className="alt back">
          <Link to="/">← Back to website</Link>
        </p>
        <h1>Create an account</h1>
        {err && <p className="note bad">{err}</p>}
        <div className="grid2">
          <label>
            Full name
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
            Email
            <input
              type="email"
              required
              value={f.email}
              onChange={set("email")}
            />
          </label>
          <label>
            Company name
            <input
              required
              value={f.company_name}
              onChange={set("company_name")}
            />
          </label>
        </div>
        <label>
          Address
          <textarea
            required
            rows={2}
            value={f.address}
            onChange={set("address")}
          />
        </label>
        <label>
          GST number (optional)
          <input
            maxLength={15}
            placeholder="24ABCDE1234F1Z5"
            value={f.gst_no}
            onChange={(e) =>
              setF({
                ...f,
                gst_no: e.target.value.toUpperCase().replace(/\s/g, ""),
              })
            }
          />
        </label>
        <div className="grid2">
          <label>
            Password
            <input
              type="password"
              minLength={8}
              required
              value={f.password}
              onChange={set("password")}
            />
          </label>
          <label>
            Confirm password
            <input
              type="password"
              required
              value={f.password_confirmation}
              onChange={set("password_confirmation")}
            />
          </label>
        </div>
        <button className="btn">Create account</button>
        <p className="alt">
          Already registered? <Link to="/login">Log in</Link>
        </p>
      </form>
    </div>
  );
}
