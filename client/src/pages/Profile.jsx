import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import PostCard from '../components/PostCard';

export default function Profile() {
  const { username: param } = useParams();
  const { user, setUser } = useAuth();
  const nav = useNavigate();
  const username = param === 'me' ? user?.username : param;
  const [d, setD] = useState(null);
  const [mine, setMine] = useState(null);
  const [err, setErr] = useState('');
  const [bio, setBio] = useState(null);
  const self = user && username === user.username;

  useEffect(() => {
    if (!username) return;
    setD(null); setErr('');
    api('/users/' + username).then(setD).catch((e) => setErr(e.message));
    if (self) api('/posts/mine').then(setMine);
  }, [username, self]);

  if (!username && param === 'me') return <p className="empty">Log in to see your profile.</p>;
  if (err) return <p className="empty">{err}</p>;
  if (!d) return <p className="empty">Loading…</p>;

  const toggle = async () => {
    if (!user) return nav('/login');
    const r = await api(`/users/${d.user._id}/follow`, { method: 'POST' });
    setD({ ...d, ...r });
  };
  const saveBio = async () => {
    const r = await api('/users/me', { method: 'PUT', body: { bio } });
    setD({ ...d, user: { ...d.user, bio: r.bio } }); setUser({ ...user, bio: r.bio }); setBio(null);
  };
  const posts = self && mine ? mine : d.posts;

  return (
    <>
      <header className="profile">
        <h1>{d.user.username}</h1>
        <p className="muted">{d.user.role} · {d.followers} {d.followers === 1 ? 'follower' : 'followers'} · {d.following} following</p>
        {bio === null ? <p>{d.user.bio || (self ? 'Add a short bio so readers know who you are.' : '')}</p>
          : <div className="reply"><textarea maxLength={300} value={bio} onChange={(e) => setBio(e.target.value)} /><button className="btn small" onClick={saveBio}>Save bio</button></div>}
        {self ? bio === null && <button className="link" onClick={() => setBio(d.user.bio)}>Edit bio</button>
          : <button className={'btn' + (d.isFollowing ? ' alt' : '')} onClick={toggle}>{d.isFollowing ? 'Following' : 'Follow'}</button>}
      </header>
      {posts.length === 0 ? <p className="empty">No posts yet.</p> : posts.map((p) => <PostCard key={p._id} post={p} />)}
    </>
  );
}
