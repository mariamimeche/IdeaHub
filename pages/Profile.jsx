import { useState } from 'react';

import {
  User,
  Users,
  Pencil,
  Save
} from 'lucide-react';

import { api } from '../src/api.js';

import { useAuth } from '../src/AuthContext.jsx';

import {
  Field,
  initial
} from '../components/Layout.jsx';

export default function Profile() {
  const { user, setUser } = useAuth();

  const [f, setF] = useState({
    full_name: user.full_name || '',
    username: user.username,
    bio: user.bio || ''
  });

  const [msg, setMsg] = useState('');

  const [err, setErr] = useState('');

  const set = (k) => (e) =>
    setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();

    setMsg('');

    setErr('');

    try {
      setUser(await api.updateProfile(f));

      setMsg('Profile saved.');
    } catch (x) {
      setErr(x.message);
    }
  }

  return (
    <form className="card auth wide" onSubmit={submit}>

      <h1>My Profile</h1>

      <div className="avatar lg">
        {initial({ ...user, ...f })}
      </div>

      <Field
        icon={User}
        label="Full name"
        value={f.full_name}
        onChange={set('full_name')}
      />

      <Field
        icon={Users}
        label="Username"
        value={f.username}
        onChange={set('username')}
      />

      <Field
        icon={Pencil}
        label="Biography"
        textarea
        rows={4}
        placeholder="Tell us about yourself…"
        value={f.bio}
        onChange={set('bio')}
      />

      {err && <p className="error">{err}</p>}

      {msg && <p className="success">{msg}</p>}

      <button className="btn">
        <Save size={18} /> Save changes
      </button>

    </form>
  );
}