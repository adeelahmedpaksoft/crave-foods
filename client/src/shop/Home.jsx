import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../state.jsx';
import { img, store } from '../api.js';
import { SmartLink } from './Layout.jsx';
import { Heading, ItemCard, Rail, RibbonCard } from './Cards.jsx';

function Slides() {
  const { settings: { slides } } = useApp(), ref = useRef();
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const el = ref.current;
    let paused = false;
    const stop = () => { paused = true; }, start = () => { paused = false; };
    const on = [['pointerenter', stop], ['pointerleave', start], ['focusin', stop], ['focusout', start]];
    on.forEach(([e, f]) => el.addEventListener(e, f));
    const id = setInterval(() => {
      if (paused || document.hidden) return;
      const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 8;
      el.scrollTo({ left: end ? 0 : el.scrollLeft + (el.firstChild?.offsetWidth || 250) + 20, behavior: 'smooth' });
    }, 3200);
    return () => { clearInterval(id); on.forEach(([e, f]) => el.removeEventListener(e, f)); };
  }, []);
  return (
    <div className="slides" ref={ref}>
      {slides.map((s, i) => (
        <SmartLink key={i} to={s.link || '/menu'} className={`slide ${s.photo ? 'photo' : ''}`} style={{ background: s.color, color: s.textColor }}>
          {(s.title || s.subtitle) && <span><strong>{s.title}</strong><em>{s.subtitle}</em></span>}
          {s.image && <img src={img(s.image)} alt={s.title ? '' : 'Offer'} />}
        </SmartLink>
      ))}
    </div>
  );
}

function Reorder({ section }) {
  const { t, add, products } = useApp(), nav = useNavigate();
  const last = store.get('crave_last', []).filter((l) => products.some((p) => p._id === l.product));
  const click = () => {
    last.forEach((l) => add(l.product, l.options, l.qty));
    nav(last.length ? '/checkout' : '/menu');
  };
  return (
    <section className="reorder">
      {section.image && <img src={img(section.image)} alt="" />}
      <div><h2>{section.title}</h2><p>{last.length ? section.text : section.newText}</p></div>
      <button className="btn big" onClick={click}>{last.length ? t.reorder : t.orderNow}</button>
    </section>
  );
}

const Banner = ({ section }) => (
  <section className="banner">
    <div><h2>{section.title}</h2><p>{section.text}</p>{section.button && <SmartLink className="btn" to={section.link}>{section.button}</SmartLink>}</div>
    {section.image && <img src={img(section.image)} alt="" loading="lazy" />}
  </section>
);

export default function Home() {
  const { settings, categories, products } = useApp();
  const best = products.filter((p) => p.bestSeller), deals = products.filter((p) => p.topDeal);
  const view = {
    slides: () => <Slides />,
    reorder: (s) => <Reorder section={s} />,
    banner: (s) => <Banner section={s} />,
    categories: (s) => (
      <section>
        <Heading link="/menu">{s.title}</Heading>
        <Rail label={s.title} className="cats">{categories.map((c) => <Link key={c._id} to={`/menu#${c._id}`} className="cat"><h3>{c.name}</h3><img src={img(c.image)} alt="" loading="lazy" /></Link>)}</Rail>
      </section>
    ),
    bestSellers: (s) => best.length > 0 && <section><Heading>{s.title}</Heading><div className="slides cards">{best.map((p) => <RibbonCard key={p._id} item={p} />)}</div></section>,
    topDeals: (s) => deals.length > 0 && <section><Heading>{s.title}</Heading><div className="grid four">{deals.map((p) => <ItemCard key={p._id} item={p} />)}</div></section>,
  };
  return (
    <div className="home">
      <h1 className="sr">{settings.brand.name}: {settings.brand.tagline}</h1>
      {settings.sections.map((s, i) => s.enabled && view[s.type] && <div key={i} className={`s-${s.type}`}>{view[s.type](s)}</div>)}
    </div>
  );
}
