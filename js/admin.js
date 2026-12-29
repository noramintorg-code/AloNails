/* =====================================================
   PANEL ADMIN — AloNails
===================================================== */
document.addEventListener('DOMContentLoaded', () => {
    const sections = document.querySelectorAll('.admin-section');
    const sidebarLinks = document.querySelectorAll('.sidebar-link[data-section]');
    const tabbarItems = document.querySelectorAll('.tabbar-item[data-section]');
    const tabbarMore = document.getElementById('tabbar-more');
    const sidebar = document.getElementById('admin-sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');

    const secondarySections = new Set(['resenas', 'anuncio', 'configuracion']);

    /* 1. Sidebar móvil / tablet */
    const openSidebar = () => {
        sidebar?.classList.add('open');
        backdrop?.classList.add('show');
        document.body.style.overflow = 'hidden';
    };

    const closeSidebar = () => {
        sidebar?.classList.remove('open');
        backdrop?.classList.remove('show');
        document.body.style.overflow = '';
    };

    document.getElementById('sidebar-open')?.addEventListener('click', openSidebar);
    tabbarMore?.addEventListener('click', openSidebar);
    backdrop?.addEventListener('click', closeSidebar);

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && sidebar?.classList.contains('open')) {
            closeSidebar();
        }
    });

    /* 2. Navegación entre secciones (Sidebar, Tabbar, KPIs y Accesos rápidos) */
    const showSection = (name, updateHash = true) => {
        const target = document.getElementById(`sec-${name}`);
        if (!target) return;

        sections.forEach((s) => s.classList.toggle('active', s === target));
        sidebarLinks.forEach((l) => l.classList.toggle('active', l.dataset.section === name));
        tabbarItems.forEach((t) => t.classList.toggle('active', t.dataset.section === name));

        // Resalta "Más" en móvil si la sección activa está dentro del drawer
        tabbarMore?.classList.toggle('active', secondarySections.has(name));

        if (updateHash) {
            history.replaceState(null, '', `#${name}`);
        }

        closeSidebar();
        window.scrollTo({ top: 0, behavior: 'instant' });
    };

    // Delegación: cualquier botón con data-section navega (sidebar, tabbar, KPIs, avatar, "Ver todas")
    document.addEventListener('click', (e) => {
        const trigger = e.target.closest('[data-section]');
        if (!trigger) return;
        showSection(trigger.dataset.section);
    });

    // Inicia en el hash si existe; de lo contrario, siempre abre en Dashboard
    const initial = location.hash.replace('#', '');
    if (initial && document.getElementById(`sec-${initial}`)) {
        showSection(initial, false);
    } else {
        showSection('dashboard', false);
    }

    // Soporta navegación con botón atrás/adelante si cambia el hash
    window.addEventListener('hashchange', () => {
        const next = location.hash.replace('#', '') || 'dashboard';
        if (document.getElementById(`sec-${next}`)) showSection(next, false);
    });

    /* 2.1 Fecha ejecutiva en el topbar */
    const topbarDate = document.getElementById('topbar-date');
    if (topbarDate) {
        const formatted = new Intl.DateTimeFormat('es-MX', {
            weekday: 'long',
            day: 'numeric',
            month: 'long'
        }).format(new Date());
        topbarDate.textContent = formatted.charAt(0).toUpperCase() + formatted.slice(1);
    }

    /* 2.2 Sincronización rápida de KPIs en Dashboard */
    const kpiPortafolio = document.getElementById('kpi-portafolio');
    const syncPortfolioKpi = () => {
        if (!kpiPortafolio) return;
        const visibleCards = document.querySelectorAll('#sec-portafolio .work-card:not(.is-hidden)').length;
        kpiPortafolio.textContent = visibleCards;
    };
    syncPortfolioKpi();

    // Sincroniza automáticamente el KPI de reseñas cuando admin-reviews.js actualiza #count-visible
    const countVisible = document.getElementById('count-visible');
    const kpiResenas = document.getElementById('kpi-resenas');
    if (countVisible && kpiResenas) {
        const syncReviewsKpi = () => { kpiResenas.textContent = countVisible.textContent || '0'; };
        syncReviewsKpi();
        new MutationObserver(syncReviewsKpi).observe(countVisible, { childList: true, characterData: true, subtree: true });
    }

    /* 3. Modo noche (misma clave que el sitio principal) */
    const themeToggle = document.getElementById('themeToggle');
    const themeLabel = document.getElementById('themeLabel');
    const htmlEl = document.documentElement;

    const applyTheme = (theme) => {
        htmlEl.setAttribute('data-theme', theme);
        localStorage.setItem('alonails-theme', theme);
        const icon = themeToggle?.querySelector('i');
        if (icon) icon.className = theme === 'dark' ? 'ph ph-sun' : 'ph ph-moon';
        if (themeLabel) themeLabel.textContent = theme === 'dark' ? 'Modo día' : 'Modo noche';
    };

    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(localStorage.getItem('alonails-theme') || (prefersDark ? 'dark' : 'light'));

    themeToggle?.addEventListener('click', () => {
        applyTheme(htmlEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });

    /* 3.1 Cerrar sesión (Supabase Auth) */
    const logoutBtn = document.getElementById('logout-btn');
    const logoutLabel = document.getElementById('logout-label');

    logoutBtn?.addEventListener('click', async () => {
        logoutBtn.disabled = true;
        if (logoutLabel) logoutLabel.textContent = 'Cerrando sesión…';

        try {
            if (typeof db !== 'undefined' && db?.auth) {
                const { error } = await db.auth.signOut();
                if (error) console.error('Error al cerrar sesión:', error);
            }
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

    if (text && count && previewText && previewBar && active) {
        const syncAnnounce = () => {
            count.textContent = text.value.length;
            previewText.textContent = text.value.trim() || 'Escribe tu anuncio…';
        };

        text.addEventListener('input', syncAnnounce);
        active.addEventListener('change', () => previewBar.classList.toggle('is-off', !active.checked));
        syncAnnounce();
    }

    /* 5. Tabs genéricos para Agendas y Cotizaciones (UI) */
    document.querySelectorAll('#sec-agendas .tab, #sec-cotizaciones .tab').forEach((tab) => {
        tab.addEventListener('click', () => {
            const group = tab.closest('.tabs');
            group?.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t === tab));
        });
    });

    /* 6. Modales: textos según el botón que los abre */
    const workModalEl = document.getElementById('workModal');
    workModalEl?.addEventListener('show.bs.modal', (e) => {
        const btn = e.relatedTarget;
        const editing = btn?.dataset.mode === 'edit';
        document.getElementById('workModalTitle').textContent = editing ? 'Editar trabajo' : 'Agregar trabajo';
        document.getElementById('work-name').value = editing ? (btn.dataset.name || '') : '';
    });

    const deleteModalEl = document.getElementById('deleteModal');
    deleteModalEl?.addEventListener('show.bs.modal', (e) => {
        const btn = e.relatedTarget;
        document.getElementById('delete-kind').textContent = btn?.dataset.kind || 'elemento';
        document.getElementById('delete-name').textContent = btn?.dataset.name || '';
    });

    /* 7. API global AloAdmin (toasts, navegación y confirmación de eliminación) */
    const toastStack = document.getElementById('toast-stack');
    const showToast = (message, isError = false) => {
        if (!toastStack) return;
        const el = document.createElement('div');
        el.className = `toast-msg${isError ? ' error' : ''}`;
        el.textContent = message;
        toastStack.appendChild(el);
        setTimeout(() => el.remove(), 3200);
    };

    window.AloAdmin = Object.assign(window.AloAdmin || {}, {
        onDelete: null,
        showSection,
        toast: showToast,
        syncPortfolioKpi
    });

    const deleteConfirm = document.getElementById('delete-confirm');
    deleteConfirm?.addEventListener('click', async () => {
        deleteConfirm.disabled = true;
        deleteConfirm.textContent = 'Eliminando…';
        try {
            if (typeof window.AloAdmin.onDelete === 'function') {
                await window.AloAdmin.onDelete();
            }
        } finally {
            deleteConfirm.disabled = false;
            deleteConfirm.textContent = 'Sí, eliminar';
            bootstrap.Modal.getInstance(deleteModalEl)?.hide();
        }
    });

    deleteModalEl?.addEventListener('hidden.bs.modal', () => {
        window.AloAdmin.onDelete = null;
    });
});