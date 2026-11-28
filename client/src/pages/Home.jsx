import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import PostCard from '../components/PostCard';

export default function Home() {
  const { user } = useAuth();
  const [sp, setSp] = useSearchParams();
  const q = sp.get('q') || '', tag = sp.get('tag') || '', feed = sp.get('tab') === 'following' && !!user;
  const [text, setText] = useState(q);
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);

  const url = (p) => feed ? `/posts/feed?page=${p}` : `/posts?page=${p}&q=${encodeURIComponent(q)}&tag=${encodeURIComponent(tag)}`;
  useEffect(() => {
    setLoading(true); setPage(1);
    api(url(1)).then((d) => { setPosts(d); setMore(d.length === 10); }).finally(() => setLoading(false));
  }, [q, tag, feed]);
  const next = async () => {
    const d = await api(url(page + 1));
    setPosts((p) => [...p, ...d]); setPage(page + 1); setMore(d.length === 10);
  };

  return (
    <>
      <h1 className="hero">Read what people are writing.</h1>
      <form className="search" onSubmit={(e) => { e.preventDefault(); setSp(text ? { q: text } : {}); }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Search titles and posts" />
        <button className="btn">Search</button>
      </form>
      <div className="tabs">
        <button className={!feed ? 'on' : ''} onClick={() => setSp({})}>Latest</button>
        {user && <button className={feed ? 'on' : ''} onClick={() => setSp({ tab: 'following' })}>Following</button>}
        {tag && <button className="on" onClick={() => setSp({})}>#{tag} (clear)</button>}
      </div>
      {loading ? <p className="empty">Loading…</p> : posts.length === 0 ? (
        <p className="empty">{feed ? 'Posts from authors you follow will appear here. Follow someone from their profile.' : q ? `No posts match “${q}”.` : 'No posts yet.'}</p>
      ) : posts.map((p) => <PostCard key={p._id} post={p} />)}
      {more && <button className="btn center" onClick={next}>Load more</button>}
    </>
  );
}
