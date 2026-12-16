import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Send, Trash2 } from 'lucide-react';
import { api } from '../src/api.js';
import { useAuth } from '../src/AuthContext.jsx';

const time = (d) =>
  new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export default function Chat() {
  const { user } = useAuth();
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const boxRef = useRef(null);
  const lastCount = useRef(0);

  async function refresh() {
    const list = await api.listChat();
    setMsgs(list);
  }

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 1500);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (msgs.length !== lastCount.current) {
      lastCount.current = msgs.length;
      const el = boxRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    }
  }, [msgs]);

  async function send(e) {
    e.preventDefault();
    setErr('');
    try {
      await api.sendChat(text);
      setText('');
      await refresh();
    } catch (x) {
      setErr(x.message);
    }
  }

  async function remove(id) {
    try {
      await api.deleteChat(id);
      await refresh();
    } catch (x) {
      setErr(x.message);
    }
  }

  return (
    <>
      <h1>Chat</h1>
      <p className="muted">
        Public chat: connect with other members and find people interested in your ideas.
      </p>

      <div className="card chat-box">
        <div className="chat-list" ref={boxRef}>
          {msgs.length === 0 && (
            <p className="muted center">No messages yet. Say hello!</p>
          )}

          {msgs.map((m) => {
            const mine = user && m.user_id === user.id;
            const canDelete = user && (mine || user.role === 'admin');
            return (
              <div key={m.id} className={'chat-msg' + (mine ? ' mine' : '')}>
                <div className="chat-head">
                  <strong>{m.username}</strong>
                  <span className="muted">{time(m.created_at)}</span>
                  {canDelete && (
                    <button
                      type="button"
                      className="icon-btn"
                      title="Delete"
                      onClick={() => remove(m.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
                <p>{m.content}</p>
              </div>
            );
          })}
        </div>

        {user ? (
          <form className="chat-form" onSubmit={send}>
            <input
              placeholder="Write a message…"
              value={text}
              maxLength={500}
              onChange={(e) => setText(e.target.value)}
            />
            <button className="btn btn-sm" disabled={!text.trim()}>
              <Send size={16} /> Send
            </button>
          </form>
        ) : (
          <p className="center muted">
            <Link to="/login" state={{ from: '/chat' }}>Log in</Link> to write a message.
          </p>
        )}

        {err && <p className="error">{err}</p>}
      </div>
    </>
  );
}