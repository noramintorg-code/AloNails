/* =====================================================
   PANEL ADMIN · Reseñas (listar, filtrar, editar, ocultar, eliminar)
   Requiere: SDK de Supabase + db.js + admin.js cargados antes
===================================================== */
document.addEventListener('DOMContentLoaded', () => {
    const listEl = document.getElementById('review-list');
    if (!listEl) return;

    const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio',
                    'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

    const state = { reviews: [], status: 'all', stars: 'all', query: '' };

    const tabs = document.querySelectorAll('.tabs .tab[data-status]');
    const starsFilter = document.getElementById('review-stars-filter');
    const searchInput = document.getElementById('review-search');
    const toastStack = document.getElementById('toast-stack');

    const reviewModalEl = document.getElementById('reviewModal');
    const firstInput = document.getElementById('rev-first');
    const lastInput = document.getElementById('rev-last');
    const starsInput = document.getElementById('rev-stars');
    const commentInput = document.getElementById('rev-comment');
    const modalMessage = document.getElementById('rev-message');
    const saveBtn = document.getElementById('rev-save');
    let editingId = null;

    /* ---------- Helpers ---------- */
    const esc = (value) => String(value).replace(/[&<>"']/g, (c) => (
        { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));

    const norm = (text) => String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const fullName = (r) => [r.first_name, r.last_name].filter(Boolean).join(' ');
    const formatDate = (iso) => {
        const d = new Date(iso);
        return `${d.getDate()} de ${MONTHS[d.getMonth()]}, ${d.getFullYear()}`;
    };

    const toast = (text, type = 'ok') => {
        const el = document.createElement('div');
        el.className = `toast-msg ${type === 'error' ? 'error' : ''}`;
        el.textContent = text;
        toastStack.appendChild(el);
        setTimeout(() => el.remove(), 3800);
    };

    /* ---------- Plantillas ---------- */
    const skeletonRow = () => `
        <article class="review-row" aria-hidden="true">
            <div class="skeleton sk-avatar"></div>
            <div class="sk-lines">
                <div class="skeleton sk-line w-30"></div>
                <div class="skeleton sk-line"></div>
                <div class="skeleton sk-line w-60"></div>
                <div class="skeleton sk-line w-20"></div>
            </div>
            <div class="sk-actions">
                <div class="skeleton sk-btn"></div><div class="skeleton sk-btn"></div><div class="skeleton sk-btn"></div>
            </div>
        </article>`;

    const showSkeleton = () => {
        listEl.setAttribute('aria-busy', 'true');
        listEl.innerHTML = Array.from({ length: 4 }, skeletonRow).join('');
    };

    const rowHTML = (r) => {
        const name = fullName(r);
        const stars = Array.from({ length: 5 }, (_, i) =>
            `<i class="${i < r.rating ? 'ph-fill' : 'ph'} ph-star"></i>`).join('');

        return `
        <article class="review-row ${r.is_visible ? '' : 'is-hidden'}" data-id="${esc(r.id)}">
            <span class="review-avatar" aria-hidden="true">${esc(name.charAt(0).toUpperCase())}</span>
            <div class="review-body">
                <div class="review-top">
                    <strong class="review-name">${esc(name)}</strong>
                    <span class="stars" aria-label="${r.rating} de 5 estrellas">${stars}</span>
                    <span class="pill ${r.is_visible ? 'pill-on' : 'pill-off'}">${r.is_visible ? 'Visible' : 'Oculta'}</span>
                </div>
                <p class="review-text">“${esc(r.comment)}”</p>
                <time class="review-when" datetime="${esc(r.created_at)}">${formatDate(r.created_at)}</time>
            </div>
            <div class="row-actions">
                <button class="action-btn" type="button" data-action="toggle"
                        aria-label="${r.is_visible ? 'Ocultar' : 'Mostrar'} reseña" title="${r.is_visible ? 'Ocultar' : 'Mostrar'}">
                    <i class="ph ${r.is_visible ? 'ph-eye-slash' : 'ph-eye'}"></i>
                </button>
                <button class="action-btn" type="button" data-action="edit" aria-label="Editar reseña"
                        data-bs-toggle="modal" data-bs-target="#reviewModal">
                    <i class="ph ph-pencil-simple"></i>
                </button>
                <button class="action-btn danger" type="button" data-action="delete" aria-label="Eliminar reseña"
                        data-bs-toggle="modal" data-bs-target="#deleteModal"
                        data-name="la reseña de ${esc(name)}" data-kind="reseña">
                    <i class="ph ph-trash"></i>
                </button>
            </div>
        </article>`;
    };

    /* ---------- Filtros y render ---------- */
    const filtered = () => {
        const q = norm(state.query.trim());
        return state.reviews.filter((r) => {
            const okStatus = state.status === 'all' || (state.status === 'visible' ? r.is_visible : !r.is_visible);
            const okStars = state.stars === 'all' || r.rating === Number(state.stars);
            const okQuery = !q || norm(`${fullName(r)} ${r.comment}`).includes(q);
            return okStatus && okStars && okQuery;
        });
    };

    const updateCounts = () => {
        const visible = state.reviews.filter((r) => r.is_visible).length;
        document.getElementById('count-all').textContent = state.reviews.length;
        document.getElementById('count-visible').textContent = visible;
        document.getElementById('count-hidden').textContent = state.reviews.length - visible;
    };

    const render = () => {
        listEl.setAttribute('aria-busy', 'false');
        updateCounts();

        if (!state.reviews.length) {
            listEl.innerHTML = `
                <div class="empty-state">
                    <i class="ph ph-chat-circle-text"></i>
                    <p>Todavía no hay reseñas. Aparecerán aquí cuando tus clientas las publiquen.</p>
                </div>`;
            return;
        }

        const rows = filtered();
        listEl.innerHTML = rows.length
            ? rows.map(rowHTML).join('')
            : `<div class="empty-state">
                   <i class="ph ph-magnifying-glass"></i>
                   <p>Ninguna reseña coincide con los filtros.</p>
                   <button class="btn-outline-dark" type="button" data-action="clear">Limpiar filtros</button>
               </div>`;
    };

    const renderError = () => {
        listEl.setAttribute('aria-busy', 'false');
        listEl.innerHTML = `
            <div class="empty-state">
                <i class="ph ph-warning-circle"></i>
                <p>No pudimos cargar las reseñas. Revisa tu conexión e inténtalo de nuevo.</p>
                <button class="btn-outline-dark" type="button" data-action="retry">Reintentar</button>
            </div>`;
    };

    /* ---------- Carga ---------- */
    const loadReviews = async () => {
        showSkeleton();
        try {
            const { data, error } = await db
                .from('reviews')
                .select('*')
                .order('created_at', { ascending: false });
            if (error) throw error;
            state.reviews = data || [];
            render();
        } catch (err) {
            console.error('Error al cargar reseñas:', err);
            renderError();
        }
    };

    /* ---------- Eventos de filtros ---------- */
    tabs.forEach((tab) => tab.addEventListener('click', () => {
        tabs.forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        state.status = tab.dataset.status;
        render();
    }));

    starsFilter.addEventListener('change', () => { state.stars = starsFilter.value; render(); });
    searchInput.addEventListener('input', () => { state.query = searchInput.value; render(); });

    const clearFilters = () => {
        state.status = 'all'; state.stars = 'all'; state.query = '';
        starsFilter.value = 'all';
        searchInput.value = '';
        tabs.forEach((t) => t.classList.toggle('active', t.dataset.status === 'all'));
        render();
    };

    /* ---------- Acciones por reseña (delegación) ---------- */
    const findReview = (id) => state.reviews.find((r) => r.id === id);

    listEl.addEventListener('click', async (e) => {
        const btn = e.target.closest('[data-action]');
        if (!btn) return;

        const action = btn.dataset.action;
        if (action === 'clear') return clearFilters();
        if (action === 'retry') return loadReviews();

        const id = btn.closest('.review-row')?.dataset.id;
        const review = id && findReview(id);
        if (!review) return;

        /* Ocultar / mostrar */
        if (action === 'toggle') {
            btn.disabled = true;
            const { data, error } = await db
                .from('reviews')
                .update({ is_visible: !review.is_visible })
                .eq('id', id)
                .select();

            if (error || !data || !data.length) {
                console.error('No se pudo cambiar la visibilidad:', error);
                toast('No se pudo actualizar. Revisa tu sesión e inténtalo de nuevo.', 'error');
                btn.disabled = false;
                return;
            }
            Object.assign(review, data[0]);
            render();
            toast(review.is_visible ? 'Reseña visible en el sitio' : 'Reseña oculta del sitio');
        }

        /* Editar: llena el modal (Bootstrap lo abre con data-bs-toggle) */
        if (action === 'edit') {
            editingId = id;
            firstInput.value = review.first_name;
            lastInput.value = review.last_name || '';
            starsInput.value = String(review.rating);
            commentInput.value = review.comment;
            modalMessage.hidden = true;
        }

        /* Eliminar: el botón de confirmar vive en admin.js */
        if (action === 'delete') {
            window.AloAdmin = window.AloAdmin || { onDelete: null };
            window.AloAdmin.onDelete = async () => {
                const { data, error } = await db.from('reviews').delete().eq('id', id).select();

                if (error || !data || !data.length) {
                    console.error('No se pudo eliminar:', error);
                    toast('No se pudo eliminar. Revisa tu sesión e inténtalo de nuevo.', 'error');
                    return;
                }
                state.reviews = state.reviews.filter((r) => r.id !== id);
                render();
                toast('Reseña eliminada');
            };
        }
    });

    /* ---------- Guardar edición ---------- */
    const showModalError = (text) => { modalMessage.textContent = text; modalMessage.hidden = false; };

    saveBtn.addEventListener('click', async () => {
        const first = firstInput.value.trim();
        const last = lastInput.value.trim();
        const comment = commentInput.value.trim();

        if (!first) return showModalError('El nombre no puede estar vacío.');
        if (comment.length < 10) return showModalError('El comentario debe tener al menos 10 caracteres.');

        modalMessage.hidden = true;
        saveBtn.disabled = true;
        saveBtn.textContent = 'Guardando…';

        const { data, error } = await db
            .from('reviews')
            .update({ first_name: first, last_name: last || null, rating: Number(starsInput.value), comment })
            .eq('id', editingId)
            .select();

        saveBtn.disabled = false;
        saveBtn.textContent = 'Guardar cambios';

        if (error || !data || !data.length) {
            console.error('No se pudo guardar la reseña:', error);
            return showModalError('No se pudo guardar. Revisa tu sesión e inténtalo de nuevo.');
        }

        Object.assign(findReview(editingId), data[0]);
        render();
        bootstrap.Modal.getInstance(reviewModalEl)?.hide();
        toast('Reseña actualizada');
    });

    loadReviews();
});