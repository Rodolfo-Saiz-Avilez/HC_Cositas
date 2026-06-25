// =============================================
//  APP.JS — Lógica de la tienda
//  No necesitas editar este archivo.
//  Edita productos.js para cambiar contenido.
// =============================================

// --- Estado del carrito ---
let carrito = []; // [{ id, nombre, precio, imagen, cantidad }]

// --- Inicialización ---
document.addEventListener('DOMContentLoaded', () => {
  // Aplicar config de TIENDA al HTML
  document.title = TIENDA.nombre;
  document.getElementById('site-logo').textContent = TIENDA.nombre;
  document.getElementById('hero-title').textContent = TIENDA.nombre;
  document.getElementById('hero-sub').textContent = TIENDA.descripcion;
  document.getElementById('hero-eyebrow').textContent = 'Bienvenidos a';
  document.getElementById('footer-text').textContent = `© ${new Date().getFullYear()} ${TIENDA.nombre} — Hecho con 💚`;

  renderFiltros();
  renderProductos(PRODUCTOS);
  setupCarrito();
});

// --- Filtros por categoría ---
function renderFiltros() {
  const contenedor = document.getElementById('filtros');
  const categorias = [...new Set(PRODUCTOS.map(p => p.categoria))];

  categorias.forEach(cat => {
    const btn = document.createElement('button');
    btn.className = 'filtro-btn';
    btn.dataset.cat = cat;
    btn.textContent = cat;
    btn.addEventListener('click', () => filtrar(cat));
    contenedor.appendChild(btn);
  });

  // Botón "Todos"
  contenedor.querySelector('[data-cat="todos"]')
    .addEventListener('click', () => filtrar('todos'));
}

function filtrar(cat) {
  // Actualizar botones activos
  document.querySelectorAll('.filtro-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.cat === cat);
  });

  const filtrados = cat === 'todos'
    ? PRODUCTOS
    : PRODUCTOS.filter(p => p.categoria === cat);

  renderProductos(filtrados);
}

// --- Render del grid de productos ---
function renderProductos(lista) {
  const grid = document.getElementById('productos-grid');
  grid.innerHTML = '';

  lista.forEach(producto => {
    const enCarrito = carrito.find(i => i.id === producto.id);

    const card = document.createElement('article');
    card.className = 'producto-card';
    card.innerHTML = `
      <div class="producto-img-wrap">
        <img src="${producto.imagen}" alt="${producto.nombre}" loading="lazy" />
      </div>
      <div class="producto-info">
        <span class="producto-categoria">${producto.categoria}</span>
        <h3 class="producto-nombre">${producto.nombre}</h3>
        <p class="producto-desc">${producto.descripcion}</p>
        <div class="producto-footer">
          <span class="producto-precio">${TIENDA.moneda}${formatPrecio(producto.precio)}</span>
          <button
            class="agregar-btn ${enCarrito ? 'en-carrito' : ''}"
            data-id="${producto.id}"
            aria-label="Agregar ${producto.nombre} al carrito"
          >
            ${enCarrito ? `✓ En carrito (${enCarrito.cantidad})` : '+ Agregar'}
          </button>
        </div>
      </div>
    `;

    card.querySelector('.agregar-btn').addEventListener('click', () => {
      agregarAlCarrito(producto);
    });

    grid.appendChild(card);
  });
}

// --- Lógica del carrito ---
function agregarAlCarrito(producto) {
  const idx = carrito.findIndex(i => i.id === producto.id);
  if (idx >= 0) {
    carrito[idx].cantidad++;
  } else {
    carrito.push({ ...producto, cantidad: 1 });
  }
  actualizarUI();
  abrirCarrito();
}

function cambiarCantidad(id, delta) {
  const idx = carrito.findIndex(i => i.id === id);
  if (idx < 0) return;
  carrito[idx].cantidad += delta;
  if (carrito[idx].cantidad <= 0) carrito.splice(idx, 1);
  actualizarUI();
}

function eliminarItem(id) {
  carrito = carrito.filter(i => i.id !== id);
  actualizarUI();
}

