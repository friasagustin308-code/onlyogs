/* ============================================
   OnlyOG's — app.js
   Catálogo, carrito, checkout y seguimiento.
   Persistencia: localStorage (sin backend).
   ============================================ */

/* ---------- CATÁLOGO DE PRODUCTOS ---------- */
const PRODUCTS = [
  { id:'og-001', name:'Hoodie Blackout',     price:34999, oldPrice:null,  tag:'NUEVO',   tone:'tone-2', category:'hoodies',   sizes:['S','M','L','XL'], colors:[{n:'Negro',h:'#1A1A1A'}] , desc:'Hoodie oversized en algodón pesado 380gsm. Capucha forrada, bolsillo canguro y puños acanalados. Calce relajado, ideal para layering.' },
  { id:'og-002', name:'Tee Riot Red',         price:14999, oldPrice:19999,tag:'OFERTA',  tone:'tone-1', category:'remeras',   sizes:['S','M','L','XL'], colors:[{n:'Rojo',h:'#FF3B1D'},{n:'Negro',h:'#1A1A1A'}], desc:'Remera de algodón premium 220gsm con estampa frontal. Corte boxy, cuello reforzado. Unisex, calce true to size.' },
  { id:'og-003', name:'Cargo Pants Steel',    price:42999, oldPrice:null,  tag:'NUEVO',   tone:'tone-3', category:'pantalones',sizes:['S','M','L','XL'], colors:[{n:'Steel',h:'#2B3A4A'}], desc:'Pantalón cargo con 6 bolsillos funcionales, cintura ajustable y tobillo elastizado. Tela ripstop resistente.' },
  { id:'og-004', name:'Bomber Earth',         price:54999, oldPrice:null,  tag:null,      tone:'tone-4', category:'camperas',  sizes:['M','L','XL'],      colors:[{n:'Tierra',h:'#4A3A2B'}], desc:'Bomber jacket acolchada, forro interno térmico, puños y cuello en rib. Cierre frontal metálico.' },
  { id:'og-005', name:'Tee Maroon Fade',      price:13999, oldPrice:null,  tag:null,      tone:'tone-5', category:'remeras',   sizes:['S','M','L'],       colors:[{n:'Maroon',h:'#3A1A2B'}], desc:'Remera tie-dye degradé. Algodón 100% peinado, estampa de alta durabilidad.' },
  { id:'og-006', name:'Cap Bone Classic',     price:11999, oldPrice:null,  tag:null,      tone:'tone-6', category:'accesorios',sizes:['Único'],          colors:[{n:'Bone',h:'#F4F4F0'}], desc:'Gorra six-panel bordada, visera curva, cierre ajustable trasero.' },
  { id:'og-007', name:'Hoodie Forest',        price:36999, oldPrice:44999, tag:'OFERTA',  tone:'tone-7', category:'hoodies',   sizes:['S','M','L','XL'],  colors:[{n:'Forest',h:'#1A4A3A'}], desc:'Hoodie premium con bordado en pecho. Algodón orgánico 400gsm, capucha tipo box.' },
  { id:'og-008', name:'Joggers Crimson',      price:31999, oldPrice:null,  tag:'NUEVO',   tone:'tone-8', category:'pantalones',sizes:['S','M','L','XL'], colors:[{n:'Crimson',h:'#4A1A1A'}], desc:'Jogger ajustado en tobillo, cintura elastizada con cordón, bolsillos laterales con cierre.' },
];

const CATEGORIES = [
  { id:'todos', label:'Todos' },
  { id:'hoodies', label:'Hoodies' },
  { id:'remeras', label:'Remeras' },
  { id:'pantalones', label:'Pantalones' },
  { id:'camperas', label:'Camperas' },
  { id:'accesorios', label:'Accesorios' },
];

const SHIPPING_COST = 4500;
const FREE_SHIPPING_THRESHOLD = 60000;

/* ---------- HELPERS ---------- */
function formatPrice(n) {
  return '$' + n.toLocaleString('es-AR');
}
function findProduct(id) {
  return PRODUCTS.find(p => p.id === id);
}
function escapeHtml(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

/* ---------- CARRITO (localStorage) ---------- */
const CART_KEY = 'onlyogs_cart';

function getCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch(e) { return []; }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartCount();
}

function addToCart(productId, size, color, qty = 1) {
  const cart = getCart();
  const existing = cart.find(i => i.productId === productId && i.size === size && i.color === color);
  if (existing) {
    existing.qty += qty;
  } else {
    cart.push({ productId, size, color, qty, addedAt: Date.now() });
  }
  saveCart(cart);
  showToast('Agregado al carrito ✓');
}

function removeFromCart(index) {
  const cart = getCart();
  cart.splice(index, 1);
  saveCart(cart);
  if (typeof renderCartDrawer === 'function') renderCartDrawer();
  if (typeof renderCartPage === 'function') renderCartPage();
}

function updateCartQty(index, delta) {
  const cart = getCart();
  if (!cart[index]) return;
  cart[index].qty = Math.max(1, cart[index].qty + delta);
  saveCart(cart);
  if (typeof renderCartDrawer === 'function') renderCartDrawer();
  if (typeof renderCartPage === 'function') renderCartPage();
}

