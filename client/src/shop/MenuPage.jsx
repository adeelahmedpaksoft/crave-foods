import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useApp } from '../state.jsx';
import { img, rs } from '../api.js';
import { Heading, ItemCard, Rail } from './Cards.jsx';
import { Qty } from './ItemModal.jsx';

export function CartLines() {
  const { lines, setQty, t } = useApp();
  return (
    <ul className="lines">
      {lines.map((l) => (
        <li key={l.key}>
          <img src={img(l.image)} alt="" />
          <div><b>{l.name}</b>{l.options.map((o) => <small key={o.group}>{o.group}: {o.choice}</small>)}{!l.available && <small className="error">{t.soldOut}</small>}<span>{rs(l.total)}</span></div>
          <Qty value={l.qty} min={0} onChange={(q) => setQty(l.key, q)} />
        </li>
      ))}
    </ul>
  );
}

export default function MenuPage() {
  const { categories, products, lines, count, subtotal, t } = useApp();
  const { hash, search, key } = useLocation();
  const q = (new URLSearchParams(search).get('q') || '').trim().toLowerCase();
  useEffect(() => {
    if (!hash) return undefined;
    const id = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' }), 60);
    return () => clearTimeout(id);
  }, [hash, key]);
  const match = (p, c) => !q || `${p.name} ${p.description} ${c.name}`.toLowerCase().includes(q);
  const shown = categories.map((c) => ({ ...c, items: products.filter((p) => p.category === c._id && match(p, c)) })).filter((c) => c.items.length);
  const summary = <><span>{count} {count === 1 ? 'item' : 'items'} | {rs(subtotal)}</span><span>{t.goToCart}</span></>;
  return (
    <>
      <div className="strip"><Rail label={t.menu}>{categories.map((c) => <Link key={c._id} to={`/menu#${c._id}`} className="chip"><img src={img(c.image)} alt="" />{c.name}</Link>)}</Rail></div>
      <div className="menu-page">
        <div>
          <h1 className="sr">{t.menu}</h1>
          {shown.map((c) => <section key={c._id} id={c._id} className="menu-cat"><Heading>{c.name}</Heading><div className="grid">{c.items.map((p) => <ItemCard key={p._id} item={p} />)}</div></section>)}
          {!shown.length && <p className="empty">Nothing matches “{q}”. Try another word.</p>}
        </div>
        <aside className="side-cart" aria-label={t.orderDetails}>
          <h2>{t.orderDetails}</h2>
          <div className="side-scroll">{lines.length ? <CartLines /> : <p className="empty">{t.emptyCart}</p>}</div>
          <Link to="/checkout" className={`btn split ${count ? '' : 'grey'}`}>{summary}</Link>
        </aside>
      </div>
      {count > 0 && <Link to="/checkout" className="btn split cart-bar">{summary}</Link>}
    </>
  );
}
