
// =============================================
// HC COSITAS — APP.JS
// Catálogo conectado a Supabase
// =============================================

// --- Estado de la aplicación ---
let carrito = [];
let PRODUCTOS = [];
let CATEGORIAS = [];
let categoriaActual = 'todos';

// --- Inicialización ---
document.addEventListener('DOMContentLoaded', async () => {
    try {
        configurarTienda();
        setupCarrito();

        await cargarDatos();
    } catch (error) {
        console.error('Error al iniciar la tienda:', error);
    }
});

// --- Configuración de la tienda ---
function configurarTienda() {
    document.title = TIENDA.nombre;

    document.getElementById('site-logo').textContent = TIENDA.nombre;
    document.getElementById('hero-title').textContent = TIENDA.nombre;
    document.getElementById('hero-sub').textContent = TIENDA.descripcion;
    document.getElementById('hero-eyebrow').textContent = 'Bienvenidos a';

    document.getElementById('footer-text').textContent =
        `© ${new Date().getFullYear()} ${TIENDA.nombre} — Hecho con 💚`;
}

// --- Obtener datos desde Supabase ---
async function cargarDatos() {
    const grid = document.getElementById('productos-grid');

    grid.innerHTML = '<p>Cargando productos...</p>';

    // Consultar productos y sus categorías relacionadas
    const { data, error } = await supabaseClient
        .from('productos')
        .select(`
            id,
            nombre,
            descripcion,
            precio,
            categoria_id,
            imagen_url,
            stock,
            publicado,
            categorias (
                nombre
            )
        `)
        .eq('publicado', true)
        .order('id', { ascending: true });

    if (error) {
        console.error('Error al cargar productos:', error);
        grid.innerHTML = '<p>No fue posible cargar los productos.</p>';
        return;
    }

    // Consultar categorías activas
    const { data: categorias, error: errorCategorias } =
        await supabaseClient
            .from('categorias')
            .select('id, nombre')
            .eq('activa', true)
            .order('nombre');

    if (errorCategorias) {
        console.error('Error al cargar categorías:', errorCategorias);
        grid.innerHTML = '<p>No fue posible cargar las categorías.</p>';
        return;
    }

    CATEGORIAS = categorias || [];

    // Adaptar los datos de Supabase al formato de nuestra tienda
    PRODUCTOS = (data || []).map(producto => ({
        id: producto.id,
        nombre: producto.nombre,
        descripcion: producto.descripcion || '',
        precio: Number(producto.precio),
        categoria_id: producto.categoria_id,
        categoria: producto.categorias?.nombre || 'Sin categoría',
        imagen: producto.imagen_url || '',
        stock: producto.stock ?? 0
    }));

    console.log('Conexión exitosa con Supabase');
    console.log('Productos cargados:', PRODUCTOS);
    console.log('Categorías cargadas:', CATEGORIAS);

    renderFiltros();
    renderProductos(PRODUCTOS);
}

// --- Filtros por categoría ---
function renderFiltros() {
    const contenedor = document.getElementById('filtros');

    contenedor.innerHTML = '';

    // Botón para mostrar todos
    const botonTodos = document.createElement('button');

    botonTodos.className = 'filtro-btn active';
    botonTodos.dataset.cat = 'todos';
    botonTodos.textContent = 'Todos';

    botonTodos.addEventListener('click', () => filtrar('todos'));

    contenedor.appendChild(botonTodos);

    // Crear botones según las categorías activas
    CATEGORIAS.forEach(categoria => {
        const btn = document.createElement('button');

        btn.className = 'filtro-btn';
        btn.dataset.cat = String(categoria.id);
        btn.textContent = categoria.nombre;

        btn.addEventListener('click', () => filtrar(categoria.id));

        contenedor.appendChild(btn);
    });
}

// --- Filtrar productos ---
function filtrar(cat) {
    categoriaActual = cat;

    document.querySelectorAll('.filtro-btn').forEach(btn => {
        btn.classList.toggle(
            'active',
            btn.dataset.cat === String(cat)
        );
    });

    const filtrados = cat === 'todos'
        ? PRODUCTOS
        : PRODUCTOS.filter(p => p.categoria_id === cat);

    renderProductos(filtrados);
}

