import React, { useEffect, useMemo, useState } from "react";
import "./App.css";

const restaurants = [
  {
    id: 1,
    name: "Royal Biryani House",
    category: "Biryani",
    rating: "4.9",
    time: "20–25 min",
    price: "₹199",
    offer: "30% OFF",
    description: "Authentic dum biryani, rich in flavour.",
    image:
      "https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=900",
    tag: "BESTSELLER",
  },
  {
    id: 2,
    name: "Napoli Pizza Co.",
    category: "Pizza",
    rating: "4.8",
    time: "25–30 min",
    price: "₹249",
    offer: "BUY 1 GET 1",
    description: "Wood-fired pizza with a golden crust.",
    image:
      "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=900",
    tag: "POPULAR",
  },
  {
    id: 3,
    name: "Burger District",
    category: "Burgers",
    rating: "4.7",
    time: "15–20 min",
    price: "₹149",
    offer: "20% OFF",
    description: "Big flavours. Juicy, freshly made burgers.",
    image:
      "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=900",
    tag: "TRENDING",
  },
  {
    id: 4,
    name: "Noodle Street",
    category: "Noodles",
    rating: "4.6",
    time: "20–25 min",
    price: "₹179",
    offer: "FREE DRINK",
    description: "A delicious twist on Asian street food.",
    image:
      "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=900",
    tag: "CHEF'S PICK",
  },
  {
    id: 5,
    name: "Green Bowl",
    category: "Healthy",
    rating: "4.8",
    time: "15–20 min",
    price: "₹169",
    offer: "15% OFF",
    description: "Fresh bowls made for feel-good eating.",
    image:
      "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=900",
    tag: "FRESH PICK",
  },
  {
    id: 6,
    name: "Sweet Moments",
    category: "Desserts",
    rating: "4.9",
    time: "15–20 min",
    price: "₹129",
    offer: "NEW",
    description: "A little sweetness makes every day better.",
    image:
      "https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=900",
    tag: "MUST TRY",
  },
];

const categories = [
  { name: "All", icon: "✦" },
  { name: "Biryani", icon: "🍛" },
  { name: "Pizza", icon: "🍕" },
  { name: "Burgers", icon: "🍔" },
  { name: "Noodles", icon: "🍜" },
  { name: "Healthy", icon: "🥗" },
  { name: "Desserts", icon: "🍰" },
];

