import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';

export default function Editor() {
  const { id } = useParams();
  const nav = useNavigate();
  const [f, setF] = useState({ title: '', content: '', tags: '' });
  const [err, setErr] = useState('');
  useEffect(() => {
    if (id) api('/posts/' + id).then((p) => setF({ title: p.title, content: p.content, tags: p.tags.join(', ') })).catch((e) => setErr(e.message));
  }, [id]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = (status) => async (e) => {
    e.preventDefault(); setErr('');
    try {
      const body = { ...f, status };
      const p = id ? await api('/posts/' + id, { method: 'PUT', body }) : await api('/posts', { method: 'POST', body });
      nav(status === 'published' ? `/post/${p._id}` : `/u/me`);
    } catch (x) { setErr(x.message); }
  };
  return (
    <form className="panel">
      <h1>{id ? 'Edit post' : 'New post'}</h1>
      <label>Title<input required value={f.title} onChange={set('title')} maxLength={150} /></label>
      <label>Content<textarea required rows={16} value={f.content} onChange={set('content')} placeholder="Separate paragraphs with a blank line" /></label>
      <label>Tags<input value={f.tags} onChange={set('tags')} placeholder="travel, food, notes" /></label>
      {err && <p className="error">{err}</p>}
      <div className="row">
        <button className="btn" onClick={save('published')}>Publish</button>
        <button className="btn alt" onClick={save('draft')}>Save draft</button>
      </div>
    </form>
  );
}
