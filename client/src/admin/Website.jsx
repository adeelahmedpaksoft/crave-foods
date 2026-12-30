import { useEffect, useState } from 'react';
import { waNumber } from '../api.js';
import { adm, Err, Fields, ListEditor, useLoad } from './ui.jsx';

const LINK = 'Link: /menu, /branches, whatsapp, or https://…';
const KIND = { slides: 'Slider', reorder: 'Reorder strip', categories: 'Categories', banner: 'Banner', bestSellers: 'Best sellers', topDeals: 'Top picks' };
const FORMS = {
  brand: ['Logo and colours', [['name', 'Business name'], ['tagline', 'Tagline'], ['logo', 'Logo', 'image'], ['primary', 'Main colour', 'color'], ['dark', 'Text colour', 'color'], ['background', 'Background colour', 'color']]],
  contact: ['Contact', [['phone', 'Phone number'], ['whatsapp', 'WhatsApp number for orders'], ['email', 'Email', 'email'], ['hours', 'Opening hours', 'text', '12 pm to 12 am']]],
  ordering: ['Ordering', [['open', 'Open for orders', 'check'], ['delivery', 'Delivery on', 'check'], ['pickup', 'Pickup on', 'check'], ['websiteOrders', '"Place order" button on', 'check'], ['whatsappOrders', '"Order on WhatsApp" button on', 'check'],
    ['deliveryFee', 'Delivery fee (Rs)', 'number'], ['freeDeliveryAbove', 'Free delivery from (Rs, 0 = never)', 'number'], ['minOrder', 'Minimum order (Rs)', 'number'], ['deliveryNote', 'Note about delivery', 'long', 2], ['closedMessage', 'Message when closed', 'long', 2]]],
  links: ['Social links', [['facebook', 'Facebook link', 'url'], ['instagram', 'Instagram link', 'url'], ['youtube', 'YouTube link', 'url'], ['tiktok', 'TikTok link', 'url'], ['foodpanda', 'foodpanda link', 'url'], ['androidApp', 'Android app (APK) link', 'url']]],
  footer: ['Footer', [['copyright', 'Copyright text'], ['credit', 'Text on the right']]],
};
const LISTS = {
  slides: ['Slider', { title: (x) => x.title || 'Photo slide', blank: { title: '', subtitle: '', image: '', color: '#e8112d', textColor: '#ffffff', link: '/menu', photo: false }, addLabel: 'Add slide',
    defsFor: () => [['title', 'Big text'], ['subtitle', 'Small text'], ['image', 'Picture', 'image'], ['photo', 'Fill the whole slide with this picture', 'check'], ['color', 'Slide colour', 'color'], ['textColor', 'Text colour', 'color'], ['link', LINK]] }],
  sections: ['Home page', { title: (x) => `${KIND[x.type]}: ${x.title}${x.enabled ? '' : ' (off)'}`, blank: Object.keys(KIND).map((type) => ({ type, title: KIND[type], enabled: true })), addLabel: Object.values(KIND).map((k) => `Add ${k.toLowerCase()}`),
    defsFor: (x) => [['enabled', 'Show this section', 'check'], ['title', 'Title'], ...(x.type === 'banner' ? [['text', 'Text', 'long', 2], ['button', 'Button text'], ['link', LINK], ['image', 'Picture', 'image']] : []),
      ...(x.type === 'reorder' ? [['text', 'Text for a returning customer'], ['newText', 'Text for a new customer'], ['image', 'Picture', 'image']] : [])] }],
  branches: ['Branches', { title: (x) => x.name, blank: { name: '', address: '', phone: '', map: '' }, addLabel: 'Add branch', defsFor: () => [['name', 'Branch name'], ['phone', 'Phone'], ['address', 'Address', 'long', 2], ['map', 'Google Maps link (optional)', 'url']] }],
  pages: ['Pages', { title: (x) => x.title, blank: { slug: '', title: '', body: '' }, addLabel: 'Add page', defsFor: () => [['title', 'Title'], ['slug', 'Address, like about'], ['body', 'Text', 'long', 10]] }],
};
const TABS = [['sections', LISTS.sections[0]], ['slides', LISTS.slides[0]], ...['brand', 'contact', 'ordering'].map((k) => [k, FORMS[k][0]]), ['branches', LISTS.branches[0]], ['pages', LISTS.pages[0]], ['texts', 'Buttons and words'], ['links', FORMS.links[0]], ['footer', FORMS.footer[0]]];
const words = (k) => k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());

/** Returns a problem to show, or the cleaned value to save. */
function check(tab, v) {
  if (tab === 'contact') {
    const whatsapp = waNumber(v.whatsapp);
    if (whatsapp.length < 11) return { error: 'The WhatsApp number looks too short' };
    return { value: { ...v, whatsapp } };
  }
  if (tab === 'pages') {
    const value = v.map((p) => ({ ...p, slug: (p.slug || p.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') }));
    if (value.some((p) => !p.slug || !p.title)) return { error: 'Every page needs a title and an address in English letters' };
    if (new Set(value.map((p) => p.slug)).size !== value.length) return { error: 'Two pages have the same address' };
    return { value };
  }
  if (tab === 'branches' && (v.some((b) => !b.name) || new Set(v.map((b) => b.name)).size !== v.length)) return { error: 'Every branch needs its own name' };
  return { value: v };
}

export default function Website() {
  const { data, error, setData } = useLoad('/settings');
  const [tab, setTab] = useState('sections'), [v, setV] = useState(null), [msg, setMsg] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const saved = data?.settings[tab], dirty = v && JSON.stringify(v) !== JSON.stringify(saved);
  useEffect(() => { setV(saved ? structuredClone(saved) : null); }, [saved]);
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  const go = (k) => { if (dirty && !window.confirm('Leave without saving your changes?')) return; setV(null); setTab(k); setMsg(''); setErr(''); };
  const save = async (e) => {
    e.preventDefault(); setErr(''); setMsg('');
    const c = check(tab, v);
    if (c.error) { setErr(c.error); return; }
    setBusy(true);
    try { setData(await adm(`/settings/${tab}`, { method: 'PUT', body: { value: c.value } })); setMsg('Saved. The website is updated.'); } catch (x) { setErr(x.message); }
    setBusy(false);
  };
  return (
    <>
      <h1>Website</h1>
      <div className="set-tabs">{TABS.map(([k, n]) => <button key={k} className={`outline ${k === tab ? 'on' : ''}`} aria-pressed={k === tab} onClick={() => k !== tab && go(k)}>{n}</button>)}</div>
      <Err>{error}</Err>
      {v && saved && (
        <form key={tab} onSubmit={save}>
          {FORMS[tab] && <div className="panel"><Fields defs={FORMS[tab][1]} value={v} onChange={setV} /></div>}
          {tab === 'texts' && <div className="panel"><Fields defs={Object.keys(v).map((k) => [k, words(k)])} value={v} onChange={setV} /></div>}
          {LISTS[tab] && <ListEditor items={v} onChange={setV} {...LISTS[tab][1]} />}
          <div className="save"><button className="btn" disabled={busy || !dirty}>{busy ? 'Saving…' : 'Save changes'}</button>{msg && !dirty && <span className="ok" role="status">{msg}</span>}<Err>{err}</Err></div>
        </form>
      )}
    </>
  );
}
