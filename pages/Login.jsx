import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Lock, LogIn } from 'lucide-react';
import { useAuth } from '../src/AuthContext.jsx';
import { Field } from '../components/Layout.jsx';

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/';

  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setErr('');
    try {
      await login(f);
      nav(from);
    } catch (x) {
      setErr(x.message);
    }
  }

  return (
    <form className="card auth" onSubmit={submit}>
      <h1>Login</h1>

      <Field
        icon={Mail}
        label="Email"
        type="email"
        value={f.email}
        onChange={set('email')}
      />

      <Field
        icon={Lock}
        label="Password"
        type="password"
        value={f.password}
        onChange={set('password')}
      />

      {err && <p className="error">{err}</p>}

      <button className="btn">
        <LogIn size={18} /> Login
      </button>

      <p className="center">
        No account? <Link to="/signup">Sign Up</Link>
      </p>
    </form>
  );
}