function getCartTotal() {
  const cart = getCart();
  return cart.reduce((sum, item) => {
    const p = findProduct(item.productId);
    return sum + (p ? p.price * item.qty : 0);
  }, 0);
}

function getCartCount() {
  return getCart().reduce((sum, i) => sum + i.qty, 0);
}

function updateCartCount() {
  document.querySelectorAll('.nav-cart-count').forEach(el => {
    el.textContent = getCartCount();
  });
}

/* ---------- CART DRAWER (presente en todas las páginas) ---------- */
function renderCartDrawer() {
  const cart = getCart();
  const itemsEl = document.getElementById('cartItems');
  const footerEl = document.getElementById('cartFooter');
  if (!itemsEl) return;

  if (!cart.length) {
    itemsEl.innerHTML = '<div class="cart-empty">Tu carrito está vacío.<br><br><a href="productos.html" style="color:var(--acid);text-decoration:underline;">Ver productos →</a></div>';
    if (footerEl) footerEl.style.display = 'none';
    return;
  }

  if (footerEl) footerEl.style.display = 'block';

  itemsEl.innerHTML = cart.map((item, idx) => {
    const p = findProduct(item.productId);
    if (!p) return '';
    return `
      <div class="cart-item">
        <div class="cart-item-img ${p.tone}">${p.name.split(' ')[0]}</div>
        <div>
          <div class="cart-item-name">${escapeHtml(p.name)}</div>
          <div class="cart-item-meta">Talle ${escapeHtml(item.size)} · ${escapeHtml(item.color)}</div>
          <div class="cart-item-qty">
            <button class="qty-btn" onclick="updateCartQty(${idx},-1)">−</button>
            <span>${item.qty}</span>
            <button class="qty-btn" onclick="updateCartQty(${idx},1)">+</button>
          </div>
        </div>
        <div>
          <div class="cart-item-price">${formatPrice(p.price * item.qty)}</div>
          <button class="cart-item-remove" onclick="removeFromCart(${idx})">Quitar</button>
        </div>
      </div>
    `;
  }).join('');

  const subtotalEl = document.getElementById('cartSubtotal');
  if (subtotalEl) subtotalEl.textContent = formatPrice(getCartTotal());
}

function openCart() {
  document.getElementById('cartOverlay')?.classList.add('open');
  document.getElementById('cartDrawer')?.classList.add('open');
  renderCartDrawer();
}
function closeCart() {
  document.getElementById('cartOverlay')?.classList.remove('open');
  document.getElementById('cartDrawer')?.classList.remove('open');
}

/* ---------- TOAST ---------- */
function showToast(msg) {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

/* ---------- PEDIDOS / ENVÍOS (localStorage) ---------- */
const ORDERS_KEY = 'onlyogs_orders';

function getOrders() {
  try {
    const raw = localStorage.getItem(ORDERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch(e) { return []; }
}

function saveOrders(orders) {
  localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
}

function generateTrackingCode(carrier) {
  const prefix = carrier === 'andreani' ? 'AND' : 'OCA';
  const num = Math.floor(100000000 + Math.random() * 900000000);
  return `${prefix}-${num}`;
}

function createOrder({ customer, paymentMethod, carrier }) {
  const cart = getCart();
  const total = getCartTotal();
  const shipping = total >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_COST;
  const trackingCode = generateTrackingCode(carrier);
  const orderId = 'OG' + Date.now().toString().slice(-8);

  const order = {
    orderId,
    trackingCode,
    carrier,
    customer,
    paymentMethod,
    items: cart,
    subtotal: total,
    shipping,
    total: total + shipping,
    status: 'pendiente',
    createdAt: new Date().toISOString(),
    timeline: [
      { step: 'Pedido confirmado', date: new Date().toISOString(), done: true },
      { step: 'Preparando paquete', date: null, done: false },
      { step: 'Despachado', date: null, done: false },
      { step: 'En camino', date: null, done: false },
      { step: 'Entregado', date: null, done: false },
    ]
  };

  const orders = getOrders();
  orders.unshift(order);
  saveOrders(orders);

  localStorage.setItem(CART_KEY, JSON.stringify([]));
  localStorage.setItem('onlyogs_last_order', orderId);

  return order;
}

function findOrderByTracking(code) {
  return getOrders().find(o => o.trackingCode.toLowerCase() === code.toLowerCase().trim());
}

/* ---------- NAV ACTIVE LINK ---------- */
function setActiveNav() {
  const page = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a').forEach(link => {
    if (link.getAttribute('href') === page) link.classList.add('active');
  });
}

/* ---------- INIT GLOBAL ---------- */
document.addEventListener('DOMContentLoaded', () => {
  updateCartCount();
  setActiveNav();

  document.getElementById('cartOverlay')?.addEventListener('click', closeCart);
  document.getElementById('cartCloseBtn')?.addEventListener('click', closeCart);
  document.querySelectorAll('[data-open-cart]').forEach(btn => {
    btn.addEventListener('click', openCart);
  });
});