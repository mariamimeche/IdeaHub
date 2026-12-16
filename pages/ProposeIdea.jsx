import {
  useEffect,
  useState
} from 'react';

import {
  useNavigate,
  useParams
} from 'react-router-dom';

import { Send } from 'lucide-react';

import {
  api,
  CATEGORIES
} from '../src/api.js';

import { Field } from '../components/Layout.jsx';

export default function ProposeIdea() {
  const { id } = useParams();

  const nav = useNavigate();

  const [f, setF] = useState({
    title: '',
    description: '',
    category: CATEGORIES[0]
  });

  const [err, setErr] = useState('');

  const set = (k) => (e) =>
    setF({ ...f, [k]: e.target.value });

  useEffect(() => {
    if (id) {
      api.getIdea(id)
        .then((i) =>
          setF({
            title: i.title,
            description: i.description,
            category: i.category
          })
        )
        .catch((x) => setErr(x.message));
    }
  }, [id]);

  async function submit(e) {
    e.preventDefault();

    setErr('');

    try {
      id
        ? await api.updateIdea(id, f)
        : await api.propose(f);

      nav('/my-ideas');

    } catch (x) {
      setErr(x.message);
    }
  }

  return (
    <form className="card auth wide" onSubmit={submit}>

      <h1>
        {id ? 'Edit idea' : 'Propose Idea'}
      </h1>

      <p className="muted center">
        Your idea will be reviewed by the admin before it is published.
      </p>

      <Field
        label="Title"
        value={f.title}
        onChange={set('title')}
      />

      <Field
        label="Description"
        textarea
        rows={6}
        value={f.description}
        onChange={set('description')}
      />

      <select
        value={f.category}
        onChange={set('category')}
      >

        {CATEGORIES.map((c) => (
          <option key={c}>{c}</option>
        ))}

      </select>

      {err && <p className="error">{err}</p>}

      <button className="btn">

        <Send size={18} />

        {id
          ? 'Resubmit for review'
          : 'Submit for review'
        }

      </button>

    </form>
  );
}