function actualizarUI() {
  // Contador en el header
  const total = carrito.reduce((s, i) => s + i.cantidad, 0);
  document.getElementById('cart-count').textContent = total;

  // Items en el drawer
  renderCartItems();

  // Actualizar botones en el grid (sin re-renderizar todo)
  document.querySelectorAll('.agregar-btn').forEach(btn => {
    const id = parseInt(btn.dataset.id);
    const item = carrito.find(i => i.id === id);
    if (item) {
      btn.classList.add('en-carrito');
      btn.textContent = `✓ En carrito (${item.cantidad})`;
    } else {
      btn.classList.remove('en-carrito');
      btn.textContent = '+ Agregar';
    }
  });
}

function renderCartItems() {
  const contenedor = document.getElementById('cart-items');
  const footer = document.getElementById('cart-footer');

  if (carrito.length === 0) {
    contenedor.innerHTML = '<p class="cart-empty">Tu carrito está vacío</p>';
    footer.style.display = 'none';
    return;
  }

  footer.style.display = 'flex';

  contenedor.innerHTML = carrito.map(item => `
    <div class="cart-item">
      <img class="cart-item-img" src="${item.imagen}" alt="${item.nombre}" />
      <div class="cart-item-info">
        <p class="cart-item-nombre">${item.nombre}</p>
        <p class="cart-item-precio">${TIENDA.moneda}${formatPrecio(item.precio * item.cantidad)}</p>
        <div class="cart-item-controles">
          <button class="qty-btn" data-id="${item.id}" data-delta="-1" aria-label="Quitar uno">−</button>
          <span class="qty-num">${item.cantidad}</span>
          <button class="qty-btn" data-id="${item.id}" data-delta="1" aria-label="Agregar uno">+</button>
          <button class="cart-item-remove" data-id="${item.id}" aria-label="Eliminar producto">Eliminar</button>
        </div>
      </div>
    </div>
  `).join('');

  // Eventos de los controles
  contenedor.querySelectorAll('.qty-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      cambiarCantidad(parseInt(btn.dataset.id), parseInt(btn.dataset.delta));
    });
  });
  contenedor.querySelectorAll('.cart-item-remove').forEach(btn => {
    btn.addEventListener('click', () => {
      eliminarItem(parseInt(btn.dataset.id));
    });
  });

  // Total
  const totalPrecio = carrito.reduce((s, i) => s + i.precio * i.cantidad, 0);
  document.getElementById('cart-total-value').textContent =
    `${TIENDA.moneda}${formatPrecio(totalPrecio)}`;
}

// --- Abrir / cerrar carrito ---
function setupCarrito() {
  document.getElementById('cart-toggle').addEventListener('click', abrirCarrito);
  document.getElementById('cart-close').addEventListener('click', cerrarCarrito);
  document.getElementById('cart-overlay').addEventListener('click', cerrarCarrito);
  document.getElementById('whatsapp-btn').addEventListener('click', pedirPorWhatsApp);
}

function abrirCarrito() {
  document.getElementById('cart-drawer').classList.add('open');
  document.getElementById('cart-overlay').classList.add('visible');
  document.body.style.overflow = 'hidden';
}

function cerrarCarrito() {
  document.getElementById('cart-drawer').classList.remove('open');
  document.getElementById('cart-overlay').classList.remove('visible');
  document.body.style.overflow = '';
}

// --- WhatsApp ---
function pedirPorWhatsApp() {
  if (carrito.length === 0) return;

  const lineas = carrito.map(item =>
    `• ${item.nombre} x${item.cantidad} — ${TIENDA.moneda}${formatPrecio(item.precio * item.cantidad)}`
  );

  const total = carrito.reduce((s, i) => s + i.precio * i.cantidad, 0);

  const mensaje = [
    `¡Hola! Me gustaría hacer el siguiente pedido:`,
    ``,
    ...lineas,
    ``,
    `*Total: ${TIENDA.moneda}${formatPrecio(total)}*`,
    ``,
    `¿Cómo puedo proceder con el pago? 😊`
  ].join('\n');

  const url = `https://wa.me/${TIENDA.whatsapp}?text=${encodeURIComponent(mensaje)}`;
  window.open(url, '_blank');
}

// --- Utilidades ---
function formatPrecio(n) {
  return n.toLocaleString('es-CL');
}