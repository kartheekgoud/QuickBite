import { useEffect, useState } from 'react';
import { api, gps, geocode } from './api.js';

export function Shop() {
  const blank = { name: '', price: '', image: '', veg: true };
  const [r, setR] = useState(), [f, setF] = useState({ name: '', cuisine: '', image: '', etaMin: 30, deliveryFee: 30, veg: false, addr: '' }), [m, setM] = useState(blank), [msg, setMsg] = useState('');
  const load = () => api('/owner/restaurant').then(x => { setR(x); if (x) setF(p => ({ ...p, ...x })); });
  useEffect(() => { load(); }, []);
  const u = (set, k) => e => set(p => ({ ...p, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const locate = async () => { try { setF({ ...f, ...(await gps()) }); setMsg('📍 Location captured'); } catch { setMsg('Location unavailable'); } };
  const save = async () => {
    try { let p = f; if (!p.lat) { const g = await geocode(f.addr || ''); if (!g) return setMsg('Use GPS or enter an address'); p = { ...f, ...g }; }
      await api('/owner/restaurant', { method: 'PUT', body: { ...p, etaMin: +p.etaMin, deliveryFee: +p.deliveryFee } }); setMsg('Saved ✅'); load(); } catch (e) { setMsg(e.message); }
  };
  const add = async () => { try { await api('/owner/menu', { method: 'POST', body: { ...m, price: +m.price, category: f.cuisine } }); setM(blank); load(); } catch (e) { setMsg(e.message); } };
  return <div className="split"><div className="card pad stack"><h2>Restaurant details</h2>
    <input placeholder="Restaurant name" value={f.name} onChange={u(setF, 'name')} /><input placeholder="Cuisine (e.g. Pizza, Indian)" value={f.cuisine || ''} onChange={u(setF, 'cuisine')} />
    <input placeholder="Cover image URL" value={f.image || ''} onChange={u(setF, 'image')} />
    <div className="row"><input style={{ width: 130 }} type="number" placeholder="ETA min" value={f.etaMin} onChange={u(setF, 'etaMin')} /><input style={{ width: 130 }} type="number" placeholder="Delivery ₹" value={f.deliveryFee} onChange={u(setF, 'deliveryFee')} />
      <label><input type="checkbox" style={{ width: 'auto' }} checked={!!f.veg} onChange={u(setF, 'veg')} /> Pure veg</label></div>
    <div className="row"><button className="btn ghost" onClick={locate}>📍 Use current location</button><span>{f.lat ? `✔ ${f.lat.toFixed(4)}, ${f.lng.toFixed(4)}` : 'No location yet'}</span></div>
    {!f.lat && <input placeholder="…or type restaurant address" value={f.addr} onChange={u(setF, 'addr')} />}
    <button className="btn" onClick={save}>Save restaurant</button>{msg && <small>{msg}</small>}</div>
    <div className="card pad stack"><h2>Menu</h2>{!r && <small>Save your restaurant first.</small>}
      {r?.menu.map(i => <div className="row" key={i._id}><span style={{ flex: 1 }}>{i.veg ? '🟢' : '🔴'} {i.name} · ₹{i.price}</span>
        <button className="chip" onClick={() => api('/owner/menu/' + i._id, { method: 'DELETE' }).then(load)}>Delete</button></div>)}
      {r && <><hr /><input placeholder="Item name" value={m.name} onChange={u(setM, 'name')} /><input type="number" placeholder="Price ₹" value={m.price} onChange={u(setM, 'price')} />
        <input placeholder="Image URL" value={m.image} onChange={u(setM, 'image')} /><label><input type="checkbox" style={{ width: 'auto' }} checked={m.veg} onChange={u(setM, 'veg')} /> Veg</label>
        <button className="btn" onClick={add}>Add item</button></>}</div></div>;
}
