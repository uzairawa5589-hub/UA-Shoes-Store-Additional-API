/* ==========================================================================
   UA. — Site Assistant Chatbot
   --------------------------------------------------------------------------
   A lightweight, no-backend, rule-based assistant that answers customer
   questions using the SAME data already on the site (the PRODUCTS array
   and store info from script.js), so its answers always stay accurate to
   what's actually being sold.

   It can:
   - Answer FAQs (delivery, payment, exchanges, authenticity, contact, sizing)
   - Recommend products (by category, budget, "new", "on sale")
   - Recommend shoes based on TODAY'S LIVE WEATHER, using the free Open-Meteo
     API (see weather.js) — e.g. "what should I wear today?"
   - Explain a specific product's features (price, sizes, category, deals)
   - Help with cart / how-to questions
   - Fall back gracefully with quick-reply suggestions

   This file expects PRODUCTS, formatPKR() and CART_KEY to already be
   defined by script.js, and window.UAWeather to be defined by weather.js,
   both of which must be loaded first.
   ========================================================================== */

(function () {
  /* ------------------------------------------------------------------------
     STORE INFO — kept in one place so it's easy to keep in sync with the
     footer / trust strip on index.html
     ------------------------------------------------------------------------ */
  const STORE = {
    name: 'UA. Shoes',
    address: 'Kahuta, Rawalpindi, Pakistan',
    phone: '+92 328 5060146',
    email: 'info@uzairshoes.pk',
    freeDeliveryOver: 5000,
    flatShipping: (typeof SHIPPING_FLAT !== 'undefined') ? SHIPPING_FLAT : 300,
    exchangeDays: 7
  };

  const CATEGORY_LABELS = { men: "Men's", kids: "Kids'", sports: 'Sports' };

  /* ------------------------------------------------------------------------
     HELPERS — reading the live product catalog
     ------------------------------------------------------------------------ */
  function allProducts() {
    return (typeof PRODUCTS !== 'undefined') ? PRODUCTS : [];
  }

  function money(n) {
    return (typeof formatPKR === 'function') ? formatPKR(n) : ('Rs. ' + n.toLocaleString());
  }

  function findByCategory(cat) {
    return allProducts().filter(p => p.category === cat);
  }

  function findByTag(tag) {
    return allProducts().filter(p => p.tag && p.tag.toLowerCase() === tag.toLowerCase());
  }

  function findOnSale() {
    return allProducts().filter(p => p.oldPrice);
  }

  function findUnderBudget(amount) {
    return allProducts().filter(p => p.price <= amount).sort((a, b) => a.price - b.price);
  }

  // Fuzzy-ish name search: matches if every significant word in the query
  // appears somewhere in the product name.
  function findByName(query) {
    const words = query.toLowerCase().split(/\W+/).filter(w => w.length > 2);
    if (!words.length) return [];
    return allProducts().filter(p => {
      const name = p.name.toLowerCase();
      return words.some(w => name.includes(w));
    });
  }

  // Collapses spaced-out or comma-separated numbers ("5 000", "5,000",
  // "10 , 000") into a single digit run ("5000", "10000") so the regex
  // intent-matchers below can find them regardless of how the user typed it.
  function normalizeNumberSpacing(text) {
    let prev;
    let result = text;
    do {
      prev = result;
      result = result.replace(/(\d)[\s,]+(\d{3})(?!\d)/g, '$1$2');
    } while (result !== prev);
    return result;
  }

  function extractBudget(text) {
    const normalized = normalizeNumberSpacing(text);
    const match = normalized.match(/(\d{3,6})/);
    return match ? parseInt(match[0], 10) : null;
  }

  /* ------------------------------------------------------------------------
     RENDERING — product mini-cards inside chat bubbles
     ------------------------------------------------------------------------ */
  function productCardHTML(p) {
    const catHref = 'shop.html#' + p.category;
    const priceHTML = p.oldPrice
      ? `${money(p.price)} <s class="uabot-was">${money(p.oldPrice)}</s>`
      : money(p.price);
    const tagHTML = p.tag ? `<span class="uabot-tag">${p.tag}</span>` : '';
    return `
      <a class="uabot-pcard" href="${catHref}">
        <img src="${p.image}" alt="${p.name}" loading="lazy">
        <div class="uabot-pcard-body">
          <div class="uabot-pcard-top">${tagHTML}<span class="uabot-pcard-cat">${CATEGORY_LABELS[p.category] || p.category}</span></div>
          <div class="uabot-pcard-name">${p.name}</div>
          <div class="uabot-pcard-price">${priceHTML}</div>
          <div class="uabot-pcard-sizes">Sizes: UK ${p.sizes.join(', ')}</div>
        </div>
      </a>`;
  }

  function productListHTML(list, introText, max = 4) {
    const shown = list.slice(0, max);
    const cards = shown.map(productCardHTML).join('');
    const more = list.length > max ? `<p class="uabot-more">+ ${list.length - max} more — see the full range.</p>` : '';
    return `<p>${introText}</p><div class="uabot-pgrid">${cards}</div>${more}`;
  }

  /* ------------------------------------------------------------------------
     FAQ KNOWLEDGE BASE
     ------------------------------------------------------------------------ */
  function faqDelivery() {
    return `We deliver nationwide across Pakistan, including Rawalpindi, Islamabad and Lahore.
    Delivery is free on orders over ${money(STORE.freeDeliveryOver)} — otherwise a flat ${money(STORE.flatShipping)} shipping fee applies.
    Rawalpindi orders typically arrive within 24 hours; other cities usually take a few business days.`;
  }

  function faqPayment() {
    return `We currently only offer Cash on Delivery (COD) — you pay when your order arrives at your doorstep, no online payment required anywhere in Pakistan.`;
  }

  function faqReturns() {
    return `Got the wrong size? No problem — we offer easy exchanges within ${STORE.exchangeDays} days of delivery. Just reach out to us via the Contact page and we'll arrange the swap.`;
  }

  function faqAuthenticity() {
    return `Every pair we sell is 100% original — sourced and quality-checked for authentic materials and stitching before it ships.`;
  }

  function faqContact() {
    return `You can reach us at:<br>📍 ${STORE.address}<br>📞 ${STORE.phone}<br>✉️ ${STORE.email}<br>Or use the form on our <a href="contact.html">Contact page</a>.`;
  }

  function faqSizing() {
    return `Our shoes are listed in UK sizes. If you're ever between two sizes, we generally recommend sizing up half a size for a more comfortable fit.
    Each product card shows exactly which sizes are currently available — pick yours from the dropdown before adding to cart.
    Not sure which size is right for you? <a href="contact.html">Contact us</a> and we'll help you out.`;
  }

  function faqCartHelp() {
    return `Adding to cart is easy: open any product on the <a href="shop.html">Shop</a> or <a href="products.html">Products</a> page, pick your size from the dropdown, then hit "Add to Cart".
    You can view or edit your cart anytime from the cart icon in the top navigation, or the <a href="cart.html">Cart page</a> — cash on delivery, so no payment needed until your shoes arrive!`;
  }

  function faqCategories() {
    return `We carry three main ranges: <strong>Men's</strong>, <strong>Kids'</strong>, and <strong>Sports</strong> shoes. Which one can I help you with?`;
  }

  /* ------------------------------------------------------------------------
     WEATHER SHOE ADVISOR (Open-Meteo API — see weather.js)
     Detected first since it needs an async API call before it can reply.
     ------------------------------------------------------------------------ */
  function isWeatherIntent(text) {
    return /\b(weather|forecast|temperature|raining|rain today|is it hot|is it cold|what should i wear|what to wear|climate today)\b/.test(text);
  }

  async function weatherReply() {
    if (typeof window.UAWeather === 'undefined') {
      return {
        html: `I'd love to check today's weather for you, but that feature isn't loaded on this page. Try the homepage!`,
        chips: ["Men's shoes", 'Sports shoes']
      };
    }
    try {
      const advice = await window.UAWeather.getAdvice();
      if (!advice.products.length) {
        return {
          html: `It's ${advice.tempC}°C and ${advice.description} in ${advice.cityLabel} right now — ${advice.message}. Take a look at our full range to find your pair:`,
          chips: ["Men's shoes", "Kids' shoes", 'Sports shoes']
        };
      }
      return {
        html: productListHTML(
          advice.products,
          `${advice.emoji} It's ${advice.tempC}°C and ${advice.description} in ${advice.cityLabel} right now — ${advice.message}. Here's what I'd pick:`
        ),
        chips: ['On sale', 'New arrivals', "Men's shoes"]
      };
    } catch (err) {
      return {
        html: `I couldn't reach the weather service just now — but I can still help you find the right pair by category or budget.`,
        chips: ["Men's shoes", 'Sports shoes', 'Under budget']
      };
    }
  }

  /* ------------------------------------------------------------------------
     INTENT MATCHING
     Order matters — more specific intents are checked first.
     ------------------------------------------------------------------------ */
  function getBotResponse(rawText) {
    const text = normalizeNumberSpacing(rawText.toLowerCase().trim());

    // Greetings
    if (/^(hi|hey|hello|salam|assalam|yo)\b/.test(text)) {
      return {
        html: `Hey there! 👋 I'm the UA. Shoes assistant. I can help you find the right pair, explain product details, check today's weather for a shoe pick, or answer questions about delivery, payment, and exchanges. What are you looking for today?`,
        chips: ["What to wear today?", "Men's shoes", "Kids' shoes", 'Sports shoes']
      };
    }

    // Thanks / bye
    if (/\b(thanks|thank you|shukriya|bye|goodbye)\b/.test(text)) {
      return { html: `You're welcome! Happy to help anytime. 👟`, chips: ['Shop Now', 'Contact Us'] };
    }

    // Delivery / shipping
    if (/\b(deliver|delivery|shipping|ship|how long|when will|arrive|nationwide)\b/.test(text)) {
      return { html: faqDelivery(), chips: ['Payment options', 'Track my order', 'Return policy'] };
    }

    // Order tracking (no backend — be honest)
    if (/\b(track|order status|where is my order)\b/.test(text)) {
      return {
        html: `I don't have live order tracking here, but our team can check your order status directly — just reach out with your order details:<br>📞 ${STORE.phone}<br>✉️ ${STORE.email}`,
        chips: ['Contact Us', 'Delivery info']
      };
    }

    // Payment / COD
    if (/\b(pay|payment|cod|cash on delivery|card|credit|bank transfer|easypaisa|jazzcash)\b/.test(text)) {
      return { html: faqPayment(), chips: ['Delivery info', 'Return policy'] };
    }

    // Returns / exchange
    if (/\b(return|exchange|refund|wrong size|swap|replace)\b/.test(text)) {
      return { html: faqReturns(), chips: ['Sizing help', 'Contact Us'] };
    }

    // Authenticity
    if (/\b(original|authentic|fake|genuine|real shoes|quality)\b/.test(text)) {
      return { html: faqAuthenticity(), chips: ["Men's shoes", 'Sports shoes'] };
    }

    // Contact
    if (/\b(contact|phone|email|address|call you|reach you|location|where are you)\b/.test(text)) {
      return { html: faqContact(), chips: ['Shipping info', 'Return policy'] };
    }

    // Sizing guide
    if (/\b(size guide|sizing|what size|fit|size chart|measurements)\b/.test(text)) {
      return { html: faqSizing(), chips: ['Return policy', 'Recommend shoes'] };
    }

    // Cart help
    if (/\b(cart|add to cart|checkout|buy|how do i order|how to order)\b/.test(text)) {
      return { html: faqCartHelp(), chips: ["Men's shoes", 'Sports shoes'] };
    }

    // On sale / discount
    if (/\b(sale|discount|deal|offer|cheap(er)?|reduced)\b/.test(text)) {
      const list = findOnSale();
      if (list.length) {
        return {
          html: productListHTML(list, `Here's what's currently on sale:`),
          chips: ['Under budget', 'New arrivals', "Men's shoes"]
        };
      }
    }

    // New arrivals
    if (/\b(new|latest|newest|just launched|new arrival)\b/.test(text)) {
      const list = findByTag('New');
      if (list.length) {
        return {
          html: productListHTML(list, `Here are our newest arrivals:`),
          chips: ['On sale', "Men's shoes", 'Sports shoes']
        };
      }
    }

    // Budget-based — triggers on ANY number in the message (e.g. "5000",
    // "under 5 000", "budget 4000", "5000 rupees", "shoes for 8999"),
    // so the user doesn't need to use a specific keyword.
    if (/\d{3,6}/.test(text)) {
      const budget = extractBudget(text);
      if (budget) {
        const list = findUnderBudget(budget);
        if (list.length) {
          return {
            html: productListHTML(list, `Here are pairs at or under ${money(budget)}:`),
            chips: ["Men's shoes", "Kids' shoes", 'Sports shoes']
          };
        }
        return {
          html: `I couldn't find any pairs at or under ${money(budget)} right now — our shoes start a little higher than that. Want to see our most affordable options instead?`,
          chips: ['Show cheapest', "Men's shoes"]
        };
      }
    }

    // Cheapest
    if (/\b(cheapest|lowest price|most affordable)\b/.test(text)) {
      const list = [...allProducts()].sort((a, b) => a.price - b.price);
      return { html: productListHTML(list, `Here are our most affordable pairs:`), chips: ['On sale', 'Recommend shoes'] };
    }

    // Category browsing
    if (/\b(men|man|men's|mens)\b/.test(text)) {
      return { html: productListHTML(findByCategory('men'), `Here's a look at our Men's range:`), chips: ['On sale', 'New arrivals', 'Under budget'] };
    }
    if (/\b(kid|kids|kids'|children|child)\b/.test(text)) {
      return { html: productListHTML(findByCategory('kids'), `Here's what we've got for Kids:`), chips: ['On sale', 'New arrivals', 'Under budget'] };
    }
    if (/\b(sport|sports|running|gym|training|basketball|trail)\b/.test(text)) {
      return { html: productListHTML(findByCategory('sports'), `Here's our Sports range:`), chips: ['On sale', 'New arrivals', 'Under budget'] };
    }

    // General recommendation request
    if (/\b(recommend|suggest|which shoe|what should i buy|help me choose|looking for)\b/.test(text)) {
      return { html: faqCategories(), chips: ["Men's shoes", "Kids' shoes", 'Sports shoes'] };
    }

    // Product feature lookup by name — try matching against catalog names
    const nameMatches = findByName(text);
    if (nameMatches.length && text.length > 3) {
      if (nameMatches.length === 1) {
        const p = nameMatches[0];
        const saleNote = p.oldPrice ? ` It's currently on sale, down from ${money(p.oldPrice)}.` : '';
        const tagNote = p.tag ? ` It's tagged "${p.tag}".` : '';
        return {
          html: `<strong>${p.name}</strong> is one of our ${CATEGORY_LABELS[p.category] || p.category} shoes, priced at ${money(p.price)}.${saleNote}${tagNote} Available in UK sizes ${p.sizes.join(', ')}.` + productListHTML([p], '', 1).replace(/<p><\/p>/, ''),
          chips: ['Add to cart help', 'Similar shoes', 'Shipping info']
        };
      }
      return { html: productListHTML(nameMatches, `I found a few matches:`), chips: ["Men's shoes", "Kids' shoes", 'Sports shoes'] };
    }

    // Fallback
    return {
      html: `I'm not totally sure about that one — but I can help with product recommendations, sizing, delivery, payment, or returns. You can also reach our team directly at ${STORE.email} or ${STORE.phone}.`,
      chips: ['Recommend shoes', 'Shipping info', 'Return policy', 'Contact Us']
    };
  }

  /* ------------------------------------------------------------------------
     WIDGET UI
     ------------------------------------------------------------------------ */
  function buildWidget() {
    const wrap = document.createElement('div');
    wrap.className = 'uabot-wrap';
    wrap.innerHTML = `
      <button class="uabot-launcher" id="uabotLauncher" aria-label="Open chat assistant">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="uabot-icon-chat"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="uabot-icon-close"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>

      <div class="uabot-panel" id="uabotPanel" role="dialog" aria-label="UA Shoes chat assistant">
        <div class="uabot-header">
          <div class="uabot-header-title">
            <span class="uabot-dot"></span>
            <div>
              <strong>UA. Assistant</strong>
              <small>Ask about shoes, sizing, delivery &amp; more</small>
            </div>
          </div>
          <button class="uabot-header-close" id="uabotClose" aria-label="Close chat">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>

        <div class="uabot-messages" id="uabotMessages"></div>

        <div class="uabot-chips" id="uabotChips"></div>

        <form class="uabot-inputrow" id="uabotForm">
          <input type="text" id="uabotInput" placeholder="Type your question…" autocomplete="off" aria-label="Type your question">
          <button type="submit" aria-label="Send">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
          </button>
        </form>
      </div>
    `;
    document.body.appendChild(wrap);
    return wrap;
  }

  function appendMessage(container, html, from) {
    const bubble = document.createElement('div');
    bubble.className = 'uabot-msg uabot-msg-' + from;
    bubble.innerHTML = html;
    container.appendChild(bubble);
    container.scrollTop = container.scrollHeight;
  }

  function setChips(container, chips, onPick) {
    container.innerHTML = '';
    (chips || []).forEach(label => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'uabot-chip';
      btn.textContent = label;
      btn.addEventListener('click', () => onPick(label));
      container.appendChild(btn);
    });
  }

  function initChatbot() {
    if (document.querySelector('.uabot-wrap')) return; // avoid double-init
    const wrap = buildWidget();

    const launcher = wrap.querySelector('#uabotLauncher');
    const panel = wrap.querySelector('#uabotPanel');
    const closeBtn = wrap.querySelector('#uabotClose');
    const messages = wrap.querySelector('#uabotMessages');
    const chips = wrap.querySelector('#uabotChips');
    const form = wrap.querySelector('#uabotForm');
    const input = wrap.querySelector('#uabotInput');

    let opened = false;

    function openPanel() {
      panel.classList.add('open');
      launcher.classList.add('open');
      opened = true;
      if (!messages.dataset.greeted) {
        messages.dataset.greeted = '1';
        appendMessage(messages, `Hi! 👋 I'm the UA. Shoes assistant. Ask me about products, sizing, delivery, payment, returns — or what to wear today based on the weather.`, 'bot');
        setChips(chips, ["What to wear today?", "Men's shoes", "Kids' shoes", 'Sports shoes'], handleUserText);
      }
      setTimeout(() => input.focus(), 150);
    }

    function closePanel() {
      panel.classList.remove('open');
      launcher.classList.remove('open');
      opened = false;
    }

    launcher.addEventListener('click', () => (opened ? closePanel() : openPanel()));
    closeBtn.addEventListener('click', closePanel);

    function handleUserText(text) {
      if (!text || !text.trim()) return;
      appendMessage(messages, escapeHTML(text), 'user');
      input.value = '';
      setChips(chips, [], handleUserText);

      // tiny "typing" delay for a more natural feel
      const typing = document.createElement('div');
      typing.className = 'uabot-msg uabot-msg-bot uabot-typing';
      typing.innerHTML = '<span></span><span></span><span></span>';
      messages.appendChild(typing);
      messages.scrollTop = messages.scrollHeight;

      setTimeout(async () => {
        typing.remove();
        const normalized = normalizeNumberSpacing(text.toLowerCase().trim());
        const reply = isWeatherIntent(normalized)
          ? await weatherReply()
          : getBotResponse(text);
        appendMessage(messages, reply.html, 'bot');
        setChips(chips, reply.chips, handleUserText);
      }, 350);
    }

    function escapeHTML(str) {
      const div = document.createElement('div');
      div.textContent = str;
      return div.innerHTML;
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      handleUserText(input.value);
    });
  }

  document.addEventListener('DOMContentLoaded', initChatbot);
})();
