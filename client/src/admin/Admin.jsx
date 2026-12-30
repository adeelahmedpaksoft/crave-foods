import { useCallback, useEffect, useRef, useState } from 'react';
import { NavLink, Route, Routes } from 'react-router-dom';
import { rs, store } from '../api.js';
import { adm, Err, useLoad } from './ui.jsx';
import Orders from './Orders.jsx';
import Website from './Website.jsx';
import { Categories, Products } from './MenuAdmin.jsx';
import './admin.css';

function beep() {
  try {
    const c = new AudioContext();
    [0, 0.25, 0.5].forEach((at) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 880; g.gain.value = 0.2; o.connect(g).connect(c.destination); o.start(c.currentTime + at); o.stop(c.currentTime + at + 0.15); });
    setTimeout(() => c.close(), 1200);
  } catch { /* the browser blocks sound until the page is clicked */ }
}

function Login({ done }) {
  const [f, setF] = useState({ login: '', password: '' }), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const d = await adm('/auth/login', { method: 'POST', body: f });
      if (d.user.role !== 'admin') throw new Error('This account is not an admin');
      store.set('crave_admin', d.token); done(true);
    } catch (x) { setError(x.message); setBusy(false); }
  };
  return (
    <form className="narrow panel" onSubmit={submit}>
      <h1>Admin login</h1>
      <label>Email<input required type="email" autoComplete="username" value={f.login} onChange={(e) => setF({ ...f, login: e.target.value })} /></label>
      <label>Password<input required type="password" autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
      <Err>{error}</Err>
      <button className="btn" disabled={busy}>{busy ? 'Logging in…' : 'Login'}</button>
      {busy && <p className="muted">The free server can take a minute to wake up.</p>}
    </form>
  );
}

function Dashboard() {
  const { data: d, error } = useLoad('/stats');
  return (
    <>
      <h1>Dashboard</h1><Err>{error}</Err>
      {d && <>
        <div className="stats">{[['New orders waiting', d.pending], ['Orders today', d.today.orders], ['Sales today', rs(d.today.sales)], ['Orders, 30 days', d.month.orders], ['Sales, 30 days', rs(d.month.sales)], ['Customers with account', d.customers]].map(([a, b]) => <div className="panel" key={a}>{a}<b>{b}</b></div>)}</div>
        <div className="panel"><h2>Most ordered, 30 days</h2>{d.top.length ? <table><thead><tr><th>Item</th><th>Sold</th><th>Sales</th></tr></thead><tbody>{d.top.map((t) => <tr key={t._id}><td>{t._id}</td><td>{t.qty}</td><td>{rs(t.sales)}</td></tr>)}</tbody></table> : <p>No orders yet.</p>}</div>
      </>}
    </>
  );
}

function Customers() {
  const { data, error } = useLoad('/customers'), [msg, setMsg] = useState('');
  const reset = async (c) => {
    const password = window.prompt(`New password for ${c.name} (8 letters or more)`);
    if (!password) return;
    try { await adm(`/customers/${c._id}/password`, { method: 'PUT', body: { password } }); setMsg(`Password changed for ${c.name}`); } catch (e) { setMsg(e.message); }
  };
  return (
    <>
      <h1>Customers</h1><p className="muted">Only customers who made an account. Guest orders are in Orders.</p>
      {msg && <p className="ok" role="status">{msg}</p>}<Err>{error}</Err>
      <div className="scroll"><table><thead><tr><th>Name</th><th>Phone</th><th>Email</th><th>Orders</th><th>Spent</th><th /></tr></thead>
        <tbody>{data?.customers.map((c) => <tr key={c._id}><td><b>{c.name}</b></td><td>{c.phone}</td><td>{c.email}</td><td>{c.orders}</td><td>{rs(c.spent)}</td><td><button className="outline" onClick={() => reset(c)}>Set password</button></td></tr>)}</tbody></table></div>
      {data?.customers.length === 0 && <p className="empty">No customer accounts yet.</p>}
    </>
  );
}

function Profile() {
  const { data } = useLoad('/auth/me');
  const [email, setEmail] = useState(''), [pw, setPw] = useState({ current: '', password: '' }), [msg, setMsg] = useState(''), [error, setError] = useState('');
  useEffect(() => { if (data) setEmail(data.user.email); }, [data]);
  const run = (fn) => async (e) => { e.preventDefault(); setError(''); setMsg(''); try { await fn(); setMsg('Saved'); } catch (x) { setError(x.message); } };
  return (
    <>
      <h1>My login</h1>{msg && <p className="ok" role="status">{msg}</p>}<Err>{error}</Err>
      <form className="panel" onSubmit={run(() => adm('/auth/me', { method: 'PUT', body: { ...data.user, email } }))}><h2>Email</h2><label>Admin email<input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label><button className="btn" disabled={!data}>Save email</button></form>
      <form className="panel" onSubmit={run(async () => { store.set('crave_admin', (await adm('/auth/password', { method: 'PUT', body: pw })).token); setPw({ current: '', password: '' }); })}><h2>Password</h2>
        <label>Current password<input required type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></label>
        <label>New password<input required minLength={8} type="password" autoComplete="new-password" value={pw.password} onChange={(e) => setPw({ ...pw, password: e.target.value })} /></label><button className="btn">Change password</button></form>
    </>
  );
}

function Panel({ out }) {
  const [pending, setPending] = useState(0), [beat, setBeat] = useState(0), newest = useRef(null);
  const poll = useCallback(async () => {
    try {
      const d = await adm('/orders?page=1');
      setPending(d.pending);
      const top = d.orders[0]?.createdAt || '';
      if (newest.current !== null && top > newest.current) beep();
      newest.current = top; setBeat((b) => b + 1);
    } catch (e) { if (e.status === 401 || e.status === 403) out(); }
  }, [out]);
  useEffect(() => { poll(); const id = setInterval(poll, 15000); return () => clearInterval(id); }, [poll]);
  useEffect(() => { document.title = `${pending ? `(${pending}) ` : ''}Crave admin`; }, [pending]);
  return (
    <div className="adm">
      <nav className="adm-side" aria-label="Admin">
        <strong>Crave admin</strong>
        <NavLink to="/admin" end>Dashboard</NavLink><NavLink to="/admin/orders">Orders{pending > 0 && <span className="pill">{pending}</span>}</NavLink><NavLink to="/admin/items">Menu items</NavLink>
        <NavLink to="/admin/categories">Categories</NavLink><NavLink to="/admin/website">Website</NavLink><NavLink to="/admin/customers">Customers</NavLink><NavLink to="/admin/me">My login</NavLink>
        <a href="/" target="_blank" rel="noreferrer">Open website</a><button onClick={out}>Log out</button>
      </nav>
      <main className="adm-main"><Routes>
        <Route index element={<Dashboard />} /><Route path="orders" element={<Orders setPending={setPending} beat={beat} />} /><Route path="items" element={<Products />} />
        <Route path="categories" element={<Categories />} /><Route path="website" element={<Website />} /><Route path="customers" element={<Customers />} /><Route path="me" element={<Profile />} /><Route path="*" element={<Dashboard />} />
      </Routes></main>
    </div>
  );
}

export default function Admin() {
  const [on, setOn] = useState(() => !!store.get('crave_admin'));
  const out = useCallback(() => { store.set('crave_admin', null); setOn(false); }, []);
  useEffect(() => { window.addEventListener('admin-out', out); return () => window.removeEventListener('admin-out', out); }, [out]);
  return on ? <Panel out={out} /> : <Login done={setOn} />;
}
