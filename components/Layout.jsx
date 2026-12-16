import { useState } from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { ChevronDown, ThumbsUp, MessageSquare, Pin } from 'lucide-react';
import { useAuth } from '../src/AuthContext.jsx';

export const fmt = (d) =>
  (d ? new Date(d).toLocaleDateString() : '—');

export const initial = (u) =>
  (u?.full_name || u?.username || '?')[0].toUpperCase();

export function Field({ icon: Icon, label, textarea, ...props }) {
  return (
    <label className={'field' + (textarea ? ' field-area' : '')}>
      {Icon && <Icon size={20} className="field-icon" />}

      <span className="field-body">
        {label && <span className="field-label">{label}</span>}

        {textarea
          ? <textarea {...props} />
          : <input {...props} />
        }
      </span>
    </label>
  );
}

export function StatusBadge({ status }) {
  return (
    <span className={'badge badge-' + status}>
      {status}
    </span>
  );
}

export function IdeaCard({ idea }) {
  return (
    <Link to={`/idea/${idea.id}`} className="card idea-card">
      {idea.is_featured && (
        <span className="pin">
          <Pin size={14} /> Featured
        </span>
      )}

      <h3>{idea.title}</h3>

      <p className="muted clamp">
        {idea.description}
      </p>

      <div className="meta">
        <span className="tag">{idea.category}</span>

        <span>by {idea.author}</span>

        <span>{fmt(idea.published_at)}</span>

        <span className="counts">
          <ThumbsUp size={15} /> {idea.votes}
        </span>

        <span className="counts">
          <MessageSquare size={15} /> {idea.comments}
        </span>
      </div>
    </Link>
  );
}

export function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const nav = useNavigate();

  return (
    <header className="navbar">
      <Link to="/" className="logo">
        IdeaHub
      </Link>

      <nav>
        <Link to="/chat">Chat</Link>

        <Link
          to={user ? '/propose' : '/login'}
          state={{ from: '/propose' }}
        >
          Propose Idea
        </Link>

        <Link
          to={user ? '/my-ideas' : '/login'}
          state={{ from: '/my-ideas' }}
        >
          My Ideas
        </Link>

        {user?.role === 'admin' && <Link to="/admin">Admin</Link>}

        {!user && <Link to="/login">Login</Link>}

        {!user && (
          <Link to="/signup" className="btn btn-sm">
            Sign Up
          </Link>
        )}

        {user && (
          <div className="menu">
            <button
              className="avatar-btn"
              onClick={() => setOpen(!open)}
            >
              <span className="avatar sm">
                {initial(user)}
              </span>

              <ChevronDown size={16} />
            </button>

            {open && (
              <div
                className="dropdown"
                onClick={() => setOpen(false)}
              >
                <Link to="/profile">
                  My Profile
                </Link>

                <button
                  onClick={() => {
                    logout();
                    nav('/');
                  }}
                >
                  Log out
                </button>
              </div>
            )}
          </div>
        )}
      </nav>
    </header>
  );
}

export default function Layout() {
  return (
    <>
      <Navbar />

      <main className="container">
        <Outlet />
      </main>
    </>
  );
}