import { useEffect, useRef, useState } from 'react';
import { useApp } from '../state.jsx';
import { img, rs } from '../api.js';
import * as Ic from '../icons.jsx';

export function Qty({ value, onChange, min = 1 }) {
  return (
    <span className="qty">
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="Less"><Ic.Minus size={18} /></button>
      <b aria-live="polite">{value}</b>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= 99} aria-label="More"><Ic.Plus size={18} /></button>
    </span>
  );
}

export default function ItemModal({ item, close }) {
  const { add, favs, toggleFav, say, t } = useApp();
  const [qty, setQty] = useState(1), [picked, setPicked] = useState({}), [error, setError] = useState('');
  const ref = useRef();
  useEffect(() => {
    ref.current.showModal(); document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);
  const groups = item.options || [], fav = favs.includes(item._id);
  const extra = groups.reduce((s, g) => s + (g.choices.find((c) => c.name === picked[g.name])?.price || 0), 0);
  const submit = () => {
    const missing = groups.find((g) => g.required && !picked[g.name]);
    if (missing) { setError(`Please choose: ${missing.name}`); return; }
    add(item._id, groups.filter((g) => picked[g.name]).map((g) => ({ group: g.name, choice: picked[g.name] })), qty);
    say(`${item.name} added`); close();
  };
  return (
    <dialog ref={ref} className="modal" aria-label={item.name} onClose={close} onClick={(e) => e.target === ref.current && close()}>
      <div className="modal-in">
        <div className="modal-top">
          <button className="icon" onClick={close} aria-label="Back"><Ic.Back size={30} /></button>
          <button className="icon fav" onClick={() => toggleFav(item._id)} aria-pressed={fav} aria-label={t.favourites}><Ic.Star size={34} on={fav} /></button>
        </div>
        <div className="modal-body">
          <img src={img(item.image)} alt={item.name} />
          <h2><span>{item.name}</span><span className="red">{rs(item.price)}</span></h2>
          {item.description && <p className="muted">{item.description}</p>}
          {groups.map((g) => (
            <fieldset key={g.name}>
              <legend className="h-bar"><span>{g.name}</span><small>{g.required ? 'Required' : 'Optional'}</small></legend>
              {g.choices.map((c) => (
                <label className="choice" key={c.name}>
                  <input type="radio" name={g.name} checked={picked[g.name] === c.name} onChange={() => { setPicked({ ...picked, [g.name]: c.name }); setError(''); }}
                    onClick={() => !g.required && picked[g.name] === c.name && setPicked({ ...picked, [g.name]: undefined })} />
                  <span>{c.name}</span>{c.price > 0 && <b>+{rs(c.price)}</b>}
                </label>
              ))}
            </fieldset>
          ))}
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="modal-add">
          <Qty value={qty} onChange={setQty} />
          <button className="btn split" disabled={!item.available} onClick={submit}><span>{rs((item.price + extra) * qty)}</span><span>{item.available ? t.add : t.soldOut}</span></button>
        </div>
      </div>
    </dialog>
  );
}
