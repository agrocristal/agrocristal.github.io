/*
 * AGROCRISTAL — Catálogo de cristales y solicitud de cotización por WhatsApp.
 * Sin dependencias externas. Compatible con navegadores modernos de
 * escritorio y celulares (Chrome, Safari/iOS, Edge, Firefox, Samsung Internet).
 */
(function () {
  'use strict';

  var CFG = window.AGROCRISTAL_CONFIG || {};
  var DATA = window.AGROCRISTAL_CATALOGO;
  var MIN = Math.max(1, parseInt(CFG.minimoMayorista, 10) || 4);
  var WA_NUM = String(CFG.whatsappNumero || '').replace(/\D/g, '');
  var MAX_URL = parseInt(CFG.largoMaximoEnlace, 10) || 3800;
  var PAGE = parseInt(CFG.tarjetasPorTanda, 10) || 24;
  var MAX_QTY = 9999; // límite técnico por renglón (evita errores de tipeo), no comercial
  var KEY_QUOTE = 'agrocristal.cotizacion.v1';
  var KEY_FORM = 'agrocristal.datos.sesion';
  var KEY_UI = 'agrocristal.ui.sesion';

  var PROVINCIAS = ['Buenos Aires', 'Catamarca', 'Chaco', 'Chubut', 'Ciudad Autónoma de Buenos Aires', 'Córdoba',
    'Corrientes', 'Entre Ríos', 'Formosa', 'Jujuy', 'La Pampa', 'La Rioja', 'Mendoza', 'Misiones', 'Neuquén',
    'Río Negro', 'Salta', 'San Juan', 'San Luis', 'Santa Cruz', 'Santa Fe', 'Santiago del Estero',
    'Tierra del Fuego', 'Tucumán'];

  /* ---------------------------------------------------------------- util */
  function $(id) { return document.getElementById(id); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function norm(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
      .replace(/\s+/g, ' ').trim();
  }
  function compact(s) { return norm(s).replace(/[\s\-_.\/·×x]+/g, ''); }
  function plural(n, uno, varios) { return n === 1 ? uno : varios; }
  function unidades(n) { return n + ' ' + plural(n, 'unidad', 'unidades'); }
  function store(kind) {
    try { var s = window[kind]; var k = '__ag'; s.setItem(k, '1'); s.removeItem(k); return s; } catch (e) { return null; }
  }
  var LS = store('localStorage');
  var SS = store('sessionStorage');
  function readJSON(st, key) { if (!st) return null; try { return JSON.parse(st.getItem(key)); } catch (e) { return null; } }
  function writeJSON(st, key, val) { if (!st) return; try { st.setItem(key, JSON.stringify(val)); } catch (e) { /* sin espacio */ } }
  var FOTO_MSG = CFG.mensajeFoto || '¡Hola! No encuentro mi cristal en el catálogo. Les mando una foto. Marca y modelo de la máquina: ';
  var CAMION_MSG = CFG.mensajeCamion || '¡Hola! Quería consultar por un parabrisas de camión. Marca y modelo: ';
  function waLink(text) {
    return 'https://wa.me/' + WA_NUM + (text ? '?text=' + encodeURIComponent(text) : '');
  }
  function svg(id) { return '<svg aria-hidden="true"><use href="#' + id + '"/></svg>'; }

  /* ------------------------------------------------------------- datos */
  if (!DATA || !DATA.cristales || !DATA.marcas) {
    var c = $('cards');
    if (c) c.innerHTML = '<p class="load-error">No pudimos cargar el catálogo. Actualizá la página o escribinos por WhatsApp.</p>';
    return;
  }
  // Las marcas se muestran según el campo "orden" (de mayor a menor demanda).
  DATA.marcas.sort(function (a, b) { return (a.orden || 999) - (b.orden || 999) || a.nombre.localeCompare(b.nombre, 'es'); });
  var BRANDS = {}, BRAND_POS = {};
  DATA.marcas.forEach(function (m, i) { BRANDS[m.id] = m; BRAND_POS[m.id] = i; });
  var TYPE_ORDER = ['Parabrisas', 'Puertas', 'Lunetas', 'Ventanas', 'Ventiletes', 'Techos', 'Mirasurcos'];
  function typeRank(t) { var i = TYPE_ORDER.indexOf(t); return i < 0 ? 99 : i; }

  var PRODUCTS = DATA.cristales.filter(function (p) { return BRANDS[p.marca]; }).map(function (p, i) {
    var b = BRANDS[p.marca];
    var fab = p.codigoFabricante ? p.codigoFabricante.valor : '';
    var hay = [p.codigo, b.nombre, p.descripcion, p.tipo, p.color, fab, p.medidas].join(' | ');
    return {
      p: p, i: i, brand: b,
      hay: norm(hay),
      hayC: compact(hay),
      code: norm(p.codigo), codeC: compact(p.codigo), fabC: compact(fab)
    };
  });
  // Dentro de cada marca, los códigos van de menor a mayor (orden numérico).
  function cmpCodigo(a, b) {
    return String(a).localeCompare(String(b), 'es', { numeric: true, sensitivity: 'base' });
  }
  PRODUCTS.sort(function (a, b) {
    return BRAND_POS[a.p.marca] - BRAND_POS[b.p.marca] || cmpCodigo(a.p.codigo, b.p.codigo) || a.i - b.i;
  });
  var BY_ID = {};
  PRODUCTS.forEach(function (x) { BY_ID[x.p.id] = x; });

  /* ------------------------------------------------------------ estado */
  var state = {
    mode: null,               // 'particular' | 'mayorista'
    items: [],                // [{id, qty}]
    step: 1,
    f: { q: '', brand: '', type: '', color: '' },
    shown: 0,
    form: {}
  };

  function loadState() {
    var saved = readJSON(LS, KEY_QUOTE);
    var removed = 0;
    if (saved && typeof saved === 'object') {
      if (saved.mode === 'particular' || saved.mode === 'mayorista') state.mode = saved.mode;
      if (Array.isArray(saved.items)) {
        saved.items.forEach(function (it) {
          var q = parseInt(it && it.qty, 10);
          if (!it || !BY_ID[it.id]) { removed++; return; }
          if (!(q >= 1)) return;
          state.items.push({ id: it.id, qty: Math.min(q, MAX_QTY) });
        });
      }
    }
    var f = readJSON(SS, KEY_FORM);
    if (f && typeof f === 'object') state.form = f;
    var ui = readJSON(SS, KEY_UI);
    if (ui && ui.step) state.step = ui.step;
    if (removed) {
      saveQuote();
      setTimeout(function () {
        toast(removed === 1
          ? 'Un cristal de tu selección ya no está en el catálogo y lo quitamos.'
          : removed + ' cristales de tu selección ya no están en el catálogo y los quitamos.', 'warn', 6000);
      }, 400);
    }
  }
  function saveQuote() { writeJSON(LS, KEY_QUOTE, { mode: state.mode, items: state.items, t: Date.now() }); }
  function saveForm() { writeJSON(SS, KEY_FORM, state.form); }
  function saveUI() { writeJSON(SS, KEY_UI, { step: state.step }); }

  function defQty() { return state.mode === 'mayorista' ? MIN : 1; }
  function underMin() { return state.mode === 'mayorista' ? state.items.filter(function (it) { return it.qty < MIN; }) : []; }
  function totalUnits() { return state.items.reduce(function (s, it) { return s + it.qty; }, 0); }
  function findItem(id) { for (var i = 0; i < state.items.length; i++) if (state.items[i].id === id) return state.items[i]; return null; }

  function addItem(id, qty) {
    qty = parseInt(qty, 10);
    if (!BY_ID[id] || !(qty >= 1)) return;
    var it = findItem(id);
    if (it) {
      it.qty = Math.min(MAX_QTY, it.qty + qty);
      toast('Actualizamos la cantidad seleccionada: ' + unidades(it.qty) + ' del código ' + BY_ID[id].p.codigo + '.', 'ok');
    } else {
      state.items.push({ id: id, qty: Math.min(MAX_QTY, qty) });
      toast('Cristal agregado a tu cotización.', 'ok', 2600, true);
    }
    quoteChanged();
  }
  function setQty(id, qty) {
    var it = findItem(id); if (!it) return;
    it.qty = Math.min(MAX_QTY, qty);
    quoteChanged();
  }
  function removeItem(id) {
    state.items = state.items.filter(function (it) { return it.id !== id; });
    toast('El cristal se quitó de tu cotización.', 'info');
    quoteChanged();
  }
  function setMode(m, silent) {
    if (m !== 'particular' && m !== 'mayorista') return;
    var changed = state.mode !== m;
    state.mode = m;
    saveQuote();
    renderMode();
    renderDrawer();
    if (changed) {
      qsa('.card-actions .stepper input, #pModal .stepper input').forEach(function (i) { i.value = defQty(); i.removeAttribute('aria-invalid'); });
    }
    if (changed && !silent && overlays.indexOf('drawer') < 0) {
      toast(m === 'mayorista'
        ? 'Mayorista: mínimo ' + MIN + ' unidades de cada código.'
        : 'Particular: podés cotizar desde una unidad.', 'info');
    }
  }
  function quoteChanged() {
    saveQuote();
    renderBadges();
    renderDrawer();
    refreshCardsState();
  }

  /* ---------------------------------------------------------- toasts */
  // En el celular los avisos van justo arriba de los botones de "Mi cotización", sin tapar el título ni el cierre.
  if (window.ResizeObserver) {
    new ResizeObserver(function () {
      $('toasts').style.setProperty('--pie', $('drawerFoot').offsetHeight + 'px');
    }).observe($('drawerFoot'));
  }
  function toast(msg, kind, ms, withAction) {
    var wrap = $('toasts');
    var t = document.createElement('div');
    t.className = 'toast ' + (kind === 'ok' || kind === 'warn' ? kind : 'nota');
    t.innerHTML = '<span class="toast-ico">' + svg(kind === 'ok' ? 'i-check' : 'i-info') + '</span><span class="toast-msg"></span>';
    t.querySelector('.toast-msg').textContent = msg;
    if (withAction) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'toast-act'; b.textContent = 'Ver cotización';
      b.addEventListener('click', function () { openDrawer(1); t.remove(); });
      t.appendChild(b);
    }
    while (wrap.children.length > 2) wrap.removeChild(wrap.firstChild);
    wrap.appendChild(t);
    requestAnimationFrame(function () { t.classList.add('in'); });
    setTimeout(function () {
      t.classList.remove('in');
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 300);
    }, ms || 2600);
  }

  /* ------------------------------------------------------ overlays/historial */
  var overlays = [];       // pila de overlays abiertos
  var lastFocus = [];
  var historyOK = true;

  function lockScroll() {
    document.documentElement.classList.toggle('lock', overlays.length > 0);
  }
  function openOverlay(el, name, replace) {
    if (overlays.indexOf(name) >= 0) return;
    lastFocus.push(document.activeElement);
    overlays.push(name);
    el.hidden = false;
    requestAnimationFrame(function () { el.classList.add('open'); });
    lockScroll();
    if (historyOK) {
      try {
        if (replace && history.state && history.state.ag) history.replaceState({ ag: name }, '');
        else history.pushState({ ag: name }, '');
      } catch (e) { historyOK = false; }
    }
    document.body.classList.add('ov-' + name);
  }
  function hideOverlay(name) {
    var el = overlayEl(name);
    var idx = overlays.lastIndexOf(name);
    if (idx < 0) return;
    overlays.splice(idx, 1);
    el.classList.remove('open');
    setTimeout(function () { if (overlays.indexOf(name) < 0) el.hidden = true; }, 220);
    document.body.classList.remove('ov-' + name);
    lockScroll();
    var f = lastFocus.pop();
    if (f && f.focus && document.contains(f)) { try { f.focus({ preventScroll: true }); } catch (e) { f.focus(); } }
  }
  function closeOverlay(name) {
    if (overlays.indexOf(name) < 0) return;
    if (historyOK && history.state && history.state.ag === name) {
      history.back(); // popstate se encarga de cerrar
    } else {
      hideOverlay(name);
    }
  }
  function overlayEl(name) {
    return { drawer: $('drawer'), modal: $('pModal'), lb: $('lightbox'), confirm: $('confirm'), mp: $('modePicker'), nav: $('navMenu'), info: $('infoPanel') }[name];
  }
  var pendingScroll = null;
  // Los overlays usan el historial; evitamos que el navegador restaure el scroll al cerrarlos.
  try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) { /* */ }
  window.addEventListener('popstate', function () {
    if (overlays.length) hideOverlay(overlays[overlays.length - 1]);
    if (pendingScroll) { var id = pendingScroll; pendingScroll = null; setTimeout(function () { scrollToId(id); }, 40); }
  });
  document.addEventListener('keydown', function (e) {
    if (!overlays.length) return;
    var top = overlays[overlays.length - 1];
    if (e.key === 'Escape') {
      e.preventDefault();
      if (top === 'confirm') resolveConfirm(false); else closeOverlay(top);
    } else if (e.key === 'Tab') {
      var root = overlayEl(top);
      var f = qsa('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])', root)
        .filter(function (x) { return x.offsetParent !== null && !x.closest('[hidden]'); });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------------------------------------------------- confirmación */
  var confirmCb = null;
  function askConfirm(title, text, yesLabel, cb) {
    $('confirmTitle').textContent = title;
    $('confirmText').textContent = text;
    $('confirmYes').textContent = yesLabel || 'Confirmar';
    confirmCb = cb;
    openOverlay($('confirm'), 'confirm');
    setTimeout(function () { qsa('[data-confirm="no"]', $('confirm'))[1].focus(); }, 30);
  }
  function resolveConfirm(yes) {
    var cb = confirmCb; confirmCb = null;
    closeOverlay('confirm');
    if (yes && cb) setTimeout(cb, 60);
  }
  qsa('[data-confirm]', $('confirm')).forEach(function (b) {
    b.addEventListener('click', function () { resolveConfirm(b.getAttribute('data-confirm') === 'yes'); });
  });

  /* ------------------------------------------------- textos y enlaces */
  function initStatic() {
    var general = waLink(CFG.mensajeConsultaGeneral || '');
    ['fabBtn', 'topWa', 'heroWa', 'footWa', 'emptyWa', 'aboutWa', 'navWa'].forEach(function (id) { var a = $(id); if (a) a.href = general; });
    if ($('truckWa')) $('truckWa').href = waLink(CAMION_MSG);
    if ($('photoWa')) $('photoWa').href = waLink(FOTO_MSG);
    if ($('brandEmptyWa')) $('brandEmptyWa').href = waLink(FOTO_MSG);
    $('plainWa').href = waLink('');
    $('footNumber').textContent = CFG.whatsappNumeroVisible || ('+' + WA_NUM);
    $('fallbackNumber').textContent = CFG.whatsappNumeroVisible || ('+' + WA_NUM);
    $('year').textContent = new Date().getFullYear();
    $('factCristales').textContent = PRODUCTS.length;
    $('factMarcas').textContent = DATA.marcas.length;
    $('factMarcasTxt').textContent = DATA.marcas.length + ' marcas';
    $('factCristalesTxt').textContent = PRODUCTS.length + ' cristales';
    $('factMin').textContent = MIN;
    qsa('.js-min').forEach(function (e) { e.textContent = MIN; });
    var sel = $('fProvincia');
    PROVINCIAS.forEach(function (p) { var o = document.createElement('option'); o.value = p; o.textContent = p; sel.appendChild(o); });
  }

  /* ------------------------------------------------------------ marcas */
  function logoHTML(b, cls) {
    var initials = esc(b.nombre);
    if (!b.logo) return '<span class="' + cls + ' is-text"><span>' + initials + '</span></span>';
    return '<span class="' + cls + (b.fondoLogo === 'oscuro' ? ' is-dark' : '') + '">' +
      '<img src="' + esc(b.logo) + '" alt="Logo ' + esc(b.nombre) + '" loading="lazy" decoding="async" referrerpolicy="no-referrer">' +
      '<span class="logo-fallback">' + initials + '</span></span>';
  }
  function wireLogoFallback(root) {
    qsa('img', root).forEach(function (img) {
      if (img.dataset.wired) return; img.dataset.wired = '1';
      function fail() { var box = img.parentNode; box.classList.add('is-text', 'failed'); box.classList.remove('is-dark'); img.remove(); var t = box.closest('.brand-tile'); if (t) t.classList.add('no-logo'); }
      img.addEventListener('error', fail);
      if (img.complete && img.naturalWidth === 0 && img.src) fail();
    });
  }
  function brandCount(id) { return PRODUCTS.filter(function (x) { return x.p.marca === id; }).length; }
  function renderBrands() {
    var g = $('brandGrid');
    g.innerHTML = DATA.marcas.map(function (b) {
      var n = brandCount(b.id);
      if (!n) return '';
      return '<button type="button" class="brand-tile' + (b.logo ? '' : ' no-logo') + '" data-brand="' + esc(b.id) + '" aria-label="Ver cristales ' + esc(b.nombre) + '">' +
        logoHTML(b, 'brand-logo') +
        '<span class="brand-name">' + esc(b.nombre) + '</span>' +
        '<span class="brand-count">' + n + ' ' + plural(n, 'cristal', 'cristales') + '</span></button>';
    }).join('');
    wireLogoFallback(g);
    // En el celular se muestran primero las 8 marcas principales.
    var more = $('brandMore');
    more.textContent = 'Ver las ' + g.children.length + ' marcas';
    g.classList.add('corta');
    more.addEventListener('click', function () {
      g.classList.remove('corta'); more.hidden = true;
      var t = g.children[8]; if (t) t.focus({ preventScroll: true });
    });
    g.addEventListener('click', function (e) {
      var t = e.target.closest('[data-brand]'); if (!t) return;
      state.f.brand = t.getAttribute('data-brand');
      state.f.type = '';
      $('fBrand').value = state.f.brand;
      applyFilters(true);
      scrollToCatalog();
    });
  }
  function scrollToCatalog() {
    var el = $('catalogo');
    var y = el.getBoundingClientRect().top + window.pageYOffset - (document.querySelector('.top').offsetHeight + 8);
    window.scrollTo({ top: y, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  function scrollToId(id) {
    var el = $(id); if (!el) return;
    var y = el.getBoundingClientRect().top + window.pageYOffset - (document.querySelector('.top').offsetHeight + 8);
    window.scrollTo({ top: Math.max(0, y), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  /* ---------------------------------------------------- buscador de marcas */
  function initBrandSearch() {
    var inp = $('brandQ'), g = $('brandGrid');
    function run() {
      var q = norm(inp.value).trim(), qc = compact(inp.value), shown = 0, last = null;
      // Si nadie coincide tal cual, se prueba con la marca corregida ("jhon deere", "cat").
      if (q && !DATA.marcas.some(function (b) { return norm(b.nombre).indexOf(q) >= 0 || compact(b.nombre).indexOf(qc) >= 0; })) {
        var c = interpretar(q).conocidas.filter(function (k) { return BRAND_WORDS[k.w] || MARCA_ALIAS[k.w]; })
          .map(function (k) { return k.alts[0]; }).join(' ');
        if (c) { q = c; qc = compact(c); }
      }
      qsa('.brand-tile', g).forEach(function (t) {
        var b = BRANDS[t.getAttribute('data-brand')];
        var hay = norm(b.nombre), hc = compact(b.nombre);
        var ok = !q || hay.indexOf(q) >= 0 || (qc && hc.indexOf(qc) >= 0) ||
          hay.split(/\s+/).some(function (w) { return w.indexOf(q) === 0; });
        t.hidden = !ok; if (ok) { shown++; last = t; }
      });
      g.classList.toggle('corta', !q && !$('brandMore').hidden);
      $('brandMore').classList.toggle('no', !!q);
      $('brandQClear').hidden = !inp.value;
      $('brandEmpty').hidden = shown > 0;
      g.hidden = shown === 0;
      $('brandHint').textContent = !q ? 'Tocá una marca para ver sus cristales.' :
        shown ? (shown === 1 ? '1 marca encontrada. Tocala para ver sus cristales.' : shown + ' marcas encontradas.') : '';
      return { shown: shown, last: last };
    }
    function clear() { inp.value = ''; run(); }
    inp.addEventListener('input', run);
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); var r = run(); if (r.shown === 1) r.last.click(); }
      else if (e.key === 'Escape' && inp.value) { e.preventDefault(); e.stopPropagation(); clear(); }
    });
    $('brandQClear').addEventListener('click', function () { clear(); inp.focus(); });
    $('brandEmptyClear').addEventListener('click', function () { clear(); inp.focus(); });
  }

  /* ------------------------------------------------- menú e información */
  var INFO = ['entregas', 'preguntas', 'nosotros'];
  var INFO_TITLE = { entregas: 'Formas de entrega', preguntas: 'Preguntas frecuentes', nosotros: 'Quiénes somos' };
  function showInfo(id) {
    INFO.forEach(function (k) { $(k).hidden = k !== id; });
    qsa('.info-tab').forEach(function (t) {
      var on = t.getAttribute('data-info') === id;
      t.classList.toggle('on', on);
      if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
    });
    $('infoTitle').textContent = INFO_TITLE[id];
    $('infoBody').scrollTop = 0;
  }
  function openInfo(id) {
    showInfo(id);
    if (overlays.indexOf('info') >= 0) return;
    var fromNav = overlays.length && overlays[overlays.length - 1] === 'nav';
    if (fromNav) hideOverlay('nav');
    openOverlay($('infoPanel'), 'info', fromNav);
    setTimeout(function () { var x = $('infoPanel').querySelector('.info-head .icon-btn'); if (x) x.focus({ preventScroll: true }); }, 30);
  }
  function openNav() {
    openOverlay($('navMenu'), 'nav');
    $('menuBtn').setAttribute('aria-expanded', 'true');
    setTimeout(function () { $('navMenu').querySelector('.nav-link').focus({ preventScroll: true }); }, 30);
  }
  function initNav() {
    $('menuBtn').addEventListener('click', openNav);
    qsa('[data-close-nav]').forEach(function (b) { b.addEventListener('click', function () { closeOverlay('nav'); }); });
    qsa('[data-close-info]').forEach(function (b) { b.addEventListener('click', function () { closeOverlay('info'); }); });
    new MutationObserver(function () { if ($('navMenu').hidden) $('menuBtn').setAttribute('aria-expanded', 'false'); })
      .observe($('navMenu'), { attributes: true, attributeFilter: ['hidden'] });
    $('navQuote').addEventListener('click', function () {
      hideOverlay('nav');
      openDrawer(1, true);
    });
    // Enlaces internos: secciones de información en panel; el resto, desplazamiento suave.
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]'); if (!a) return;
      var id = a.getAttribute('href').slice(1);
      if (INFO.indexOf(id) >= 0) { e.preventDefault(); openInfo(id); return; }
      var inNav = a.closest('#navMenu'), inInfo = a.closest('#infoPanel');
      if (!inNav && !inInfo) return;
      if (!$(id)) return;
      e.preventDefault();
      var name = inNav ? 'nav' : 'info';
      var viaHistory = historyOK && history.state && history.state.ag === name;
      if (viaHistory) pendingScroll = id;
      closeOverlay(name);
      if (!viaHistory) setTimeout(function () { scrollToId(id); }, 30);
    });
    function fromHash() {
      var h = (location.hash || '').slice(1);
      if (INFO.indexOf(h) < 0) return;
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* */ }
      openInfo(h);
    }
    window.addEventListener('hashchange', fromHash);
    fromHash();
  }

  /* ----------------------------------------------------------- filtros */
  function initFilters() {
    var fb = $('fBrand');
    DATA.marcas.forEach(function (b) {
      if (!brandCount(b.id)) return;
      var o = document.createElement('option'); o.value = b.id; o.textContent = b.nombre; fb.appendChild(o);
    });
    var timer;
    $('q').addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(function () { state.f.q = $('q').value; applyFilters(); }, 140);
      $('clearQ').hidden = !$('q').value;
    });
    $('clearQ').addEventListener('click', function () { $('q').value = ''; state.f.q = ''; $('clearQ').hidden = true; applyFilters(); $('q').focus(); });
    fb.addEventListener('change', function () { state.f.brand = fb.value; state.f.type = ''; applyFilters(); });
    $('typeChips').addEventListener('click', function (e) {
      var c = e.target.closest('[data-type]'); if (!c) return;
      var v = c.getAttribute('data-type');
      state.f.type = state.f.type === v ? '' : v;
      applyFilters();
    });
    function clearAll() {
      state.f = { q: '', brand: '', type: '', color: '' };
      state.showAll = false;
      $('q').value = ''; $('clearQ').hidden = true; fb.value = '';
      applyFilters();
    }
    $('clearFilters').addEventListener('click', clearAll);
    $('emptyClear').addEventListener('click', clearAll);
    $('filtersToggle').addEventListener('click', function () {
      var open = $('filters').classList.toggle('show-more');
      $('filtersToggle').setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    $('heroSearch').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = $('heroQ').value;
      $('q').value = v; state.f.q = v; $('clearQ').hidden = !v;
      applyFilters();
      scrollToCatalog();
    });
    $('loadMore').addEventListener('click', function () { renderCards(false); });
    // vista inicial: sin listar todo el catálogo
    var ib = $('idleBrand');
    DATA.marcas.forEach(function (b) {
      if (!brandCount(b.id)) return;
      var o = document.createElement('option'); o.value = b.id; o.textContent = b.nombre; ib.appendChild(o);
    });
    ib.addEventListener('change', function () { if (!ib.value) return; state.f.brand = ib.value; state.f.type = ''; ib.value = ''; applyFilters(); });
    $('idleTypes').addEventListener('click', function (e) {
      var c = e.target.closest('[data-type]'); if (!c) return;
      state.f.type = c.getAttribute('data-type'); applyFilters();
    });
    $('showAll').addEventListener('click', function () { state.showAll = true; applyFilters(); });
    $('heroAll').addEventListener('click', function (e) {
      e.preventDefault(); clearAll(); state.showAll = true; applyFilters(); scrollToCatalog();
    });
  }

  /* ------------------------------------------------- búsqueda flexible
     1) Coincidencia exacta de siempre.
     2) Si no hay resultados: corrige errores de escritura, plurales y sinónimos.
     3) Si el modelo no figura: muestra lo más parecido y lo avisa.          */
  function matchesText(x, nq, cq, toks) {
    if (cq && x.hayC.indexOf(cq) >= 0) return true;
    for (var i = 0; i < toks.length; i++) {
      if (x.hay.indexOf(toks[i]) < 0 && x.hayC.indexOf(compact(toks[i])) < 0) return false;
    }
    return true;
  }
  // Palabras que no ayudan a identificar el cristal.
  var STOP = /^(a|al|de|del|el|la|los|las|un|una|para|por|con|y|o|mi|busco|necesito|quiero|cristal|cristales|vidri\w*|maquina|maquinas|maquinaria|modelo)$/;
  // Cada palabra vale por cualquiera de las alternativas de su grupo.
  var MARCA_ALIAS = {
    jd: ['john deere'], cat: ['caterpillar'], mf: ['massey ferguson'], nh: ['new holland'], ih: ['case ih']
  };
  var GRUPOS = [
    ['retroexcavadora', 'retropala', 'retroexcavador', 'retro'],
    ['pulverizadora', 'pulverizador', 'fumigadora', 'fumigador', 'mosquito', 'autopropulsado', 'autopropulsada'],
    ['cargadora', 'cargador', 'pala'],
    ['ventana', 'ventanilla', 'lateral'],
    ['luneta', 'trasero', 'trasera', 'posterior'],
    ['delantero', 'delantera', 'frontal'],
    ['movil', 'corrediza', 'corredizo'],
    ['izquierda', 'izquierdo', 'izq'],
    ['derecha', 'derecho', 'der']
  ];
  var ALTS = {};
  GRUPOS.forEach(function (g) { g.forEach(function (w) { ALTS[w] = g; }); });
  var TIPOS_MAQUINA = /^(tractor|cosechadora|sembradora|excavadora|motoniveladora|topadora|grua)$/;
  function esMaquina(w) { return TIPOS_MAQUINA.test(w) || (ALTS[w] && GRUPOS.indexOf(ALTS[w]) < 3); }

  // Palabras generales: solas no alcanzan para proponer un cristal "parecido".
  var GENERICA = /^(parabrisas|puerta|puertas|lunetas|ventanas|ventilete|ventiletes|techo|techos|mirasurco|mirasurcos|otros|superior|inferior|fij[ao]|templado|laminad[ao]|plano|curvo|cabina|cabinas|banda|ceramica|color|gris|verde|bronce|incoloro)$/;
  function identifica(c) { return !GENERICA.test(c.w) && !ALTS[c.w] && !esMaquina(c.w); }

  var VOCAB = {}, BRAND_WORDS = {};
  PRODUCTS.forEach(function (x) {
    x.words = {};
    (x.hay.match(/[a-zñ0-9]+/g) || []).forEach(function (w) { x.words[w] = 1; if (/^[a-zñ]{3,}$/.test(w)) VOCAB[w] = 1; });
  });
  Object.keys(ALTS).forEach(function (w) { if (w.length > 3) VOCAB[w] = 1; });
  ['cosechadora', 'sembradora', 'topadora', 'tractor'].forEach(function (w) { VOCAB[w] = 1; });
  DATA.marcas.forEach(function (b) { norm(b.nombre).split(' ').forEach(function (w) { BRAND_WORDS[w] = 1; }); });

  // Distancia de edición; cuenta dos letras cambiadas de lugar como un solo error.
  function distancia(a, b) {
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) { d[i] = [i]; }
    for (j = 0; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) {
      var c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[a.length][b.length];
  }
  function singular(w) {
    if (VOCAB[w]) return w;
    if (/es$/.test(w) && VOCAB[w.slice(0, -2)]) return w.slice(0, -2);
    if (/s$/.test(w) && VOCAB[w.slice(0, -1)]) return w.slice(0, -1);
    if (VOCAB[w + 's']) return w + 's';
    return null;
  }
  // Devuelve la palabra conocida más cercana, o null si no se parece a ninguna.
  function corregir(w) {
    var ok = singular(w);
    if (ok || !/^[a-zñ]+$/.test(w) || w.length < 3) return ok;
    var max = w.length < 6 ? 1 : 2, best = null, bd = 99;
    Object.keys(w.length < 4 ? BRAND_WORDS : VOCAB).forEach(function (v) {
      if (v.length < 4 || Math.abs(v.length - w.length) > max) return;
      if (max === 2 && v.length < 6) return;
      var d = distancia(w, v) + (BRAND_WORDS[v] ? 0 : 0.5);
      if (d < bd && d <= max + 0.5) { bd = d; best = v; }
    });
    return best;
  }
  // Una palabra larga coincide por comienzo; las cortas, solo enteras.
  function tieneAlguna(x, alts) {
    return alts.some(function (a) {
      if (a.indexOf(' ') > 0) return x.hay.indexOf(a) >= 0;
      if (x.words[a]) return true;
      return a.length > 4 && x.hay.indexOf(a) >= 0;
    });
  }
  function interpretar(nq) {
    var conocidas = [], modelos = [], desconocidas = [], texto = [];
    nq.replace(/[^a-zñ0-9\-\/. ]/g, ' ').split(/\s+/).forEach(function (t) {
      if (!t || STOP.test(t)) return;
      if (/\d/.test(t)) { modelos.push(t); texto.push(t); return; }
      t = t.replace(/[^a-zñ]/g, ''); if (!t) return;
      if (MARCA_ALIAS[t]) { conocidas.push({ w: t, alts: MARCA_ALIAS[t] }); texto.push(MARCA_ALIAS[t][0]); return; }
      var v = ALTS[t] ? t : corregir(t);
      if (!v) { desconocidas.push(t); return; }
      conocidas.push({ w: v, alts: ALTS[v] || [v] });
      texto.push(v);
    });
    return { conocidas: conocidas, modelos: modelos, desconocidas: desconocidas, texto: texto.join(' ') };
  }
  function parecidoModelo(x, modelos) {
    var best = 0;
    modelos.forEach(function (m) {
      var mc = compact(m);
      Object.keys(x.words).forEach(function (w) {
        if (!/\d/.test(w)) return;
        var n = 0; while (n < w.length && n < mc.length && w[n] === mc[n]) n++;
        if (n >= 2 && n > best) best = n;
      });
    });
    return best;
  }
  function compilar(q) {
    var nq = norm(q), all = { ids: null, rank: null, nota: '' };
    if (!nq) return all;
    var cq = compact(q), toks = nq.split(' ');
    function armar(lista, nota, rank) {
      var ids = {}; lista.forEach(function (x) { ids[x.p.id] = 1; });
      return { ids: ids, rank: rank || null, nota: nota };
    }
    // "cristal", "cristales": no dicen cuál buscan, se muestra todo el catálogo.
    if (toks.every(function (t) { return STOP.test(t); }) && /\b(cristal|vidri)/.test(nq)) return armar(PRODUCTS, '');
    // Las siglas de marca ("jd", "mf") valen por la marca, no por las letras sueltas.
    if (toks.some(function (t) { return MARCA_ALIAS[t]; })) {
      var s = interpretar(nq), porSigla = s.desconocidas.length ? [] : buscar(s.conocidas, s.modelos);
      if (porSigla.length) return armar(porSigla, 'corregida:' + s.texto);
    }
    var ex = PRODUCTS.filter(function (x) { return matchesText(x, nq, cq, toks); });
    if (ex.length) return armar(ex, '');
    // Los parabrisas de camión no están en el catálogo: se deja el aviso para consultar por WhatsApp.
    if (/\bcamion/.test(nq)) return armar([], '');
    var r = interpretar(nq);
    function buscar(con, mod) {
      if (!con.length && !mod.length) return [];
      return PRODUCTS.filter(function (x) {
        return con.every(function (c) { return tieneAlguna(x, c.alts); }) &&
          mod.every(function (m) { return x.hayC.indexOf(compact(m)) >= 0; });
      });
    }
    if (!r.desconocidas.length) {
      var res = buscar(r.conocidas, r.modelos);
      if (res.length) return armar(res, 'corregida:' + r.texto);
    }
    if (!r.conocidas.some(identifica)) return armar([], '');
    // Se afloja de a poco: primero el tipo de máquina, después el modelo y por último el tipo de cristal.
    var sinMaq = r.conocidas.filter(function (c) { return !esMaquina(c.w); });
    var marca = sinMaq.filter(function (c) { return BRAND_WORDS[c.w] || MARCA_ALIAS[c.w]; });
    var intentos = [[sinMaq, r.modelos], [r.conocidas, []], [sinMaq, []], [marca, r.modelos], [marca, []]];
    for (var i = 0; i < intentos.length; i++) {
      var l = buscar(intentos[i][0], intentos[i][1]);
      if (!l.length) continue;
      var rank = {};
      l.forEach(function (x) { rank[x.p.id] = parecidoModelo(x, r.modelos); });
      return armar(l, 'parecida', rank);
    }
    return armar([], '');
  }
  var ultimaBusqueda = { q: null, r: null };
  function busqueda() {
    if (ultimaBusqueda.q !== state.f.q) ultimaBusqueda = { q: state.f.q, r: compilar(state.f.q) };
    return ultimaBusqueda.r;
  }
  function filtered(skip) {
    var f = state.f, b = busqueda();
    var res = PRODUCTS.filter(function (x) {
      if (skip !== 'brand' && f.brand && x.p.marca !== f.brand) return false;
      if (skip !== 'type' && f.type && x.p.tipo !== f.type) return false;
      if (skip !== 'color' && f.color && (x.p.color || '') !== f.color) return false;
      return !b.ids || !!b.ids[x.p.id];
    });
    var cq = compact(f.q);
    if (cq && !skip) {
      res = res.map(function (x) {
        var r = x.codeC === cq || x.fabC === cq ? 0 : (x.codeC.indexOf(cq) === 0 ? 1 : 2);
        return { x: x, r: b.rank ? -b.rank[x.p.id] : r };
      }).sort(function (a, b) { return a.r - b.r; }).map(function (o) { return o.x; });
    }
    return res;
  }
  var current = [];
  function applyFilters(keepScroll) {
    current = filtered();
    // chips de tipo según el resto de filtros
    var base = filtered('type');
    var counts = {};
    base.forEach(function (x) { counts[x.p.tipo] = (counts[x.p.tipo] || 0) + 1; });
    var types = Object.keys(counts).sort(function (a, b) { return typeRank(a) - typeRank(b) || a.localeCompare(b, 'es'); });
    if (state.f.type && !counts[state.f.type]) types.push(state.f.type);
    $('typeChips').innerHTML = types.map(function (t) {
      var on = state.f.type === t;
      return '<button type="button" class="chip' + (on ? ' on' : '') + '" data-type="' + esc(t) + '" aria-pressed="' + on + '">' +
        esc(t) + ' <span>' + (counts[t] || 0) + '</span></button>';
    }).join('');
    $('fBrand').value = state.f.brand;
    // contador de filtros activos (móvil)
    var n = (state.f.brand ? 1 : 0) + (state.f.type ? 1 : 0);
    $('filtersCount').hidden = !n; $('filtersCount').textContent = n;
    $('clearFilters').disabled = !(n || state.f.q || state.showAll);
    renderActiveBrand();
    var total = current.length;
    renderSearchNote(total);
    var idle = !state.f.q.trim() && !state.f.brand && !state.f.type && !state.showAll;
    $('catIdle').hidden = !idle;
    $('filters').classList.toggle('is-idle', idle);
    if (idle) {
      $('idleTypes').innerHTML = types.map(function (t) {
        return '<button type="button" class="chip" data-type="' + esc(t) + '">' + esc(t) + ' <span>' + (counts[t] || 0) + '</span></button>';
      }).join('');
      $('showAllN').textContent = '(' + total + ')';
      $('resultCount').textContent = total + ' cristales en catálogo';
      $('cards').innerHTML = ''; state.shown = 0;
      $('loadMore').hidden = true; $('empty').hidden = true;
      return;
    }
    $('resultCount').textContent = total === PRODUCTS.length
      ? total + ' cristales en catálogo'
      : total + ' ' + plural(total, 'resultado', 'resultados');
    renderCards(true);
    $('empty').hidden = total > 0;
    if (!total) {
      var q = (state.f.q || '').trim();
      $('emptyWa').href = waLink(FOTO_MSG + q);
      if ($('emptyTruck')) $('emptyTruck').href = waLink(CAMION_MSG + q);
    }
  }
  function renderSearchNote(total) {
    var el = $('searchNote'), n = total ? busqueda().nota : '';
    el.hidden = !n;
    if (!n) { el.innerHTML = ''; return; }
    if (n === 'parecida') {
      el.innerHTML = '<p><b>No encontramos exactamente “' + esc(state.f.q.trim()) + '”.</b> Te mostramos lo más parecido del catálogo. Si no es el tuyo, mandanos una foto y lo buscamos por vos.</p>' +
        '<a class="btn btn-wa" href="' + esc(waLink(FOTO_MSG + state.f.q.trim())) + '" target="_blank" rel="noopener noreferrer">' + svg('i-wa') + ' Enviar foto por WhatsApp</a>';
    } else {
      el.innerHTML = '<p>Mostrando resultados para <b>“' + esc(n.slice(10)) + '”</b>.</p>';
    }
  }
  function renderActiveBrand() {
    var el = $('activeBrand');
    var b = BRANDS[state.f.brand];
    if (!b) { el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    el.innerHTML = logoHTML(b, 'ab-logo') + '<div class="ab-txt"><span>Mostrando cristales</span><strong>' + esc(b.nombre) + '</strong></div>' +
      '<button type="button" class="btn btn-soft" id="abClear">Ver todas las marcas</button>';
    wireLogoFallback(el);
    $('abClear').addEventListener('click', function () { state.f.brand = ''; state.f.type = ''; applyFilters(); });
  }

  /* ----------------------------------------------------------- tarjetas */
  function detailsHTML(p, full) {
    var out = [];
    if (p.color) out.push(['Color', p.color]);
    if (p.agujeros) out.push(['Agujeros', p.agujeros]);
    if (p.medidas) out.push(['Medidas', p.medidas]);
    if (full && p.codigoFabricante) out.push([p.codigoFabricante.etiqueta, p.codigoFabricante.valor]);
    return out;
  }
  function imgHTML(p, cls, eager) {
    if (!p.imagen) {
      return '<div class="' + cls + ' noimg"><svg class="noimg-ico" viewBox="0 0 120 80" aria-hidden="true">' +
        '<path class="g" d="M14 66 26 16Q28 10 35 10h50q7 0 9 6l12 50q1 4-3 4H17q-4 0-3-4z"/>' +
        '<path class="s" d="M40 22 32 52M50 22 44 44"/></svg>' +
        '<span class="noimg-t">Dibujo no disponible</span><span class="noimg-s">Consultá medidas por WhatsApp</span></div>';
    }
    return '<div class="' + cls + '"><img src="img/croquis/' + esc(p.imagen.archivo) + '" width="' + p.imagen.ancho + '" height="' + p.imagen.alto +
      '" alt="Dibujo del cristal código ' + esc(p.codigo) + '" ' + (eager ? '' : 'loading="lazy" ') + 'decoding="async"></div>';
  }
  function stepperHTML(id, val, small) {
    return '<div class="stepper' + (small ? ' sm' : '') + '" data-id="' + esc(id) + '">' +
      '<button type="button" class="st-btn" data-st="-1" aria-label="Restar una unidad">' + svg('i-minus') + '</button>' +
      '<input type="text" inputmode="numeric" pattern="[0-9]*" value="' + val + '" aria-label="Cantidad" maxlength="6">' +
      '<button type="button" class="st-btn" data-st="1" aria-label="Sumar una unidad">' + svg('i-plus') + '</button></div>';
  }
  function cardHTML(x) {
    var p = x.p;
    var d = detailsHTML(p, false);
    var it = findItem(p.id);
    return '<article class="card' + (it ? ' in-quote' : '') + '" data-id="' + esc(p.id) + '">' +
      '<button type="button" class="card-media" data-open="' + esc(p.id) + '" aria-label="Ver ficha del cristal ' + esc(p.codigo) + '">' +
      imgHTML(p, 'card-img') + '<span class="card-zoom">Ver ficha</span></button>' +
      '<div class="card-body">' +
      '<div class="card-tags"><span class="tag-brand">' + esc(x.brand.nombre) + '</span><span class="tag-type">' + esc(p.tipo) + '</span></div>' +
      '<div class="card-code"><span>Código</span><strong>' + esc(p.codigo) + '</strong></div>' +
      '<h3 class="card-title"><button type="button" data-open="' + esc(p.id) + '" title="' + esc(p.descripcion) + '">' + esc(p.descripcion) + '</button></h3>' +
      (d.length ? '<ul class="card-specs">' + d.map(function (r) { return '<li><span>' + esc(r[0]) + '</span> ' + esc(r[1]) + '</li>'; }).join('') + '</ul>' : '') +
      (p.codigoFabricante ? '<p class="card-fab">' + esc(p.codigoFabricante.etiqueta) + ': <b>' + esc(p.codigoFabricante.valor) + '</b></p>' : '') +
      '<div class="card-status" aria-live="polite">' + statusHTML(it) + '</div>' +
      '<div class="card-actions">' + stepperHTML(p.id, defQty(), true) +
      '<button type="button" class="btn btn-dark add" data-add="' + esc(p.id) + '">' + svg('i-plus') + '<span>Agregar a mi cotización</span></button></div>' +
      '</div></article>';
  }
  function statusHTML(it) {
    return it ? svg('i-check') + ' En tu cotización: <b>' + unidades(it.qty) + '</b>' : '';
  }
  function renderCards(reset) {
    var box = $('cards');
    if (reset) { state.shown = 0; box.innerHTML = ''; }
    var next = current.slice(state.shown, state.shown + PAGE);
    box.insertAdjacentHTML('beforeend', next.map(cardHTML).join(''));
    state.shown += next.length;
    var rest = current.length - state.shown;
    $('loadMore').hidden = rest <= 0;
    $('loadMore').textContent = 'Ver más cristales (' + rest + ')';
  }
  function refreshCardsState() {
    qsa('.card', $('cards')).forEach(function (c) {
      var it = findItem(c.getAttribute('data-id'));
      c.classList.toggle('in-quote', !!it);
      c.querySelector('.card-status').innerHTML = statusHTML(it);
    });
    if (openProductId) renderProductStatus();
  }

  /* ---------------------------------------------- steppers (delegado) */
  function readStepper(st) {
    var inp = st.querySelector('input');
    return parseInt(inp.value, 10);
  }
  function validQtyStr(v) { return /^\d+$/.test(String(v).trim()) && parseInt(v, 10) >= 1 && parseInt(v, 10) <= MAX_QTY; }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.st-btn');
    if (b) {
      var st = b.closest('.stepper');
      var inp = st.querySelector('input');
      var cur = parseInt(inp.value, 10); if (!(cur >= 1)) cur = 1;
      var nv = Math.max(1, Math.min(MAX_QTY, cur + parseInt(b.getAttribute('data-st'), 10)));
      inp.value = nv;
      inp.classList.remove('bad');
      if (st.hasAttribute('data-q')) setQty(st.getAttribute('data-id'), nv);
      return;
    }
    var a = e.target.closest('[data-add]');
    if (a) {
      var scope = a.closest('.card, .modal-info');
      var stp = scope.querySelector('.stepper');
      var inpt = stp.querySelector('input');
      if (!validQtyStr(inpt.value)) {
        inpt.classList.add('bad'); inpt.focus();
        toast('Ingresá una cantidad válida: un número entero mayor o igual a 1.', 'warn');
        return;
      }
      addItem(a.getAttribute('data-add'), parseInt(inpt.value, 10));
      inpt.value = 1;
      a.classList.add('pulse'); setTimeout(function () { a.classList.remove('pulse'); }, 500);
      return;
    }
    var o = e.target.closest('[data-open]');
    if (o) { openProduct(o.getAttribute('data-open')); }
  });
  document.addEventListener('input', function (e) {
    var inp = e.target;
    if (!inp.closest || !inp.closest('.stepper')) return;
    // No se corrige en silencio (un "1.5" no debe convertirse en 15): se marca y se valida al confirmar.
    inp.classList.toggle('bad', inp.value !== '' && !validQtyStr(inp.value));
  });
  document.addEventListener('change', function (e) {
    var inp = e.target;
    if (!inp.closest) return;
    var st = inp.closest('.stepper');
    if (!st) return;
    var v = inp.value.trim();
    if (st.hasAttribute('data-q')) {
      var it = findItem(st.getAttribute('data-id'));
      if (!validQtyStr(v)) {
        inp.value = it ? it.qty : 1; inp.classList.remove('bad');
        toast(/^0+$/.test(v) || v === ''
          ? 'La cantidad mínima es 1. Para quitar el cristal usá el botón eliminar.'
          : 'Ingresá una cantidad válida: un número entero mayor o igual a 1.', 'warn', 3600);
        return;
      }
      inp.classList.remove('bad');
      setQty(st.getAttribute('data-id'), parseInt(v, 10));
      toast('Actualizamos la cantidad seleccionada.', 'ok');
    } else {
      // Tarjeta: se marca el error; "Agregar" no procede hasta que la cantidad sea válida.
      inp.classList.toggle('bad', !validQtyStr(v));
    }
  });

  /* --------------------------------------------------- ficha (modal) */
  var openProductId = null;
  function openProduct(id) {
    var x = BY_ID[id]; if (!x) return;
    var p = x.p;
    openProductId = id;
    $('pMedia').innerHTML = imgHTML(p, 'pm-img', true) +
      (p.imagen ? '<p class="pm-hint">' + svg('i-search') + 'Tocá el dibujo para verlo más grande.</p>' : '');
    var rows = detailsHTML(p, true);
    $('pInfo').innerHTML =
      '<div class="pm-brand">' + logoHTML(x.brand, 'pm-logo') + '<span class="tag-type">' + esc(p.tipo) + '</span></div>' +
      '<div class="card-code big"><span>Código</span><strong>' + esc(p.codigo) + '</strong></div>' +
      '<h2 id="pTitle">' + esc(p.descripcion) + '</h2>' +
      '<dl class="pm-specs"><div><dt>Marca</dt><dd>' + esc(x.brand.nombre) + '</dd></div><div><dt>Tipo de cristal</dt><dd>' + esc(p.tipo) + '</dd></div>' +
      rows.map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl>' +
      '<div class="card-status pm-status" aria-live="polite"></div>' +
      '<div class="card-actions">' + stepperHTML(p.id, defQty(), false) +
      '<button type="button" class="btn btn-dark add grow" data-add="' + esc(p.id) + '">' + svg('i-plus') + '<span>Agregar a mi cotización</span></button></div>' +
      '<a class="btn btn-text pm-wa" href="' + esc(waLink('¡Hola! Quisiera consultar por este cristal:\nCódigo: ' + p.codigo +
        '\nMarca: ' + x.brand.nombre + '\nDescripción: ' + p.descripcion + (p.color ? '\nColor: ' + p.color : ''))) +
      '" target="_blank" rel="noopener noreferrer">' + svg('i-wa') + ' Consultar por este cristal</a>';
    wireLogoFallback($('pInfo'));
    renderProductStatus();
    var img = $('pMedia').querySelector('img');
    if (img) {
      img.setAttribute('tabindex', '0');
      img.setAttribute('role', 'button');
      img.addEventListener('click', function () { openLightbox(p); });
      img.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLightbox(p); } });
    }
    openOverlay($('pModal'), 'modal');
    setTimeout(function () { $('pModal').querySelector('.modal-x').focus(); }, 30);
  }
  function renderProductStatus() {
    var s = $('pInfo').querySelector('.pm-status');
    if (s) s.innerHTML = statusHTML(findItem(openProductId));
  }
  qsa('[data-close-modal]').forEach(function (b) { b.addEventListener('click', function () { closeOverlay('modal'); }); });

  /* ------------------------------------------- croquis en pantalla completa */
  var LB = { top: 0, bot: 0, s: 1, tx: 0, ty: 0, bw: 0, bh: 0, W: 0, H: 0, max: 8, ptrs: {}, pinch: null, drag: null, tap: 0, tapX: 0, tapY: 0 };
  var lbStage = $('lightbox') ? $('lbStage') : null, lbImg = lbStage ? $('lbImg') : null;
  function lbLayout(keep) {
    var r = lbStage.getBoundingClientRect();
    var nw = lbImg.naturalWidth || 1, nh = lbImg.naturalHeight || 1;
    var pad = window.innerWidth < 700 ? 10 : 40;
    // espacio libre entre la barra superior y los controles de zoom
    LB.top = $('lightbox').querySelector('.lb-top').offsetHeight + 4;
    LB.bot = r.height - $('lightbox').querySelector('.lb-tools').getBoundingClientRect().top + 10;
    var k = Math.min((r.width - pad * 2) / nw, (r.height - LB.top - LB.bot) / nh);
    var oldBw = LB.bw;
    LB.W = r.width; LB.H = r.height; LB.bw = nw * k; LB.bh = nh * k;
    // permite ver el croquis hasta 4 veces su resolución real y al menos 4x el ajuste
    LB.max = Math.max(4, (nw * 4) / LB.bw);
    lbImg.style.width = LB.bw + 'px'; lbImg.style.height = LB.bh + 'px';
    if (keep && oldBw) { LB.s = LB.s * oldBw / LB.bw; } else { LB.s = 1; }
    lbApply();
  }
  function lbClamp() {
    var w = LB.bw * LB.s, h = LB.bh * LB.s;
    LB.tx = w <= LB.W ? (LB.W - w) / 2 : Math.min(0, Math.max(LB.W - w, LB.tx));
    var aH = LB.H - LB.top - LB.bot;
    LB.ty = h <= aH ? LB.top + (aH - h) / 2 : h <= LB.H ? Math.min(LB.top, Math.max(LB.H - LB.bot - h, LB.ty)) : Math.min(0, Math.max(LB.H - h, LB.ty));
  }
  function lbApply(anim) {
    lbClamp();
    lbImg.classList.toggle('anim', !!anim);
    lbImg.style.transform = 'translate(' + LB.tx + 'px,' + LB.ty + 'px) scale(' + LB.s + ')';
    $('lbPct').textContent = Math.round(LB.s * 100) + '%';
    lbStage.classList.toggle('zoomed', LB.s > 1.01);
  }
  function lbZoomAt(ns, px, py, anim) {
    ns = Math.min(LB.max, Math.max(1, ns));
    LB.tx = px - (px - LB.tx) * (ns / LB.s);
    LB.ty = py - (py - LB.ty) * (ns / LB.s);
    LB.s = ns;
    lbApply(anim);
  }
  function lbPoint(e) { var r = lbStage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function openLightbox(p) {
    if (!lbStage || !p.imagen) return;
    LB.s = 1; LB.bw = 0;
    $('lbTitle').textContent = 'Código ' + p.codigo + ' · ' + p.descripcion;
    $('lbHint').textContent = matchMedia('(pointer: coarse)').matches
      ? 'Pellizcá para zoom · arrastrá para mover · doble toque'
      : 'Rueda del mouse para hacer zoom · arrastrá para mover · doble clic para acercar';
    lbImg.alt = 'Dibujo del cristal código ' + p.codigo;
    lbImg.onload = function () { lbLayout(); };
    lbImg.src = 'img/croquis/' + p.imagen.archivo;
    openOverlay($('lightbox'), 'lb');
    if (lbImg.complete && lbImg.naturalWidth) lbLayout();
    setTimeout(function () { $('lightbox').querySelector('[data-lb="close"]').focus(); }, 30);
  }
  if (lbStage) {
    qsa('[data-lb]', $('lightbox')).forEach(function (b) {
      b.addEventListener('click', function () {
        var a = b.getAttribute('data-lb');
        if (a === 'close') closeOverlay('lb');
        else if (a === 'fit') { LB.s = 1; lbApply(true); }
        else lbZoomAt(LB.s * (a === 'in' ? 1.6 : 1 / 1.6), LB.W / 2, LB.H / 2, true);
      });
    });
    lbStage.addEventListener('wheel', function (e) {
      e.preventDefault();
      var pt = lbPoint(e);
      lbZoomAt(LB.s * Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0018)), pt.x, pt.y);
    }, { passive: false });
    lbStage.addEventListener('pointerdown', function (e) {
      lbStage.setPointerCapture && lbStage.setPointerCapture(e.pointerId);
      LB.ptrs[e.pointerId] = lbPoint(e);
      var ids = Object.keys(LB.ptrs);
      if (ids.length === 2) {
        var a = LB.ptrs[ids[0]], b = LB.ptrs[ids[1]];
        LB.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, s: LB.s };
        LB.drag = null;
      } else if (ids.length === 1) {
        LB.drag = { x: LB.ptrs[ids[0]].x, y: LB.ptrs[ids[0]].y, tx: LB.tx, ty: LB.ty, moved: false };
      }
    });
    lbStage.addEventListener('pointermove', function (e) {
      if (!LB.ptrs[e.pointerId]) return;
      LB.ptrs[e.pointerId] = lbPoint(e);
      var ids = Object.keys(LB.ptrs);
      if (LB.pinch && ids.length >= 2) {
        var a = LB.ptrs[ids[0]], b = LB.ptrs[ids[1]];
        var d = Math.hypot(a.x - b.x, a.y - b.y);
        lbZoomAt(LB.pinch.s * d / LB.pinch.d, (a.x + b.x) / 2, (a.y + b.y) / 2);
      } else if (LB.drag) {
        var pt = LB.ptrs[e.pointerId];
        var dx = pt.x - LB.drag.x, dy = pt.y - LB.drag.y;
        if (Math.abs(dx) + Math.abs(dy) > 4) LB.drag.moved = true;
        LB.tx = LB.drag.tx + dx; LB.ty = LB.drag.ty + dy;
        lbApply();
      }
    });
    function lbUp(e) {
      if (!LB.ptrs[e.pointerId]) return;
      var pt = LB.ptrs[e.pointerId];
      delete LB.ptrs[e.pointerId];
      var left = Object.keys(LB.ptrs);
      if (LB.pinch) {
        LB.pinch = null;
        if (left.length === 1) { var q = LB.ptrs[left[0]]; LB.drag = { x: q.x, y: q.y, tx: LB.tx, ty: LB.ty, moved: true }; }
        return;
      }
      var wasDrag = LB.drag && LB.drag.moved;
      LB.drag = null;
      if (e.type !== 'pointerup' || wasDrag) return;
      var now = Date.now();
      if (now - LB.tap < 320 && Math.hypot(pt.x - LB.tapX, pt.y - LB.tapY) < 30) {
        LB.tap = 0;
        if (LB.s > 1.01) { LB.s = 1; lbApply(true); } else lbZoomAt(2.5, pt.x, pt.y, true);
      } else { LB.tap = now; LB.tapX = pt.x; LB.tapY = pt.y; }
    }
    lbStage.addEventListener('pointerup', lbUp);
    lbStage.addEventListener('pointercancel', lbUp);
    document.addEventListener('keydown', function (e) {
      if (overlays[overlays.length - 1] !== 'lb') return;
      if (e.key === '+' || e.key === '=') { e.preventDefault(); lbZoomAt(LB.s * 1.6, LB.W / 2, LB.H / 2, true); }
      else if (e.key === '-' || e.key === '_') { e.preventDefault(); lbZoomAt(LB.s / 1.6, LB.W / 2, LB.H / 2, true); }
      else if (e.key === '0') { e.preventDefault(); LB.s = 1; lbApply(true); }
    });
    window.addEventListener('resize', function () { if (overlays.indexOf('lb') >= 0) lbLayout(true); });
  }

  /* -------------------------------------------------------- modalidad */
  function renderMode() {
    var m = state.mode;
    qsa('[data-mode]').forEach(function (b) {
      var on = b.getAttribute('data-mode') === m;
      b.classList.toggle('on', on);
      if (b.getAttribute('role') === 'radio') b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    $('modeChipText').innerHTML = m === 'mayorista' ? '<span class="mc-pre">Cliente </span><span class="mc-m">mayorista</span>' : m === 'particular' ? '<span class="mc-pre">Cliente </span><span class="mc-m">particular</span>' : '¿Particular o mayorista?';
    $('modeChip').classList.toggle('set', !!m);
    $('modeChip').classList.toggle('wholesale', m === 'mayorista');
    $('cuitReq').hidden = m !== 'mayorista';
    $('cuitOpt').hidden = m === 'mayorista';
    $('wrapEmpresa').hidden = m !== 'mayorista';
    if ($('optDomicilio')) renderEntrega();
    if (m !== 'mayorista') setErr('Empresa', '');
  }
  function initMode() {
    qsa('.mode-card[data-mode], .mode-switch [data-mode]').forEach(function (b) {
      b.addEventListener('click', function () {
        setMode(b.getAttribute('data-mode'));
        if (b.closest('#modePicker')) closeOverlay('mp');
      });
    });
    $('modeChip').addEventListener('click', function () { openOverlay($('modePicker'), 'mp'); setTimeout(function () { $('modePicker').querySelector('.mode-card').focus(); }, 30); });
    qsa('[data-close-mp]').forEach(function (b) { b.addEventListener('click', function () { closeOverlay('mp'); }); });
  }

  /* ---------------------------------------------------------- badges */
  function renderBadges() {
    var u = totalUnits();
    $('quoteBadge').textContent = u;
    $('quoteBadge').classList.toggle('has', u > 0);
    $('openQuote').setAttribute('aria-label', 'Mi cotización, ' + unidades(u));
    $('mobileBarText').textContent = '— ' + unidades(u);
    $('mobileBar').hidden = u === 0;
    $('navQuoteTxt').textContent = u ? unidades(u) + ' seleccionadas' : 'Tu selección de cristales';
    document.body.classList.toggle('has-bar', u > 0);
  }

  /* ------------------------------------------------------------ panel */
  function quoteIssue() {
    var u = totalUnits();
    if (!state.items.length) return 'Todavía no elegiste ningún cristal.';
    if (!state.mode) return 'Elegí si sos cliente particular o mayorista para continuar.';
    var bajo = underMin();
    if (bajo.length) {
      var cods = bajo.map(function (it) { return BY_ID[it.id].p.codigo; });
      return 'La cotización mayorista requiere al menos ' + MIN + ' unidades de cada código. ' +
        (cods.length === 1 ? 'Completá el código ' + cods[0] + '.' : 'Completá los códigos ' + cods.slice(0, -1).join(', ') + ' y ' + cods[cods.length - 1] + '.');
    }
    return '';
  }
  function renderDrawer() {
    var items = state.items;
    var u = totalUnits();
    // lista
    $('qEmpty').hidden = items.length > 0;
    $('qTotals').hidden = !items.length;
    $('clearQuote').hidden = !items.length;
    $('qList').innerHTML = items.map(function (it) {
      var x = BY_ID[it.id]; var p = x.p;
      var falt = state.mode === 'mayorista' && it.qty < MIN ? MIN - it.qty : 0;
      return '<li class="q-item' + (falt ? ' q-under' : '') + '">' +
        '<button type="button" class="q-thumb" data-open="' + esc(p.id) + '" aria-label="Ver ficha ' + esc(p.codigo) + '">' + imgHTML(p, 'q-img') + '</button>' +
        '<div class="q-info"><div class="q-code">' + esc(p.codigo) + ' <span>' + esc(x.brand.nombre) + '</span></div>' +
        '<p class="q-desc">' + esc(p.descripcion) + '</p>' +
        '<p class="q-meta">' + esc(p.tipo) + (p.color ? ' · ' + esc(p.color) : '') + '</p>' +
        '<div class="q-row">' + stepperHTML(p.id, it.qty, true).replace('class="stepper sm"', 'class="stepper sm" data-q') +
        '<button type="button" class="icon-btn q-del" data-del="' + esc(p.id) + '" aria-label="Eliminar código ' + esc(p.codigo) + '">' + svg('i-trash') + '</button></div>' +
        (falt ? '<p class="q-warn">Mínimo ' + MIN + ' por código: ' + plural(falt, 'falta ', 'faltan ') + unidades(falt) + '.</p>' : '') +
        '</div></li>';
    }).join('');
    $('tCodes').textContent = items.length;
    $('tUnits').textContent = u;
    // modo
    var m = state.mode;
    $('modeHint').textContent = m === 'mayorista'
      ? 'Mínimo ' + MIN + ' unidades por código.'
      : m === 'particular' ? 'Podés cotizar desde una unidad.'
        : 'Elegí uno de los dos para continuar.';
    $('modeHint').classList.toggle('need', !m);
    // progreso mayorista
    var pr = $('wholesaleProgress');
    pr.hidden = m !== 'mayorista';
    if (m === 'mayorista') {
      var nT = items.length, nOk = nT - underMin().length;
      var pct = nT ? Math.round(nOk / nT * 100) : 0;
      $('progressFill').style.width = pct + '%';
      $('progressBar').setAttribute('aria-valuemax', nT);
      $('progressBar').setAttribute('aria-valuenow', nOk);
      var ok = nT > 0 && nOk === nT;
      pr.classList.toggle('ok', ok);
      var nf = nT - nOk;
      $('progressText').textContent = ok
        ? '¡Listo! Ya podés pedir tu cotización mayorista.'
        : (nf === 1 ? 'Falta completar 1 código.' : 'Falta completar ' + nf + ' códigos.');
      $('progressCount').textContent = nOk + ' de ' + nT + ' ' + plural(nT, 'código', 'códigos') + ' con ' + MIN + ' o más';
      $('progressBar').setAttribute('aria-valuetext', $('progressCount').textContent);
    }
    $('quoteHelp').href = waLink('¡Hola! Estoy armando una cotización en la web y necesito ayuda.' +
      (items.length ? ' Elegí: ' + items.slice(0, 15).map(function (it) { return 'código ' + BY_ID[it.id].p.codigo + ' (' + it.qty + ')'; }).join(', ') + (items.length > 15 ? ' y más' : '') + '.' : ''));
    var issue = quoteIssue();
    if (state.step === 1) {
      $('blockMsg').hidden = !issue || !items.length;
      $('blockMsg').textContent = issue;
      $('toStep2').setAttribute('aria-disabled', issue ? 'true' : 'false');
      $('toStep2').classList.toggle('is-disabled', !!issue);
    }
    if (state.step > 1 && issue) { goStep(1); }
    else if (state.step === 3) { renderPreview(); }
  }
  function goStep(n) {
    state.step = n; saveUI();
    $('toasts').innerHTML = '';
    [1, 2, 3].forEach(function (i) {
      $('step' + i).hidden = i !== n;
      $('footRow' + i).hidden = i !== n;
    });
    qsa('#steps li').forEach(function (li) {
      var s = parseInt(li.getAttribute('data-step'), 10);
      li.classList.toggle('on', s === n);
      li.classList.toggle('done', s < n);
      if (s === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    $('blockMsg').hidden = true;
    $('drawerBody').scrollTop = 0;
    if (n === 1) renderDrawer();
    if (n === 2) { fillForm(); renderMode(); }
    if (n === 3) { resetSendState(); renderPreview(); }
  }
  function openDrawer(step, replace) {
    var s = step || state.step || 1;
    if (s > 1 && quoteIssue()) s = 1;
    if (s === 3 && !validateForm(false)) s = 2;
    renderDrawer();
    goStep(s);
    openOverlay($('drawer'), 'drawer', replace);
    setTimeout(function () { $('drawer').querySelector('.drawer-head .icon-btn').focus(); }, 40);
  }
  function initDrawer() {
    ['openQuote', 'mobileBar', 'footQuote'].forEach(function (id) {
      $(id).addEventListener('click', function () { openDrawer(); });
    });
    qsa('[data-close-drawer]').forEach(function (b) {
      b.addEventListener('click', function () {
        var goto = b.getAttribute('data-goto');
        closeOverlay('drawer');
        if (goto) setTimeout(scrollToCatalog, 260);
      });
    });
    $('qList').addEventListener('click', function (e) {
      var d = e.target.closest('[data-del]');
      if (d) removeItem(d.getAttribute('data-del'));
    });
    $('clearQuote').addEventListener('click', function () {
      askConfirm('¿Borrar todo?', 'Se van a quitar todos los cristales que elegiste.', 'Sí, borrar todo', function () {
        state.items = []; quoteChanged(); toast('Borraste todos los cristales.', 'info');
      });
    });
    $('toStep2').addEventListener('click', function () {
      var issue = quoteIssue();
      if (issue) {
        $('blockMsg').hidden = false; $('blockMsg').textContent = issue;
        $('blockMsg').classList.remove('shake'); void $('blockMsg').offsetWidth; $('blockMsg').classList.add('shake');
        if (!state.mode) { var ms = $('step1').querySelector('.mode-switch'); ms.classList.add('attn'); setTimeout(function () { ms.classList.remove('attn'); }, 1200); }
        return;
      }
      goStep(2);
      setTimeout(function () { $('fNombre').focus(); }, 60);
    });
    $('back1').addEventListener('click', function () { readForm(); goStep(1); });
    $('toStep3').addEventListener('click', function () {
      readForm();
      if (quoteIssue()) { goStep(1); return; }
      if (!validateForm(true)) return;
      goStep(3);
    });
    $('back2').addEventListener('click', function () { goStep(2); });
    $('step2').addEventListener('submit', function (e) { e.preventDefault(); $('toStep3').click(); });
    $('newQuote').addEventListener('click', function () {
      askConfirm('¿Iniciar una nueva cotización?', 'Se quitarán los cristales seleccionados y los datos cargados en esta sesión.', 'Iniciar nueva', function () {
        state.items = []; state.form = {}; saveForm(); clearFormFields();
        quoteChanged(); goStep(1);
        toast('Listo, podés armar una nueva cotización.', 'info');
      });
    });
    $('copyMsg').addEventListener('click', function () { doCopy(); });
    $('sendWa').addEventListener('click', onSend);
  }

  /* --------------------------------------------------------- formulario */
  var FIELDS = ['Nombre', 'Empresa', 'Cuit', 'Direccion', 'Localidad', 'Provincia', 'Cp', 'Transporte', 'Deposito', 'Comentarios'];
  var RADIOS = { entrega: 'Entrega', embalaje: 'Embalaje', tmodo: 'Tmodo', embalajeT: 'EmbalajeT' };
  var ENTREGA_TXT = { retiro: 'Retiro por fábrica (Córdoba o Buenos Aires)', transporte: 'Envío por transporte', domicilio: 'Entrega a domicilio con camión (mayorista, sujeta a evaluación)' };
  var EMBALAJE_TXT = { granel: 'A granel (sin embalaje)', carton: 'Caja de cartón (costo adicional)', madera: 'Cajón de madera (costo adicional)' };
  var TMODO_TXT = { deposito: 'AgroCristal lo lleva al depósito del transporte (sin costo)', retira: 'Mi transporte retira por fábrica (Córdoba o Buenos Aires)' };
  var ADDR = ['Direccion', 'Localidad', 'Provincia', 'Cp'];
  function radioVal(name) { var r = document.querySelector('input[name="' + name + '"]:checked'); return r ? r.value : ''; }
  function entregaActual() {
    var e = state.form.entrega || '';
    if (e === 'domicilio' && state.mode !== 'mayorista') return '';
    return e;
  }
  function renderEntrega() {
    var e = entregaActual();
    if (state.form.entrega === 'domicilio' && state.mode !== 'mayorista') {
      state.form.entrega = '';
      var r = document.querySelector('input[name="entrega"][value="domicilio"]'); if (r) r.checked = false;
      saveForm();
    }
    var may = state.mode === 'mayorista';
    // Particulares: sin retiro con transporte propio.
    var ret = document.querySelector('input[name="tmodo"][value="retira"]');
    if (!may && ret && ret.checked) { ret.checked = false; state.form.tmodo = ''; saveForm(); }
    $('optRetira').hidden = !may;
    if (!may && e === 'transporte' && !radioVal('tmodo')) {
      var dep = document.querySelector('input[name="tmodo"][value="deposito"]');
      dep.checked = true; state.form.tmodo = 'deposito'; saveForm();
    }
    $('optDomicilio').hidden = !may;
    $('ocTransTxt').textContent = may ? 'Lo llevamos a tu transporte sin costo, o tu transporte lo retira por fábrica.' : 'Lo llevamos al transporte que elijas, sin costo.';
    $('subRetiro').hidden = e !== 'retiro';
    $('subTransporte').hidden = e !== 'transporte';
    $('subDomicilio').hidden = e !== 'domicilio';
    qsa('.opt-card').forEach(function (c) { c.classList.toggle('on', c.querySelector('input').checked); });
    var tm = e === 'transporte' ? radioVal('tmodo') : '';
    // Particular: hay una sola forma, no hace falta preguntar.
    $('wrapTmodo').hidden = !may;
    var nose = !!state.form.nose;
    $('fNose').checked = nose;
    $('wrapNose').hidden = !tm;
    $('wrapTransporte').hidden = !tm || nose;
    $('wrapDeposito').hidden = tm !== 'deposito' || nose;
    $('wrapEmbalajeT').hidden = tm !== 'retira';
    $('noteCarton').hidden = tm !== 'deposito';
    $('noteFlete').hidden = !tm;
    // El domicilio del cliente solo se pide para entrega a domicilio.
    qsa('.js-addr').forEach(function (w) { w.hidden = e !== 'domicilio'; });
    if (e !== 'domicilio') ADDR.forEach(function (k) { setErr(k, ''); });
    if ($('wrapDeposito').hidden) setErr('Deposito', '');
    if ($('wrapTransporte').hidden) setErr('Transporte', '');
    if ($('wrapEmbalajeT').hidden) setErr('EmbalajeT', '');
  }
  var touched = {};
  function fillForm() {
    FIELDS.forEach(function (k) {
      var el = $('f' + k); var v = state.form[k.toLowerCase()];
      if (v != null && el.value !== v) el.value = v;
    });
    $('cCount').textContent = $('fComentarios').value.length;
    Object.keys(RADIOS).forEach(function (n) {
      qsa('input[name="' + n + '"]').forEach(function (r) { r.checked = r.value === state.form[n]; });
    });
    renderEntrega();
  }
  function clearFormFields() {
    FIELDS.forEach(function (k) { $('f' + k).value = ''; setErr(k, ''); });
    qsa('#step2 input[type="radio"]').forEach(function (r) { r.checked = false; });
    Object.keys(RADIOS).forEach(function (n) { setErr(RADIOS[n], ''); });
    $('fNose').checked = false; state.form.nose = false;
    touched = {}; renderEntrega();
  }
  function readForm() {
    FIELDS.forEach(function (k) { state.form[k.toLowerCase()] = $('f' + k).value; });
    Object.keys(RADIOS).forEach(function (n) { state.form[n] = radioVal(n); });
    state.form.nose = $('fNose').checked;
    saveForm();
  }
  function setErr(k, msg) {
    var e = $('e' + k), f = $('f' + k);
    if (e && !f) { e.textContent = msg; return; }
    if (!e || !f) return;
    e.textContent = msg;
    f.classList.toggle('invalid', !!msg);
    if (msg) { f.setAttribute('aria-invalid', 'true'); f.setAttribute('aria-describedby', 'e' + k); }
    else { f.removeAttribute('aria-invalid'); f.removeAttribute('aria-describedby'); }
  }
  var NAME_RE;
  try { NAME_RE = new RegExp("^[\\p{L}][\\p{L}\\p{M}\\s'’.\\-]*$", 'u'); } catch (e) { NAME_RE = /^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ\s'’.\-]*$/; }
  function clean(s) { return String(s || '').replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim(); }
  function cuitDigits(v) { return String(v || '').replace(/[\s\-.]/g, ''); }
  function cuitValid(v) {
    var d = cuitDigits(v);
    if (!/^\d{11}$/.test(d)) return false;
    if (['20', '23', '24', '25', '26', '27', '30', '33', '34'].indexOf(d.slice(0, 2)) < 0) return false;
    var w = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2], s = 0;
    for (var i = 0; i < 10; i++) s += parseInt(d[i], 10) * w[i];
    var dv = 11 - (s % 11);
    if (dv === 11) dv = 0;
    if (dv === 10) return false;
    return dv === parseInt(d[10], 10);
  }
  function cuitFormat(v) { var d = cuitDigits(v); return /^\d{11}$/.test(d) ? d.slice(0, 2) + '-' + d.slice(2, 10) + '-' + d.slice(10) : v; }
  function checkField(k) {
    var v = $('f' + k) ? $('f' + k).value : '';
    var c = clean(v);
    switch (k) {
      case 'Nombre':
        if (!c) return 'Ingresá tu nombre y apellido.';
        if (!NAME_RE.test(c)) return 'Usá solo letras, espacios, apóstrofes o guiones.';
        if (c.length < 3) return 'Ingresá tu nombre y apellido completos.';
        return '';
      case 'Empresa':
        if (state.mode !== 'mayorista') return '';
        if (!c) return 'Ingresá el nombre de la empresa o comercio.';
        if (c.length < 2) return 'El nombre de la empresa es demasiado corto.';
        return '';
      case 'Cuit':
        var d = cuitDigits(v);
        if (!d) return state.mode === 'mayorista' ? 'Ingresá tu CUIT/CUIL.' : '';
        if (/[^\d]/.test(d)) return 'El CUIT/CUIL solo puede tener números y guiones.';
        if (d.length !== 11) return 'El CUIT/CUIL debe tener 11 números (tenés ' + d.length + ').';
        if (!cuitValid(d)) return 'Ingresá un CUIT/CUIL válido. Revisá los números: el dígito verificador no coincide.';
        return '';
      case 'Direccion':
        if (entregaActual() !== 'domicilio') return '';
        if (!c) return 'Ingresá la dirección de entrega.';
        if (c.length < 4 || !/[0-9A-Za-zÀ-ÿ]/.test(c)) return 'Indicá una dirección más completa (calle y número, ruta y km o establecimiento).';
        return '';
      case 'Localidad':
        if (entregaActual() !== 'domicilio') return '';
        if (!c) return 'Ingresá la localidad.';
        if (c.length < 2) return 'Ingresá una localidad válida.';
        return '';
      case 'Provincia':
        if (entregaActual() !== 'domicilio') return '';
        if (!c) return 'Elegí la provincia.';
        return '';
      case 'Entrega':
        if (!radioVal('entrega') || (radioVal('entrega') === 'domicilio' && state.mode !== 'mayorista')) return 'Elegí cómo querés recibir tu pedido.';
        return '';
      case 'Embalaje':
        if (radioVal('entrega') === 'retiro' && !radioVal('embalaje')) return 'Elegí si lo llevás a granel, en caja de cartón o en cajón de madera.';
        return '';
      case 'Tmodo':
        if (radioVal('entrega') === 'transporte' && !radioVal('tmodo')) return 'Elegí cómo llega el pedido al transporte.';
        return '';
      case 'EmbalajeT':
        if (radioVal('entrega') === 'transporte' && radioVal('tmodo') === 'retira' && !radioVal('embalajeT')) return 'Elegí caja de cartón o cajón de madera.';
        return '';
      case 'Transporte':
        if (radioVal('entrega') === 'transporte' && radioVal('tmodo') && !state.form.nose && !c) return 'Indicá el nombre del transporte, o marcá “Todavía no lo sé”.';
        return '';
      case 'Deposito':
        if (radioVal('entrega') === 'transporte' && radioVal('tmodo') === 'deposito' && !state.form.nose && c.length < 4) return 'Indicá la dirección del depósito donde dejamos el pedido, o marcá “Todavía no lo sé”.';
        return '';
      case 'Cp':
        if (!c || entregaActual() !== 'domicilio') return '';
        if (!/^[A-Za-z]?\d{4}[A-Za-z]{0,3}$/.test(c.replace(/\s/g, ''))) return 'Ingresá un código postal válido (por ejemplo 5000 o X5000ABC).';
        return '';
    }
    return '';
  }
  function validateForm(show) {
    readForm();
    var first = null;
    var ORDER = ['Nombre', 'Empresa', 'Cuit', 'Entrega', 'Embalaje', 'Tmodo', 'Transporte', 'Deposito', 'EmbalajeT', 'Direccion', 'Localidad', 'Provincia', 'Cp', 'Comentarios'];
    ORDER.forEach(function (k) {
      var m = checkField(k);
      if (show) setErr(k, m);
      if (m && !first) first = k;
    });
    if (first && show) {
      var el = $('f' + first) || document.querySelector('#e' + first);
      if (!$('f' + first)) { var grp = { Entrega: 'entrega', Embalaje: 'embalaje', Tmodo: 'tmodo', EmbalajeT: 'embalajeT' }[first]; el = document.querySelector('input[name="' + grp + '"]') || el; }
      el.focus();
      try { el.scrollIntoView({ block: 'center' }); } catch (e) { /* */ }
    }
    return !first;
  }
  function initForm() {
    $('fNose').addEventListener('change', function () { readForm(); renderEntrega(); });
    qsa('#step2 input[type="radio"]').forEach(function (r) {
      r.addEventListener('change', function () {
        readForm(); renderEntrega();
        var k = RADIOS[r.name]; setErr(k, '');
        if (r.name === 'entrega') { setErr('Embalaje', ''); setErr('Tmodo', ''); setErr('EmbalajeT', ''); }
      });
    });
    FIELDS.forEach(function (k) {
      var el = $('f' + k);
      el.addEventListener('blur', function () {
        if (k === 'Cuit' && cuitValid(el.value)) el.value = cuitFormat(el.value);
        if (k !== 'Comentarios' && k !== 'Provincia') {
          var c = clean(el.value); if (c !== el.value && k !== 'Comentarios') el.value = c;
        }
        if (el.value || touched[k]) { touched[k] = true; setErr(k, checkField(k)); }
        readForm();
      });
      el.addEventListener('input', function () {
        if (k === 'Cuit') {
          var raw = el.value.replace(/[^\d\-\s.]/g, '');
          if (raw !== el.value) el.value = raw;
        }
        if (k === 'Comentarios') $('cCount').textContent = el.value.length;
        if (touched[k] && $('e' + k) && $('e' + k).textContent) setErr(k, checkField(k));
        readForm();
      });
      el.addEventListener('change', function () { if (k === 'Provincia') { touched[k] = true; setErr(k, checkField(k)); } readForm(); });
      el.addEventListener('focus', function () {
        // Mantiene el campo visible cuando se abre el teclado del celular
        setTimeout(function () { try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { /* */ } }, 300);
      });
    });
  }

  /* ------------------------------------------------------------ mensaje */
  function cleanMulti(s) {
    return String(s || '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '')
      .split('\n').map(function (l) { return l.replace(/[ \t]+/g, ' ').trim(); }).join('\n')
      .replace(/\n{3,}/g, '\n\n').trim();
  }
  function buildMessage() {
    var f = state.form;
    var L = [];
    var may = state.mode === 'mayorista';
    L.push('*SOLICITUD DE COTIZACIÓN*');
    L.push('');
    L.push('¡Hola! Quisiera solicitar una cotización por los siguientes cristales para maquinaria agrícola.');
    L.push('');
    L.push('*TIPO DE CLIENTE*');
    L.push(may ? 'Mayorista' : 'Particular');
    L.push('');
    L.push('*DATOS DEL CLIENTE*');
    L.push('Nombre y apellido: ' + clean(f.nombre));
    if (may) L.push('Empresa: ' + clean(f.empresa));
    if (cuitDigits(f.cuit)) L.push('CUIT/CUIL: ' + cuitFormat(cuitDigits(f.cuit)));
    L.push('');
    var e = entregaActual();
    L.push('*FORMA DE ENTREGA*');
    L.push(ENTREGA_TXT[e] || '');
    if (e === 'retiro') {
      L.push('Embalaje: ' + (EMBALAJE_TXT[f.embalaje] || ''));
      L.push('Quedo a la espera de la dirección y el horario de retiro.');
    } else if (e === 'transporte') {
      L.push('Modalidad: ' + (TMODO_TXT[f.tmodo] || ''));
      L.push('Transporte: ' + (f.nose ? 'todavía no lo sé, lo vemos por WhatsApp' : clean(f.transporte)));
      if (f.tmodo === 'deposito') {
        if (!f.nose) L.push('Dirección del depósito: ' + clean(f.deposito));
        L.push('Embalaje: Caja de cartón (costo adicional)');
      } else {
        L.push('Embalaje: ' + (EMBALAJE_TXT[f.embalajeT] || ''));
      }
      L.push('Flete: a cargo del cliente, se abona al transporte.');
    } else if (e === 'domicilio') {
      L.push('Solicito evaluar la entrega a domicilio. Entiendo que está sujeta a confirmación por WhatsApp y que, si se realiza, se cobra un porcentaje en concepto de flete.');
    }
    if (e === 'domicilio') {
      L.push('');
      L.push('*DATOS DE ENTREGA*');
      L.push('Dirección: ' + clean(f.direccion));
      L.push('Localidad: ' + clean(f.localidad));
      L.push('Provincia: ' + clean(f.provincia));
      if (clean(f.cp)) L.push('Código postal: ' + clean(f.cp).toUpperCase());
    }
    L.push('');
    L.push('*CRISTALES SOLICITADOS*');
    state.items.forEach(function (it, i) {
      var x = BY_ID[it.id]; var p = x.p;
      L.push('');
      L.push('*' + (i + 1) + '.* Código: ' + p.codigo);
      L.push('Marca: ' + x.brand.nombre);
      L.push('Descripción: ' + p.descripcion);
      if (p.color) L.push('Color: ' + p.color);
      if (p.codigoFabricante) L.push(p.codigoFabricante.etiqueta + ': ' + p.codigoFabricante.valor);
      L.push('Cantidad: ' + it.qty);
    });
    L.push('');
    L.push('*RESUMEN DE LA SOLICITUD*');
    L.push('Cantidad de códigos seleccionados: ' + state.items.length);
    L.push('Total de unidades: ' + totalUnits());
    var com = cleanMulti(f.comentarios);
    if (com) {
      L.push('');
      L.push('*COMENTARIOS ADICIONALES*');
      L.push(com);
    }
    L.push('');
    L.push('Muchas gracias. Quedo a la espera de la cotización.');
    return L.join('\n');
  }
  var sendLock = false;
  function resetSendState() {
    sendLock = false;
    $('sendWa').classList.remove('is-busy');
    $('readyBox').classList.remove('sent');
    $('readyTitle').textContent = 'Revisá que esté todo bien y envialo.';
    $('readyText').textContent = 'Al tocar el botón se abre WhatsApp con este mensaje. No te olvides de enviarlo: así nos llega.';
  }
  function renderPreview() {
    var msg = buildMessage();
    $('preview').textContent = msg;
    var link = waLink(msg);
    var long = link.length > MAX_URL;
    $('longNote').hidden = !long;
    $('sendWa').href = long ? waLink('') : link;
    $('sendWaText').textContent = long ? 'Copiar mensaje y abrir WhatsApp' : 'Enviar por WhatsApp';
    $('sendWa').setAttribute('data-long', long ? '1' : '0');
  }
  function onSend(e) {
    if (sendLock) { e.preventDefault(); return; }
    readForm();
    var issue = quoteIssue();
    if (issue) { e.preventDefault(); goStep(1); $('blockMsg').hidden = false; $('blockMsg').textContent = issue; return; }
    if (!validateForm(false)) { e.preventDefault(); goStep(2); validateForm(true); return; }
    renderPreview(); // asegura que el enlace refleje exactamente lo que se ve
    var msg = buildMessage();
    var long = $('sendWa').getAttribute('data-long') === '1';
    if (long) { copyText(msg, true); }
    // La navegación la hace el propio enlace (<a href>), sin ventanas emergentes.
    sendLock = true;
    $('sendWa').classList.add('is-busy');
    setTimeout(function () { sendLock = false; $('sendWa').classList.remove('is-busy'); }, 3000);
    $('readyBox').classList.add('sent');
    $('readyTitle').textContent = '¡Ya casi! Falta enviarlo desde WhatsApp.';
    $('readyText').textContent = long
      ? 'Copiamos tu mensaje. Pegalo en el chat de WhatsApp que se abrió y envialo.'
      : 'Se abrió WhatsApp con tu mensaje. Tocá enviar para que nos llegue. Los cristales que elegiste quedan guardados por si querés volver.';
  }
  function copyFallback(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.top = '0'; ta.style.left = '0'; ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus(); ta.select();
    try { ta.setSelectionRange(0, text.length); } catch (e) { /* */ }
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
  function copyText(text, quiet) {
    function done(ok) {
      if (ok) toast(quiet ? 'Copiamos tu mensaje. Pegalo en WhatsApp y envialo.' : 'Mensaje copiado. Pegalo en un chat de WhatsApp con nuestro número.', 'ok', 4200);
      else {
        toast('No pudimos copiar automáticamente. Mantené presionado el texto de la vista previa para copiarlo.', 'warn', 6000);
        selectPreview();
      }
    }
    var syncOk = copyFallback(text);
    if (syncOk) { done(true); return; }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
    } else { done(false); }
  }
  function selectPreview() {
    try {
      var r = document.createRange(); r.selectNodeContents($('preview'));
      var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
    } catch (e) { /* */ }
  }
  function doCopy() {
    readForm();
    if (quoteIssue() || !validateForm(false)) { toast('Completá tus datos antes de copiar el mensaje.', 'warn'); return; }
    copyText(buildMessage(), false);
  }

  /* ---------------------------------------------------------- flotante */
  function initFab() {
    $('fabBubbleText').textContent = CFG.burbujaWhatsapp || '¿Necesitás ayuda? Escribinos.';
    var closed = SS && SS.getItem('agrocristal.burbuja') === '0';
    function hide(remember) {
      var b = $('fabBubble');
      b.classList.remove('in');
      setTimeout(function () { b.hidden = true; }, 250);
      if (remember && SS) try { SS.setItem('agrocristal.burbuja', '0'); } catch (e) { /* */ }
    }
    if (!closed) {
      setTimeout(function () {
        if (overlays.length) return;
        var b = $('fabBubble'); b.hidden = false;
        requestAnimationFrame(function () { b.classList.add('in'); });
        setTimeout(function () { hide(false); }, 12000);
      }, 1800);
    }
    $('fabBubbleClose').addEventListener('click', function () { hide(true); });
    $('fabBtn').addEventListener('click', function () { hide(true); });
  }

  /* ---------------------------------------------------- header compacto */
  function initHeader() {
    var top = document.querySelector('.top');
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () { top.classList.toggle('scrolled', window.pageYOffset > 40); ticking = false; });
    }, { passive: true });
  }

  /* --------------------------------------------- volver desde WhatsApp */
  function initVisibility() {
    // Al volver desde WhatsApp u otra pestaña, se recarga la selección por si cambió en otra pestaña.
    window.addEventListener('storage', function (e) {
      if (e.key !== KEY_QUOTE) return;
      state.items = []; state.mode = null;
      loadQuoteOnly();
      renderMode(); renderBadges(); renderDrawer(); refreshCardsState();
    });
  }
  function loadQuoteOnly() {
    var saved = readJSON(LS, KEY_QUOTE);
    if (!saved) return;
    if (saved.mode === 'particular' || saved.mode === 'mayorista') state.mode = saved.mode;
    (saved.items || []).forEach(function (it) {
      var q = parseInt(it && it.qty, 10);
      if (it && BY_ID[it.id] && q >= 1) state.items.push({ id: it.id, qty: Math.min(q, MAX_QTY) });
    });
  }

  /* -------------------------------------------------------------- init */
  loadState();
  initStatic();
  renderBrands();
  initBrandSearch();
  initFilters();
  initNav();
  initMode();
  initDrawer();
  initForm();
  initFab();
  initHeader();
  initVisibility();
  fillForm();
  renderMode();
  renderBadges();
  applyFilters();
  renderDrawer();
  // Enlaces desde las páginas de marca: /?marca=john-deere o /?cristal=ID
  (function () {
    var m = /[?&](marca|cristal)=([a-z0-9-]+)/i.exec(location.search);
    if (!m) return;
    var id = m[2], x = m[1] === 'cristal' ? BY_ID[id] : null, marca = x ? x.p.marca : id;
    try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* */ }
    if (!BRANDS[marca]) return;
    state.f.brand = marca;
    applyFilters();
    setTimeout(function () { scrollToCatalog(); if (x) openProduct(id); }, 60);
  })();
  document.documentElement.classList.add('ag-on');

  // Exposición mínima para pruebas automáticas (sin datos personales).
  window.__AG_TEST__ = { buildMessage: buildMessage, cuitValid: cuitValid };
})();
