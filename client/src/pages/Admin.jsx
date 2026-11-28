import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';

export default function Admin() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [err, setErr] = useState('');
  useEffect(() => { api('/admin/users').then(setUsers).catch((e) => setErr(e.message)); }, []);
  const change = async (u, role) => {
    try { const r = await api('/admin/users/' + u._id, { method: 'PATCH', body: { role } }); setUsers(users.map((x) => (x._id === u._id ? r : x))); }
    catch (e) { setErr(e.message); }
  };
  return (
    <section className="panel">
      <h1>Manage users</h1>
      {err && <p className="error">{err}</p>}
      <div className="table">
        {users.map((u) => (
          <div key={u._id} className="trow">
            <Link to={`/u/${u.username}`}>{u.username}</Link>
            <span className="muted">{u.email}</span>
            <select value={u.role} disabled={u._id === user.id} onChange={(e) => change(u, e.target.value)}>
              <option value="reader">Reader</option><option value="author">Author</option><option value="admin">Admin</option>
            </select>
          </div>
        ))}
      </div>
    </section>
  );
}
