import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { keepPending, makeOrder, orderSource, useApp } from '../state.jsx';
import { api, rs, store, waLink } from '../api.js';
import * as Ic from '../icons.jsx';
import { CartLines } from './MenuPage.jsx';
import { Modes } from './Layout.jsx';

function whatsappText({ brand, f, mode, lines, bill, number }) {
  const out = [`*New order for ${brand}*`];
  if (number) out.push(`Order no: ${number}`);
  out.push('', ...lines.map((l) => `${l.qty} x ${l.name}${l.options.length ? ` (${l.options.map((o) => o.choice).join(', ')})` : ''} = ${rs(l.total)}`), '');
  if (bill.fee > 0) out.push(`Subtotal: ${rs(bill.subtotal)}`, `Delivery: ${rs(bill.fee)}`);
  out.push(`*Total: ${rs(bill.total)}*`, '', `Name: ${f.name}`, `Phone: ${f.phone}`);
  if (f.altPhone) out.push(`Other phone: ${f.altPhone}`);
  out.push(mode === 'delivery' ? `Delivery address: ${f.address}` : `Pickup from: ${f.branch}`);
  if (f.note) out.push(`Note: ${f.note}`);
  return out.join('\n');
}

export default function Checkout() {
  const { settings, t, lines, count, subtotal, fee, total, mode, user, clearCart } = useApp();
  const { ordering, branches, contact, brand } = settings, nav = useNavigate();
  const [f, setF] = useState(() => {
    const saved = store.get('crave_details', {});
    return { name: user?.name || saved.name || '', phone: user?.phone || saved.phone || '', altPhone: '', address: saved.address || user?.address || '', branch: branches[0]?.name || '', note: '' };
  });
  const [busy, setBusy] = useState(''), [error, setError] = useState('');
  const [retry, setRetry] = useState(null); // same key on a retry, so an order is never doubled
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value });

  if (!count && !busy) return <div className="narrow center"><h1>{t.checkout}</h1><p>{t.emptyCart}</p><Link className="btn" to="/menu">{t.menu}</Link></div>;

  const send = async (kind) => {
    setError('');
    if (subtotal < (Number(ordering.minOrder) || 0)) { setError(`Minimum order is ${rs(ordering.minOrder)}`); return; }
    const whatsapp = kind === 'whatsapp';
    const data = { ...f, type: mode, items: lines.map((l) => ({ product: l.product, options: l.options.map(({ group, choice }) => ({ group, choice })), qty: l.qty })) };
    const same = JSON.stringify(data);
    const order = { ...(retry?.same === same ? retry.order : makeOrder(data)), source: whatsapp ? 'whatsapp' : orderSource };
    setRetry({ same, order }); setBusy(kind);
    let done;
    try {
      done = (await api('/orders', { method: 'POST', body: order, ...(whatsapp && { timeout: 7000 }) })).order;
    } catch (e) {
      // WhatsApp still opens when our server is asleep; the admin panel copy is sent again later
      if (whatsapp && (e.status === 0 || e.status >= 500)) keepPending(order);
      else { setBusy(''); setError(e.message); return; }
    }
    store.set('crave_details', { name: f.name, phone: f.phone, address: f.address });
    store.set('crave_last', order.items);
    if (done) store.set('crave_track', { number: done.number, phone: f.phone });
    const bill = done ? { subtotal: done.subtotal, fee: done.deliveryFee, total: done.total } : { subtotal, fee, total };
    const link = whatsapp ? waLink(contact.whatsapp, whatsappText({ brand: brand.name, f, mode, lines, bill, number: done?.number })) : '';
    nav('/track', { replace: true, state: { order: done, sentTo: link } });
    clearCart();
    if (link) window.location.href = link;
  };
  const submit = (e) => { e.preventDefault(); if (!busy) send(e.nativeEvent.submitter?.value || 'website'); };

  return (
    <form className="checkout" onSubmit={submit}>
      <section className="panel">
        <h1>{t.checkout}</h1>
        <Modes full />
        {!user && <p className="muted">No account needed. <Link to="/login">Log in</Link> if you want your orders saved.</p>}
        <label>Name<input required autoComplete="name" maxLength={80} value={f.name} onChange={on('name')} /></label>
        <div className="two">
          <label>Phone<input required type="tel" autoComplete="tel" placeholder="0300 1234567" value={f.phone} onChange={on('phone')} /></label>
          <label>Other phone (optional)<input type="tel" value={f.altPhone} onChange={on('altPhone')} /></label>
        </div>
        {mode === 'delivery'
          ? <label>Full address<textarea required minLength={5} rows={3} autoComplete="street-address" placeholder="House, street, area, nearby landmark" value={f.address} onChange={on('address')} /></label>
          : <fieldset><legend>Pick up from</legend>{branches.map((b) => <label className="choice" key={b.name}><input type="radio" name="branch" checked={f.branch === b.name} onChange={() => setF({ ...f, branch: b.name })} /><span><b>{b.name}</b><small>{b.address}</small></span></label>)}</fieldset>}
        <label>Note (optional)<input maxLength={500} placeholder="Less spicy, extra ketchup…" value={f.note} onChange={on('note')} /></label>
      </section>
      <section className="panel sum">
        <h2>{t.orderDetails}</h2>
        <CartLines />
        <dl>
          <dt>Subtotal</dt><dd>{rs(subtotal)}</dd>
          {mode === 'delivery' && Number(ordering.deliveryFee) > 0 && <><dt>Delivery</dt><dd>{fee ? rs(fee) : 'Free'}</dd></>}
          <dt className="big">Total</dt><dd className="big">{rs(total)}</dd>
        </dl>
        {mode === 'delivery' && ordering.deliveryNote && <p className="muted">{ordering.deliveryNote}</p>}
        <p className="muted">Payment: {mode === 'pickup' ? 'Cash at pickup' : t.payment}</p>
        {error && <p className="error" role="alert">{error}</p>}
        {!ordering.open && <p className="error">{ordering.closedMessage}</p>}
        {ordering.websiteOrders && <button className="btn big" value="website" disabled={!!busy || !ordering.open}>{busy === 'website' ? 'Sending…' : t.placeOrder}</button>}
        {busy === 'website' && <p className="muted">This can take up to a minute. Please keep this page open.</p>}
        {ordering.whatsappOrders && <button className="btn big wa" value="whatsapp" disabled={!!busy || !ordering.open}><Ic.Chat />{busy === 'whatsapp' ? 'Opening…' : t.whatsappOrder}</button>}
      </section>
    </form>
  );
}
