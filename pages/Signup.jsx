import { useState } from 'react';

import { Link, useNavigate } from 'react-router-dom';

import {
  User,
  Mail,
  Lock,
  UserPlus
} from 'lucide-react';

import { useAuth } from '../src/AuthContext.jsx';

import { Field } from '../components/Layout.jsx';

export default function Signup() {
  const { signup } = useAuth();

  const nav = useNavigate();

  const [f, setF] = useState({
    username: '',
    email: '',
    password: '',
    confirm: ''
  });

  const [err, setErr] = useState('');

  const set = (k) => (e) =>
    setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();

    setErr('');

    try {
      await signup(f);

      nav('/profile');
    } catch (x) {
      setErr(x.message);
    }
  }

  return (
    <form className="card auth" onSubmit={submit}>

      <div className="center big-icon">
        <UserPlus size={44} />
      </div>

      <h1>Sign Up</h1>

      <Field
        icon={User}
        placeholder="Username"
        value={f.username}
        onChange={set('username')}
      />

      <Field
        icon={Mail}
        placeholder="Email"
        type="email"
        value={f.email}
        onChange={set('email')}
      />

      <Field
        icon={Lock}
        placeholder="Password"
        type="password"
        value={f.password}
        onChange={set('password')}
      />

      <Field
        icon={Lock}
        placeholder="Confirm password"
        type="password"
        value={f.confirm}
        onChange={set('confirm')}
      />

      {err && <p className="error">{err}</p>}

      <button className="btn">
        <UserPlus size={18} /> Create Account
      </button>

      <p className="center">
        Already a member? <Link to="/login">Login</Link>
      </p>

    </form>
  );
}