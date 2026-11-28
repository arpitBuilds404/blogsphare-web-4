import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function Auth({ mode }) {
  const { login, register } = useAuth();
  const nav = useNavigate();
  const reg = mode === 'register';
  const [f, setF] = useState({ username: '', email: '', password: '', role: 'reader' });
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    try { await (reg ? register(f) : login(f)); nav('/'); } catch (x) { setErr(x.message); }
  };
  return (
    <form className="panel narrow" onSubmit={submit}>
      <h1>{reg ? 'Create your account' : 'Welcome back'}</h1>
      {reg && <label>Username<input required value={f.username} onChange={set('username')} /></label>}
      <label>Email<input required type="email" value={f.email} onChange={set('email')} /></label>
      <label>Password<input required type="password" minLength={6} value={f.password} onChange={set('password')} /></label>
      {reg && (
        <fieldset>
          <legend>I want to</legend>
          <label className="opt"><input type="radio" checked={f.role === 'reader'} onChange={() => setF({ ...f, role: 'reader' })} /> Read, like and comment</label>
          <label className="opt"><input type="radio" checked={f.role === 'author'} onChange={() => setF({ ...f, role: 'author' })} /> Write posts too</label>
        </fieldset>
      )}
      {err && <p className="error">{err}</p>}
      <button className="btn">{reg ? 'Sign up' : 'Log in'}</button>
      <p className="muted">{reg ? <>Have an account? <Link to="/login">Log in</Link></> : <>New here? <Link to="/register">Sign up</Link></>}</p>
    </form>
  );
}
