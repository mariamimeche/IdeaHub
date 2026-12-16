import {
  useCallback,
  useEffect,
  useState
} from 'react';

import { Link } from 'react-router-dom';

import { api } from '../src/api.js';

import {
  StatusBadge,
  fmt
} from '../components/Layout.jsx';

export default function MyIdeas() {
  const [ideas, setIdeas] = useState([]);

  const [err, setErr] = useState('');

  const load = useCallback(
    () => api.myIdeas().then(setIdeas),
    []
  );

  useEffect(() => {
    load();
  }, [load]);

  async function withdraw(id) {
    if (
      !window.confirm(
        'Withdraw this idea? This cannot be undone.'
      )
    )
      return;

    try {
      await api.withdrawIdea(id);

      load();

    } catch (x) {
      setErr(x.message);
    }
  }

  return (
    <>

      <div className="row">

        <h1>My Ideas</h1>

        <Link to="/propose" className="btn btn-sm">
          + New idea
        </Link>

      </div>

      {err && <p className="error">{err}</p>}

      {ideas.length === 0 && (
        <p className="muted center">
          You have not submitted any idea yet.
        </p>
      )}

      {ideas.map((i) => (

        <div key={i.id} className="card">

          <div className="row">

            <h3>

              {i.status === 'approved' ? (

                <Link to={`/idea/${i.id}`}>
                  {i.title}
                </Link>

              ) : (
                i.title
              )}

            </h3>

            <StatusBadge status={i.status} />

          </div>

          <div className="meta">

            <span>
              Submitted {fmt(i.created_at)}
            </span>

            <span>
              Published {fmt(i.published_at)}
            </span>

            <span>{i.votes} votes</span>

            <span>{i.comments} comments</span>

          </div>

          {i.status === 'rejected' && (

            <p className="error">
              Rejection reason: {i.rejection_reason}
            </p>

          )}

          <div className="actions">

            {i.status !== 'archived' && (

              <Link
                to={`/propose/${i.id}`}
                className="btn btn-sm btn-outline"
              >
                Edit
              </Link>

            )}

            <button
              className="btn btn-sm btn-danger"
              onClick={() => withdraw(i.id)}
            >
              Withdraw
            </button>

          </div>

        </div>

      ))}

    </>
  );
}