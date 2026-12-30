import { useState } from 'react';
import { img, rs } from '../api.js';
import { adm, Err, Fields, useLoad } from './ui.jsx';

function Editor({ path, item, defs, title, done, children }) {
  const [v, setV] = useState(item), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const run = async (fn) => { setBusy(true); setError(''); try { await fn(); done(true); } catch (e) { setError(e.message); setBusy(false); } };
  const save = (e) => {
    e.preventDefault();
    const body = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x === '' && ['price', 'oldPrice', 'sort'].includes(k) ? 0 : x]));
    run(() => adm(v._id ? `${path}/${v._id}` : path, { method: v._id ? 'PUT' : 'POST', body }));
  };
  return (
    <form className="panel" onSubmit={save}>
      <h2>{v._id ? `Edit ${title}` : `New ${title}`}</h2>
      <Fields defs={defs} value={v} onChange={setV} />
      {children?.(v, setV)}
      <Err>{error}</Err>
      <div className="save" style={{ background: '#fff' }}>
        <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button><button type="button" className="outline" onClick={() => done(false)}>Cancel</button>
        {v._id && <button type="button" className="outline danger" onClick={() => window.confirm(`Delete "${v.name}"?`) && run(() => adm(`${path}/${v._id}`, { method: 'DELETE' }))}>Delete</button>}
      </div>
    </form>
  );
}

function Options({ value, onChange }) {
  const set = (i, g) => onChange(value.map((x, n) => (n === i ? g : x)));
  return (
    <section>
      <h3>Choices (size, flavour, extras)</h3>
      <p className="muted">The price you write here is added to the item price.</p>
      {value.map((g, i) => (
        <div className="opt" key={i}>
          <div className="row"><input required aria-label="Group name" placeholder="Group, like Size" value={g.name} onChange={(e) => set(i, { ...g, name: e.target.value })} />
            <label className="check" style={{ margin: 0 }}><input type="checkbox" checked={g.required} onChange={(e) => set(i, { ...g, required: e.target.checked })} />Required</label>
            <button type="button" className="text" onClick={() => onChange(value.filter((_, n) => n !== i))}>Remove</button></div>
          {g.choices.map((c, k) => (
            <div className="row" key={k}><input required aria-label="Choice" placeholder="Choice, like Large" value={c.name} onChange={(e) => set(i, { ...g, choices: g.choices.map((x, n) => (n === k ? { ...x, name: e.target.value } : x)) })} />
              <input type="number" min="0" aria-label="Extra price" value={c.price} onChange={(e) => set(i, { ...g, choices: g.choices.map((x, n) => (n === k ? { ...x, price: Number(e.target.value) } : x)) })} />
              <button type="button" className="text" onClick={() => set(i, { ...g, choices: g.choices.filter((_, n) => n !== k) })}>Remove</button></div>
          ))}
          <button type="button" className="outline" onClick={() => set(i, { ...g, choices: [...g.choices, { name: '', price: 0 }] })}>Add choice</button>
        </div>
      ))}
      <button type="button" className="outline" onClick={() => onChange([...value, { name: '', required: true, choices: [{ name: '', price: 0 }] }])}>Add choice group</button>
    </section>
  );
}

export function Products() {
  const p = useLoad('/products'), c = useLoad('/categories');
  const [edit, setEdit] = useState(null), [cat, setCat] = useState(''), [q, setQ] = useState(''), [err, setErr] = useState('');
  const cats = c.data?.items || [], name = (id) => cats.find((x) => x._id === id)?.name || '';
  const toggle = async (item, key) => { try { await adm(`/products/${item._id}`, { method: 'PUT', body: { [key]: !item[key] } }); p.load(); } catch (e) { setErr(e.message); } };
  if (edit) {
    const defs = [['name', 'Name'], ['category', 'Category', 'select', cats.map((x) => [x._id, x.name])], ['price', 'Price (Rs)', 'number'], ['oldPrice', 'Old price, shown crossed out (0 = none)', 'number'],
      ['description', 'Description', 'long', 2], ['image', 'Photo', 'image'], ['sort', 'Position in category', 'number'], ['available', 'In stock', 'check'], ['active', 'Show on website', 'check'], ['bestSeller', 'Show in best sellers', 'check'], ['topDeal', 'Show in top picks', 'check']];
    return <Editor path="/products" title="item" item={edit} defs={defs} done={(r) => { setEdit(null); if (r) p.load(); }}>{(v, setV) => <Options value={v.options || []} onChange={(options) => setV({ ...v, options })} />}</Editor>;
  }
  const order = new Map(cats.map((x, i) => [x._id, i]));
  const items = (p.data?.items || []).filter((x) => (!cat || x.category === cat) && x.name.toLowerCase().includes(q.toLowerCase())).sort((a, b) => order.get(a.category) - order.get(b.category) || a.sort - b.sort);
  return (
    <>
      <h1>Menu items</h1>
      <div className="bar">
        <button className="btn" disabled={!cats.length} onClick={() => setEdit({ name: '', category: cat || cats[0]._id, price: '', oldPrice: 0, description: '', image: '', sort: 50, options: [], available: true, active: true, bestSeller: false, topDeal: false })}>Add item</button>
        <select aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option>{cats.map((x) => <option key={x._id} value={x._id}>{x.name}</option>)}</select>
        <input type="search" aria-label="Search items" placeholder="Search items" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <Err>{err || p.error}</Err>
      <div className="scroll"><table><thead><tr><th>Photo</th><th>Item</th><th>Category</th><th>Price</th><th>In stock</th><th>Best seller</th><th /></tr></thead>
        <tbody>{items.map((x) => (
          <tr key={x._id}><td><img src={img(x.image)} alt="" loading="lazy" /></td><td><b>{x.name}</b>{!x.active && <small className="muted"> (hidden)</small>}</td><td>{name(x.category)}</td><td>{rs(x.price)}</td>
            <td><input type="checkbox" aria-label={`${x.name} in stock`} checked={x.available} onChange={() => toggle(x, 'available')} /></td><td><input type="checkbox" aria-label={`${x.name} best seller`} checked={x.bestSeller} onChange={() => toggle(x, 'bestSeller')} /></td>
            <td><button className="outline" onClick={() => setEdit(x)} aria-label={`Edit ${x.name}`}>Edit</button></td></tr>))}</tbody></table></div>
    </>
  );
}

export function Categories() {
  const c = useLoad('/categories'), [edit, setEdit] = useState(null);
  if (edit) return <Editor path="/categories" title="category" item={edit} defs={[['name', 'Name'], ['sort', 'Position', 'number'], ['image', 'Photo', 'image'], ['active', 'Show on website', 'check']]} done={(r) => { setEdit(null); if (r) c.load(); }} />;
  return (
    <>
      <h1>Categories</h1>
      <div className="bar"><button className="btn" onClick={() => setEdit({ name: '', image: '', sort: (c.data?.items.length || 0) + 1, active: true })}>Add category</button></div>
      <Err>{c.error}</Err>
      <div className="scroll"><table><thead><tr><th>Photo</th><th>Name</th><th>Position</th><th>On website</th><th /></tr></thead>
        <tbody>{c.data?.items.map((x) => <tr key={x._id}><td><img src={img(x.image)} alt="" /></td><td><b>{x.name}</b></td><td>{x.sort}</td><td>{x.active ? 'Yes' : 'Hidden'}</td><td><button className="outline" onClick={() => setEdit(x)} aria-label={`Edit ${x.name}`}>Edit</button></td></tr>)}</tbody></table></div>
    </>
  );
}
