import { useEffect, useState } from 'react';
import { api, gps, reverse, geocode } from './api.js';

export function AddressForm({ onSaved }) {
  const [a, setA] = useState({ label: 'Home', line: '' }), [err, setErr] = useState('');
  const locate = async () => { try { const p = await gps(); setA({ ...a, ...p, line: await reverse(p) }); } catch { setErr('Location permission denied or unavailable'); } };
  const save = async () => {
    try { let p = a.lat ? a : { ...a, ...(await geocode(a.line)) }; if (!p.lat) return setErr('Could not find that address on the map');
      onSaved((await api('/me/addresses', { method: 'POST', body: p })).addresses); setA({ label: 'Home', line: '' }); setErr(''); } catch (e) { setErr(e.message); }
  };
  return <div className="stack"><div className="row"><input style={{ width: 110 }} value={a.label} onChange={e => setA({ ...a, label: e.target.value })} />
    <button className="btn ghost" onClick={locate}>📍 Use my location</button></div>
    <input placeholder="Full delivery address" value={a.line} onChange={e => setA({ ...a, line: e.target.value, lat: undefined, lng: undefined })} />
    <button className="btn" onClick={save}>Save address</button>{err && <small>⚠ {err}</small>}</div>;
}

export function Profile() {
  const [me, setMe] = useState();
  useEffect(() => { api('/me').then(setMe); }, []);
  if (!me) return null;
  const upd = k => e => setMe({ ...me, [k]: e.target.value });
  return <div className="split"><div className="stack"><h2>Your profile</h2>
    <input placeholder="Name" value={me.name || ''} onChange={upd('name')} /><input placeholder="Email" value={me.email || ''} onChange={upd('email')} />
    <p>📱 {me.phone}</p><button className="btn" onClick={async () => { const u = await api('/me', { method: 'PUT', body: me }); localStorage.setItem('qb_user', JSON.stringify(u)); }}>Save profile</button>
    <h3>Saved addresses</h3>{me.addresses.map(a => <div className="card pad row" key={a._id}><b>{a.label}</b><span style={{ flex: 1 }}>{a.line}</span>
      <button className="btn ghost" onClick={async () => setMe(await api('/me/addresses/' + a._id, { method: 'DELETE' }))}>Delete</button></div>)}</div>
    <div className="card pad side"><h3>Add address</h3><AddressForm onSaved={addresses => setMe({ ...me, addresses })} /></div></div>;
}
