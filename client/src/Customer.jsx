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
  const [selectedId, setSelectedId] = useState('');

  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true);
      setError('');

      api(`/restaurants?q=${encodeURIComponent(q)}&cuisine=${encodeURIComponent(c)}&veg=${veg}`)
        .then(data => setList(Array.isArray(data) ? data : []))
        .catch(e => {
          setError(e.message || 'Could not load restaurants.');
          setList([]);
        })
        .finally(() => setLoading(false));
    }, 250);

    return () => clearTimeout(t);
  }, [q, c, veg]);

  useEffect(() => {
    if (!selectedId || loading) return;

    const restaurant = list.find(r => r._id === selectedId);

    if (restaurant) {
      const t = setTimeout(() => {
        document
          .getElementById('restaurant-' + selectedId)
          ?.scrollIntoView({
            behavior: 'smooth',
            block: 'center'
          });

        setSelectedId('');
      }, 200);

      return () => clearTimeout(t);
    }
  }, [selectedId, loading, list]);

  const clearSearch = () => {
    setQ('');
    setSelectedId('');
  };

  return (
    <div className="qb-home">

      <section className="qb-welcome">
        <div className="qb-welcome-content">
          <span className="qb-eyebrow">✦ GOOD FOOD. GOOD MOOD. ✦</span>

          <h1>
            Discover food<br />
            that makes you <span>happy.</span>
          </h1>

          <p>
            Fresh flavours, favourite restaurants and delicious
            moments delivered straight to your door.
          </p>

          <form className="qb-search" onSubmit={e => e.preventDefault()}>
            <span>⌕</span>

            <input
              type="search"
              placeholder="Search restaurants or cuisines..."
              value={q}
              onChange={e => {
                setQ(e.target.value);
                setSelectedId('');
              }}
              aria-label="Search restaurants or cuisines"
            />

            {q && (
              <button
                type="button"
                className="qb-clear"
                onClick={clearSearch}
                aria-label="Clear search"
              >
                ×
              </button>
            )}

            <button type="submit">Search</button>
          </form>

          {q.trim() && !loading && list.length > 0 && (
            <div className="qb-search-suggestions">
              {list.slice(0, 5).map(r => (
                <button
                  type="button"
                  key={r._id}
                  className="qb-suggestion"
                  onClick={() => {
                    setQ(r.name);
                    setSelectedId(r._id);
                  }}
                >
                  <img
                    src={r.image || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=200&q=80'}
                    alt=""
                  />

                  <span>
                    <b>{r.name}</b>
                    <small>{r.cuisine || 'Restaurant'}</small>
                  </span>

                  <span>→</span>
                </button>
              ))}
            </div>
          )}

          <div className="qb-promise">
            <span>✓ Fresh food</span>
            <span>✓ Fast delivery</span>
            <span>✓ Great taste</span>
          </div>
        </div>

<div className="qb-welcome-image">
  <img
    src="https://images.unsplash.com/photo-1550547660-d9450f859349?w=1000&auto=format&fit=crop&q=85"
    alt="Fresh gourmet burger with cheese"
    onError={(e) => {
      e.currentTarget.src =
        'https://placehold.co/900x650/f5e6d3/663c20?text=QuickBite+Delicious+Food';
    }}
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
            <p>Choose your favourite category.</p>
          </div>
        </div>

        <div className="qb-categories">
          {CUIS.map(item => (
            <button
              key={item.name}
              className={`qb-category ${c === item.name ? 'active' : ''}`}
              onClick={() => {
                setC(item.name);
                setSelectedId('');
              }}
              aria-pressed={c === item.name}
            >
              <span>{item.icon}</span>
              <b>{item.name}</b>
            </button>
          ))}
        </div>
      </section>

      <section
        className="qb-section qb-restaurants"
        id="restaurant-results"
      >
        <div className="qb-section-heading">
          <div>
            <span className="qb-eyebrow">HANDPICKED FOR YOU</span>
            <h2>{q ? 'Search results' : 'Popular restaurants'}</h2>
            <p>Explore delicious food from our restaurants.</p>
          </div>

          <button
            className={`qb-veg ${veg ? 'active' : ''}`}
            onClick={() => setVeg(!veg)}
            aria-pressed={veg}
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
            <h3>No restaurants found</h3>
            <p>Try another search or select a different category.</p>

            <button
              className="qb-add"
              onClick={() => {
                setQ('');
                setC('All');
                setVeg(false);
                setSelectedId('');
              }}
            >
              Show all restaurants
            </button>
          </div>
        ) : (
          <div className="qb-restaurant-grid">
            {list.map(r => (
              <Link
                id={'restaurant-' + r._id}
                to={'/r/' + r._id}
                className="qb-restaurant-card"
                key={r._id}
                style={{ scrollMarginTop: '100px' }}
              >
                <div className="qb-restaurant-image">
                  <img
                    src={r.image || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80'}
                    alt={r.name}
                    loading="lazy"
                  />

                  <span className="qb-rating">
                    ⭐ {r.rating || 'New'}
                  </span>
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

const loadRz = () => new Promise((resolve, reject) => {
  if (window.Razorpay) return resolve();

  const script = document.createElement('script');
  script.src = 'https://checkout.razorpay.com/v1/checkout.js';
  script.onload = resolve;
  script.onerror = () => reject(new Error('Unable to load payment service.'));
  document.body.appendChild(script);
});

export function RestaurantPage({ cart, setCart }) {
  const { id } = useParams();
  const nav = useNavigate();

  const [r, setR] = useState();
  const [me, setMe] = useState();
  const [sel, setSel] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [pendingPayment, setPendingPayment] = useState(null);

  useEffect(() => {
    api('/restaurants/' + id).then(setR).catch(e => setErr(e.message));

    api('/me').then(m => {
      setMe(m);
      setSel(m.addresses?.[0]?._id || '');
    }).catch(e => setErr(e.message));
  }, [id]);

  if (!r || !me) {
  return (
    <div className="qb-empty">
      <h3>Loading restaurant...</h3>
      <p>{err || 'Please wait a moment.'}</p>
    </div>
  );
}

  const items = cart.rid === id ? cart.items : {};

  const set = (m, d) => {
    const it = { ...items };
    const q = (it[m._id]?.qty || 0) + d;

    if (q <= 0) {
      delete it[m._id];
    } else {
      it[m._id] = { ...m, qty: q };
    }

    setCart({ rid: id, items: it });
  };

  const sub = Object.values(items).reduce(
    (s, i) => s + i.price * i.qty,
    0
  );

  const total = sub + (sub ? r.deliveryFee : 0);

  const verifyPayment = async payment => {
    setBusy(true);
    setErr('');
    setPaymentStatus('Confirming your payment...');

    try {
      await api('/orders/verify', {
        method: 'POST',
        body: {
          orderId: payment.orderId,
          ...payment.response
        }
      });

      setPendingPayment(null);
      setPaymentStatus('Payment successful! Order placed.');
      setCart({ rid: null, items: {} });
      nav('/track/' + payment.orderId);
    } catch (e) {
      setErr(
        'Payment confirmation is pending. Please retry confirmation. Do not pay again yet.'
      );
      setPaymentStatus('');
      setBusy(false);
    }
  };

  const pay = async () => {
    if (busy || pendingPayment) return;

    const address = me.addresses?.find(x => x._id === sel);

    if (!address) {
      setErr('Please select a delivery address.');
      return;
    }

    if (!Object.keys(items).length) {
      setErr('Please add items to your cart.');
      return;
    }

    setBusy(true);
    setErr('');
    setPaymentStatus('Creating your order...');

    try {
      const d = await api('/orders', {
        method: 'POST',
        body: {
          restaurantId: id,
          address: {
            line: address.line,
            lat: address.lat,
            lng: address.lng
          },
          items: Object.values(items).map(i => ({
            id: i._id,
            qty: i.qty
          }))
        }
      });

      setPaymentStatus('Opening secure payment...');

      await loadRz();

      const checkout = new window.Razorpay({
        key: d.key,
        order_id: d.rz.id,
        amount: d.rz.amount,
        currency: 'INR',
        name: 'QuickBite',
        description: 'Food order payment',

        prefill: {
          contact: me.phone,
          name: me.name
        },

        theme: { color: '#f26a3d' },

        handler: async response => {
          const payment = {
            orderId: d.orderId,
            response
          };

          setPendingPayment(payment);
          await verifyPayment(payment);
        },

        modal: {
          ondismiss: () => {
            setBusy(false);
            setPaymentStatus('');
            setErr('Payment window closed. You can try again.');
          }
        }
      });

      checkout.on('payment.failed', response => {
        setBusy(false);
        setPaymentStatus('');
        setErr(
          response.error?.description ||
          'Payment failed. Please try again.'
        );
      });

      checkout.open();

    } catch (e) {
      setErr(e.message || 'Unable to start payment.');
      setBusy(false);
      setPaymentStatus('');
    }
  };

  return (
    <div className="qb-detail">
      <div>
        <Link to="/" className="qb-back">← Back to restaurants</Link>

        <h2>{r.name}</h2>

        <p className="qb-detail-sub">
          {r.cuisine} · ⭐ {r.rating} · {r.etaMin} min
        </p>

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
                    <button className="qb-add" onClick={() => set(m, 1)}>
                      ADD +
                    </button>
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
              <select
                value={sel}
                onChange={e => setSel(e.target.value)}
                disabled={busy}
              >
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

            <button
              className="qb-pay"
              disabled={busy || !sel || !!pendingPayment}
              onClick={pay}
            >
              {busy ? 'Please wait...' : `Pay ₹${total} with Razorpay`}
            </button>

            {paymentStatus && (
              <p role="status">{paymentStatus}</p>
            )}

            {err && (
              <small className="qb-error" role="alert">{err}</small>
            )}

            {pendingPayment && (
              <button
                className="qb-pay"
                disabled={busy}
                onClick={() => verifyPayment(pendingPayment)}
              >
                {busy ? 'Confirming...' : 'Retry payment confirmation'}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}