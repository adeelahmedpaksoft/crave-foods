import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { App as NativeApp } from '@capacitor/app';
import { useApp } from '../state.jsx';
import { img, isApp, safeLink, waLink } from '../api.js';
import * as Ic from '../icons.jsx';
import ItemModal from './ItemModal.jsx';

/** Link from the admin panel: a page of this site, a full address, or the word "whatsapp". */
export function SmartLink({ to, children, ...p }) {
  const { settings } = useApp();
  const url = to === 'whatsapp' ? waLink(settings.contact.whatsapp) : safeLink(to);
  if (url.startsWith('/')) return <Link to={url} {...p}>{children}</Link>;
  if (!url) return <span {...p}>{children}</span>;
  return <a href={url} target="_blank" rel="noreferrer" {...p}>{children}</a>;
}

function Drawer({ close }) {
  const { settings, t, user } = useApp();
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && close();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  });
  const links = [['/', t.home], ['/menu', t.menu], ['/track', t.trackOrder], ['/favourites', t.favourites], ['/branches', t.branches],
    [user ? '/account' : '/login', user ? t.account : t.login], ...settings.pages.map((p) => [`/page/${p.slug}`, p.title])];
  return (
    <div className="shade" onClick={close}>
      <nav className="drawer" aria-label="Main" onClick={(e) => e.stopPropagation()}>
        <button className="icon" onClick={close} aria-label="Close menu" autoFocus><Ic.Close /></button>
        {links.map(([to, name]) => <Link key={to} to={to} onClick={close}>{name}</Link>)}
      </nav>
    </div>
  );
}

export function Modes({ full, onPick }) {
  const { settings: { ordering }, t, mode, setMode } = useApp();
  const pick = (m) => { setMode(m); onPick?.(); };
  return (
    <div className={`modes ${full ? 'full' : ''}`} role="group" aria-label="Delivery or pickup">
      {ordering.delivery && <button type="button" className={`outline ${mode === 'delivery' ? 'on' : ''}`} aria-pressed={mode === 'delivery'} onClick={() => pick('delivery')}><Ic.Scooter />{t.delivery}</button>}
      {ordering.pickup && <button type="button" className={`outline ${mode === 'pickup' ? 'on' : ''}`} aria-pressed={mode === 'pickup'} onClick={() => pick('pickup')}><Ic.Bag />{t.pickup}</button>}
    </div>
  );
}

function Header() {
  const { settings, t, count, user } = useApp();
  const [open, setOpen] = useState(false);
  const nav = useNavigate(), { pathname, search } = useLocation();
  const q = new URLSearchParams(search).get('q') || '';
  return (
    <header className="top">
      <button className="icon" onClick={() => setOpen(true)} aria-label="Open menu"><Ic.Menu size={30} /></button>
      <Link to="/" className="logo"><img src={img(settings.brand.logo)} alt={settings.brand.name} /></Link>
      {pathname !== '/checkout' && <Modes onPick={() => pathname === '/' && nav('/menu')} />}
      {pathname === '/menu' && (
        <label className="search"><Ic.Search />
          <input type="search" placeholder={t.search} aria-label={t.search} value={q} onChange={(e) => nav(e.target.value ? `/menu?q=${encodeURIComponent(e.target.value)}` : '/menu', { replace: true })} />
        </label>
      )}
      <Link to="/checkout" className="cart" aria-label={`Cart, ${count} items`}><Ic.Bag size={50} fill="currentColor" /><b>{count}</b></Link>
      <Link to={user ? '/account' : '/login'} className="btn login">{user ? user.name.split(' ')[0] : t.login}</Link>
      {open && <Drawer close={() => setOpen(false)} />}
    </header>
  );
}

function Footer() {
  const { settings, t } = useApp();
  const { links, footer, brand, contact, pages } = settings;
  const social = ['facebook', 'instagram', 'youtube', 'tiktok'].filter((k) => safeLink(links[k]));
  return (
    <footer className="foot">
      <div className="foot-main">
        <div>
          <img className="foot-logo" src={img(brand.logo)} alt={brand.name} />
          <p><a href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}>{contact.phone}</a>{contact.hours && <><br />{contact.hours}</>}{contact.email && <><br /><a href={`mailto:${contact.email}`}>{contact.email}</a></>}</p>
          {social.length > 0 && <p className="social">{social.map((k) => <a key={k} href={links[k]} target="_blank" rel="noreferrer">{k}</a>)}</p>}
        </div>
        <nav aria-label="Footer">
          <Link to="/branches">{t.branches}</Link><Link to="/track">{t.trackOrder}</Link><Link to="/menu">{t.menu}</Link><SmartLink to="whatsapp">{t.contact}</SmartLink>
          {pages.map((p) => <Link key={p.slug} to={`/page/${p.slug}`}>{p.title}</Link>)}
        </nav>
        <div className="stores">
          {!isApp && safeLink(links.androidApp) && <a className="btn dark" href={links.androidApp}>Get the Android app</a>}
          {safeLink(links.foodpanda) && <a className="btn dark" href={links.foodpanda} target="_blank" rel="noreferrer">Order on foodpanda</a>}
        </div>
      </div>
      <div className="foot-end"><span>{new Date().getFullYear()} {footer.copyright}</span><span>{footer.credit}</span></div>
    </footer>
  );
}

export default function Layout() {
  const { settings, t, toast, count, user } = useApp();
  const { pathname } = useLocation(), nav = useNavigate();
  const [item, setItem] = useState(null);
  const itemRef = useRef();
  itemRef.current = item;
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); setItem(null); }, [pathname]);
  useEffect(() => { document.title = `${settings.brand.name} | ${settings.brand.tagline}`; }, [settings.brand]);
  useEffect(() => {
    if (!isApp) return undefined;
    const h = NativeApp.addListener('backButton', ({ canGoBack }) => {
      if (itemRef.current) setItem(null);
      else if (window.location.pathname === '/' || !canGoBack) NativeApp.exitApp();
      else nav(-1);
    });
    return () => { h.then((x) => x.remove()); };
  }, [nav]);
  const { ordering, contact } = settings;
  return (
    <>
      {!ordering.open && <p className="closed" role="status">{ordering.closedMessage}</p>}
      <Header />
      <main><Outlet context={{ openItem: setItem }} /></main>
      <Footer />
      {item && <ItemModal item={item} close={() => setItem(null)} />}
      {pathname !== '/checkout' && <a className="wa-float" href={waLink(contact.whatsapp)} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp"><Ic.Chat size={30} /></a>}
      <nav className="tabs" aria-label="Quick links">
        <NavLink to="/" end><Ic.Home />{t.home}</NavLink>
        <NavLink to="/menu"><Ic.Food />{t.menu}</NavLink>
        <NavLink to="/checkout"><span className="tab-cart"><Ic.Bag />{count > 0 && <b>{count}</b>}</span>{t.cart}</NavLink>
        <NavLink to={user ? '/account' : '/login'}><Ic.User />{user ? t.account : t.login}</NavLink>
      </nav>
      <div className={`toast ${toast ? 'show' : ''}`} role="status">{toast}</div>
    </>
  );
}
