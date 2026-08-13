/* ==========================================================================
   UA. — Weather Shoe Advisor
   --------------------------------------------------------------------------
   Talks to the Open-Meteo Weather Forecast API (https://open-meteo.com):
     - Free for non-commercial use
     - No API key required
     - CORS-enabled, so it can be called directly from this front-end file
     - Simple HTTPS GET -> JSON response

   What this file does:
   1. Figures out the customer's location (browser geolocation, with a
      Rawalpindi fallback — our own city — if permission is denied/unavailable).
   2. Calls Open-Meteo for the CURRENT weather at that location.
   3. Turns the weather code + temperature into a shoe recommendation using
      the store's own PRODUCTS catalog (from script.js).
   4. Exposes window.UAWeather so both index.html (homepage banner) and
      chatbot.js (the "what should I wear today?" intent) can reuse it.

   This file expects PRODUCTS to already be defined by script.js, which must
   be loaded first.
   ========================================================================== */

(function () {
  const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast';

  // Fallback location = UA. Shoes' home city, used if the visitor's browser
  // won't/can't share their location.
  const FALLBACK_LOCATION = { lat: 33.5651, lon: 73.0169, label: 'Rawalpindi' };

  // WMO Weather interpretation codes, as documented by Open-Meteo:
  // https://open-meteo.com/en/docs
  const WMO_CODES = {
    0: { desc: 'clear sky', emoji: '☀️' },
    1: { desc: 'mainly clear', emoji: '🌤️' },
    2: { desc: 'partly cloudy', emoji: '⛅' },
    3: { desc: 'overcast', emoji: '☁️' },
    45: { desc: 'foggy', emoji: '🌫️' },
    48: { desc: 'foggy', emoji: '🌫️' },
    51: { desc: 'light drizzle', emoji: '🌦️' },
    53: { desc: 'drizzle', emoji: '🌦️' },
    55: { desc: 'dense drizzle', emoji: '🌦️' },
    56: { desc: 'freezing drizzle', emoji: '🌧️' },
    57: { desc: 'freezing drizzle', emoji: '🌧️' },
    61: { desc: 'light rain', emoji: '🌧️' },
    63: { desc: 'rain', emoji: '🌧️' },
    65: { desc: 'heavy rain', emoji: '🌧️' },
    66: { desc: 'freezing rain', emoji: '🌧️' },
    67: { desc: 'freezing rain', emoji: '🌧️' },
    71: { desc: 'light snow', emoji: '🌨️' },
    73: { desc: 'snow', emoji: '🌨️' },
    75: { desc: 'heavy snow', emoji: '❄️' },
    77: { desc: 'snow grains', emoji: '❄️' },
    80: { desc: 'rain showers', emoji: '🌦️' },
    81: { desc: 'rain showers', emoji: '🌦️' },
    82: { desc: 'violent rain showers', emoji: '⛈️' },
    85: { desc: 'snow showers', emoji: '🌨️' },
    86: { desc: 'heavy snow showers', emoji: '🌨️' },
    95: { desc: 'thunderstorm', emoji: '⛈️' },
    96: { desc: 'thunderstorm with hail', emoji: '⛈️' },
    99: { desc: 'thunderstorm with hail', emoji: '⛈️' }
  };

  function describeCode(code) {
    return WMO_CODES[code] || { desc: 'changeable weather', emoji: '🌡️' };
  }

  function isWetCode(code) {
    return (code >= 51 && code <= 67) || (code >= 71 && code <= 86) || code >= 95;
  }

  /* ------------------------------------------------------------------------
     LOCATION — browser geolocation with a fast, safe fallback
     ------------------------------------------------------------------------ */
  function getLocation() {
    return new Promise((resolve) => {
      if (!('geolocation' in navigator)) {
        resolve(FALLBACK_LOCATION);
        return;
      }
      const timer = setTimeout(() => resolve(FALLBACK_LOCATION), 4000);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          clearTimeout(timer);
          resolve({
            lat: pos.coords.latitude,
            lon: pos.coords.longitude,
            label: 'your area'
          });
        },
        () => {
          clearTimeout(timer);
          resolve(FALLBACK_LOCATION);
        },
        { timeout: 3500, maximumAge: 10 * 60 * 1000 }
      );
    });
  }

  /* ------------------------------------------------------------------------
     OPEN-METEO CALL
     GET https://api.open-meteo.com/v1/forecast
         ?latitude=..&longitude=..&current=temperature_2m,precipitation,weather_code
         &timezone=auto
     No API key, plain JSON back.
     ------------------------------------------------------------------------ */
  async function fetchCurrentWeather(lat, lon) {
    const url = `${OPEN_METEO_URL}?latitude=${lat}&longitude=${lon}` +
      `&current=temperature_2m,precipitation,weather_code,wind_speed_10m&timezone=auto`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Open-Meteo request failed: ' + res.status);
    const data = await res.json();
    return data.current; // { temperature_2m, precipitation, weather_code, wind_speed_10m, time }
  }

  /* ------------------------------------------------------------------------
     WEATHER -> SHOE CATEGORY LOGIC
     Maps live conditions onto the store's own PRODUCTS catalog.
     ------------------------------------------------------------------------ */
  function pickRecommendation(tempC, code) {
    const products = (typeof PRODUCTS !== 'undefined') ? PRODUCTS : [];

    if (isWetCode(code)) {
      const list = products.filter(p => /trail|gtx|boot/i.test(p.name) || p.category === 'sports');
      return {
        reason: 'wet',
        message: `it's rainy/wet out there — grippy, water-ready shoes are the smart call`,
        products: list
      };
    }
    if (tempC <= 15) {
      const list = products.filter(p => /boot/i.test(p.name));
      return {
        reason: 'cold',
        message: `it's a cold one — something warmer with more coverage will feel a lot better`,
        products: list.length ? list : products.filter(p => p.category === 'men')
      };
    }
    if (tempC >= 30) {
      const list = products.filter(p => !/boot/i.test(p.name));
      return {
        reason: 'hot',
        message: `it's hot today — go light and breathable, save the boots for cooler days`,
        products: list
      };
    }
    const newList = products.filter(p => p.tag && p.tag.toLowerCase() === 'new');
    return {
      reason: 'mild',
      message: `it's pleasant out — great day to break in something new`,
      products: newList.length ? newList : products
    };
  }

  /* ------------------------------------------------------------------------
     PUBLIC API — window.UAWeather.getAdvice()
     Resolves to a plain object the homepage widget and chatbot both use:
     { tempC, code, description, emoji, cityLabel, message, products }
     ------------------------------------------------------------------------ */
  let cached = null; // avoid re-fetching every time the chatbot is asked twice

  async function getAdvice(force) {
    if (cached && !force) return cached;

    const loc = await getLocation();
    const current = await fetchCurrentWeather(loc.lat, loc.lon);
    const codeInfo = describeCode(current.weather_code);
    const rec = pickRecommendation(current.temperature_2m, current.weather_code);

    cached = {
      tempC: Math.round(current.temperature_2m),
      code: current.weather_code,
      description: codeInfo.desc,
      emoji: codeInfo.emoji,
      cityLabel: loc.label,
      message: rec.message,
      products: rec.products.slice(0, 3)
    };
    return cached;
  }

  window.UAWeather = { getAdvice };

  /* ------------------------------------------------------------------------
     HOMEPAGE WIDGET — only runs if #weatherAdvisor exists on the page
     ------------------------------------------------------------------------ */
  function renderHomeWidget() {
    const el = document.getElementById('weatherAdvisor');
    if (!el) return;

    getAdvice()
      .then((advice) => {
        const linkCat = advice.products[0] ? advice.products[0].category : 'sports';
        el.innerHTML = `
          <div class="weather-card">
            <div class="weather-emoji">${advice.emoji}</div>
            <div class="weather-copy">
              <strong>${advice.tempC}°C</strong> and ${advice.description} in ${advice.cityLabel} today —
              ${advice.message}.
            </div>
            <a class="btn btn-outline weather-cta" href="shop.html#${linkCat}">Shop the pick</a>
          </div>`;
      })
      .catch(() => {
        el.innerHTML = ''; // fail silently — the rest of the homepage still works fine
      });
  }

  document.addEventListener('DOMContentLoaded', renderHomeWidget);
})();
