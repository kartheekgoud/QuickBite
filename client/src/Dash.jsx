import { useEffect, useRef, useState } from 'react';
import { api, socket } from './api.js';

const Items = ({ o }) => <small>{o.items.map(i => `${i.qty}× ${i.name}`).join(', ')} · ₹{o.total}</small>;
function useLive(path) {
  const [d, setD] = useState();
  useEffect(() => { const load = () => api(path).then(setD).catch(() => {}); load(); const t = setInterval(load, 8000); const s = socket(); s.on('refresh', load); return () => { clearInterval(t); s.close(); }; }, []);
  return [d, () => api(path).then(setD)];
}

export function Owner() {
  const [os, reload] = useLive('/owner/orders'), [ps, setPs] = useState([]);
  useEffect(() => { api('/owner/partners').then(setPs); }, []);
  const act = (url, body, method = 'POST') => api(url, { method, body }).then(reload).catch(e => alert(e.message));
  return <div className="stack"><h2>Restaurant orders</h2>{(os || []).map(o => <div className="card pad stack" key={o._id}>
    <div className="row"><b style={{ flex: 1 }}>{o.customer?.name || o.customer?.phone}</b><span className="tag">{o.status.replace('_', ' ')}</span></div><Items o={o} />
    <div className="row">
      {o.status === 'placed' && <button className="btn" onClick={() => act(`/owner/orders/${o._id}`, { status: 'confirmed' }, 'PATCH')}>Confirm</button>}
      {o.status === 'confirmed' && <button className="btn" onClick={() => act(`/owner/orders/${o._id}`, { status: 'preparing' }, 'PATCH')}>Start preparing</button>}
      {['confirmed', 'preparing'].includes(o.status) && (o.partner ? <span>🛵 {o.partner.name || o.partner.phone}</span> :
        <select style={{ width: 200 }} defaultValue="" onChange={e => e.target.value && act(`/owner/orders/${o._id}/assign`, { partnerId: e.target.value })}>
          <option value="">Assign partner…</option>{ps.map(p => <option key={p._id} value={p._id}>{p.name || p.phone}</option>)}</select>)}</div></div>)}</div>;
}

export function Partner() {
  const [d, reload] = useLive('/partner/orders'), sock = useRef();
  const mine = d?.mine || [], key = mine.map(o => o._id).join();
  useEffect(() => { sock.current = socket(); return () => sock.current.close(); }, []);
  // Live GPS sharing while any delivery is active (browser needs HTTPS or localhost)
  useEffect(() => {
    if (!mine.length || !navigator.geolocation) return;
    const w = navigator.geolocation.watchPosition(p => mine.forEach(o => sock.current?.emit('loc', { orderId: o._id, lat: p.coords.latitude, lng: p.coords.longitude })), console.error, { enableHighAccuracy: true, maximumAge: 2000 });
    return () => navigator.geolocation.clearWatch(w);
  }, [key]);
  const act = (url, body, method = 'POST') => api(url, { method, body }).then(reload).catch(e => alert(e.message));
  const NEXT = { confirmed: 'picked_up', preparing: 'picked_up', picked_up: 'on_the_way', on_the_way: 'delivered' };
  return <div className="stack"><button className={'chip ' + (d?.onDuty ? 'on' : '')} style={{ width: 'fit-content' }} onClick={() => act('/partner/duty', { onDuty: !d?.onDuty }, 'PATCH')}>{d?.onDuty ? '🟢 On duty – receiving orders' : '⚪ Off duty – tap to go on duty'}</button>
    <h2>My deliveries {mine.length > 0 && <span className="tag">📡 sharing live location</span>}</h2>
    {mine.map(o => <div className="card pad stack" key={o._id}><b>{o.restaurant?.name} → {o.address.line}</b><Items o={o} />
      <div className="row"><span className="tag">{o.status.replace('_', ' ')}</span>
        <button className="btn" onClick={() => act(`/partner/orders/${o._id}`, { status: NEXT[o.status] }, 'PATCH')}>Mark {NEXT[o.status].replace('_', ' ')}</button></div></div>)}
    <h2>Available orders</h2>{(d?.available || []).map(o => <div className="card pad row" key={o._id}><span style={{ flex: 1 }}><b>{o.restaurant?.name}</b><br /><Items o={o} /></span>
      <button className="btn" onClick={() => act(`/partner/orders/${o._id}/accept`)}>Accept</button></div>)}</div>;
}

export function Account() {
  const [me, setMe] = useState();
  useEffect(() => { api('/me').then(setMe); }, []);
  if (!me) return null;
  return <div className="card pad stack" style={{ maxWidth: 420 }}><h2>Account</h2><p>📱 {me.phone} · {me.role}</p>
    <input placeholder="Your name" value={me.name || ''} onChange={e => setMe({ ...me, name: e.target.value })} />
    <button className="btn" onClick={async () => { const u = await api('/me', { method: 'PUT', body: { name: me.name, email: me.email } }); localStorage.setItem('qb_user', JSON.stringify(u)); alert('Saved'); }}>Save</button></div>;
}