function App() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [favorites, setFavorites] = useState([]);
  const [toast, setToast] = useState("");

  const filteredRestaurants = useMemo(() => {
    return restaurants.filter((restaurant) => {
      const matchesCategory =
        activeCategory === "All" ||
        restaurant.category === activeCategory;

      const matchesSearch =
        restaurant.name.toLowerCase().includes(search.toLowerCase()) ||
        restaurant.category.toLowerCase().includes(search.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, search]);

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const subtotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 2400);
    return () => clearTimeout(timer);
  }, [toast]);

  const showToast = (message) => setToast(message);

  const addToCart = (restaurant) => {
    setCart((current) => {
      const existing = current.find((item) => item.id === restaurant.id);

      if (existing) {
        return current.map((item) =>
          item.id === restaurant.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [
        ...current,
        {
          id: restaurant.id,
          name: restaurant.name,
          price: Number(restaurant.price.replace("₹", "")),
          image: restaurant.image,
          quantity: 1,
        },
      ];
    });

    showToast(`${restaurant.name} added to your cart`);
  };

  const changeQuantity = (id, amount) => {
    setCart((current) =>
      current
        .map((item) =>
          item.id === id
            ? { ...item, quantity: item.quantity + amount }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const toggleFavorite = (id) => {
    setFavorites((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  };

  const scrollToRestaurants = () => {
    document
      .getElementById("restaurants")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  const checkout = () => {
    if (cart.length === 0) return;
    showToast("Demo checkout — connect a backend for real orders.");
    setCartOpen(false);
  };

  return (
    <div className="qb-app">
      <div className="announcement">
        <span className="announcement-spark">✦</span>
        YOUR NEXT FOOD OBSESSION IS JUST A CLICK AWAY
        <span className="announcement-spark">✦</span>
      </div>

      <header className="qb-header">
        <a className="brand" href="#home" aria-label="QuickBite home">
          <span className="brand-symbol">Q</span>
          <span>quick<span className="brand-orange">bite.</span></span>
        </a>

        <nav className="main-nav">
          <a className="nav-active" href="#home">Home</a>
          <a href="#categories">Explore</a>
          <a href="#restaurants">Restaurants</a>
          <a href="#experience">Our story</a>
        </nav>

        <div className="header-actions">
          <span className="delivery-location">
            <span className="location-dot">●</span>
            Delivering to <strong>Your location</strong>
          </span>
          <button
            className="cart-button"
            onClick={() => setCartOpen(true)}
            aria-label="Open shopping cart"
          >
            <span>Bag</span>
            <span className="cart-icon">↗</span>
            <span className="cart-count">{cartCount}</span>
          </button>
        </div>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-grid-glow" />
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="eyebrow-line" />
              THE ART OF GOOD FOOD
              <span className="eyebrow-star">✳</span>
            </div>

            <h1>
              Cravings
              <br />
              meet <span className="hero-highlight">their</span>
              <br />
              <span className="hero-last-line">match<span className="hero-period">.</span></span>
            </h1>

            <p className="hero-description">
              Extraordinary flavours. Remarkable restaurants.
              Delivered to your door, beautifully.
            </p>

            <div className="hero-buttons">
              <button className="primary-button" onClick={scrollToRestaurants}>
                Explore food <span>↗</span>
              </button>
              <a className="secondary-button" href="#experience">
                Discover QuickBite <span>→</span>
              </a>
            </div>

            <div className="hero-social-proof">
              <div className="avatar-stack">
                <span>👩🏻</span>
                <span>👨🏽</span>
                <span>👩🏽</span>
                <span>👨🏻</span>
              </div>
              <div>
                <div className="proof-stars">★★★★★</div>
                <p>Loved by food lovers everywhere</p>
              </div>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-orbit orbit-one" />
            <div className="hero-orbit orbit-two" />
            <div className="hero-image-wrap">
              <img
                className="hero-food-image"
                src="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=1200"
                alt="Colourful gourmet food bowl"
              />
            </div>

            <div className="floating-label label-top">
              <span className="label-icon">✦</span>
              <div>
                <strong>Made with love</strong>
                <small>Freshness in every bite</small>
              </div>
            </div>

            <div className="floating-label label-bottom">
              <span className="rating-icon">★</span>
              <div>
                <strong>4.9 / 5.0</strong>
                <small>Foodies love us</small>
              </div>
            </div>

            <div className="hero-sticker">
              <span>GOOD</span>
              <span>FOOD</span>
              <span>GOOD</span>
              <span>MOOD ✳</span>
            </div>

            <span className="hero-deco deco-one">✳</span>
            <span className="hero-deco deco-two">✦</span>
          </div>

          <div className="hero-bottom-note">
            <span>01 / 03</span>
            <span className="note-line" />
            <span>SCROLL TO DISCOVER ↓</span>
          </div>
        </section>

        <section className="stats-strip" id="experience">
          <div className="stat-item">
            <strong>500<span>+</span></strong>
            <small>Curated restaurants</small>
          </div>
          <div className="stat-divider" />
          <div className="stat-item">
            <strong>25<span>min</span></strong>
            <small>Average delivery</small>
          </div>
          <div className="stat-divider" />
          <div className="stat-item">
            <strong>4.9<span>★</span></strong>
            <small>Foodie satisfaction</small>
          </div>
          <div className="stat-divider" />
          <div className="stat-item stat-message">
            <strong>Made for <em>your</em> cravings.</strong>
            <small>Every meal, a little celebration.</small>
          </div>
        </section>

        <section className="categories-section section-shell" id="categories">
          <div className="section-heading">
            <div>
              <span className="section-kicker">A WORLD OF FLAVOUR</span>
              <h2>What's your <em>mood?</em></h2>
            </div>
            <p>Pick a craving. We'll take it from here.</p>
          </div>

          <div className="category-list">
            {categories.map((category) => (
              <button
                key={category.name}
                className={`category-chip ${
                  activeCategory === category.name ? "selected" : ""
                }`}
                onClick={() => {
                  setActiveCategory(category.name);
                  scrollToRestaurants();
                }}
              >
                <span className="category-icon">{category.icon}</span>
                <span>{category.name}</span>
                <span className="category-arrow">↗</span>
              </button>
            ))}
          </div>
        </section>

        <section className="marquee-section" aria-label="QuickBite slogan">
          <div className="marquee-track">
            {Array.from({ length: 4 }).map((_, index) => (
              <span key={index}>
                GOOD FOOD <b>✳</b> GREAT MOOD <b>✳</b> ZERO BORING BITES <b>✳</b>
              </span>
            ))}
          </div>
        </section>

        <section className="restaurants-section section-shell" id="restaurants">
          <div className="restaurant-heading">
            <div>
              <span className="section-kicker">HANDPICKED FOR YOU</span>
              <h2>Popular <em>near you.</em></h2>
            </div>
            <div className="search-box">
              <span>⌕</span>
              <input
                type="search"
                placeholder="Search food or restaurants..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <span className="search-shortcut">SEARCH</span>
            </div>
          </div>

          <div className="active-filter-row">
            <span>EXPLORE THE GOOD STUFF</span>
            <span className="filter-indicator">
              {activeCategory === "All" ? "ALL COLLECTIONS" : activeCategory.toUpperCase()}
            </span>
          </div>

          <div className="restaurant-grid">
            {filteredRestaurants.map((restaurant, index) => (
              <article
                className="restaurant-card"
                key={restaurant.id}
                style={{ animationDelay: `${index * 90}ms` }}
              >
                <div className="restaurant-image-wrap">
                  <img src={restaurant.image} alt={restaurant.name} />
                  <span className="restaurant-tag">{restaurant.tag}</span>
                  <button
                    className={`favorite-button ${
                      favorites.includes(restaurant.id) ? "is-favorite" : ""
                    }`}
                    onClick={() => toggleFavorite(restaurant.id)}
                    aria-label="Toggle favourite"
                  >
                    {favorites.includes(restaurant.id) ? "♥" : "♡"}
                  </button>
                  <span className="offer-tag">{restaurant.offer}</span>
                </div>

                <div className="restaurant-info">
                  <div className="restaurant-title-row">
                    <h3>{restaurant.name}</h3>
                    <span className="restaurant-rating">★ {restaurant.rating}</span>
                  </div>
                  <p>{restaurant.description}</p>
                  <div className="restaurant-meta">
                    <span>◷ {restaurant.time}</span>
                    <span className="meta-dot">•</span>
                    <span>{restaurant.category}</span>
                    <strong>{restaurant.price} <small>onwards</small></strong>
                  </div>
                  <button
                    className="add-button"
                    onClick={() => addToCart(restaurant)}
                  >
                    Add to bag <span>+</span>
                  </button>
                </div>
              </article>
            ))}
          </div>

          {filteredRestaurants.length === 0 && (
            <div className="empty-state">
              <span>🍽️</span>
              <h3>No bites found!</h3>
              <p>Try another search or choose a different category.</p>
              <button
                className="primary-button"
                onClick={() => {
                  setSearch("");
                  setActiveCategory("All");
                }}
              >
                Show everything ↗
              </button>
            </div>
          )}
        </section>

        <section className="promo-section">
          <div className="promo-content">
            <span className="section-kicker">A LITTLE SOMETHING EXTRA</span>
            <h2>
              Great food.
              <br />
              <em>Greater</em> moments.
            </h2>
            <p>
              Your favourite flavours deserve a little celebration.
              Find something delicious today.
            </p>
            <button className="promo-button" onClick={scrollToRestaurants}>
              Find your favourite <span>↗</span>
            </button>
          </div>
          <div className="promo-visual">
            <img
              src="https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=1000"
              alt="Fresh colourful food ingredients"
            />
            <div className="promo-circle">TASTE<br />THE<br />GOOD<br />LIFE ✳</div>
          </div>
          <span className="promo-decoration">✳</span>
        </section>
      </main>

      <footer className="qb-footer">
        <div className="footer-main">
          <div>
            <a className="brand footer-brand" href="#home">
              <span className="brand-symbol">Q</span>
              <span>quick<span className="brand-orange">bite.</span></span>
            </a>
            <p>Good food has a way of making<br />everything better.</p>
          </div>
          <div className="footer-links">
            <a href="#home">Home</a>
            <a href="#categories">Explore</a>
            <a href="#restaurants">Restaurants</a>
            <a href="#experience">Our story</a>
          </div>
          <div className="footer-social">
            <span>FOLLOW THE FLAVOUR</span>
            <div><a href="#home">Instagram ↗</a><a href="#home">Facebook ↗</a></div>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 QUICKBITE. MADE FOR FOOD LOVERS.</span>
          <span>GOOD FOOD. GOOD MOOD. ALWAYS.</span>
        </div>
      </footer>

      {cartOpen && (
        <div className="cart-overlay" onClick={() => setCartOpen(false)}>
          <aside
            className="cart-drawer"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="cart-header">
              <div>
                <span className="section-kicker">YOUR GOOD STUFF</span>
                <h2>Your bag <em>({cartCount})</em></h2>
              </div>
              <button
                className="close-cart"
                onClick={() => setCartOpen(false)}
                aria-label="Close cart"
              >
                ×
              </button>
            </div>

            {cart.length === 0 ? (
              <div className="cart-empty">
                <span>🛍️</span>
                <h3>Your bag is feeling lonely.</h3>
                <p>Add something delicious to get started.</p>
                <button
                  className="primary-button"
                  onClick={() => {
                    setCartOpen(false);
                    scrollToRestaurants();
                  }}
                >
                  Explore food ↗
                </button>
              </div>
            ) : (
              <>
                <div className="cart-items">
                  {cart.map((item) => (
                    <div className="cart-item" key={item.id}>
                      <img src={item.image} alt={item.name} />
                      <div className="cart-item-info">
                        <strong>{item.name}</strong>
                        <span>₹{item.price}</span>
                        <div className="quantity-control">
                          <button onClick={() => changeQuantity(item.id, -1)}>−</button>
                          <span>{item.quantity}</span>
                          <button onClick={() => changeQuantity(item.id, 1)}>+</button>
                        </div>
                      </div>
                      <strong className="item-total">₹{item.price * item.quantity}</strong>
                    </div>
                  ))}
                </div>
                <div className="cart-summary">
                  <div><span>Subtotal</span><strong>₹{subtotal}</strong></div>
                  <div><span>Delivery</span><strong>Calculated at checkout</strong></div>
                  <div className="cart-total"><span>Total</span><strong>₹{subtotal}</strong></div>
                  <button className="checkout-button" onClick={checkout}>
                    Continue to checkout <span>↗</span>
                  </button>
                  <small>Demo checkout. No payment will be taken.</small>
                </div>
              </>
            )}
          </aside>
        </div>
      )}

      {toast && <div className="toast-message">✦ {toast}</div>}

      <button
        className="floating-cart"
        onClick={() => setCartOpen(true)}
        aria-label="Open cart"
      >
        🛍️ <span>{cartCount}</span>
      </button>
    </div>
  );
}

export default App;