/* Flausch: comportamentos próprios (entrada ao rolar, virar a peça, compra rápida, fileira, barra de compra) */
(() => {
  const $ = (s, e = document) => [...e.querySelectorAll(s)];
  const seen = 'IntersectionObserver' in window && new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('ist-sichtbar'); seen.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  document.documentElement.classList.toggle('fl-js', !!seen);

  function seite(el, zwei) {
    el.classList.toggle('ist-gewendet', zwei);
    $('[data-seite]', el).forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.seite === '2') === zwei)));
    $('.fl-wenden__blatt .fl-bild', el).forEach((b, i) => b.setAttribute('aria-hidden', String((i === 1) !== zwei)));
  }
  function schnell(karte, auf) {
    const feld = karte.querySelector('.fl-karte__schnell'), knopf = karte.querySelector('.fl-plus');
    feld?.classList.toggle('ist-offen', auf);
    knopf?.setAttribute('aria-expanded', String(auf));
  }
  async function kaufen(knopf) {
    const korb = document.querySelector('cart-drawer') || document.querySelector('cart-notification');
    const karte = knopf.closest('.fl-karte'), meldung = karte.querySelector('.fl-karte__schnell p');
    const body = { items: [{ id: Number(knopf.dataset.variante), quantity: 1 }] };
    if (korb) { body.sections = korb.getSectionsToRender().map((s) => s.id); body.sections_url = location.pathname; }
    knopf.disabled = true;
    try {
      const r = await fetch(`${window.routes.cart_add_url}.js`.replace('.js.js', '.js'), { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.description || d.message);
      schnell(karte, false);
      if (!korb) { location.href = window.routes.cart_url; return; }
      korb.classList.remove('is-empty');
      korb.setActiveElement?.(karte.querySelector('.fl-plus'));
      korb.renderContents({ ...d, ...(d.items?.[0] || {}), sections: d.sections });
    } catch (e) { meldung.setAttribute('role', 'alert'); meldung.textContent = e.message || meldung.dataset.fehler; }
    knopf.disabled = false;
  }
  document.addEventListener('click', (ev) => {
    const t = ev.target.closest('.fl-wendeknopf,.fl-plus,[data-variante],[data-seite],[data-pfeil],[data-leiste]');
    if (!t) return;
    const karte = t.closest('.fl-karte');
    if (t.matches('.fl-wendeknopf')) t.setAttribute('aria-pressed', String(karte.classList.toggle('ist-gewendet')));
    else if (t.matches('.fl-plus')) schnell(karte, t.getAttribute('aria-expanded') !== 'true');
    else if (t.dataset.variante) kaufen(t);
    else if (t.dataset.seite) seite(t.closest('.fl-wenden'), t.dataset.seite === '2');
    else if (t.dataset.pfeil) { const s = t.closest('.fl-reihe').querySelector('.fl-reihe__spur'); s.scrollBy({ left: Number(t.dataset.pfeil) * s.clientWidth * 0.8, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
    else if (t.dataset.leiste !== undefined) {
      const b = document.querySelector('product-form .product-form__submit');
      if (b?.disabled) b.scrollIntoView({ block: 'center' }); else b?.click();
    }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { const k = e.target.closest?.('.fl-karte'); if (k) { schnell(k, false); k.querySelector('.fl-plus')?.focus(); } } });

  function start(raiz = document) {
    if (seen) $('.fl-auf:not(.ist-sichtbar)', raiz).forEach((e) => seen.observe(e));
    $('.fl-wenden', raiz).forEach((e) => seite(e, e.classList.contains('ist-gewendet')));
    $('.fl-reihe', raiz).forEach((r) => {
      const s = r.querySelector('.fl-reihe__spur'); if (!s || r.dataset.an) return; r.dataset.an = 1;
      const stand = () => $('[data-pfeil]', r).forEach((b) => { b.disabled = b.dataset.pfeil === '-1' ? s.scrollLeft < 8 : s.scrollLeft + s.clientWidth > s.scrollWidth - 8; });
      s.addEventListener('scroll', stand, { passive: true }); addEventListener('resize', stand); stand();
    });
    $('[data-empfehlung]', raiz).forEach(async (e) => {
      const url = e.dataset.empfehlung; e.removeAttribute('data-empfehlung');
      try {
        const h = new DOMParser().parseFromString(await (await fetch(url)).text(), 'text/html').querySelector('.fl-reihe');
        if (h?.querySelector('.fl-karte')) { e.innerHTML = h.outerHTML; start(e); }
      } catch { /* sem sugestões, a seção fica vazia */ }
    });
    const leiste = raiz.querySelector('.fl-leiste'), kauf = document.querySelector('product-form .product-form__submit');
    if (leiste && kauf && seen && !leiste.dataset.an) {
      leiste.dataset.an = 1;
      new IntersectionObserver(([e]) => leiste.classList.toggle('ist-da', !e.isIntersecting && e.boundingClientRect.top < 0)).observe(kauf);
      const text = leiste.querySelector('.fl-knopf'), wahl = leiste.querySelector('[data-wahl]');
      const gleich = () => {
        const b = document.querySelector('product-form .product-form__submit'); if (!b) return;
        text.textContent = b.querySelector('span')?.textContent.trim() || text.textContent;
        const w = $('.product-form__input input:checked').map((i) => i.value).join(' / '); if (w) wahl.textContent = w;
      };
      gleich(); document.addEventListener('change', (e) => { if (e.target.closest('variant-selects')) setTimeout(gleich, 900); });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => start()); else start();
  document.addEventListener('shopify:section:load', (e) => start(e.target));
})();
