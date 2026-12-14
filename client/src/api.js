import { io } from 'socket.io-client';

// Automatically detect laptop or mobile
const HOST = window.location.hostname;
const API = `http://${HOST}:5000`;

export const tok = () => localStorage.getItem('qb_token');

export async function api(path, { method = 'GET', body } = {}) {
  const r = await fetch(API + '/api' + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + tok()
    },
    body: body && JSON.stringify(body)
  });

  if (r.status === 401 && tok()) {
    localStorage.clear();
    location.href = '/';
  }

  const j = await r.json().catch(() => ({}));

  if (!r.ok) throw new Error(j.error || r.statusText);

  return j;
}

export const socket = () =>
  io(API, { auth: { token: tok() } });

export const gps = () =>
  new Promise((ok, no) =>
    navigator.geolocation.getCurrentPosition(
      p => ok({
        lat: p.coords.latitude,
        lng: p.coords.longitude
      }),
      no,
      { enableHighAccuracy: true, timeout: 15000 }
    )
  );

const nom = 'https://nominatim.openstreetmap.org';

export const reverse = async ({ lat, lng }) =>
  (await (
    await fetch(
      `${nom}/reverse?format=json&lat=${lat}&lon=${lng}`
    )
  ).json()).display_name || '';

export const geocode = async q => {
  const [p] = await (
    await fetch(
      `${nom}/search?format=json&limit=1&q=${encodeURIComponent(q)}`
    )
  ).json();

  return p && { lat: +p.lat, lng: +p.lon };
};