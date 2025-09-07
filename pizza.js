/* Interactivity for Pizzeria site */
(function () {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  // Year in footer
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // Theme handling with localStorage, system preference, and explicit override
  const html = document.documentElement;
  const savedTheme = localStorage.getItem('theme');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const initialTheme = savedTheme || (prefersDark ? 'dark' : 'light');
  setTheme(initialTheme);

  function setTheme(mode) {
    html.classList.remove('is-dark', 'is-light');
    const className = mode === 'dark' ? 'is-dark' : 'is-light';
    html.classList.add(className);
    localStorage.setItem('theme', mode);
    const toggle = $('#themeToggle');
    if (toggle) toggle.textContent = mode === 'dark' ? '🌙' : '☀️';
  }

  const themeToggle = $('#themeToggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const next = html.classList.contains('is-dark') ? 'light' : 'dark';
      setTheme(next);
    });
  }

  // Smooth scroll for in-page links (in addition to CSS smooth behavior)
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (!id || id === '#') return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      history.pushState(null, '', id);
    });
  });

  // Persistent cart helpers
  function getCart() {
    try {
      const raw = localStorage.getItem('cart');
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }
  function setCart(next) {
    localStorage.setItem('cart', JSON.stringify(next));
    updateCartCount(next);
  }
  function updateCartCount(cart = getCart()) {
    const cartCount = $('#cartCount');
    if (cartCount) cartCount.textContent = String(cart.reduce((n, i) => n + i.qty, 0));
  }
  function formatCurrency(n) { return `$${n.toFixed(2)}`; }

  // Filtering on menu pages
  const chips = $$('.chip');
  const cards = $$('.pizza-card');
  if (chips.length && cards.length) {
    chips.forEach((chip) => {
      chip.addEventListener('click', () => {
        chips.forEach((c) => c.classList.remove('is-active'));
        chip.classList.add('is-active');
        const filter = chip.dataset.filter || 'all';
        cards.forEach((card) => {
          const cat = card.dataset.category || 'all';
          const visible = filter === 'all' || filter === cat;
          card.style.display = visible ? '' : 'none';
        });
      });
    });
  }

  // Drawer elements (may be absent on some pages)
  const cartButton = $('#cartButton');
  const cartDrawer = $('#cartDrawer');
  const closeCart = $('#closeCart');
  const cartItems = $('#cartItems');
  const cartSubtotal = $('#cartSubtotal');
  const checkoutButton = $('#checkoutButton');

  function openCart() {
    if (!cartDrawer) return;
    cartDrawer.classList.add('is-open');
    cartDrawer.setAttribute('aria-hidden', 'false');
  }
  function closeCartDrawer() {
    if (!cartDrawer) return;
    cartDrawer.classList.remove('is-open');
    cartDrawer.setAttribute('aria-hidden', 'true');
  }
  cartButton && cartButton.addEventListener('click', openCart);
  closeCart && closeCart.addEventListener('click', closeCartDrawer);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCartDrawer(); });

  // Render drawer cart
  function renderCartDrawer() {
    if (!cartItems) return;
    const cart = getCart();
    cartItems.innerHTML = '';
    let subtotal = 0;
    cart.forEach((item, index) => {
      subtotal += item.price * item.qty;
      const li = document.createElement('li');
      li.className = 'cart-item';
      li.innerHTML = `
        <span>${item.name} × ${item.qty}</span>
        <span>${formatCurrency(item.price * item.qty)}</span>
        <button aria-label="Remove" data-index="${index}" class="icon-button">✕</button>
      `;
      cartItems.appendChild(li);
    });
    if (cartSubtotal) cartSubtotal.textContent = formatCurrency(subtotal);

    $$('.cart-item button', cartItems).forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-index'));
        if (!Number.isNaN(idx)) {
          const next = getCart();
          next.splice(idx, 1);
          setCart(next);
          renderCartDrawer();
        }
      });
    });
  }

  // Add to cart buttons
  function bindOrderButtons() {
    $$('.order-button').forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = btn.closest('.pizza-card');
        if (!card) return;
        const name = card.dataset.name || 'Pizza';
        const price = Number(card.dataset.price || '0');
        const next = getCart();
        const existing = next.find((i) => i.name === name);
        if (existing) existing.qty += 1; else next.push({ name, price, qty: 1 });
        setCart(next);
        renderCartDrawer();
        openCart();
        btn.animate([
          { transform: 'scale(1)' },
          { transform: 'scale(0.96)' },
          { transform: 'scale(1)' }
        ], { duration: 160, easing: 'ease-out' });
      });
    });
  }
  bindOrderButtons();

  checkoutButton && checkoutButton.addEventListener('click', () => {
    const cart = getCart();
    if (!cart.length) return alert('Your cart is empty.');
    window.location.href = 'checkout.html';
  });

  // Cart page rendering
  function renderCartPage() {
    const container = $('#cartPageItems');
    if (!container) return;
    const subtotalEl = $('#cartPageSubtotal');
    const totalEl = $('#cartPageTotal');
    const emptyState = $('#cartEmpty');
    const checkoutCta = $('#cartPageCheckout');

    function refresh() {
      const cart = getCart();
      container.innerHTML = '';
      let subtotal = 0;
      if (!cart.length) {
        emptyState && (emptyState.style.display = 'block');
        checkoutCta && (checkoutCta.disabled = true);
      } else {
        emptyState && (emptyState.style.display = 'none');
        checkoutCta && (checkoutCta.disabled = false);
      }
      cart.forEach((item, idx) => {
        const row = document.createElement('div');
        row.className = 'line-item';
        row.innerHTML = `
          <span class="name">${item.name}</span>
          <div class="qty">
            <button class="icon-button" data-action="dec" data-idx="${idx}">−</button>
            <input type="number" min="1" value="${item.qty}" data-idx="${idx}" aria-label="Quantity" />
            <button class="icon-button" data-action="inc" data-idx="${idx}">+</button>
          </div>
          <span class="price">${formatCurrency(item.price)}</span>
          <span class="total">${formatCurrency(item.price * item.qty)}</span>
          <button class="icon-button" data-action="remove" data-idx="${idx}">✕</button>
        `;
        container.appendChild(row);
        subtotal += item.price * item.qty;
      });
      subtotalEl && (subtotalEl.textContent = formatCurrency(subtotal));
      totalEl && (totalEl.textContent = formatCurrency(subtotal));
    }

    container.addEventListener('click', (e) => {
      const target = e.target;
      if (!(target instanceof HTMLElement)) return;
      const action = target.getAttribute('data-action');
      const idx = Number(target.getAttribute('data-idx'));
      if (Number.isNaN(idx)) return;
      const cart = getCart();
      const item = cart[idx];
      if (!item) return;
      if (action === 'inc') item.qty += 1;
      if (action === 'dec') item.qty = Math.max(1, item.qty - 1);
      if (action === 'remove') cart.splice(idx, 1);
      setCart(cart);
      refresh();
    });

    container.addEventListener('change', (e) => {
      const target = e.target;
      if (!(target instanceof HTMLInputElement)) return;
      const idx = Number(target.getAttribute('data-idx'));
      const val = Math.max(1, Number(target.value) || 1);
      const cart = getCart();
      if (cart[idx]) cart[idx].qty = val;
      setCart(cart);
      refresh();
    });

    const checkoutBtn = $('#cartPageCheckout');
    checkoutBtn && checkoutBtn.addEventListener('click', () => {
      const cart = getCart();
      if (!cart.length) return;
      window.location.href = 'checkout.html';
    });

    refresh();
  }
  renderCartPage();

  // Checkout page
  function renderCheckoutPage() {
    const form = $('#checkoutForm');
    if (!form) return;
    const summary = $('#checkoutSummary');
    const subtotalEl = $('#checkoutSubtotal');
    const totalEl = $('#checkoutTotal');

    function populateSummary() {
      const cart = getCart();
      summary.innerHTML = '';
      let subtotal = 0;
      cart.forEach((item) => {
        const li = document.createElement('li');
        li.textContent = `${item.name} × ${item.qty} — ${formatCurrency(item.price * item.qty)}`;
        summary.appendChild(li);
        subtotal += item.price * item.qty;
      });
      subtotalEl.textContent = formatCurrency(subtotal);
      totalEl.textContent = formatCurrency(subtotal);
    }
    populateSummary();

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const order = {
        id: 'PX' + Math.floor(Math.random() * 1e6).toString().padStart(6, '0'),
        createdAt: new Date().toISOString(),
        customer: {
          name: String(fd.get('name') || ''),
          email: String(fd.get('email') || ''),
          address: String(fd.get('address') || ''),
          city: String(fd.get('city') || ''),
          postcode: String(fd.get('postcode') || ''),
        },
        items: getCart(),
      };
      sessionStorage.setItem('lastOrder', JSON.stringify(order));
      localStorage.removeItem('cart');
      updateCartCount([]);
      window.location.href = 'success.html';
    });
  }
  renderCheckoutPage();

  // Success page
  function renderSuccessPage() {
    const box = $('#successBox');
    if (!box) return;
    const raw = sessionStorage.getItem('lastOrder');
    if (!raw) {
      box.innerHTML = '<p>No recent order. <a href="pizza.html#menu">Start an order</a>.</p>';
      return;
    }
    const order = JSON.parse(raw);
    $('#orderId').textContent = order.id;
    const list = $('#successItems');
    list.innerHTML = '';
    let subtotal = 0;
    order.items.forEach((item) => {
      const li = document.createElement('li');
      li.textContent = `${item.name} × ${item.qty} — ${formatCurrency(item.price * item.qty)}`;
      list.appendChild(li);
      subtotal += item.price * item.qty;
    });
    $('#successTotal').textContent = formatCurrency(subtotal);
  }
  renderSuccessPage();

  // Initial paint
  updateCartCount();
  renderCartDrawer();
})();

