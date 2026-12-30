import { useEffect, useState } from 'react';
import { rs, waLink } from '../api.js';
import { STATUS } from '../shop/Pages.jsx';
import { adm, Err, useLoad } from './ui.jsx';

const NEXT = { new: 'confirmed', confirmed: 'preparing', on_the_way: 'completed', ready: 'completed' };
const FROM = { website: 'Website', app: 'Mobile app', whatsapp: 'WhatsApp' };

export default function Orders({ setPending, beat }) {
  const [status, setStatus] = useState(''), [q, setQ] = useState(''), [page, setPage] = useState(1), [err, setErr] = useState('');
  const { data, error, load } = useLoad(`/orders?status=${status}&q=${encodeURIComponent(q)}&page=${page}`);
  useEffect(() => { if (beat) load(); }, [beat, load]);
  useEffect(() => { if (data) setPending(data.pending); }, [data, setPending]);
  const act = async (fn) => { setErr(''); try { await fn(); await load(); } catch (e) { setErr(e.message); } };
  const change = (o, s) => act(() => adm(`/orders/${o._id}`, { method: 'PATCH', body: { status: s } }));
  return (
    <>
      <h1>Orders</h1>
      <div className="bar">
        <select aria-label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All orders</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <input type="search" aria-label="Search orders" placeholder="Order no, name or phone" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        {data && <span className="muted">{data.total} orders</span>}
      </div>
      <Err>{err || error}</Err>
      {data?.orders.map((o) => {
        const next = o.status === 'preparing' ? (o.type === 'pickup' ? 'ready' : 'on_the_way') : NEXT[o.status];
        return (
          <article className={`panel ord ${o.status}`} key={o._id}>
            <div>
              <h2>{o.number}</h2>
              <p className="muted">{new Date(o.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}, {FROM[o.source]}</p>
              <p><b>{o.customer.name}</b><br /><a href={`tel:${o.customer.phone}`}>{o.customer.phone}</a>{o.customer.altPhone && <><br /><a href={`tel:${o.customer.altPhone}`}>{o.customer.altPhone}</a></>}</p>
              <p>{o.type === 'pickup' ? <><b>Pickup:</b> {o.branch}</> : <><b>Delivery:</b> {o.address}</>}</p>
              {o.note && <p><b>Note:</b> {o.note}</p>}
            </div>
            <ul className="plain">
              {o.items.map((i, n) => <li key={n}><span><b>{i.qty} x</b> {i.name}{i.options.length > 0 && ` (${i.options.map((x) => x.choice).join(', ')})`}</span><span>{rs(i.total)}</span></li>)}
              {o.deliveryFee > 0 && <li><span>Delivery</span><span>{rs(o.deliveryFee)}</span></li>}
              <li><b>Total</b><b>{rs(o.total)}</b></li>
            </ul>
            <div>
              <label className="field">Status<select value={o.status} onChange={(e) => change(o, e.target.value)}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
              <div className="row">
                {next && <button className="btn" onClick={() => change(o, next)}>Mark: {STATUS[next]}</button>}
                <a className="outline" target="_blank" rel="noreferrer" href={waLink(o.customer.phone, `Hi ${o.customer.name}, about your order ${o.number}: ${STATUS[o.status]}.`)}>WhatsApp customer</a>
                {['completed', 'cancelled'].includes(o.status) && <button className="outline danger" onClick={() => window.confirm(`Delete order ${o.number} for good?`) && act(() => adm(`/orders/${o._id}`, { method: 'DELETE' }))}>Delete</button>}
              </div>
            </div>
          </article>
        );
      })}
      {data && !data.orders.length && <p className="empty">No orders here yet.</p>}
      {data?.pages > 1 && <div className="bar"><button className="outline" disabled={page < 2} onClick={() => setPage(page - 1)}>Newer</button><span>Page {page} of {data.pages}</span><button className="outline" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Older</button></div>}
    </>
  );
}
