import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, isApp, newKey, store } from './api.js';
import fallback from './fallback.json';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);
export const lineKey = (product, options) => product + options.map((o) => `|${o.group}:${o.choice}`).join('');

/** Joins saved cart lines with the live menu, so prices are always current. */
function resolve(cart, products) {
  const byId = new Map(products.map((p) => [p._id, p]));
  return cart.flatMap((l) => {
    const p = byId.get(l.product);
    if (!p) return [];
    const options = l.options.map((o) => ({ ...o, price: p.options?.find((g) => g.name === o.group)?.choices.find((c) => c.name === o.choice)?.price || 0 }));
    const unitPrice = p.price + options.reduce((s, o) => s + o.price, 0);
    return [{ ...l, key: lineKey(l.product, l.options), name: p.name, image: p.image, available: p.available, options, unitPrice, total: unitPrice * l.qty }];
  });
}

/* ---------- sending orders ---------- */
const DAY = 864e5;
export const orderSource = isApp ? 'app' : 'website';
export const makeOrder = (data) => ({ ...data, clientKey: newKey() });

/** WhatsApp orders that did not reach the admin panel are kept and sent again later. */
export function keepPending(order) {
  store.set('crave_pending', [...store.get('crave_pending', []), { at: Date.now(), order }]);
  sendPending();
}
let sending = false;
export async function sendPending() {
  const list = store.get('crave_pending', []);
  if (sending || !list.length) return;
  sending = true;
  for (const p of list) {
    let done = Date.now() - p.at > DAY;
    if (!done) {
      try { await api('/orders', { method: 'POST', body: p.order }); done = true; } catch (e) { done = e.status >= 400 && e.status < 500 && e.status !== 429; }
    }
    if (done) store.set('crave_pending', store.get('crave_pending', []).filter((x) => x.order.clientKey !== p.order.clientKey));
  }
  sending = false;
}

export function AppProvider({ children }) {
  const [site, setSite] = useState(() => store.get('crave_site', fallback));
  const [cart, setCart] = useState(() => store.get('crave_cart', []));
  const [favs, setFavs] = useState(() => store.get('crave_favs', []));
  const [mode, setMode] = useState(() => store.get('crave_mode', 'delivery'));
  const [user, setUser] = useState(() => store.get('crave_user'));
  const [toast, setToast] = useState('');
  const timer = useRef();

  useEffect(() => store.set('crave_cart', cart), [cart]);
  useEffect(() => store.set('crave_favs', favs), [favs]);
  useEffect(() => store.set('crave_mode', mode), [mode]);
  useEffect(() => store.set('crave_user', user), [user]);

  const say = useCallback((msg) => { setToast(msg); clearTimeout(timer.current); timer.current = setTimeout(() => setToast(''), 2600); }, []);
  const refresh = useCallback(async () => {
    try { const s = await api('/site'); setSite(s); store.set('crave_site', s); } catch { /* keep showing the saved menu */ }
  }, []);
  const signIn = useCallback((d) => { store.set('crave_token', d.token); setUser(d.user); }, []);
  const signOut = useCallback(() => { store.set('crave_token', null); setUser(null); }, []);

  useEffect(() => {
    refresh().then(sendPending);
    if (store.get('crave_token')) api('/auth/me').then((d) => setUser(d.user)).catch((e) => e.status === 401 && signOut());
    const onShow = () => { if (document.visibilityState === 'visible') { refresh(); sendPending(); } };
    document.addEventListener('visibilitychange', onShow);
    return () => document.removeEventListener('visibilitychange', onShow);
  }, [refresh, signOut]);

  const { brand, ordering } = site.settings;
  useEffect(() => {
    const s = document.documentElement.style;
    s.setProperty('--red', brand.primary); s.setProperty('--ink', brand.dark); s.setProperty('--bg', brand.background);
  }, [brand]);

  const lines = useMemo(() => resolve(cart, site.products), [cart, site.products]);
  const subtotal = lines.reduce((s, l) => s + l.total, 0);
  const count = lines.reduce((s, l) => s + l.qty, 0);
  // if the chosen way is switched off in the admin panel, use the other one
  const way = ordering[mode] ? mode : ordering.delivery ? 'delivery' : ordering.pickup ? 'pickup' : mode;
  const free = Number(ordering.freeDeliveryAbove) || 0;
  const fee = way === 'pickup' || !count || (free && subtotal >= free) ? 0 : Number(ordering.deliveryFee) || 0;

  const add = (product, options = [], qty = 1) => {
    const key = lineKey(product, options);
    setCart((c) => {
      const same = c.find((l) => lineKey(l.product, l.options) === key);
      if (same) return c.map((l) => (l === same ? { ...l, qty: Math.min(99, l.qty + qty) } : l));
      return [...c, { product, options: options.map(({ group, choice }) => ({ group, choice })), qty }];
    });
  };
  const setQty = (key, qty) => setCart((c) => (qty < 1
    ? c.filter((l) => lineKey(l.product, l.options) !== key)
    : c.map((l) => (lineKey(l.product, l.options) === key ? { ...l, qty: Math.min(99, qty) } : l))));
  const toggleFav = (id) => setFavs((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));

  return (
    <Ctx.Provider value={{ ...site, t: site.settings.texts, lines, count, subtotal, fee, total: subtotal + fee, add, setQty, clearCart: () => setCart([]),
      favs, toggleFav, mode: way, setMode, user, setUser, signIn, signOut, say, toast }}>
      {children}
    </Ctx.Provider>
  );
}
