import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api, { errMsg } from '../api';
import { useAuth } from '../auth.jsx';

export default function Login() {
  const [f, setF] = useState({ email: '', password: '' });
  const [code, setCode] = useState('');
  const [step, setStep] = useState('creds'); // creds -> otp
  const [msg, setMsg] = useState(useSearchParams()[0].get('verified') ? 'Email verified. You can log in now.' : '');
  const [err, setErr] = useState('');
  const [unverified, setUnverified] = useState(false);
  const { signIn } = useAuth();
  const nav = useNavigate();

  const submit = async (e) => {
    e.preventDefault(); setErr(''); setMsg('');
    try {
      if (step === 'creds') {
        const { data } = await api.post('/login', f);
        if (data.token) { signIn(data.token, data.user); nav('/app'); }   // customers: no code needed
        else if (data.two_factor) { setStep('otp'); setMsg(data.message); }  // admin / subadmin
      } else {
        const { data } = await api.post('/2fa/verify', { email: f.email, code });
        signIn(data.token, data.user); nav('/app');
      }
    } catch (x) {
      setErr(errMsg(x)); setUnverified(!!x.response?.data?.needs_verification);
    }
  };
  const resend = async () => { await api.post('/email/resend', { email: f.email }); setMsg('A new verification link was sent.'); setErr(''); };

  return (
    <div className="auth">
      <form className="card auth-card" onSubmit={submit}>
        <p className="alt back"><Link to="/">← Back to website</Link></p>
        <h1>{step === 'creds' ? 'Log in' : 'Enter your code'}</h1>
        {msg && <p className="note ok">{msg}</p>}
        {err && <p className="note bad">{err}</p>}
        {unverified && <button type="button" className="btn ghost" onClick={resend}>Resend verification email</button>}
        {step === 'creds' ? (<>
          <label>Email<input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
          <label>Password<input type="password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
        </>) : (
          <label>6-digit code from your email
            <input inputMode="numeric" maxLength={6} required autoFocus value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
          </label>
        )}
        <button className="btn">{step === 'creds' ? 'Continue' : 'Verify and log in'}</button>
        {step === 'creds'
          ? <p className="alt">New customer? <Link to="/register">Create an account</Link></p>
          : <p className="alt"><a href="#" onClick={(e) => { e.preventDefault(); setStep('creds'); setErr(''); }}>Back to log in</a></p>}
      </form>
    </div>
  );
}
