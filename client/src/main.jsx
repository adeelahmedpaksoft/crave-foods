import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import '@fontsource-variable/figtree';
import '@fontsource/kanit/800-italic.css';
import '@fontsource/kanit/600-italic.css';
import './styles.css';
import { AppProvider } from './state.jsx';
import Layout from './shop/Layout.jsx';
import Home from './shop/Home.jsx';
import MenuPage from './shop/MenuPage.jsx';
import Checkout from './shop/Checkout.jsx';
import { Branches, Favourites, NotFound, Page, Track } from './shop/Pages.jsx';
import { Account, Login } from './shop/Account.jsx';

const Admin = lazy(() => import('./admin/Admin.jsx'));

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <Routes>
      <Route path="/admin/*" element={<Suspense fallback={<p className="pad">Loading…</p>}><Admin /></Suspense>} />
      <Route element={<AppProvider><Layout /></AppProvider>}>
        <Route path="/" element={<Home />} />
        <Route path="/menu" element={<MenuPage />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/track" element={<Track />} />
        <Route path="/branches" element={<Branches />} />
        <Route path="/favourites" element={<Favourites />} />
        <Route path="/login" element={<Login />} />
        <Route path="/account" element={<Account />} />
        <Route path="/page/:slug" element={<Page />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  </BrowserRouter>,
);
