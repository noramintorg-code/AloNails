/* =====================================================
   RESEÑAS (index): leer, publicar y "Ver más"
   Requiere: SDK de Supabase + db.js cargados antes
===================================================== */
document.addEventListener('DOMContentLoaded', () => {
    const grid = document.getElementById('reviews-grid');
    if (!grid) return;

    const PREVIEW_COUNT = 3;          // reseñas visibles en la página
    const COOLDOWN_SECONDS = 60;      // espera entre reseñas del mismo navegador
    const COOLDOWN_KEY = 'alonails-last-review';
    const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio',
                    'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

    const moreBtn = document.getElementById('reviews-more');
    const allListEl = document.getElementById('reviews-all-list');
    const allCountEl = document.getElementById('reviews-all-count');
    const allModal = bootstrap.Modal.getOrCreateInstance(document.getElementById('allReviewsModal'));

    let reviews = [];

    /* ---------- Helpers ---------- */
    const esc = (value) => String(value).replace(/[&<>"']/g, (c) => (
        { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));

    const STAR_POINTS = '12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2';

    const starSvg = (filled) => filled
        ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="${STAR_POINTS}"></polygon></svg>`
        : `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><polygon points="${STAR_POINTS}"></polygon></svg>`;

    const starsHTML = (rating) => Array.from({ length: 5 }, (_, i) => starSvg(i < rating)).join('');

    const formatDate = (iso) => {
        const d = new Date(iso);
        return `${d.getDate()} de ${MONTHS[d.getMonth()]}, ${d.getFullYear()}`;
    };

    const fullName = (r) => [r.first_name, r.last_name].filter(Boolean).join(' ');

    const cardHTML = (r) => `
        <article class="review-card">
            <div class="review-stars" aria-label="${r.rating} de 5 estrellas">${starsHTML(r.rating)}</div>
            <p class="review-comment">“${esc(r.comment)}”</p>
            <div class="review-footer">
                <span class="review-author">${esc(fullName(r))}</span>
                <time class="review-date" datetime="${esc(r.created_at)}">${formatDate(r.created_at)}</time>
            </div>
        </article>`;

    const skeletonHTML = () => `
        <article class="review-card is-skeleton" aria-hidden="true">
            <div class="skeleton sk-stars"></div>
            <div class="sk-lines">
                <div class="skeleton sk-line"></div>
                <div class="skeleton sk-line"></div>
                <div class="skeleton sk-line short"></div>
            </div>
            <div class="review-footer">
                <div class="skeleton sk-line sk-name"></div>
                <div class="skeleton sk-line sk-date"></div>
            </div>
        </article>`;

    /* ---------- Render ---------- */
    const render = () => {
        grid.setAttribute('aria-busy', 'false');

        if (!reviews.length) {
            grid.innerHTML = `<div class="reviews-state"><p>Aún no hay reseñas. ¡Sé la primera en compartir tu experiencia!</p></div>`;
            moreBtn.hidden = true;
            return;
        }

        grid.innerHTML = reviews.slice(0, PREVIEW_COUNT).map(cardHTML).join('');
        moreBtn.hidden = reviews.length <= PREVIEW_COUNT;
    };

    const renderError = () => {
        grid.setAttribute('aria-busy', 'false');
        moreBtn.hidden = true;
        grid.innerHTML = `
            <div class="reviews-state">
                <p>No pudimos cargar las reseñas en este momento.</p>
                <button type="button" class="btn-link-underline" id="reviews-retry">REINTENTAR</button>
            </div>`;
    };

    /* ---------- Carga desde Supabase ---------- */
    const loadReviews = async ({ skeleton = true } = {}) => {
        if (skeleton) {
            grid.setAttribute('aria-busy', 'true');
            grid.innerHTML = Array.from({ length: PREVIEW_COUNT }, skeletonHTML).join('');
            moreBtn.hidden = true;
        }

        try {
            const { data, error } = await db
                .from('reviews')
                .select('id, first_name, last_name, rating, comment, created_at')
                .eq('is_visible', true)
                .order('created_at', { ascending: false })
                .limit(200);

            if (error) throw error;
            reviews = data || [];
            render();
        } catch (err) {
            console.error('No se pudieron cargar las reseñas:', err);
            renderError();
        }
    };

    grid.addEventListener('click', (e) => {
        if (e.target.closest('#reviews-retry')) loadReviews();
    });

    /* ---------- "Ver más": modal con todas las reseñas ---------- */
    moreBtn.addEventListener('click', () => {
        allListEl.innerHTML = reviews.map(cardHTML).join('');
        allCountEl.textContent = `(${reviews.length})`;
        allModal.show();
    });

    /* ---------- Formulario "Dejar reseña" ---------- */
    const formModalEl = document.getElementById('reviewFormModal');
    const formModal = bootstrap.Modal.getOrCreateInstance(formModalEl);
    const form = document.getElementById('review-form');
    const firstInput = document.getElementById('rv-first');
    const lastInput = document.getElementById('rv-last');
    const commentInput = document.getElementById('rv-comment');
    const countEl = document.getElementById('rv-count');
    const honeypot = document.getElementById('rv-website');
    const messageEl = document.getElementById('rv-message');
    const submitBtn = document.getElementById('rv-submit');

    const setMessage = (text, type = 'info') => {
        messageEl.textContent = text;
        messageEl.className = `auth-message ${type}`;
        messageEl.hidden = !text;
    };

    const setBusy = (busy) => {
        form.querySelectorAll('input, textarea, button[type="submit"]').forEach((el) => { el.disabled = busy; });
        submitBtn.textContent = busy ? 'Publicando…' : 'Publicar reseña';
    };

    commentInput.addEventListener('input', () => { countEl.textContent = commentInput.value.length; });

    formModalEl.addEventListener('shown.bs.modal', () => firstInput.focus());

    formModalEl.addEventListener('hidden.bs.modal', () => {
        form.reset();
        countEl.textContent = '0';
        setMessage('');
        setBusy(false);
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const first = firstInput.value.trim();
        const last = lastInput.value.trim();
        const comment = commentInput.value.trim();
        const ratingEl = form.querySelector('input[name="rating"]:checked');

        // Bots: el campo trampa viene lleno → fingimos éxito sin enviar nada
        if (honeypot.value) {
            setMessage('¡Gracias por tu reseña!', 'success');
            setTimeout(() => formModal.hide(), 1200);
            return;
        }

        // Espera entre reseñas
        const waited = (Date.now() - Number(localStorage.getItem(COOLDOWN_KEY) || 0)) / 1000;
        if (waited < COOLDOWN_SECONDS) {
            setMessage(`Ya enviaste una reseña hace un momento. Espera ${Math.ceil(COOLDOWN_SECONDS - waited)} s.`, 'error');
            return;
        }

        // Validación
        if (!first) { setMessage('Escribe tu nombre.', 'error'); firstInput.focus(); return; }
        if (!ratingEl) { setMessage('Elige cuántas estrellas das.', 'error'); return; }
        if (comment.length < 10) { setMessage('Cuéntanos un poco más (mínimo 10 caracteres).', 'error'); commentInput.focus(); return; }

        setMessage('');
        setBusy(true);

        try {
            const { error } = await db.from('reviews').insert({
                first_name: first,
                last_name: last || null,
                rating: Number(ratingEl.value),
                comment
            });
            if (error) throw error;
        } catch (err) {
            console.error('No se pudo publicar la reseña:', err);
            setBusy(false);
            setMessage('No pudimos publicar tu reseña. Inténtalo de nuevo en unos minutos.', 'error');
            return;
        }

        localStorage.setItem(COOLDOWN_KEY, String(Date.now()));
        setBusy(true);
        setMessage('¡Gracias! Tu reseña ya está publicada.', 'success');
        loadReviews({ skeleton: false });
        setTimeout(() => formModal.hide(), 1400);
    });

    loadReviews({ skeleton: false }); // el HTML ya trae los skeletons
});