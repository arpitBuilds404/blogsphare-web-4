import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';

function Thread({ items, kids, act, depth }) {
  const { user } = useAuth();
  const [replying, setReplying] = useState(null);
  const [text, setText] = useState('');
  const send = async (parent) => { if (!text.trim()) return; await act.add(text, parent); setText(''); setReplying(null); };
  return items.map((c) => (
    <div key={c._id} className="comment" style={{ marginLeft: depth ? 18 : 0 }}>
      <p className="meta"><Link to={`/u/${c.author.username}`}>{c.author.username}</Link> on {new Date(c.createdAt).toLocaleDateString()}</p>
      <p>{c.text}</p>
      <div className="row">
        <button className={'link' + (c.liked ? ' on' : '')} onClick={() => act.like(c._id)}>{c.liked ? 'Liked' : 'Like'} ({c.likeCount})</button>
        {user && <button className="link" onClick={() => setReplying(replying === c._id ? null : c._id)}>Reply</button>}
        {user && (user.id === c.author._id || user.role === 'admin') && <button className="link danger" onClick={() => act.del(c._id)}>Delete</button>}
      </div>
      {replying === c._id && (
        <div className="reply">
          <textarea autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder={`Reply to ${c.author.username}`} />
          <button className="btn small" onClick={() => send(c._id)}>Reply</button>
        </div>
      )}
      {kids[c._id] && <Thread items={kids[c._id]} kids={kids} act={act} depth={Math.min(depth + 1, 4)} />}
    </div>
  ));
}

function Comments({ postId }) {
  const { user } = useAuth();
  const nav = useNavigate();
  const [list, setList] = useState([]);
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const load = () => api(`/posts/${postId}/comments`).then(setList);
  useEffect(() => { load(); }, [postId]);

  const guard = (fn) => async (...a) => {
    if (!user) return nav('/login');
    try { await fn(...a); await load(); setErr(''); } catch (e) { setErr(e.message); }
  };
  const act = {
    add: guard((t, parent = null) => api(`/posts/${postId}/comments`, { method: 'POST', body: { text: t, parent } })),
    like: guard((id) => api(`/comments/${id}/like`, { method: 'POST' })),
    del: guard((id) => confirm('Delete this comment and its replies?') && api(`/comments/${id}`, { method: 'DELETE' })),
  };
  const kids = {};
  list.forEach((c) => (kids[c.parent || 'root'] ??= []).push(c));

  return (
    <section>
      <h3>{list.length} {list.length === 1 ? 'comment' : 'comments'}</h3>
      <div className="reply">
        <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={user ? 'Add a comment' : 'Log in to comment'} />
        <button className="btn small" onClick={async () => { await act.add(text); setText(''); }}>Comment</button>
      </div>
      {err && <p className="error">{err}</p>}
      <Thread items={kids.root || []} kids={kids} act={act} depth={0} />
    </section>
  );
}

export default function PostPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const [p, setP] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { setP(null); api('/posts/' + id).then(setP).catch((e) => setErr(e.message)); }, [id]);
  if (err) return <p className="empty">{err}</p>;
  if (!p) return <p className="empty">Loading…</p>;

  const mine = user && (user.id === p.author._id || user.role === 'admin');
  const like = async () => { if (!user) return nav('/login'); setP({ ...p, ...(await api(`/posts/${id}/like`, { method: 'POST' })) }); };
  const del = async () => { if (confirm('Delete this post and its comments?')) { await api('/posts/' + id, { method: 'DELETE' }); nav('/'); } };

  return (
    <article className="post">
      <h1>{p.title}</h1>
      <p className="meta">
        <Link to={`/u/${p.author.username}`}>{p.author.username}</Link> on {new Date(p.createdAt).toLocaleDateString()}
        {p.status === 'draft' && <span className="draft">Draft</span>}
      </p>
      <div className="body">{p.content.split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}</div>
      <div className="row">
        {p.tags.map((t) => <Link key={t} to={`/?tag=${t}`} className="tag">#{t}</Link>)}
      </div>
      <div className="row actions">
        {p.status === 'published' && <button className={'btn' + (p.liked ? '' : ' alt')} onClick={like}>{p.liked ? 'Liked' : 'Like'} · {p.likeCount}</button>}
        {mine && <Link className="btn alt" to={`/write/${p._id}`}>Edit</Link>}
        {mine && <button className="btn alt danger" onClick={del}>Delete</button>}
      </div>
      {p.status === 'published' && <Comments postId={id} />}
    </article>
  );
}
