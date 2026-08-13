/* ==========================================================================
   UA. — Shoe Store Script
   --------------------------------------------------------------------------
   Beginner-friendly notes:
   - PRODUCTS array below is your entire product catalog. To add a new shoe,
     just copy one object and edit its fields (id must be unique!).
   - The cart is saved in the browser's localStorage under the key "uzairCart"
     so it persists between page loads (this is a beginner-friendly, no-backend
     way to remember the cart — works entirely on the visitor's own device).
   - Every function has a short comment above it explaining what it does.
   ========================================================================== */

/* ------------------------------------------------------------------------
   1. PRODUCT CATALOG
   Each product: id, name, category (men/kids/sports), price (PKR),
   oldPrice (optional, for showing a discount), image, sizes, tag (optional
   label like "New" or "Sale").
   ------------------------------------------------------------------------ */
const PRODUCTS = [
  {
    id: 'p01',
    name: 'Urban Runner Pro',
    category: 'men',
    price: 8999,
    oldPrice: 10999,
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=80',
    sizes: [7, 8, 9, 10, 11],
    tag: 'Sale'
  },
  {
    id: 'p02',
    name: 'Skyline Street Sneaker',
    category: 'men',
    price: 7499,
    image: 'https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?w=600&q=80',
    sizes: [7, 8, 9, 10, 11, 12],
    tag: 'New'
  },
  {
    id: 'p03',
    name: 'Classic Court Low',
    category: 'men',
    price: 6499,
    image: 'https://images.unsplash.com/photo-1615743472612-93b21e520fad?w=600&q=80',
    sizes: [7, 8, 9, 10, 11]
  },
  {
    id: 'p04',
    name: 'Blaze Trail Boot',
    category: 'men',
    price: 9999,
    image: 'https://images.unsplash.com/photo-1520639888713-7851133b1ed0?w=600&q=80',
    sizes: [8, 9, 10, 11, 12]
  },
  {
    id: 'p09',
    name: 'Tiny Trekker Velcro',
    category: 'kids',
    price: 3499,
    image: 'https://images.unsplash.com/photo-1766129486324-2d8894484750?w=600&q=80',
    sizes: [1, 2, 3, 4],
    tag: 'New'
  },
  {
    id: 'p10',
    name: 'Rainbow Light-Up Sneaker',
    category: 'kids',
    price: 3999,
    image: 'https://images.unsplash.com/photo-1742390671647-bc9c5399fdf3?w=600&q=80',
    sizes: [1, 2, 3, 4, 5]
  },
  {
    id: 'p11',
    name: 'Junior Court Classic',
    category: 'kids',
    price: 3299,
    image: 'https://images.unsplash.com/photo-1584564515943-b54cbb61836b?w=600&q=80',
    sizes: [1, 2, 3, 4]
  },
  {
    id: 'p12',
    name: 'Playground Bounce',
    category: 'kids',
    price: 3799,
    oldPrice: 4499,
    image: 'https://images.unsplash.com/photo-1624958797025-b119e2fa2b53?w=600&q=80',
    sizes: [1, 2, 3],
    tag: 'Sale'
  },
  {
    id: 'p13',
    name: 'Sprint Elite Trainer',
    category: 'sports',
    price: 11499,
    image: 'https://images.unsplash.com/photo-1562183241-b937e95585b6?w=600&q=80',
    sizes: [7, 8, 9, 10, 11],
    tag: 'New'
  },
  {
    id: 'p14',
    name: 'Court Grip Basketball',
    category: 'sports',
    price: 12999,
    image: 'https://images.unsplash.com/photo-1556906781-9a412961c28c?w=600&q=80',
    sizes: [8, 9, 10, 11, 12]
  },
  {
    id: 'p15',
    name: 'Trail Blazer GTX',
    category: 'sports',
    price: 13499,
    oldPrice: 14999,
    image: 'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?q=80&w=400',
    sizes: [7, 8, 9, 10, 11],
    tag: 'Sale'
  },
  {
    id: 'p16',
    name: 'FlexFit Training Shoe',
    category: 'sports',
    price: 9499,
    image: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=600&q=80',
    sizes: [7, 8, 9, 10]
  }
];

