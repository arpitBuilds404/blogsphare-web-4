import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export const describe = (n) => {
  const who = n.actor?.username || 'Someone';
  const title = n.post?.title ? ` “${n.post.title}”` : '';
  if (n.type === 'like') return `${who} liked ${n.comment ? 'your comment on' : 'your post'}${title}`;
  return `${who} commented on${title}`;
};

export default function Nav() {
  const { user, logout, notifs, markRead } = useAuth();
  const [open, setOpen] = useState(false);
  const nav = useNavigate();
  const unread = notifs.filter((n) => !n.read).length;
  const toggle = () => { setOpen(!open); if (!open && unread) markRead(); };

  return (
    <header className="nav">
      <Link to="/" className="logo">BlogSphere</Link>
      <nav>
        {user && ['author', 'admin'].includes(user.role) && <Link to="/write">Write</Link>}
        {user?.role === 'admin' && <Link to="/admin">Admin</Link>}
        {user ? (
          <>
            <div className="bellwrap">
              <button className="ghost" onClick={toggle} aria-label="Notifications">
                Notifications{unread > 0 && <span className="badge">{unread}</span>}
              </button>
              {open && (
                <div className="drop">
                  {notifs.length === 0 && <p className="muted">Likes and comments on your posts show up here.</p>}
                  {notifs.map((n) => (
                    <Link key={n._id} to={`/post/${n.post?._id}`} onClick={() => setOpen(false)}>{describe(n)}</Link>
                  ))}
                </div>
              )}
            </div>
            <Link to={`/u/${user.username}`}>{user.username}</Link>
            <button className="ghost" onClick={() => { logout(); nav('/'); }}>Log out</button>
          </>
        ) : (
          <>
            <Link to="/login">Log in</Link>
            <Link to="/register" className="btn small">Sign up</Link>
          </>
        )}
      </nav>
    </header>
  );
}
