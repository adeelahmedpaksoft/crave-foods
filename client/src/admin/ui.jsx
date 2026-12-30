import { useCallback, useEffect, useRef, useState } from 'react';
import { api, img } from '../api.js';

export const adm = (path, opts) => api(path.startsWith('/auth') ? path : `/admin${path}`, { ...opts, tokenKey: 'crave_admin' });

export function useLoad(path) {
  const [data, setData] = useState(null), [error, setError] = useState('');
  const load = useCallback(async () => {
    try { setData(await adm(path)); setError(''); } catch (e) { setError(e.message); if (e.status === 401 || e.status === 403) window.dispatchEvent(new Event('admin-out')); }
  }, [path]);
  useEffect(() => { load(); }, [load]);
  return { data, error, load, setData };
}
export const Err = ({ children }) => (children ? <p className="error" role="alert">{children}</p> : null);

const FOOD = ['burger', 'wings', 'fries', 'noodles', 'biryani', 'kachori', 'kabab', 'nuggets', 'samosa', 'roll', 'tea', 'pepsi', 'sprite', 'mirinda', 'dew', 'combo'].map((f) => `/food/${f}.webp`);

export function ImageField({ label, value, onChange }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [list, setList] = useState(null);
  const file = useRef(), box = useRef();
  const upload = async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    const form = new FormData(); form.append('image', f);
    setBusy(true); setError('');
    try { onChange((await adm('/images', { method: 'POST', form })).url); } catch (x) { setError(x.message); }
    setBusy(false);
  };
  const browse = async () => { box.current.showModal(); try { setList((await adm('/images')).images.map((i) => ({ id: i._id, url: `/api/images/${i._id}` }))); } catch (x) { setError(x.message); } };
  const pick = (url) => { onChange(url); box.current.close(); };
  const remove = async (id) => { try { await adm(`/images/${id}`, { method: 'DELETE' }); setList(list.filter((x) => x.id !== id)); setError(''); } catch (x) { setError(x.message); } };
  return (
    <div className="full">
      <b>{label}</b>
      <div className="pic">
        {value && <img src={img(value)} alt="" />}
        <div className="row">
          <button type="button" className="outline" disabled={busy} onClick={() => file.current.click()}>{busy ? 'Uploading…' : 'Upload photo'}</button>
          <button type="button" className="outline" onClick={browse}>Choose existing</button>
          {value && <button type="button" className="text" onClick={() => onChange('')}>Remove</button>}
        </div>
        <input ref={file} type="file" accept="image/*" hidden onChange={upload} aria-label={`Upload ${label}`} />
      </div>
      <Err>{error}</Err>
      <dialog ref={box} className="modal" aria-label="Images"><div className="modal-in">
        <div className="bar"><h2>Images</h2><button type="button" className="outline" onClick={() => box.current.close()}>Close</button></div>
        <Err>{error}</Err>
        <div className="gallery">
          {list?.map((i) => <div key={i.id}><button type="button" onClick={() => pick(i.url)} aria-label="Use this image"><img src={img(i.url)} alt="" loading="lazy" /></button><button type="button" className="text" onClick={() => remove(i.id)}>Delete</button></div>)}
          {FOOD.map((u) => <button type="button" key={u} onClick={() => pick(u)} aria-label={`Use ${u}`}><img src={u} alt="" loading="lazy" /></button>)}
        </div>
      </div></dialog>
    </div>
  );
}

/** One input drawn from a field description: [key, label, kind, extra]. */
export function Field({ def: [key, label, kind = 'text', extra], value, onChange }) {
  const set = (v) => onChange({ ...value, [key]: v }), v = value[key] ?? '';
  if (kind === 'image') return <ImageField label={label} value={v} onChange={set} />;
  if (kind === 'check') return <label className="check"><input type="checkbox" checked={!!v} onChange={(e) => set(e.target.checked)} />{label}</label>;
  if (kind === 'long') return <label className="field full">{label}<textarea rows={extra || 3} value={v} onChange={(e) => set(e.target.value)} /></label>;
  if (kind === 'color') return <label className="field">{label}<span className="color"><input type="color" value={/^#[0-9a-f]{6}$/i.test(v) ? v : '#000000'} onChange={(e) => set(e.target.value)} />{v}</span></label>;
  if (kind === 'select') return <label className="field">{label}<select value={v} onChange={(e) => set(e.target.value)}>{extra.map(([a, b]) => <option key={a} value={a}>{b}</option>)}</select></label>;
  if (kind === 'number') return <label className="field">{label}<input type="number" min="0" step="1" value={v} onChange={(e) => set(e.target.value === '' ? '' : Number(e.target.value))} /></label>;
  return <label className="field">{label}<input type={kind} value={v} placeholder={extra} onChange={(e) => set(e.target.value)} /></label>;
}
export const Fields = ({ defs, value, onChange }) => <div className="fields">{defs.map((d) => <Field key={d[0]} def={d} value={value} onChange={onChange} />)}</div>;

export function ListEditor({ items, onChange, defsFor, title, blank, addLabel }) {
  const set = (i, v) => onChange(items.map((x, n) => (n === i ? v : x)));
  const move = (i, d) => { const a = [...items], [x] = a.splice(i, 1); a.splice(i + d, 0, x); onChange(a); };
  return (
    <>
      {items.map((x, i) => (
        <details className="item" key={i}>
          <summary>{title(x) || 'Untitled'}</summary>
          <div className="item-in">
            <Fields defs={defsFor(x)} value={x} onChange={(v) => set(i, v)} />
            <div className="row">
              <button type="button" className="outline" disabled={!i} onClick={() => move(i, -1)}>Move up</button>
              <button type="button" className="outline" disabled={i === items.length - 1} onClick={() => move(i, 1)}>Move down</button>
              <button type="button" className="outline danger" onClick={() => window.confirm(`Remove "${title(x)}"?`) && onChange(items.filter((_, n) => n !== i))}>Remove</button>
            </div>
          </div>
        </details>
      ))}
      {[].concat(blank).map((b, i) => <button type="button" key={i} className="outline" style={{ marginRight: 10 }} onClick={() => onChange([...items, { ...b }])}>{[].concat(addLabel)[i]}</button>)}
    </>
  );
}
