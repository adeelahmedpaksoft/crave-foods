import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useApp } from '../state.jsx';
import { api, rs, safeLink, store, waLink } from '../api.js';
import * as Ic from '../icons.jsx';
import { ItemCard } from './Cards.jsx';

export const STATUS = { new: 'Received', confirmed: 'Confirmed', preparing: 'Being prepared', on_the_way: 'On the way', ready: 'Ready for pickup', completed: 'Completed', cancelled: 'Cancelled' };

export function OrderView({ order }) {
  const steps = ['new', 'confirmed', 'preparing', order.type === 'pickup' ? 'ready' : 'on_the_way', 'completed'], at = steps.indexOf(order.status);
  return (
    <div className="panel order">
      <h2>{order.number}</h2>
      <p>{new Date(order.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}, {order.type === 'pickup' ? `pickup from ${order.branch}` : `delivery to ${order.address}`}</p>
      {order.status === 'cancelled' ? <p className="error">This order was cancelled.</p>
        : <ol className="steps">{steps.map((s, i) => <li key={s} className={i <= at ? 'done' : ''} aria-current={i === at ? 'step' : undefined}>{STATUS[s]}</li>)}</ol>}
      <ul className="plain">
        {order.items.map((i, n) => <li key={n}><span>{i.qty} x {i.name}{i.options?.length > 0 && ` (${i.options.map((o) => o.choice).join(', ')})`}</span><span>{rs(i.total)}</span></li>)}
        {order.deliveryFee > 0 && <li><span>Delivery</span><span>{rs(order.deliveryFee)}</span></li>}
        <li className="big"><span>Total</span><span>{rs(order.total)}</span></li>
      </ul>
    </div>
  );
}

export function Track() {
  const { t } = useApp(), { state } = useLocation();
  const [f, setF] = useState(() => ({ number: '', phone: '', ...store.get('crave_track', {}) }));
  const [order, setOrder] = useState(state?.order || null), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const load = async (body) => {
    setBusy(true); setError('');
    try { setOrder((await api('/orders/track', { method: 'POST', body })).order); store.set('crave_track', body); } catch (e) { setError(e.message); setOrder(null); }
    setBusy(false);
  };
  const number = order?.number, live = order && !['completed', 'cancelled'].includes(order.status);
  useEffect(() => {
    if (!live) return undefined;
    const body = { ...store.get('crave_track', {}), number };
    const id = setInterval(() => !document.hidden && api('/orders/track', { method: 'POST', body }).then((d) => setOrder(d.order)).catch(() => {}), 20000);
    return () => clearInterval(id);
  }, [live, number]);
  return (
    <div className="narrow">
      {state && (
        <div className="thanks">
          <h1>{state.sentTo ? 'Almost done!' : t.orderThanks}</h1>
          {state.sentTo ? <><p>Press send in WhatsApp so we get your message.</p><a className="btn wa" href={state.sentTo}><Ic.Chat />Open WhatsApp</a></> : <p>{t.orderThanksText}</p>}
        </div>
      )}
      {order && <OrderView order={order} />}
      <form className="panel" onSubmit={(e) => { e.preventDefault(); load(f); }}>
        {state ? <h2>{t.trackOrder}</h2> : <h1>{t.trackOrder}</h1>}
        <label>Order number<input required placeholder="CR123456" value={f.number} onChange={(e) => setF({ ...f, number: e.target.value })} /></label>
        <label>Phone used for the order<input required type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Checking…' : t.trackOrder}</button>
      </form>
    </div>
  );
}

export function Branches() {
  const { settings, t } = useApp(), { branches, contact, brand } = settings;
  return (
    <div className="narrow">
      <h1>{t.branches}</h1>
      {branches.map((b, i) => (
        <section className="panel" key={i}>
          <h2>{b.name}</h2><p>{b.address}</p>
          <p className="row">
            {b.phone && <a className="btn" href={`tel:${b.phone.replace(/[^\d+]/g, '')}`}><Ic.Phone size={18} />{b.phone}</a>}
            <a className="outline" target="_blank" rel="noreferrer" href={safeLink(b.map) || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${brand.name}, ${b.address}`)}`}><Ic.Pin size={18} />Map</a>
          </p>
        </section>
      ))}
      <a className="btn wa" href={waLink(contact.whatsapp)} target="_blank" rel="noreferrer"><Ic.Chat />WhatsApp</a>
    </div>
  );
}

export function Favourites() {
  const { products, favs, t } = useApp(), list = products.filter((p) => favs.includes(p._id));
  return (
    <div className="wide"><h1>{t.favourites}</h1>
      {list.length ? <div className="grid four">{list.map((p) => <ItemCard key={p._id} item={p} />)}</div> : <p>Tap the star on any item to keep it here. <Link to="/menu">Open the menu</Link></p>}
    </div>
  );
}

export const NotFound = () => <div className="narrow center"><h1>Page not found</h1><Link className="btn" to="/">Go to home page</Link></div>;

export function Page() {
  const { settings } = useApp(), { slug } = useParams(), page = settings.pages.find((p) => p.slug === slug);
  if (!page) return <NotFound />;
  return <article className="narrow panel"><h1>{page.title}</h1><p className="pre">{page.body}</p></article>;
}
