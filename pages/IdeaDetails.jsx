import {
  useCallback,
  useEffect,
  useState
} from 'react';

import {
  Link,
  useParams
} from 'react-router-dom';

import {
  ThumbsUp,
  Trash2
} from 'lucide-react';

import { api } from '../src/api.js';

import { useAuth } from '../src/AuthContext.jsx';

import {
  StatusBadge,
  fmt
} from '../components/Layout.jsx';

export default function IdeaDetails() {
  const { id } = useParams();

  const { user } = useAuth();

  const [idea, setIdea] = useState(null);

  const [comments, setComments] = useState([]);

  const [text, setText] = useState('');

  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    try {
      setIdea(await api.getIdea(id));

      setComments(await api.listComments(id));
    } catch (x) {
      setErr(x.message);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const run = (fn) => async () => {
    setErr('');

    try {
      await fn();

      await load();
    } catch (x) {
      setErr(x.message);
    }
  };

  if (!idea)
    return <p className="center">{err || 'Loading…'}</p>;

  const canInteract = idea.status === 'approved';

  return (
    <article className="card">

      <Link to="/">
        ← Back to feed
      </Link>

      <h1>
        {idea.title}

        {idea.status !== 'approved' && (
          <StatusBadge status={idea.status} />
        )}
      </h1>

      <div className="meta">

        <span className="tag">
          {idea.category}
        </span>

        <span>by {idea.author}</span>

        <span>
          Published {fmt(idea.published_at)}
        </span>

      </div>

      <p className="desc">
        {idea.description}
      </p>

      {user ? (

        <button
          className={'btn ' + (idea.hasVoted ? '' : 'btn-outline')}
          disabled={!canInteract}
          onClick={run(() => api.toggleVote(idea.id))}
        >

          <ThumbsUp size={18} />

          {idea.hasVoted ? 'Voted' : 'Vote'} · {idea.votes}

        </button>

      ) : (

        <p className="muted">

          <ThumbsUp size={16} />

          {idea.votes} votes —

          <Link to="/login">
            log in
          </Link>

          to vote or comment.

        </p>

      )}

      {err && <p className="error">{err}</p>}

      <h2>
        Discussion ({comments.length})
      </h2>

      {comments.map((c) => (

        <div key={c.id} className="comment">

          <div>

            <strong>{c.author}</strong>

            <span className="muted">
              {fmt(c.created_at)}
            </span>

            <p>{c.content}</p>

          </div>

          {user &&
            (user.id === c.user_id || user.role === 'admin') && (

              <button
                className="icon-btn"
                title="Delete"
                onClick={run(() => api.deleteComment(c.id))}
              >

                <Trash2 size={16} />

              </button>

            )}

        </div>

      ))}

      {user && canInteract && (

        <form
          className="comment-form"
          onSubmit={(e) => {
            e.preventDefault();

            run(async () => {
              await api.addComment(idea.id, text);

              setText('');
            })();
          }}
        >

          <textarea
            rows={3}
            placeholder="Add a comment…"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />

          <button className="btn btn-sm">
            Post comment
          </button>

        </form>

      )}

    </article>
  );
}