const CART_KEY = 'uzairCart';           // localStorage key where the cart is saved
const FAV_KEY = 'uzairFavorites';       // localStorage key for favorited product ids
const SEARCH_HISTORY_KEY = 'uzairSearchHistory'; // localStorage key for recent searches
const THEME_KEY = 'uzairTheme';         // localStorage key for dark/light mode
const SHIPPING_FLAT = 300;              // flat shipping fee in PKR, used on cart page
const MAX_SEARCH_HISTORY = 6;           // how many recent searches to remember

/* ------------------------------------------------------------------------
   2. CART HELPERS (localStorage)
   The cart is stored as an array of items:
   { id, name, image, price, size, qty }
   ------------------------------------------------------------------------ */

// Read the cart array from localStorage (returns [] if nothing saved yet)
function getCart() {
  const raw = localStorage.getItem(CART_KEY);
  return raw ? JSON.parse(raw) : [];
}

// Save the cart array back to localStorage
function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartCount(); // keep the navbar bubble in sync everywhere
}

// Add a product (with chosen size) to the cart. If the same product+size
// is already in the cart, just increase its quantity instead of duplicating.
function addToCart(productId, size) {
  const product = PRODUCTS.find(p => p.id === productId);
  if (!product) return;

  const cart = getCart();
  const existing = cart.find(item => item.id === productId && item.size === size);

  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      image: product.image,
      price: product.price,
      size: size,
      qty: 1
    });
  }
  saveCart(cart);
}

// Change quantity of a specific cart line (by id + size). Removes the line
// if quantity drops to 0.
function changeQty(id, size, delta) {
  const cart = getCart();
  const item = cart.find(i => i.id === id && i.size === size);
  if (!item) return;
  item.qty += delta;
  const updated = item.qty <= 0 ? cart.filter(i => !(i.id === id && i.size === size)) : cart;
  saveCart(updated);
  renderCartPage(); // re-draw cart page totals/rows
}

// Remove a line entirely from the cart
function removeFromCart(id, size) {
  const cart = getCart().filter(i => !(i.id === id && i.size === size));
  saveCart(cart);
  renderCartPage();
}

// Total number of items in the cart (sum of quantities) — shown in navbar bubble
function cartItemCount() {
  return getCart().reduce((sum, item) => sum + item.qty, 0);
}

// Format a number as Pakistani Rupees, e.g. 8999 -> "Rs. 8,999"
function formatPKR(amount) {
  return 'Rs. ' + amount.toLocaleString('en-PK');
}

// Update every cart-count bubble on the current page (there's one in the navbar)
function updateCartCount() {
  const count = cartItemCount();
  document.querySelectorAll('.cart-count').forEach(el => {
    el.textContent = count;
    el.style.display = count > 0 ? 'flex' : 'none';
  });
}

/* ------------------------------------------------------------------------
   2b. FAVORITES / BOOKMARKS HELPERS (localStorage)
   Stored as a simple array of product ids, e.g. ["p01", "p14"].
   ------------------------------------------------------------------------ */

// Read the favorites array from localStorage (returns [] if nothing saved yet)
function getFavorites() {
  const raw = localStorage.getItem(FAV_KEY);
  return raw ? JSON.parse(raw) : [];
}

// Save the favorites array back to localStorage and refresh nav bubbles
function saveFavorites(favs) {
  localStorage.setItem(FAV_KEY, JSON.stringify(favs));
  updateFavCount();
}

// Is this product currently favorited?
function isFavorite(productId) {
  return getFavorites().includes(productId);
}

// Add/remove a product from favorites. Returns the new state (true = now a favorite).
function toggleFavorite(productId) {
  let favs = getFavorites();
  const isFav = favs.includes(productId);
  favs = isFav ? favs.filter(id => id !== productId) : [...favs, productId];
  saveFavorites(favs);
  return !isFav;
}

