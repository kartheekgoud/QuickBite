import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { api } from './api.js';
import { AddressForm } from './Profile.jsx';

const CUIS = [
  { name: 'All', icon: '🍽️' },
  { name: 'Pizza', icon: '🍕' },
  { name: 'Burgers', icon: '🍔' },
  { name: 'Indian', icon: '🍛' },
  { name: 'Healthy', icon: '🥗' },
  { name: 'Sushi', icon: '🍣' },
  { name: 'Desserts', icon: '🍰' },
  { name: 'Drinks', icon: '🥤' }
];

export function Home() {
  const [list, setList] = useState([]);
  const [q, setQ] = useState('');
  const [c, setC] = useState('All');
  const [veg, setVeg] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true);
      setError('');

      api(`/restaurants?q=${encodeURIComponent(q)}&cuisine=${c}&veg=${veg}`)
        .then(data => setList(Array.isArray(data) ? data : []))
        .catch(e => {
          setError(e.message || 'Could not load restaurants.');
          setList([]);
        })
        .finally(() => setLoading(false));
    }, 250);

    return () => clearTimeout(t);
  }, [q, c, veg]);

  return (
    <div className="qb-home">

      <section className="qb-welcome">
        <div className="qb-welcome-content">
          <span className="qb-eyebrow">GOOD FOOD. GOOD MOOD.</span>
          <h1>Discover food<br />that makes you <span>happy.</span></h1>
          <p>Fresh flavours, favourite restaurants and delicious moments delivered to your door.</p>

          <div className="qb-search">
            <span>⌕</span>
            <input
              placeholder="Search restaurants or cuisines..."
              value={q}
              onChange={e => setQ(e.target.value)}
            />
            <button onClick={() => document.querySelector('.qb-search input')?.focus()}>
              Search
            </button>
          </div>

          <div className="qb-promise">
            <span>✓ Fresh food</span>
            <span>✓ Fast delivery</span>
            <span>✓ Great taste</span>
          </div>
        </div>

        <div className="qb-welcome-image">
          <img
            src="https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=1000&q=85"
            alt="Delicious gourmet burger"
          />
          <div className="qb-floating-card">
            <span>⭐ 4.9</span>
            <div>Made with love</div>
          </div>
        </div>
      </section>

      <section className="qb-section">
        <div className="qb-section-heading">
          <div>
            <span className="qb-eyebrow">EXPLORE MENU</span>
            <h2>What are you craving?</h2>
          </div>
        </div>

        <div className="qb-categories">
          {CUIS.map(item => (
            <button
              key={item.name}
              className={`qb-category ${c === item.name ? 'active' : ''}`}
              onClick={() => setC(item.name)}
            >
              <span>{item.icon}</span>
              <b>{item.name}</b>
            </button>
          ))}
        </div>
      </section>

      <section className="qb-section qb-restaurants">
        <div className="qb-section-heading">
          <div>
            <span className="qb-eyebrow">HANDPICKED FOR YOU</span>
            <h2>Popular restaurants</h2>
            <p>Explore delicious food from restaurants around you.</p>
          </div>

          <button
            className={`qb-veg ${veg ? 'active' : ''}`}
            onClick={() => setVeg(!veg)}
          >
            🟢 Pure veg {veg ? '✓' : ''}
          </button>
        </div>

        {loading ? (
          <div className="qb-empty">
            <span>🍽️</span>
            <h3>Finding delicious food...</h3>
            <p>Please wait a moment.</p>
          </div>
        ) : error ? (
          <div className="qb-empty">
            <span>⚠️</span>
            <h3>Unable to load restaurants</h3>
            <p>{error}</p>
          </div>
        ) : list.length === 0 ? (
          <div className="qb-empty">
            <span>🍔</span>
            <h3>No restaurants found yet</h3>
            <p>Restaurants will appear here when they are added to QuickBite.</p>
          </div>
        ) : (
          <div className="qb-restaurant-grid">
            {list.map(r => (
              <Link to={'/r/' + r._id} className="qb-restaurant-card" key={r._id}>
                <div className="qb-restaurant-image">
                  <img
                    src={r.image || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80'}
                    alt={r.name}
                    loading="lazy"
                  />
                  <span className="qb-rating">⭐ {r.rating || 'New'}</span>
                </div>
                <div className="qb-restaurant-info">
                  <h3>{r.name}</h3>
                  <p>{r.cuisine || 'Delicious food'}</p>
                  <div className="qb-restaurant-meta">
                    <span>⭐ {r.rating || 'New'}</span>
                    <span>•</span>
                    <span>🕒 {r.etaMin || '--'} min</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="qb-bottom-banner">
        <div>
          <span className="qb-eyebrow">THE QUICKBITE EXPERIENCE</span>
          <h2>Good food brings<br />people together.</h2>
          <p>Your next favourite meal is just a few clicks away.</p>
        </div>
        <span className="qb-banner-icon">🍕</span>
      </section>

    </div>
  );
}

const loadRz = () => new Promise((ok, no) => {
  if (window.Razorpay) return ok();
  const s = document.createElement('script');
  s.src = 'https://checkout.razorpay.com/v1/checkout.js';
  s.onload = ok;
  s.onerror = no;
  document.body.appendChild(s);
});

export function RestaurantPage({ cart, setCart }) {
  const { id } = useParams(), nav = useNavigate();
  const [r, setR] = useState();
  const [me, setMe] = useState();
  const [sel, setSel] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    api('/restaurants/' + id).then(setR);
    api('/me').then(m => {
      setMe(m);
      setSel(m.addresses[0]?._id || '');
    });
  }, [id]);

  if (!r || !me) return null;

  const items = cart.rid === id ? cart.items : {};

  const set = (m, d) => {
    const it = { ...items };
    const q = (it[m._id]?.qty || 0) + d;
    q <= 0 ? delete it[m._id] : (it[m._id] = { ...m, qty: q });
    setCart({ rid: id, items: it });
  };

  const sub = Object.values(items).reduce((s, i) => s + i.price * i.qty, 0);
  const total = sub + (sub ? r.deliveryFee : 0);

  const pay = async () => {
    setBusy(true);
    setErr('');

    try {
      const a = me.addresses.find(x => x._id === sel);
      const d = await api('/orders', {
        method: 'POST',
        body: {
          restaurantId: id,
          address: { line: a.line, lat: a.lat, lng: a.lng },
          items: Object.values(items).map(i => ({ id: i._id, qty: i.qty }))
        }
      });

      await loadRz();

      new window.Razorpay({
        key: d.key,
        order_id: d.rz.id,
        amount: d.rz.amount,
        currency: 'INR',
        name: 'QuickBite',
        prefill: { contact: me.phone, name: me.name },
        theme: { color: '#f26a3d' },
        handler: async resp => {
          await api('/orders/verify', {
            method: 'POST',
            body: { orderId: d.orderId, ...resp }
          });
          setCart({ rid: null, items: {} });
          nav('/track/' + d.orderId);
        },
        modal: { ondismiss: () => setBusy(false) }
      }).open();

    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  };

  return (
    <div className="qb-detail">
      <div>
        <Link to="/" className="qb-back">← Back to restaurants</Link>
        <h2>{r.name}</h2>
        <p className="qb-detail-sub">{r.cuisine} · ⭐ {r.rating} · {r.etaMin} min</p>

        <div className="qb-menu-grid">
          {r.menu.map(m => (
            <div className="qb-menu-card" key={m._id}>
              <img src={m.image} alt={m.name} loading="lazy" />
              <div className="qb-menu-info">
                <b>{m.veg ? '🟢' : '🔴'} {m.name}</b>
                <div className="qb-menu-bottom">
                  <span>₹{m.price}</span>
                  {items[m._id] ? (
                    <span className="qb-quantity">
                      <button onClick={() => set(m, -1)}>−</button>
                      {items[m._id].qty}
                      <button onClick={() => set(m, 1)}>+</button>
                    </span>
                  ) : (
                    <button className="qb-add" onClick={() => set(m, 1)}>ADD +</button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="qb-cart">
        <h3>Your cart 🛒</h3>
        {!sub && <p>Add something delicious!</p>}

        {Object.values(items).map(i => (
          <div className="qb-cart-row" key={i._id}>
            <span>{i.qty}× {i.name}</span>
            <span>₹{i.qty * i.price}</span>
          </div>
        ))}

        {sub > 0 && (
          <>
            <hr />
            <div className="qb-cart-row">
              <span>Delivery</span>
              <span>₹{r.deliveryFee}</span>
            </div>
            <h3>Total ₹{total}</h3>

            {me.addresses.length ? (
              <select value={sel} onChange={e => setSel(e.target.value)}>
                {me.addresses.map(a => (
                  <option key={a._id} value={a._id}>
                    {a.label}: {a.line.slice(0, 40)}
                  </option>
                ))}
              </select>
            ) : (
              <>
                <small>Add a delivery address to continue</small>
                <AddressForm onSaved={ad => {
                  setMe({ ...me, addresses: ad });
                  setSel(ad[0]._id);
                }} />
              </>
            )}

            <button className="qb-pay" disabled={busy || !sel} onClick={pay}>
              {busy ? 'Please wait...' : `Pay ₹${total} with Razorpay`}
            </button>
            {err && <small className="qb-error">{err}</small>}
          </>
        )}
      </div>
    </div>
  );
}