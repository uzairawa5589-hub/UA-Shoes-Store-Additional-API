/* ==========================================================================
   UA. — Currency Converter (additional API integration)
   --------------------------------------------------------------------------
   Beginner-friendly notes:
   - Every product price is shown in PKR. This file fetches a live PKR -> USD
     exchange rate from a free, no-API-key-required public API
     (https://open.er-api.com) so shoppers browsing from outside Pakistan can
     see an approximate USD price too.
   - The rate is cached in localStorage for 6 hours so we don't hit the API
     on every single page load/navigation — this is polite to the free API
     and makes the site feel instant on repeat visits.
   - If the API is unreachable (offline, blocked, etc.) the site simply
     hides the USD line — PKR pricing still works perfectly on its own.
   ========================================================================== */

const CURRENCY_API_URL = 'https://open.er-api.com/v6/latest/PKR';
const CURRENCY_CACHE_KEY = 'uzairCurrencyRate';
const CURRENCY_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

let usdRate = null; // PKR -> USD rate once loaded, e.g. 0.0036

// Fill in every ".product-price-usd[data-pkr]" element within a container
// (defaults to the whole document) now that we know the exchange rate.
function applyUsdPrices(scope) {
  const root = scope || document;
  if (!usdRate) return;
  root.querySelectorAll('.product-price-usd[data-pkr]').forEach(el => {
    const pkr = Number(el.getAttribute('data-pkr'));
    if (!pkr) return;
    const usd = (pkr * usdRate).toFixed(2);
    el.textContent = `≈ $${usd} USD`;
  });
}

// Try the cached rate first; only fetch a fresh one if it's missing/stale.
async function initCurrency() {
  try {
    const cachedRaw = localStorage.getItem(CURRENCY_CACHE_KEY);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw);
      if (cached.rate && Date.now() - cached.fetchedAt < CURRENCY_CACHE_TTL_MS) {
        usdRate = cached.rate;
        applyUsdPrices();
        return;
      }
    }
  } catch (e) {
    // Corrupt cache — ignore and fetch fresh below
  }

  try {
    const res = await fetch(CURRENCY_API_URL);
    if (!res.ok) throw new Error('Currency API request failed');
    const data = await res.json();
    const rate = data && data.rates && data.rates.USD;
    if (!rate) throw new Error('USD rate missing from response');

    usdRate = rate;
    localStorage.setItem(CURRENCY_CACHE_KEY, JSON.stringify({ rate, fetchedAt: Date.now() }));
    applyUsdPrices();
  } catch (err) {
    // Offline or API unavailable — quietly leave USD lines blank/hidden.
    console.warn('UA currency converter: could not load exchange rate.', err);
    document.querySelectorAll('.product-price-usd').forEach(el => { el.style.display = 'none'; });
  }
}

document.addEventListener('DOMContentLoaded', initCurrency);
