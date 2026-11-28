import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './AuthContext';
import Nav, { describe } from './components/Nav';
import Home from './pages/Home';
import Auth from './pages/Auth';
import PostPage from './pages/PostPage';
import Editor from './pages/Editor';
import Profile from './pages/Profile';
import Admin from './pages/Admin';

function Guard({ roles, children }) {
  const { user, ready } = useAuth();
  if (!ready) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role))
    return <p className="empty">Only {roles.join(' or ')} accounts can open this page.</p>;
  return children;
}

export default function App() {
  const { toast, setToast } = useAuth();
  return (
    <>
      <Nav />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Auth mode="login" />} />
          <Route path="/register" element={<Auth mode="register" />} />
          <Route path="/post/:id" element={<PostPage />} />
          <Route path="/write" element={<Guard roles={['author', 'admin']}><Editor /></Guard>} />
          <Route path="/write/:id" element={<Guard roles={['author', 'admin']}><Editor /></Guard>} />
          <Route path="/u/:username" element={<Profile />} />
          <Route path="/admin" element={<Guard roles={['admin']}><Admin /></Guard>} />
          <Route path="*" element={<p className="empty">That page does not exist.</p>} />
        </Routes>
      </main>
      {toast && (
        <Link to={`/post/${toast.post?._id}`} className="toast" onClick={() => setToast(null)}>
          {describe(toast)}
        </Link>
      )}
    </>
  );
}