// Full product objects for everything currently favorited (used on favorites.html)
function getFavoriteProducts() {
  const favs = getFavorites();
  return PRODUCTS.filter(p => favs.includes(p.id));
}

// Update every favorites-count bubble on the current page
function updateFavCount() {
  const count = getFavorites().length;
  document.querySelectorAll('.fav-count').forEach(el => {
    el.textContent = count;
    el.style.display = count > 0 ? 'flex' : 'none';
  });
}

/* ------------------------------------------------------------------------
   3. PRODUCT CARD BUILDER
   Builds the HTML for one product card. Used on Home, Products, and Shop.
   ------------------------------------------------------------------------ */
function buildProductCard(product) {
  const sizeOptions = product.sizes.map(s => `<option value="${s}">UK ${s}</option>`).join('');
  const tagHTML = product.tag ? `<span class="product-tag">${product.tag}</span>` : '';
  const oldPriceHTML = product.oldPrice
    ? `<span class="was">${formatPKR(product.oldPrice)}</span>`
    : '';
  const favActive = isFavorite(product.id) ? 'active' : '';

  return `
    <article class="product-card" data-category="${product.category}">
      <div class="product-thumb">
        ${tagHTML}
        <button class="fav-btn ${favActive}" data-fav-id="${product.id}" aria-label="Toggle favorite" aria-pressed="${favActive ? 'true' : 'false'}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg>
        </button>
        <img src="${product.image}" alt="${product.name}" loading="lazy">
      </div>
      <div class="product-body">
        <span class="product-cat">${product.category} shoes</span>
        <h3 class="product-name">${product.name}</h3>
        <div class="product-price">${formatPKR(product.price)}${oldPriceHTML}</div>
        <div class="product-price-usd" data-pkr="${product.price}"></div>
        <div class="size-row">
          <label for="size-${product.id}">Size</label>
          <select class="size-select" id="size-${product.id}">
            ${sizeOptions}
          </select>
        </div>
        <button class="add-cart-btn" data-id="${product.id}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
          Add to Cart
        </button>
      </div>
    </article>
  `;
}

// Renders a list of products into a container element by id
function renderProductGrid(containerId, products) {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (products.length === 0) {
    container.innerHTML = `<p class="no-results">No shoes found. Try a different search or filter.</p>`;
    return;
  }

  container.innerHTML = products.map(buildProductCard).join('');
  attachCardListeners(container);

  // If currency.js has loaded an exchange rate, fill in the USD price line
  if (typeof applyUsdPrices === 'function') applyUsdPrices(container);
}

// Wires up every "Add to Cart" and favorite-heart button inside a container
function attachCardListeners(container) {
  container.querySelectorAll('.add-cart-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      const sizeSelect = document.getElementById('size-' + id);
      const size = sizeSelect ? sizeSelect.value : 'N/A';

      addToCart(id, size);

      // Quick visual feedback on the button itself
      const originalText = btn.innerHTML;
      btn.classList.add('added');
      btn.innerHTML = 'Added ✓';
      setTimeout(() => {
        btn.classList.remove('added');
        btn.innerHTML = originalText;
      }, 1200);
    });
  });

  container.querySelectorAll('.fav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-fav-id');
      const nowFav = toggleFavorite(id);
      btn.classList.toggle('active', nowFav);
      btn.setAttribute('aria-pressed', nowFav ? 'true' : 'false');
      // Little pop animation on toggle
      btn.classList.remove('pop');
      void btn.offsetWidth; // restart animation
      btn.classList.add('pop');

      // On the favorites page itself, removing a heart should drop the card
      if (typeof window.onFavoritesChanged === 'function') window.onFavoritesChanged();
    });
  });
}

/* ------------------------------------------------------------------------
   4. CART PAGE RENDERER
   Draws the cart table + summary box on cart.html. Safe to call on any
   page (it checks the elements exist first).
   ------------------------------------------------------------------------ */
