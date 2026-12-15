import { useState } from 'react'

function Header({ cartCount = 0 }) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="qb-header">
      <div className="qb-header-inner">
        <a href="#home" className="qb-logo">
          🍔 Quick<span>Bite</span>
        </a>

        <nav className={`qb-nav ${menuOpen ? 'open' : ''}`}>
          <a href="#home">Home</a>
          <a href="#offers">Offers</a>
          <a href="#help">Help</a>
        </nav>

        <div className="qb-search">
          <span className="qb-search-icon">🔍</span>
          <input
            type="text"
            placeholder="Search restaurants or dishes"
          />
        </div>

        <div className="qb-actions">
          <button className="qb-cart" aria-label="Cart">
            🛒
            <span className="qb-cart-count">{cartCount}</span>
          </button>
          <button className="qb-signin">Sign In</button>
          <button
            className="qb-burger"
            aria-label="Menu"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? '✕' : '☰'}
          </button>
        </div>
      </div>
    </header>
  )
}

export default Header