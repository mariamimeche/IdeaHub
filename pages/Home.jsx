import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { api, CATEGORIES } from '../src/api.js';
import { useAuth } from '../src/AuthContext.jsx';
import { IdeaCard } from '../components/Layout.jsx';
import logo from '../logo/logo.jpg';

export default function Home() {
  const { user } = useAuth();
  const [ideas, setIdeas] = useState([]);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [sort, setSort] = useState('popular');

  useEffect(() => {
    api.listPublic({ search: q, category: cat, sort }).then(setIdeas);
  }, [q, cat, sort]);

  return (
    <>
      <h1>Idea feed</h1>

      <div className="toolbar">
        <label className="search">
          <Search size={18} />
          <input
            placeholder="Search ideas…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>

        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="popular">Most popular</option>
          <option value="recent">Most recent</option>
        </select>
      </div>

      <div className="tabs">
        <button
          type="button"
          className={cat === '' ? 'active' : ''}
          onClick={() => setCat('')}
        >
          All categories
        </button>

        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            className={cat === c ? 'active' : ''}
            onClick={() => setCat(c)}
          >
            {c}
          </button>
        ))}

        <Link
          to={user ? '/propose' : '/login'}
          state={{ from: '/propose' }}
          className="btn btn-sm btn-outline tabs-link"
        >
          Propose Idea
        </Link>

        <Link
          to={user ? '/my-ideas' : '/login'}
          state={{ from: '/my-ideas' }}
          className="btn btn-sm btn-outline tabs-link"
        >
          My Ideas
        </Link>
      </div>

      {ideas.length === 0 && (
        <p className="muted center">No ideas found.</p>
      )}

      <div className="grid">
        {ideas.map((i) => (
          <IdeaCard key={i.id} idea={i} />
        ))}
      </div>

      <div className="logo-box">
        <img src={logo} alt="CSCC Club logo" />
        <p>Used by CSCC Club</p>
      </div>
    </>
  );
}