function renderCartPage() {
  const body = document.getElementById('cartBody');
  const emptyState = document.getElementById('cartEmpty');
  const layout = document.getElementById('cartLayout');
  if (!body) return; // not on the cart page

  const cart = getCart();

  if (cart.length === 0) {
    if (layout) layout.style.display = 'none';
    if (emptyState) emptyState.style.display = 'block';
    return;
  }

  if (layout) layout.style.display = 'grid';
  if (emptyState) emptyState.style.display = 'none';

  body.innerHTML = cart.map(item => `
    <tr>
      <td>
        <div class="cart-item-cell">
          <img src="${item.image}" alt="${item.name}">
          <div>
            <div class="cart-item-name">${item.name}</div>
            <div class="cart-item-meta">Size: UK ${item.size}</div>
          </div>
        </div>
      </td>
      <td>${formatPKR(item.price)}</td>
      <td>
        <div class="qty-control">
          <button data-action="dec" data-id="${item.id}" data-size="${item.size}" aria-label="Decrease quantity">−</button>
          <span>${item.qty}</span>
          <button data-action="inc" data-id="${item.id}" data-size="${item.size}" aria-label="Increase quantity">+</button>
        </div>
      </td>
      <td>${formatPKR(item.price * item.qty)}</td>
      <td><button class="remove-btn" data-action="remove" data-id="${item.id}" data-size="${item.size}">Remove</button></td>
    </tr>
  `).join('');

  // Wire up qty + remove buttons
  body.querySelectorAll('button').forEach(btn => {
    const id = btn.getAttribute('data-id');
    const size = btn.getAttribute('data-size');
    const action = btn.getAttribute('data-action');
    btn.addEventListener('click', () => {
      if (action === 'inc') changeQty(id, size, 1);
      if (action === 'dec') changeQty(id, size, -1);
      if (action === 'remove') removeFromCart(id, size);
    });
  });

  // Totals
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const shipping = SHIPPING_FLAT;
  const total = subtotal + shipping;

  const subtotalEl = document.getElementById('cartSubtotal');
  const shippingEl = document.getElementById('cartShipping');
  const totalEl = document.getElementById('cartTotal');
  if (subtotalEl) subtotalEl.textContent = formatPKR(subtotal);
  if (shippingEl) shippingEl.textContent = formatPKR(shipping);
  if (totalEl) totalEl.textContent = formatPKR(total);
}

/* ------------------------------------------------------------------------
   5. SHARED UI: mobile nav toggle, active link highlight, contact form
   ------------------------------------------------------------------------ */

// Opens/closes the mobile nav menu
function setupNavToggle() {
  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');
  if (!toggle || !links) return;
  toggle.addEventListener('click', () => links.classList.toggle('open'));
}

// Highlights the current page's link in the navbar
function setupActiveNavLink() {
  const current = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a').forEach(link => {
    if (link.getAttribute('href') === current) link.classList.add('active');
  });
}

// Handles the contact form on contact.html (demo only — no backend,
// just shows a success message so the page feels real)
function setupContactForm() {
  const form = document.getElementById('contactForm');
  const success = document.getElementById('formSuccess');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (success) {
      success.classList.add('show');
      success.textContent = "Thanks! Your message has been sent — we'll reply within 24 hours.";
    }
    form.reset();
  });
}

/* ------------------------------------------------------------------------
   6. SORTING
   Takes an array of products and returns a NEW sorted array (never
   mutates PRODUCTS or the array passed in).
   ------------------------------------------------------------------------ */
function sortProducts(products, sortKey) {
  const list = [...products];
  switch (sortKey) {
    case 'price-asc':
      return list.sort((a, b) => a.price - b.price);
    case 'price-desc':
      return list.sort((a, b) => b.price - a.price);
    case 'name-asc':
      return list.sort((a, b) => a.name.localeCompare(b.name));
    default:
      return list; // 'featured' = keep original catalog order
  }
}

