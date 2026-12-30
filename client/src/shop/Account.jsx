import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useApp } from '../state.jsx';
import { api, store } from '../api.js';
import { OrderView } from './Pages.jsx';

export function Login() {
  const { user, signIn, settings } = useApp(), nav = useNavigate();
  const [join, setJoin] = useState(false), [f, setF] = useState({ name: '', phone: '', email: '', login: '', password: '' });
  const [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const on = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  if (user) return <Navigate to="/account" replace />;
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError('');
    try { signIn(await api(join ? '/auth/register' : '/auth/login', { method: 'POST', body: f })); nav('/menu'); } catch (x) { setError(x.message); setBusy(false); }
  };
  return (
    <form className="narrow panel" onSubmit={submit}>
      <h1>{join ? 'Create account' : 'Login'}</h1>
      <p className="muted">An account is optional. <Link to="/menu">Order without one</Link></p>
      {join ? (
        <>
          <label>Name<input required autoComplete="name" {...on('name')} /></label>
          <label>Phone<input required type="tel" autoComplete="tel" placeholder="0300 1234567" {...on('phone')} /></label>
          <label>Email (optional)<input type="email" autoComplete="email" {...on('email')} /></label>
        </>
      ) : <label>Phone or email<input required autoComplete="username" {...on('login')} /></label>}
      <label>Password{join && ' (8 letters or more)'}<input required type="password" minLength={join ? 8 : 1} autoComplete={join ? 'new-password' : 'current-password'} {...on('password')} /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Please wait…' : join ? 'Create account' : 'Login'}</button>
      <button type="button" className="text" onClick={() => { setJoin(!join); setError(''); }}>{join ? 'I already have an account' : 'Create a new account'}</button>
      {!join && <p className="muted">Forgot your password? Call {settings.contact.phone} and we will reset it.</p>}
    </form>
  );
}

export function Account() {
  const { user, setUser, signOut, say } = useApp();
  const [f, setF] = useState(user || {}), [pw, setPw] = useState({ current: '', password: '' }), [orders, setOrders] = useState(null), [error, setError] = useState('');
  const id = user?.id;
  useEffect(() => { if (id) api('/auth/orders').then((d) => setOrders(d.orders)).catch((e) => setError(e.message)); }, [id]);
  if (!user) return <Navigate to="/login" replace />;
  const on = (k) => ({ value: f[k] || '', onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  const run = (fn) => async (e) => { e.preventDefault(); setError(''); try { await fn(); } catch (x) { setError(x.message); } };
  const save = run(async () => { setUser((await api('/auth/me', { method: 'PUT', body: f })).user); say('Saved'); });
  const changePw = run(async () => { store.set('crave_token', (await api('/auth/password', { method: 'PUT', body: pw })).token); setPw({ current: '', password: '' }); say('Password changed'); });
  const remove = run(async () => { if (window.confirm('Delete your account? This cannot be undone.')) { await api('/auth/me', { method: 'DELETE' }); signOut(); } });
  return (
    <div className="narrow">
      <h1>Hi, {user.name}</h1>
      {error && <p className="error" role="alert">{error}</p>}
      <h2 className="h-bar gap">My orders</h2>
      {orders?.map((o) => <OrderView key={o.number} order={o} />)}
      {orders?.length === 0 && <p>No orders yet. <Link to="/menu">Open the menu</Link></p>}
      <form className="panel" onSubmit={save}>
        <h2>My details</h2>
        <label>Name<input required {...on('name')} /></label><label>Phone<input type="tel" {...on('phone')} /></label>
        <label>Email<input type="email" {...on('email')} /></label><label>Address<textarea rows={2} {...on('address')} /></label>
        <button className="btn">Save</button>
      </form>
      <form className="panel" onSubmit={changePw}>
        <h2>Change password</h2>
        <label>Current password<input required type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></label>
        <label>New password<input required minLength={8} type="password" autoComplete="new-password" value={pw.password} onChange={(e) => setPw({ ...pw, password: e.target.value })} /></label>
        <button className="btn">Change password</button>
      </form>
      <p className="row"><button className="outline" onClick={signOut}>Log out</button>{user.role !== 'admin' && <button className="text" onClick={remove}>Delete my account</button>}</p>
    </div>
  );
}
