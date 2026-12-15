import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import L from 'leaflet';
import { api, socket } from './api.js';

const STEPS = ['placed', 'confirmed', 'preparing', 'picked_up', 'on_the_way', 'delivered'];
export function Orders() {
  const [os, setOs] = useState([]);
  useEffect(() => { api('/orders/mine').then(setOs); }, []);
  return <div className="stack"><h2>Your orders</h2>{os.map(o => <Link className="card pad row" to={'/track/' + o._id} key={o._id}>
    <b style={{ flex: 1 }}>{o.restaurant?.name}</b><span>₹{o.total}</span><span className="tag">{o.status.replace('_', ' ')}</span></Link>)}</div>;
}

export function Track() {
  const { id } = useParams(), [o, setO] = useState(), [eta, setEta] = useState();
  const map = useRef(), pins = useRef({}), route = useRef(), last = useRef(0);
  const mk = (k, p, e) => pins.current[k] ? pins.current[k].setLatLng(p) : (pins.current[k] = L.marker(p, { icon: L.divIcon({ html: `<div class="pin">${e}</div>`, className: '', iconSize: [36, 36], iconAnchor: [18, 30] }) }).addTo(map.current));
  useEffect(() => {
    api('/orders/' + id).then(setO);
    const s = socket(); s.on('connect', () => s.emit('join', id));
    s.on('status', x => setO(p => p && { ...p, status: x.status })); s.on('loc', l => setO(p => p && { ...p, partnerLocation: l }));
    return () => s.close();
  }, [id]);
  useEffect(() => {
    if (!o || map.current) return;
    const d = [o.address.lat, o.address.lng];
    map.current = L.map('map').setView(d, 14);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap contributors' }).addTo(map.current);
    mk('home', d, '🏠'); if (o.restaurant.lat) mk('rest', [o.restaurant.lat, o.restaurant.lng], '🍽️');
    return () => { map.current?.remove(); map.current = null; pins.current = {}; route.current = null; };
  }, [!!o]);
  const pl = o?.partnerLocation;
  useEffect(() => {
    if (!map.current || !o || o.status === 'delivered') return;
    const from = pl?.lat ? [pl.lat, pl.lng] : o.restaurant.lat ? [o.restaurant.lat, o.restaurant.lng] : null; if (!from) return;
    if (pl?.lat) mk('rider', from, '🛵');
    if (Date.now() - last.current < 10000) return; last.current = Date.now();
    // Route + ETA from the public OSRM demo server (use your own OSRM/ORS instance in production)
    fetch(`https://router.project-osrm.org/route/v1/driving/${from[1]},${from[0]};${o.address.lng},${o.address.lat}?overview=full&geometries=geojson`).then(r => r.json()).then(j => {
      const rt = j.routes?.[0]; if (!rt || !map.current) return; setEta(Math.ceil(rt.duration / 60));
      const first = !route.current; route.current?.remove();
      route.current = L.geoJSON(rt.geometry, { style: { color: '#ff5a36', weight: 5 } }).addTo(map.current);
      if (first) map.current.fitBounds(route.current.getBounds(), { padding: [40, 40] });
    }).catch(() => {});
  }, [o?.partnerLocation, o?.status, !!o]);
  if (!o) return null;
  const idx = STEPS.indexOf(o.status);
  return <div className="stack"><h2>{o.restaurant.name} · ₹{o.total}</h2>
    <div className="steps">{STEPS.map((s, i) => <i key={s} className={i <= idx ? 'on' : ''} title={s} />)}</div>
    <div className="row"><span className="tag">{o.status.replace('_', ' ')}</span>
      {eta && o.status !== 'delivered' && <b>⏱ Arriving in ~{eta} min</b>}{o.partner && <span>🛵 {o.partner.name || 'Your rider'} · {o.partner.phone}</span>}
      {!o.partner && o.status !== 'delivered' && <span>Waiting for a delivery partner…</span>}</div>
    {['placed', 'confirmed'].includes(o.status) && !o.partner && <button className="btn ghost" onClick={() => confirm('Cancel and refund this order?') && api(`/orders/${id}/cancel`, { method: 'POST' }).then(() => setO(p => ({ ...p, status: 'cancelled' }))).catch(e => alert(e.message))}>Cancel order & refund</button>}
    {o.status === 'delivered' && !o.rating && <div className="row">Rate your meal: {[1, 2, 3, 4, 5].map(n => <button key={n} className="chip" onClick={() => api(`/orders/${id}/rate`, { method: 'POST', body: { stars: n } }).then(() => setO(p => ({ ...p, rating: n }))).catch(e => alert(e.message))}>{'⭐'.repeat(n)}</button>)}</div>}
    <div id="map" /></div>;
}