// --- Mostrar productos ---
function renderProductos(lista) {
    const grid = document.getElementById('productos-grid');

    grid.innerHTML = '';

    if (lista.length === 0) {
        grid.innerHTML = '<p>No hay productos disponibles en esta categoría.</p>';
        return;
    }

    lista.forEach(producto => {
        const enCarrito = carrito.find(i => i.id === producto.id);

        const card = document.createElement('article');
        card.className = 'producto-card';

        const imagen = producto.imagen || '';

        card.innerHTML = `
            <div class="producto-img-wrap">
                <img
                    src="${imagen}"
                    alt="${producto.nombre}"
                    loading="lazy"
                />
            </div>

            <div class="producto-info">
                <span class="producto-categoria">
                    ${producto.categoria}
                </span>

                <h3 class="producto-nombre">
                    ${producto.nombre}
                </h3>

                <p class="producto-desc">
                    ${producto.descripcion}
                </p>

                <div class="producto-footer">
                    <span class="producto-precio">
                        ${TIENDA.moneda}${formatPrecio(producto.precio)}
                    </span>

                    <button
                        class="agregar-btn ${enCarrito ? 'en-carrito' : ''}"
                        data-id="${producto.id}"
                        aria-label="Agregar ${producto.nombre} al carrito"
                    >
                        ${enCarrito
                            ? `✓ En carrito (${enCarrito.cantidad})`
                            : '+ Agregar'}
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
        carrito.push({
            ...producto,
            cantidad: 1
        });
    }

    actualizarUI();
    abrirCarrito();
}

function cambiarCantidad(id, delta) {
    const idx = carrito.findIndex(i => i.id === id);

    if (idx < 0) return;

    carrito[idx].cantidad += delta;

    if (carrito[idx].cantidad <= 0) {
        carrito.splice(idx, 1);
    }

    actualizarUI();
}

function eliminarItem(id) {
    carrito = carrito.filter(i => i.id !== id);
    actualizarUI();
}

function actualizarUI() {
    const total = carrito.reduce((s, i) => s + i.cantidad, 0);

    document.getElementById('cart-count').textContent = total;

    renderCartItems();

    document.querySelectorAll('.agregar-btn').forEach(btn => {
        const id = Number(btn.dataset.id);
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

// --- Mostrar artículos del carrito ---
function renderCartItems() {
    const contenedor = document.getElementById('cart-items');
    const footer = document.getElementById('cart-footer');

    if (carrito.length === 0) {
        contenedor.innerHTML =
            '<p class="cart-empty">Tu carrito está vacío</p>';

        footer.style.display = 'none';
        return;
    }

    footer.style.display = 'flex';

    contenedor.innerHTML = carrito.map(item => `
        <div class="cart-item">
            <img
                class="cart-item-img"
                src="${item.imagen}"
                alt="${item.nombre}"
            />

            <div class="cart-item-info">
                <p class="cart-item-nombre">${item.nombre}</p>

                <p class="cart-item-precio">
                    ${TIENDA.moneda}${formatPrecio(item.precio * item.cantidad)}
                </p>

                <div class="cart-item-controles">
                    <button
                        class="qty-btn"
                        data-id="${item.id}"
                        data-delta="-1"
                        aria-label="Quitar uno"
                    >−</button>

                    <span class="qty-num">${item.cantidad}</span>

                    <button
                        class="qty-btn"
                        data-id="${item.id}"
                        data-delta="1"
                        aria-label="Agregar uno"
                    >+</button>

                    <button
                        class="cart-item-remove"
                        data-id="${item.id}"
                        aria-label="Eliminar producto"
                    >Eliminar</button>
                </div>
            </div>
        </div>
    `).join('');

    contenedor.querySelectorAll('.qty-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            cambiarCantidad(
                Number(btn.dataset.id),
                Number(btn.dataset.delta)
            );
        });
    });

    contenedor.querySelectorAll('.cart-item-remove').forEach(btn => {
        btn.addEventListener('click', () => {
            eliminarItem(Number(btn.dataset.id));
        });
    });

    const totalPrecio = carrito.reduce(
        (s, i) => s + i.precio * i.cantidad,
        0
    );

    document.getElementById('cart-total-value').textContent =
        `${TIENDA.moneda}${formatPrecio(totalPrecio)}`;
}

// --- Configuración del carrito ---
function setupCarrito() {
    document.getElementById('cart-toggle')
        .addEventListener('click', abrirCarrito);

    document.getElementById('cart-close')
        .addEventListener('click', cerrarCarrito);

    document.getElementById('cart-overlay')
        .addEventListener('click', cerrarCarrito);

    document.getElementById('whatsapp-btn')
        .addEventListener('click', pedirPorWhatsApp);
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

// --- Pedidos por WhatsApp ---
function pedirPorWhatsApp() {
    if (carrito.length === 0) return;

    const lineas = carrito.map(item =>
        `• ${item.nombre} x${item.cantidad} — ${TIENDA.moneda}${formatPrecio(item.precio * item.cantidad)}`
    );

    const total = carrito.reduce(
        (s, i) => s + i.precio * i.cantidad,
        0
    );

    const mensaje = [
        '¡Hola! Me gustaría hacer el siguiente pedido:',
        '',
        ...lineas,
        '',
        `*Total: ${TIENDA.moneda}${formatPrecio(total)}*`,
        '',
        '¿Cómo puedo proceder con el pago? 😊'
    ].join('\n');

    const url =
        `https://wa.me/${TIENDA.whatsapp}?text=${encodeURIComponent(mensaje)}`;

    window.open(url, '_blank');
}

// --- Utilidades ---
function formatPrecio(n) {
    return Number(n).toLocaleString('es-CL');
}
