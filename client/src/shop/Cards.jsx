import { useRef } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { useApp } from '../state.jsx';
import { img, rs } from '../api.js';
import * as Ic from '../icons.jsx';

export function Heading({ children, link }) {
  const { t } = useApp();
  return <div className="heading"><h2 className="h-bar">{children}</h2>{link && <Link to={link}>{t.viewAll}</Link>}</div>;
}

export function Rail({ children, className = '', label }) {
  const ref = useRef();
  const go = (d) => ref.current.scrollBy({ left: d * ref.current.clientWidth * 0.7, behavior: 'smooth' });
  return (
    <div className={`rail ${className}`}>
      <button className="arrow" onClick={() => go(-1)} aria-label={`${label}: back`}><Ic.Left size={32} /></button>
      <div className="track" ref={ref}>{children}</div>
      <button className="arrow" onClick={() => go(1)} aria-label={`${label}: more`}><Ic.Right size={32} /></button>
    </div>
  );
}

/** Items with choices open the details window; simple items go straight into the cart. */
function useQuickAdd(item) {
  const { openItem } = useOutletContext(), { add, say } = useApp();
  const quick = () => { if (item.options?.length) openItem(item); else { add(item._id); say(`${item.name} added`); } };
  return { open: () => openItem(item), quick };
}

export function RibbonCard({ item }) {
  const { t } = useApp(), { open, quick } = useQuickAdd(item);
  return (
    <article className="card ribbon-card">
      <div className="ribbon"><small>Rs</small>{item.price.toLocaleString('en-US')}</div>
      <button className="card-open" onClick={open}><h3>{item.name}</h3><img src={img(item.image)} alt="" loading="lazy" /></button>
      <button className="btn" disabled={!item.available} onClick={quick} aria-label={`${t.addToCart}: ${item.name}`}>{item.available ? t.addToCart : t.soldOut}</button>
    </article>
  );
}

export function ItemCard({ item }) {
  const { t, favs, toggleFav } = useApp(), { open, quick } = useQuickAdd(item), on = favs.includes(item._id);
  return (
    <article className="card">
      <button className="icon fav" onClick={() => toggleFav(item._id)} aria-pressed={on} aria-label={`${t.favourites}: ${item.name}`}><Ic.Star size={34} on={on} /></button>
      <button className="card-open" onClick={open}><h3>{item.name}</h3><img src={img(item.image)} alt="" loading="lazy" /></button>
      <button className="btn split" disabled={!item.available} onClick={quick} aria-label={`${t.add}: ${item.name}, ${rs(item.price)}`}>
        <span>{rs(item.price)}{item.oldPrice > item.price && <s>{rs(item.oldPrice)}</s>}</span><span>{item.available ? t.add : t.soldOut}</span>
      </button>
    </article>
  );
}