/* ------------------------------------------------------------------------
   7. SEARCH + SEARCH HISTORY (localStorage)
   ------------------------------------------------------------------------ */

// Filter a product list by name (case-insensitive, matches anywhere in the name)
function searchProducts(products, term) {
  const q = (term || '').trim().toLowerCase();
  if (!q) return products;
  return products.filter(p => p.name.toLowerCase().includes(q));
}

function getSearchHistory() {
  const raw = localStorage.getItem(SEARCH_HISTORY_KEY);
  return raw ? JSON.parse(raw) : [];
}

function addSearchHistory(term) {
  const clean = (term || '').trim();
  if (!clean) return;
  let history = getSearchHistory().filter(t => t.toLowerCase() !== clean.toLowerCase());
  history.unshift(clean);
  history = history.slice(0, MAX_SEARCH_HISTORY);
  localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(history));
}

function clearSearchHistory() {
  localStorage.removeItem(SEARCH_HISTORY_KEY);
}

// Wires up a page's #searchInput + #searchHistory dropdown + #searchClear
// button. `view` is a plain object with a `.search` property this function
// will update; `onChange` is called (debounced) whenever the search term
// changes so the caller can re-render its product grid.
function setupProductSearch(view, onChange) {
  const input = document.getElementById('searchInput');
  const clearBtn = document.getElementById('searchClear');
  const historyBox = document.getElementById('searchHistory');
  if (!input) return;

  let debounceTimer = null;

  function renderHistoryList() {
    if (!historyBox) return;
    const history = getSearchHistory();
    if (history.length === 0) {
      historyBox.innerHTML = `<p class="search-history-empty">No recent searches yet.</p>`;
      return;
    }
    historyBox.innerHTML = `
      <div class="search-history-head">
        <span>Recent searches</span>
        <button type="button" class="search-history-clear">Clear</button>
      </div>
      ${history.map(term => `<button type="button" class="search-history-item" data-term="${term}">${term}</button>`).join('')}
    `;
    historyBox.querySelector('.search-history-clear').addEventListener('click', () => {
      clearSearchHistory();
      renderHistoryList();
    });
    historyBox.querySelectorAll('.search-history-item').forEach(item => {
      item.addEventListener('click', () => {
        input.value = item.getAttribute('data-term');
        runSearch(input.value, true);
        historyBox.hidden = true;
      });
    });
  }

  function runSearch(term, saveToHistory) {
    view.search = term;
    if (clearBtn) clearBtn.hidden = !term;
    if (saveToHistory) addSearchHistory(term);
    onChange();
  }

  input.addEventListener('input', () => {
    if (clearBtn) clearBtn.hidden = !input.value;
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => runSearch(input.value, false), 250);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      clearTimeout(debounceTimer);
      runSearch(input.value, true);
      input.blur();
    }
  });

  input.addEventListener('focus', () => {
    renderHistoryList();
    if (historyBox) historyBox.hidden = false;
  });

  document.addEventListener('click', (e) => {
    if (historyBox && !historyBox.contains(e.target) && e.target !== input) {
      historyBox.hidden = true;
    }
  });

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      input.value = '';
      clearBtn.hidden = true;
      runSearch('', false);
      input.focus();
    });
  }
}

/* ------------------------------------------------------------------------
   8. DARK MODE (persisted in localStorage)
   ------------------------------------------------------------------------ */
function setupThemeToggle() {
  const toggle = document.getElementById('themeToggle');
  if (!toggle) return;

  toggle.addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem(THEME_KEY, 'light');
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem(THEME_KEY, 'dark');
    }
  });
}

/* ------------------------------------------------------------------------
   9. INIT — runs once the page has loaded
   ------------------------------------------------------------------------ */
document.addEventListener('DOMContentLoaded', () => {
  updateCartCount();
  updateFavCount();
  setupNavToggle();
  setupActiveNavLink();
  setupContactForm();
  setupThemeToggle();
  renderCartPage(); // no-op on pages without a cart table
});
