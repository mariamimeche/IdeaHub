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

const TABS = [
  'pending',
  'approved',
  'rejected',
  'archived',
  'comments'
];

export default function Admin() {
  const [tab, setTab] = useState('pending');

  const [items, setItems] = useState([]);

  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    setErr('');

    try {
      setItems(
        tab === 'comments'
          ? await api.adminComments()
          : await api.adminIdeas(tab)
      );

    } catch (x) {
      setErr(x.message);
    }
  }, [tab]);

  useEffect(() => {
    load();
  }, [load]);

  const act = (fn) => async () => {
    try {
      await fn();

      await load();

    } catch (x) {
      setErr(x.message);
    }
  };

  const reject = (id) => {
    const reason = window.prompt(
      'Rejection reason (required):'
    );

    if (reason !== null)
      act(() => api.reject(id, reason))();
  };

  return (
    <>

      <h1>Admin Dashboard</h1>

      <div className="tabs">

        {TABS.map((t) => (

          <button
            key={t}
            className={t === tab ? 'active' : ''}
            onClick={() => setTab(t)}
          >
            {t}
          </button>

        ))}

      </div>

      {err && <p className="error">{err}</p>}

      {items.length === 0 && (
        <p className="muted center">
          Nothing here.
        </p>
      )}

      {tab === 'comments' ? (

        items.map((c) => (

          <div key={c.id} className="card comment">

            <div>

              <strong>{c.author}</strong>

              on <em>{c.idea}</em>

              <span className="muted">
                {fmt(c.created_at)}
              </span>

              <p>{c.content}</p>

            </div>

            <button
              className="btn btn-sm btn-danger"
              onClick={act(() => api.deleteComment(c.id))}
            >
              Delete
            </button>

          </div>

        ))

      ) : (

        items.map((i) => (

          <div key={i.id} className="card">

            <div className="row">

              <h3>
                {i.is_featured && '📌 '}
                {i.title}
              </h3>

              <StatusBadge status={i.status} />

            </div>

            <p className="muted">
              {i.description}
            </p>

            <div className="meta">

              <span className="tag">
                {i.category}
              </span>

              <span>by {i.author}</span>

              <span>{fmt(i.created_at)}</span>

              <span>{i.votes} votes</span>

              <span>{i.comments} comments</span>

            </div>

            {i.rejection_reason && (

              <p className="error">
                Reason: {i.rejection_reason}
              </p>

            )}

            <div className="actions">

              {i.status === 'pending' && (

                <>

                  <button
                    className="btn btn-sm"
                    onClick={act(() => api.approve(i.id))}
                  >
                    Approve
                  </button>

                  <button
                    className="btn btn-sm btn-danger"
                    onClick={() => reject(i.id)}
                  >
                    Reject
                  </button>

                </>

              )}

              {i.status === 'approved' && (

                <>

                  <button
                    className="btn btn-sm btn-outline"
                    onClick={act(
                      () => api.setPinned(i.id, !i.is_featured)
                    )}
                  >
                    {i.is_featured ? 'Unpin' : 'Pin'}
                  </button>

                  <button
                    className="btn btn-sm btn-danger"
                    onClick={act(() => api.archive(i.id))}
                  >
                    Archive / Unpublish
                  </button>

                  <Link
                    to={`/idea/${i.id}`}
                    className="btn btn-sm btn-outline"
                  >
                    View
                  </Link>

                </>

              )}

            </div>

          </div>

        ))

      )}

    </>
  );
}