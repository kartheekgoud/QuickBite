import { useState } from 'react';
import { Routes, Route, Link, Navigate } from 'react-router-dom';
import Login from './Login.jsx';
import { Home, RestaurantPage } from './Customer.jsx';
import { Profile } from './Profile.jsx';
import { Orders, Track } from './Track.jsx';
import { Owner, Partner, Account } from './Dash.jsx';
import { Shop } from './Shop.jsx';

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('qb_user') || 'null'));
  const [cart, setCartS] = useState(() => JSON.parse(localStorage.getItem('qb_cart') || '{"rid":null,"items":{}}'));
  const setCart = c => { localStorage.setItem('qb_cart', JSON.stringify(c)); setCartS(c); };
  if (!user) return <Login onLogin={setUser} />;
  const home = { owner: '/owner', partner: '/partner' }[user.role] || '/';
  const n = Object.values(cart.items).reduce((s, i) => s + i.qty, 0);
  return <>
    <nav><Link to={home} className="logo">🍔 QuickBite</Link>
      {user.role === 'customer' && <><Link to="/orders">Orders</Link><Link to="/profile">Profile</Link>{n > 0 && <Link to={'/r/' + cart.rid} className="tag">🛒 {n}</Link>}</>}
      {user.role === 'owner' && <><Link to="/owner">Orders</Link><Link to="/owner/shop">My restaurant</Link></>}
      {user.role !== 'customer' && <Link to="/account">Account</Link>}
      <a href="#" onClick={() => { localStorage.clear(); setUser(null); }}>Logout</a></nav>
    <main><Routes>
      {user.role === 'customer' && <>
        <Route path="/" element={<Home />} /><Route path="/r/:id" element={<RestaurantPage cart={cart} setCart={setCart} />} />
        <Route path="/profile" element={<Profile />} /><Route path="/orders" element={<Orders />} /><Route path="/track/:id" element={<Track />} /></>}
      {user.role === 'owner' && <><Route path="/owner" element={<Owner />} /><Route path="/owner/shop" element={<Shop />} /></>}
      {user.role !== 'customer' && <Route path="/account" element={<Account />} />}
      {user.role === 'partner' && <Route path="/partner" element={<Partner />} />}
      <Route path="*" element={<Navigate to={home} replace />} />
    </Routes></main></>;
}
