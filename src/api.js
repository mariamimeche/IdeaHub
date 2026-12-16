const BASE = 'http://localhost:8000';
const TOKEN = 'ideahub_token';
export const CATEGORIES = ['Project', 'Event'];

const getToken = () => localStorage.getItem(TOKEN);

async function call(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const t = getToken();
  if (t) headers.Authorization = `Bearer ${t}`;

  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Cannot reach the server. Is the backend running?');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const d = data.detail;
    throw new Error(
      typeof d === 'string' ? d : Array.isArray(d) ? 'Invalid data.' : 'Something went wrong.'
    );
  }
  return data;
}

const qs = (params) => {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => v && p.set(k, v));
  const s = p.toString();
  return s ? `?${s}` : '';
};

export const api = {

  async me() {
    if (!getToken()) return null;
    try {
      return await call('/me');
    } catch {
      localStorage.removeItem(TOKEN);
      return null;
    }
  },
  async signup(f) {
    const r = await call('/signup', { method: 'POST', body: f });
    localStorage.setItem(TOKEN, r.token);
    return r.user;
  },
  async login(f) {
    const r = await call('/login', { method: 'POST', body: f });
    localStorage.setItem(TOKEN, r.token);
    return r.user;
  },
  logout() {
    localStorage.removeItem(TOKEN);
  },
  updateProfile(f) {
    return call('/me', { method: 'PUT', body: f });
  },

  
  listPublic({ search = '', category = '', sort = 'popular' } = {}) {
    return call('/ideas' + qs({ search, category, sort }));
  },
  getIdea(id) {
    return call(`/ideas/${id}`);
  },
  propose(f) {
    return call('/ideas', { method: 'POST', body: f });
  },
  myIdeas() {
    return call('/my-ideas');
  },
  updateIdea(id, f) {
    return call(`/ideas/${id}`, { method: 'PUT', body: f });
  },
  withdrawIdea(id) {
    return call(`/ideas/${id}`, { method: 'DELETE' });
  },

  toggleVote(id) {
    return call(`/ideas/${id}/vote`, { method: 'POST' });
  },
  listComments(id) {
    return call(`/ideas/${id}/comments`);
  },
  addComment(id, content) {
    return call(`/ideas/${id}/comments`, { method: 'POST', body: { content } });
  },
  deleteComment(id) {
    return call(`/comments/${id}`, { method: 'DELETE' });
  },


  listChat() {
    return call('/chat');
  },
  sendChat(content) {
    return call('/chat', { method: 'POST', body: { content } });
  },
  deleteChat(id) {
    return call(`/chat/${id}`, { method: 'DELETE' });
  },

  adminIdeas(status) {
    return call('/admin/ideas' + qs({ status }));
  },
  adminComments() {
    return call('/admin/comments');
  },
  approve(id) {
    return call(`/admin/ideas/${id}/approve`, { method: 'POST' });
  },
  reject(id, reason) {
    return call(`/admin/ideas/${id}/reject`, { method: 'POST', body: { reason } });
  },
  setPinned(id, pinned) {
    return call(`/admin/ideas/${id}/pin`, { method: 'POST', body: { pinned } });
  },
  archive(id) {
    return call(`/admin/ideas/${id}/archive`, { method: 'POST' });
  },
};