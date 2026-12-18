/* =====================================================
   PANEL ADMIN — solo interfaz (aún sin Supabase)
===================================================== */
document.addEventListener('DOMContentLoaded', () => {

    /* 1. Navegación entre secciones */
    const links = document.querySelectorAll('.sidebar-link[data-section]');
    const sections = document.querySelectorAll('.admin-section');
    const sidebar = document.getElementById('admin-sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');

    const showSection = (name) => {
        sections.forEach((s) => s.classList.toggle('active', s.id === `sec-${name}`));
        links.forEach((l) => l.classList.toggle('active', l.dataset.section === name));
        closeSidebar();
        window.scrollTo({ top: 0 });
    };

    links.forEach((link) => {
        link.addEventListener('click', () => {
            showSection(link.dataset.section);
            history.replaceState(null, '', `#${link.dataset.section}`);
        });
    });

    const initial = location.hash.replace('#', '');
    if (document.getElementById(`sec-${initial}`)) showSection(initial);

    /* 2. Sidebar móvil */
    const openSidebar = () => { sidebar.classList.add('open'); backdrop.classList.add('show'); };
    function closeSidebar() { sidebar.classList.remove('open'); backdrop.classList.remove('show'); }

    document.getElementById('sidebar-open')?.addEventListener('click', openSidebar);
    backdrop.addEventListener('click', closeSidebar);

    /* 3. Modo noche (misma clave que el sitio principal) */
    const themeToggle = document.getElementById('themeToggle');
    const themeLabel = document.getElementById('themeLabel');
    const htmlEl = document.documentElement;

    const applyTheme = (theme) => {
        htmlEl.setAttribute('data-theme', theme);
        localStorage.setItem('alonails-theme', theme);
        themeToggle.querySelector('i').className = theme === 'dark' ? 'ph ph-sun' : 'ph ph-moon';
        themeLabel.textContent = theme === 'dark' ? 'Modo día' : 'Modo noche';
    };

    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(localStorage.getItem('alonails-theme') || (prefersDark ? 'dark' : 'light'));

    themeToggle.addEventListener('click', () => {
        applyTheme(htmlEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });

    /* 3.1 Cerrar sesión (Supabase Auth) */
    const logoutBtn = document.getElementById('logout-btn');
    const logoutLabel = document.getElementById('logout-label');

    logoutBtn.addEventListener('click', async () => {
        logoutBtn.disabled = true;
        logoutLabel.textContent = 'Cerrando sesión…';

        try {
            const { error } = await db.auth.signOut();
            if (error) console.error('Error al cerrar sesión:', error);
        } catch (err) {
            console.error('No se pudo contactar con Supabase:', err);
        }

        // replace() evita que el botón "atrás" regrese al panel
        window.location.replace('index.html');
    });

    /* 4. Vista previa de la barra de anuncios */
    const text = document.getElementById('announce-text');
    const count = document.getElementById('announce-count');
    const previewText = document.getElementById('announce-preview-text');
    const previewBar = document.getElementById('announce-preview');
    const active = document.getElementById('announce-active');

    const syncAnnounce = () => {
        count.textContent = text.value.length;
        previewText.textContent = text.value.trim() || 'Escribe tu anuncio…';
    };

    text.addEventListener('input', syncAnnounce);
    active.addEventListener('change', () => previewBar.classList.toggle('is-off', !active.checked));
    syncAnnounce();

    /* 6. Modales: textos según el botón que los abre */
    document.getElementById('workModal').addEventListener('show.bs.modal', (e) => {
        const btn = e.relatedTarget;
        const editing = btn?.dataset.mode === 'edit';
        document.getElementById('workModalTitle').textContent = editing ? 'Editar trabajo' : 'Agregar trabajo';
        document.getElementById('work-name').value = editing ? btn.dataset.name : '';
    });

    document.getElementById('deleteModal').addEventListener('show.bs.modal', (e) => {
        const btn = e.relatedTarget;
        document.getElementById('delete-kind').textContent = btn?.dataset.kind || 'elemento';
        document.getElementById('delete-name').textContent = btn?.dataset.name || '';
    });

    /* 7. Confirmar eliminación: cada módulo define AloAdmin.onDelete */
    window.AloAdmin = window.AloAdmin || { onDelete: null };

    const deleteModalEl = document.getElementById('deleteModal');
    const deleteConfirm = document.getElementById('delete-confirm');

    deleteConfirm.addEventListener('click', async () => {
        deleteConfirm.disabled = true;
        deleteConfirm.textContent = 'Eliminando…';
        try {
            if (typeof window.AloAdmin.onDelete === 'function') await window.AloAdmin.onDelete();
        } finally {
            deleteConfirm.disabled = false;
            deleteConfirm.textContent = 'Sí, eliminar';
            bootstrap.Modal.getInstance(deleteModalEl)?.hide();
        }
    });

    deleteModalEl.addEventListener('hidden.bs.modal', () => { window.AloAdmin.onDelete = null; });
});