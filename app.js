/* 27zero Reportes — aplicación (v5: inglés/español, scorecard al inicio, marca por cliente, usuarios) */
(function () {
  'use strict';

  var C = window.APP_CONFIG || {};
  var DEMO = !!C.DEMO;
  var TZ = 'America/Bogota';
  var INVERSAS = ['cpc', 'cpm', 'cpa', 'cpl', 'costo_por_negocio', 'tasa_rebote']; // subir es malo
  var DIMS_TIEMPO = ['fecha', 'semana', 'mes'];
  var TODOS = '__todos';
  var COLORES_27 = ['#3E128C', '#E8772A', '#6A2BD9', '#AC8AE3', '#C25A12', '#1C063F', '#CDB8EF', '#F2A36B', '#8E879F'];
  var COLORES = COLORES_27.slice();
  var MARCA_27 = { principal: '#3E128C', acento: '#E8772A', secundario: '#6A2BD9', fuente: 'Lora', logo: '' };
  var marca = MARCA_27;

  /* ---------- Idioma: inglés por defecto; el usuario puede cambiar a español ---------- */
  var LANG = (function () { try { return localStorage.getItem('z27_lang') === 'es' ? 'es' : 'en'; } catch (e) { return 'en'; } })();
  var EN = window.I18N_EN;
  /** Texto en el idioma activo: L('Guardar', 'Save'). */
  function L(es, en) { return LANG === 'es' ? es : en; }
  /** Para textos definidos como par [es, en] o como texto simple. */
  function T(x) { return Array.isArray(x) ? (LANG === 'es' ? x[0] : x[1]) : x; }
  var LOCALE = function () { return LANG === 'es' ? 'es-CO' : 'en-US'; };
  var PLANTILLAS = {
    resumen:  { vista: 'scorecard', dim: [], met: [], periodo: 'mes_pasado', pla: [], comparar: 'anterior' }, // resumen mensual tipo scorecard
    campanas: { dim: ['plataforma', 'campana'], met: ['impresiones', 'clics', 'ctr', 'inversion', 'cpc', 'conversiones', 'cpa', 'leads', 'cpl'], periodo: 'ultimos_30', pla: ['Google Ads', 'LinkedIn Ads'], comparar: 'anterior' },
    embudo:   { dim: ['semana'], met: ['sesiones', 'conversiones', 'leads', 'negocios_creados', 'negocios_ganados', 'valor_negocios'], periodo: 'ultimos_90', pla: ['Google Analytics', 'HubSpot'] },
    organico: { dim: ['semana'], met: ['impresiones', 'clics', 'interacciones', 'tasa_interaccion', 'seguidores_nuevos'], periodo: 'ultimos_90', pla: ['LinkedIn'] },
    sitio:    { dim: ['semana'], met: ['usuarios_activos', 'sesiones', 'vistas', 'tasa_rebote', 'tiempo_prom_sesion', 'vistas_por_sesion'], periodo: 'mes_pasado', pla: ['Google Analytics'], comparar: 'ninguno' },
    paginas:  { dim: ['pagina'], met: ['vistas', 'usuarios_activos', 'tiempo_prom_usuario'], periodo: 'mes_pasado', pla: ['Google Analytics · Páginas'], comparar: 'anterior' },
    blog:     { dim: ['pagina'], met: ['vistas', 'usuarios_activos', 'tiempo_prom_usuario'], periodo: 'mes_pasado', pla: ['Google Analytics · Páginas'], comparar: 'anterior', filtro: '/blog/' },
    referencias: { dim: ['canal', 'fuente_medio'], met: ['sesiones', 'usuarios_activos', 'tasa_rebote', 'tiempo_prom_sesion'], periodo: 'mes_pasado', pla: ['Google Analytics'], comparar: 'anterior' }
  };
  var SECCIONES = {
    resumen: { vacio: ['Escribe el análisis de este periodo', 'Write the analysis for this period'], titulo: ['Análisis del periodo', 'Period analysis'] },
    grafico: { vacio: ['Agregar una nota sobre el gráfico', 'Add a note about the chart'], titulo: ['Nota del gráfico', 'Chart note'] },
    tabla:   { vacio: ['Agregar una nota sobre la tabla', 'Add a note about the table'], titulo: ['Nota de la tabla', 'Table note'] }
  };

  var OP = null, token = null, usuario = null, ultimo = null, grafico = null;
  var orden = { col: null, asc: true };
  var sel = { pla: [], dim: [], met: [] };
  var editando = {};

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function iconos() { if (window.lucide) window.lucide.createIcons(); }
  function toast(t) { var el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(function () { el.classList.remove('show'); }, 2800); }
  var cargas = 0;
  /** Indicador de carga con contador: varias tareas a la vez no se apagan entre sí. */
  function cargando(on, msg) {
    cargas = Math.max(0, cargas + (on ? 1 : -1));
    $('loading').classList.toggle('hidden', cargas === 0);
    if (on && msg !== undefined) $('loadingMsg').textContent = msg;
    if (cargas === 0) $('loadingMsg').textContent = '';
  }
  function guardarLocal(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } }
  function leerLocal(k, def) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }

  /* ================= API ================= */

  function api(accion, cfg, extra) {
    if (DEMO) return window.DEMO_API(accion, cfg, extra).catch(function (e) { e.message = avisoTxt(e.message); throw e; });
    var body = { token: token, accion: accion, cfg: cfg };
    Object.keys(extra || {}).forEach(function (k) { body[k] = extra[k]; });
    return fetch(C.API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // evita preflight CORS con Apps Script
      body: JSON.stringify(body)
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j.ok) { var e = new Error(j.error ? avisoTxt(j.error) : L('Error del servidor.', 'Server error.')); e.codigo = j.codigo; throw e; }
      return j.datos;
    });
  }

  /* ================= Sesión ================= */

  function payloadJwt(t) {
    try {
      var b = t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      while (b.length % 4) b += '=';
      return JSON.parse(decodeURIComponent(escape(atob(b))));
    } catch (e) { return null; }
  }
  function tokenVigente(t) { var p = t && payloadJwt(t); return !!(p && p.exp * 1000 > Date.now() + 60000); }

  function mostrarLogin(msg) {
    $('app').classList.add('hidden');
    $('login').classList.remove('hidden');
    $('loginMsg').textContent = msg || '';
    if (!C.GOOGLE_CLIENT_ID) { $('loginMsg').textContent = L('Falta GOOGLE_CLIENT_ID en config.js.', 'GOOGLE_CLIENT_ID is missing in config.js.'); return; }
    (function esperar() {
      if (!(window.google && google.accounts && google.accounts.id)) return setTimeout(esperar, 150);
      google.accounts.id.initialize({
        client_id: C.GOOGLE_CLIENT_ID,
        auto_select: true,
        callback: function (r) {
          token = r.credential;
          try { sessionStorage.setItem('z27_token', token); } catch (e) { /* sin almacenamiento */ }
          arrancar();
        }
      });
      $('gbtn').innerHTML = '';
      google.accounts.id.renderButton($('gbtn'), { theme: 'filled_black', size: 'large', shape: 'pill', text: 'signin_with', locale: LANG });
      google.accounts.id.prompt();
    })();
  }

  function salir() {
    token = null;
    try { sessionStorage.removeItem('z27_token'); } catch (e) { /* nada */ }
    if (DEMO) { toast(L('En modo demo no hay sesión que cerrar.', 'There is no session to close in demo mode.')); return; }
    if (window.google && google.accounts) google.accounts.id.disableAutoSelect();
    mostrarLogin(L('Cerraste sesión.', 'You signed out.'));
  }

  function arrancar() {
    cargando(true);
    api('opciones').then(function (op) {
      OP = op; usuario = op.usuario;
      $('login').classList.add('hidden');
      $('app').classList.remove('hidden');
      construirUI();
      var desdeEnlace = leerHash();
      limpiarHash(); // un enlace compartido se abre una vez; al recargar vuelve al resumen mensual
      if (desdeEnlace && (desdeEnlace.vista === 'scorecard' || usuario.acceso !== 'scorecard')) { aplicarCfg(desdeEnlace); consultar(); }
      else iniciarScorecard(); // lo primero que se ve: el resumen mensual del cliente
    }).catch(function (e) {
      token = null;
      try { sessionStorage.removeItem('z27_token'); } catch (x) { /* nada */ }
      mostrarLogin(e.codigo === 'auth' ? e.message : L('No se pudo conectar con el servidor: ', 'Could not connect to the server: ') + e.message);
    }).then(function () { cargando(false); });
  }

  /* ================= Fechas ================= */

  function hoyBogota() { return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
  function iso(ms) { return new Date(ms).toISOString().slice(0, 10); }
  var DIA = 86400000;

  /** Mismo cálculo que el servidor (resolverPeriodo_), para mostrar las fechas al elegir un periodo. */
  function resolverPeriodo(p) {
    var h = hoyBogota().split('-').map(Number), y = h[0], m = h[1] - 1, d = h[2];
    var ayer = Date.UTC(y, m, d) - DIA, ini, fin = ayer;
    switch (p) {
      case 'ayer': ini = ayer; break;
      case 'ultimos_7': ini = ayer - 6 * DIA; break;
      case 'ultimos_90': ini = ayer - 89 * DIA; break;
      case 'este_mes': ini = Date.UTC(y, m, 1); break;
      case 'mes_pasado': ini = Date.UTC(y, m - 1, 1); fin = Date.UTC(y, m, 1) - DIA; break;
      case 'este_anio': ini = Date.UTC(y, 0, 1); break;
      case 'anio_pasado': ini = Date.UTC(y - 1, 0, 1); fin = Date.UTC(y, 0, 1) - DIA; break;
      case 'ultimos_12m': ini = Date.UTC(y - 1, m, d); break;
      case 'ultimos_24m': ini = Date.UTC(y - 2, m, d); break;
      default: ini = ayer - 29 * DIA;
    }
    if (ini > fin) ini = fin;
    return { desde: iso(ini), hasta: iso(fin) };
  }

  function alCambiarPeriodo() {
    var p = $('periodo').value;
    if (p !== 'personalizado') { var r = resolverPeriodo(p); $('desde').value = r.desde; $('hasta').value = r.hasta; }
    refrescarSiHayResultado();
  }
  function alCambiarFecha() {
    $('periodo').value = 'personalizado';
    if ($('desde').value && $('hasta').value && $('desde').value <= $('hasta').value) refrescarSiHayResultado();
  }
  var tRefresco = null;
  function refrescarSiHayResultado() {
    if (!ultimo) return;
    clearTimeout(tRefresco);
    tRefresco = setTimeout(consultar, 350);
  }

  /* ================= Constructor ================= */

  function construirUI() {
    $('userName').textContent = usuario.nombre || usuario.email;
    $('demoBadge').classList.toggle('hidden', !DEMO);
    $('btnUsuarios').classList.toggle('hidden', usuario.rol !== 'admin');
    // Con acceso "solo scorecard" no se muestran plantillas ni informe personalizado (el servidor también lo bloquea).
    $('modebar').classList.toggle('hidden', usuario.acceso === 'scorecard');
    $('btnGuardar').classList.toggle('hidden', usuario.acceso === 'scorecard');

    pintarOpcionesCliente();
    pintarTextosDinamicos();
    $('periodo').value = 'ultimos_30';
    alCambiarPeriodo();
    $('hasta').max = hoyBogota(); $('desde').max = hoyBogota();

    sel.dim = ['plataforma'];
    sel.met = ['impresiones', 'clics', 'inversion', 'conversiones'];
    pintarChips();
    pintarGuardados();
    iconos();
  }

  function pintarOpcionesCliente() {
    var actual = $('cliente').value;
    // Cliente: un solo cliente por defecto; "todos" hay que elegirlo a propósito (y no aplica al resumen mensual).
    var opts = OP.clientes.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.nombre) + '</option>'; });
    if (OP.clientes.length > 1 && usuario.acceso !== 'scorecard') opts.push('<option value="' + TODOS + '">' + esc(L('Todos los clientes (lado a lado)', 'All clients (side by side)')) + '</option>');
    $('cliente').innerHTML = opts.join('');
    if (actual) $('cliente').value = actual;
    $('secCliente').classList.toggle('hidden', OP.clientes.length <= 1);
  }

  /** Todo lo que depende del idioma y viene del servidor: chips, periodos, rol, rango de datos. */
  function pintarTextosDinamicos() {
    $('userRol').textContent = usuario.rol === 'admin' ? L('Equipo 27zero', '27zero team') : L('Cliente', 'Client');
    chips('pla', OP.plataformas.map(function (p) { return { id: p, nombre: nombrePlataforma(p) }; }), 'pla');
    chips('dim', OP.dimensiones.map(function (d) { return { id: d.id, nombre: nombreDim(d.id, d.nombre) }; }), 'dim', true);
    pintarGruposMetricas();
    var per = $('periodo').value;
    $('periodo').innerHTML = OP.periodos.map(function (p) { return '<option value="' + p.id + '">' + esc(nombrePeriodo(p.id)) + '</option>'; }).join('');
    if (per) $('periodo').value = per;
    $('rangoDatos').textContent = OP.rangoDatos.min ? L('Hay datos del ', 'Data available from ') + OP.rangoDatos.min + L(' al ', ' to ') + OP.rangoDatos.max : L('Aún no hay datos cargados.', 'No data loaded yet.');
    pintarOpcionesCliente();
    pintarChips();
  }

  /* ---------- Nombres en el idioma activo ---------- */
  function nombreMetrica(id, nombreEs, plataformas) {
    if (LANG === 'es') return nombreEs || id;
    return EN.metrica(id, plataformas) || nombreEs || id;
  }
  function nombreDim(id, nombreEs) { return LANG === 'es' ? nombreEs : (EN.dimension(id) || nombreEs); }
  function nombrePeriodo(id) {
    var es = (OP.periodos.filter(function (p) { return p.id === id; })[0] || {}).nombre || id;
    return LANG === 'es' ? es : (EN.periodo(id) || es);
  }
  function nombrePlataforma(p) { return LANG === 'es' ? p : EN.plataforma(p); }
  function valorTxt(v) { return LANG === 'es' || typeof v !== 'string' ? v : EN.valor(v); }
  function avisoTxt(a) { return LANG === 'es' ? a : EN.aviso(a); }

  /** Aplica el idioma a los textos fijos del HTML (atributos data-t="español|English"). */
  function aplicarIdioma() {
    document.documentElement.lang = LANG;
    var par = function (v) { var p = String(v).split('|'); return LANG === 'es' ? p[0] : (p[1] || p[0]); };
    document.querySelectorAll('[data-t]').forEach(function (el) { el.textContent = par(el.dataset.t); });
    document.querySelectorAll('[data-tp]').forEach(function (el) { el.placeholder = par(el.dataset.tp); });
    document.querySelectorAll('[data-tt]').forEach(function (el) { el.title = par(el.dataset.tt); });
    document.querySelectorAll('[data-tl]').forEach(function (el) { el.setAttribute('aria-label', par(el.dataset.tl)); });
    document.querySelectorAll('[data-lang]').forEach(function (b) { b.classList.toggle('on', b.dataset.lang === LANG); });
    document.title = L('27zero Reportes', '27zero Reports');
    construirNF();
  }

  function cambiarIdioma(l) {
    if (l === LANG) return;
    LANG = l;
    try { localStorage.setItem('z27_lang', l); } catch (e) { /* sin almacenamiento */ }
    aplicarIdioma();
    if (!OP) { if (!$('login').classList.contains('hidden')) mostrarLogin($('loginMsg').textContent); return; }
    pintarTextosDinamicos();
    if (ultimo) { if (ultimo.sc) pintarScorecard(); else pintarResultado(); }
    if (!$('usuariosModal').classList.contains('hidden')) pintarUsuarios();
    pintarGuardados();
  }

  function chips(cont, items, grupo, ordenado) {
    var el = $(cont); el.innerHTML = '';
    items.forEach(function (it) {
      var c = document.createElement('span');
      c.className = 'chip';
      c.dataset.id = it.id; c.dataset.grupo = grupo; c.dataset.nombre = it.nombre;
      if (it.ayuda) c.title = it.nombre + '\n' + (LANG === 'es' ? it.ayuda.split(' · ').join('\n')
        : it.ayuda.split(' · ').map(function (x) { var m = x.match(/^([^:]+):.*\(([^)]+)\)\s*$/); return m ? m[1] + ': ' + m[2] : x; }).join('\n'));
      if (it.calculada) c.classList.add('calc');
      if (ordenado) c.dataset.ord = '1';
      c.addEventListener('click', function () {
        var arr = sel[grupo], i = arr.indexOf(it.id);
        if (i === -1) arr.push(it.id); else arr.splice(i, 1);
        pintarChips();
      });
      el.appendChild(c);
    });
  }

  /** Métricas agrupadas por plataforma (Sitio web, Pauta y LinkedIn, CRM). */
  function pintarGruposMetricas() {
    var todas = OP.metricasBase.concat(OP.metricasCalc);
    var orden = ['Sitio web (GA4)', 'Pauta y LinkedIn', 'CRM (HubSpot)'];
    var grupos = {};
    todas.forEach(function (m) { var g = m.grupo || 'Otras'; (grupos[g] = grupos[g] || []).push({ id: m.id, nombre: nombreMetrica(m.id, m.nombre), ayuda: m.ayuda, calculada: m.calculada }); });
    Object.keys(grupos).forEach(function (g) { if (orden.indexOf(g) === -1) orden.push(g); });
    var cont = $('metricas'); cont.innerHTML = '';
    orden.filter(function (g) { return grupos[g]; }).forEach(function (g, k) {
      var t = document.createElement('div'); t.className = 'met-grupo'; t.textContent = LANG === 'es' ? g : EN.grupo(g);
      var d = document.createElement('div'); d.className = 'chips'; d.id = 'metG' + k;
      cont.appendChild(t); cont.appendChild(d);
      chips(d.id, grupos[g], 'met');
    });
  }

  function pintarChips() {
    document.querySelectorAll('.chip').forEach(function (c) {
      var arr = sel[c.dataset.grupo], i = arr.indexOf(c.dataset.id);
      c.classList.toggle('on', i !== -1);
      c.innerHTML = (i !== -1 && c.dataset.ord ? '<span class="n">' + (i + 1) + '</span>' : '') + esc(c.dataset.nombre);
    });
    var tiempo = sel.dim.some(function (d) { return DIMS_TIEMPO.indexOf(d) !== -1; });
    $('comparar').disabled = tiempo;
    $('comparar').title = tiempo ? L('Para comparar, quita Fecha, Semana o Mes de "Dividir por".', 'To compare, remove Date, Week or Month from "Split by".') : '';
    if (tiempo) $('comparar').value = 'ninguno';
  }

  function alCambiarCliente() {
    // Con "todos los clientes" se agrega la dimensión Cliente para verlos lado a lado y no sumados.
    if ($('cliente').value === TODOS && sel.dim.indexOf('cliente') === -1) {
      var pos = sel.dim.length && DIMS_TIEMPO.indexOf(sel.dim[0]) !== -1 ? 1 : 0;
      sel.dim.splice(pos, 0, 'cliente');
      pintarChips();
      toast(L('Se agregó "Cliente" a Dividir por, para ver cada cliente por separado.', '"Client" was added to Split by, so each client is shown separately.'));
    }
    aplicarMarca();
    refrescarSiHayResultado();
  }

  function clientesSeleccionados() {
    var v = $('cliente').value;
    if (v === TODOS || !v) return [];
    return [v];
  }

  function cfgActual() {
    var colM = $('chartMetric').selectedOptions[0];
    return {
      clientes: clientesSeleccionados(), plataformas: sel.pla.slice(),
      periodo: $('periodo').value, desde: $('desde').value, hasta: $('hasta').value,
      comparar: $('comparar').value, dimensiones: sel.dim.slice(), metricas: sel.met.slice(),
      filtroCampana: $('filtro').value.trim(),
      grafico: { tipo: $('chartTipo').value, metrica: colM ? colM.dataset.metrica : '' },
      vista: modo === 'scorecard' ? 'scorecard' : undefined
    };
  }

  function aplicarCfg(c) {
    var validos = function (arr, lista) { return (arr || []).filter(function (x) { return lista.indexOf(x) !== -1; }); };
    var ids = OP.clientes.map(function (x) { return x.id; });
    var cli = validos(c.clientes, ids);
    modo = c.vista === 'scorecard' ? 'scorecard' : 'consulta';
    $('cliente').value = cli.length === 1 ? cli[0] : (OP.clientes.length > 1 ? TODOS : ids[0]);
    sel.pla = validos(c.plataformas, OP.plataformas);
    sel.dim = validos(c.dimensiones, OP.dimensiones.map(function (x) { return x.id; }));
    sel.met = validos(c.metricas, OP.metricasBase.concat(OP.metricasCalc).map(function (x) { return x.id; }));
    $('periodo').value = c.periodo || 'ultimos_30';
    if ($('periodo').value === 'personalizado') { $('desde').value = c.desde || ''; $('hasta').value = c.hasta || ''; }
    else { var r = resolverPeriodo($('periodo').value); $('desde').value = r.desde; $('hasta').value = r.hasta; }
    $('comparar').value = c.comparar || 'ninguno';
    $('filtro').value = c.filtroCampana || '';
    $('chartTipo').value = (c.grafico && c.grafico.tipo) || 'auto';
    aplicarCfg.metricaGrafico = c.grafico && c.grafico.metrica;
    pintarChips();
  }

  /* ================= Consulta ================= */

  function consultar() {
    if (modo === 'scorecard') { consultarScorecard(); return; }
    var cfg = cfgActual();
    if (!cfg.metricas.length) { toast(L('Elige al menos una métrica.', 'Pick at least one metric.')); return; }
    if (cfg.periodo === 'personalizado' && (!cfg.desde || !cfg.hasta || cfg.desde > cfg.hasta)) { toast(L('Revisa las fechas: "desde" debe ser anterior a "hasta".', 'Check the dates: "from" must be before "to".')); return; }
    $('btnConsultar').disabled = true; cargando(true);
    api('consultar', cfg).then(function (res) {
      ultimo = { cfg: cfg, res: res };
      orden = { col: null, asc: true };
      editando = {};
      escribirHash(cfg);
      pintarResultado();
    }).catch(function (e) {
      if (e.codigo === 'auth') { mostrarLogin(e.message); return; }
      $('avisos').innerHTML = '<div class="aviso error">' + esc(e.message) + '</div>';
    }).then(function () { $('btnConsultar').disabled = false; cargando(false); });
  }

  /** Describe cada columna del resultado: dimensión o métrica (actual / anterior / variación). */
  function columnas(res, cfg) {
    var nd = res.nDimensiones, comp = !!res.comparacion, cols = [];
    for (var i = 0; i < res.encabezado.length; i++) {
      if (i < nd) {
        var nd_ = LANG === 'es' ? res.encabezado[i] : (EN.dimensionPorNombre(res.encabezado[i], OP.dimensiones) || res.encabezado[i]);
        cols.push({ i: i, tipo: 't', nombre: nd_ }); continue;
      }
      var k = i - nd, paso = comp ? 3 : 1, m = cfg.metricas[Math.floor(k / paso)], rol = comp ? ['act', 'prev', 'delta'][k % 3] : 'act';
      var nombre = res.encabezado[i];
      if (LANG !== 'es') {
        var base = nombreMetrica(m, null, cfg.plataformas) || nombre;
        nombre = rol === 'act' ? base : rol === 'prev' ? base + ' (previous)' : 'Δ ' + base;
      }
      cols.push({ i: i, tipo: res.tipos[i], nombre: nombre, metrica: m, rol: rol });
    }
    return cols;
  }

  var NF = {};
  /** Formatos de número según el idioma (es: 1.234,5 · en: 1,234.5). */
  function construirNF() {
    var loc = LOCALE();
    var grande = new Intl.NumberFormat(loc, { maximumFractionDigits: 0 });
    var chico = new Intl.NumberFormat(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    NF.n = new Intl.NumberFormat(loc, { maximumFractionDigits: 0 });
    // Dinero con signo $: montos grandes sin decimales ($ 5.717.656) y pequeños con dos ($ 3,25).
    NF.d = { format: function (v) { var a = Math.abs(v); return (v < 0 ? '-' : '') + (LANG === 'es' ? '$ ' : '$') + (a >= 1000 ? grande : chico).format(a); } };
    NF.r = new Intl.NumberFormat(loc, { maximumFractionDigits: 2 });
    NF.p = new Intl.NumberFormat(loc, { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 });
    NF.s = NF_S;
  }
  // Duraciones (segundos) como en GA4: 45s · 1m 45s · 1h 05m
  var NF_S = { format: function (v) {
      var t = Math.round(Math.abs(v)), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), sg = t % 60, signo = v < 0 ? '-' : '';
      if (h) return signo + h + 'h ' + (m < 10 ? '0' : '') + m + 'm';
      if (m) return signo + m + 'm ' + (sg < 10 ? '0' : '') + sg + 's';
      return signo + sg + 's';
    } };
  construirNF();
  function fmt(v, tipo) {
    if (v === '' || v === null || v === undefined) return tipo === 't' ? '' : '–';
    if (tipo === 't' || typeof v !== 'number') return esc(valorTxt(v));
    return NF[tipo] ? NF[tipo].format(v) : String(v);
  }
  function fmtTxt(v, tipo) { // sin HTML, para los borradores de texto
    if (v === '' || v === null || v === undefined) return '–';
    if (typeof v !== 'number') return String(valorTxt(v));
    return NF[tipo] ? NF[tipo].format(v) : String(v);
  }
  function delta(v, metrica) {
    if (v === '' || v === null || v === undefined) return '<span class="flat">–</span>';
    var bueno = INVERSAS.indexOf(metrica) !== -1 ? v < 0 : v > 0;
    var cls = Math.abs(v) < 0.0005 ? 'flat' : (bueno ? 'up' : 'down');
    return '<span class="' + cls + '">' + (v > 0 ? '▲ ' : v < 0 ? '▼ ' : '') + NF.p.format(Math.abs(v)) + '</span>';
  }

  function nombreOp(lista, id) { var x = lista.filter(function (o) { return o.id === id; })[0]; return x ? x.nombre : id; }
  function nombresClientes(cfg) {
    var ids = cfg.clientes.length ? cfg.clientes : OP.clientes.map(function (c) { return c.id; });
    return ids.map(function (id) { return nombreOp(OP.clientes, id); });
  }

  function textoPeriodo(cfg, res) {
    return nombrePeriodo(cfg.periodo) + ': ' + res.periodo.inicio + L(' al ', ' to ') + res.periodo.fin +
      (res.comparacion ? L(' · comparado con ', ' · compared to ') + res.comparacion.inicio + L(' al ', ' to ') + res.comparacion.fin : '');
  }
  function textoFuentes(cfg) { return cfg.plataformas.length ? cfg.plataformas.map(nombrePlataforma).join(', ') : L('Todas las fuentes', 'All sources'); }

  function pintarResultado() {
    var cfg = ultimo.cfg, res = ultimo.res, cols = columnas(res, cfg);
    var clientes = nombresClientes(cfg);
    aplicarMarca();
    $('resEyebrow').textContent = clientes.length > 3 ? clientes.length + L(' clientes', ' clients') : clientes.join(' · ');
    $('resTitulo').textContent = textoFuentes(cfg) + '.';
    $('resSub').textContent = textoPeriodo(cfg, res);
    $('avisos').innerHTML = res.avisos.map(function (a) { return '<div class="aviso">' + esc(avisoTxt(a)) + '</div>'; }).join('');

    $('scorecard').classList.add('hidden'); $('scorecard').innerHTML = '';
    var hayDatos = res.filas.length > 0;
    $('vacio').classList.toggle('hidden', hayDatos);
    ['btnGuardar', 'btnLink', 'btnCsv', 'btnPdf'].forEach(function (b) { $(b).disabled = !hayDatos; });

    pintarKpis(cols, res);
    pintarGrafico(cols, res, cfg);
    pintarTabla(cols, res);
    pintarNarrativas();
  }

  function filaTotales(res) { return res.nDimensiones ? res.total : res.filas[0]; }

  function pintarKpis(cols, res) {
    var fila = filaTotales(res);
    if (!fila || !fila.length) { $('kpis').innerHTML = ''; return; }
    $('kpis').innerHTML = cols.filter(function (c) { return c.rol === 'act'; }).slice(0, 8).map(function (c) {
      var vacio = fila[c.i] === '' || fila[c.i] === null || fila[c.i] === undefined;
      var extra = vacio ? '<div class="k-delta k-prev">' + esc(L('No se suma entre plataformas o monedas: mira la tabla.', 'Not added across platforms or currencies: see the table.')) + '</div>'
        : (res.comparacion ? '<div class="k-delta">' + delta(fila[c.i + 2], c.metrica) + ' <span class="k-prev">vs ' + fmt(fila[c.i + 1], c.tipo) + '</span></div>' : '');
      return '<div class="kpi"><div class="k-lbl">' + esc(c.nombre) + '</div><div class="k-val">' + fmt(fila[c.i], c.tipo) + '</div>' + extra + '</div>';
    }).join('');
  }

  /* ================= Gráfico ================= */

  var CALCULADAS = function () { return OP.metricasCalc.map(function (m) { return m.id; }); };

  function pintarGrafico(cols, res, cfg) {
    var nd = res.nDimensiones;
    var mets = cols.filter(function (c) { return c.rol === 'act'; });
    if (!nd || !res.filas.length || !window.Chart) { $('chartCard').classList.add('hidden'); return; }
    $('chartCard').classList.remove('hidden');

    var selM = $('chartMetric');
    var previo = aplicarCfg.metricaGrafico || (selM.selectedOptions[0] && selM.selectedOptions[0].dataset.metrica);
    aplicarCfg.metricaGrafico = null;
    selM.innerHTML = mets.map(function (c) { return '<option value="' + c.i + '" data-metrica="' + esc(c.metrica) + '">' + esc(c.nombre) + '</option>'; }).join('');
    var elegida = mets.filter(function (c) { return c.metrica === previo; })[0];
    if (elegida) selM.value = String(elegida.i);
    var col = cols[Number(selM.value)];

    var esTiempo = DIMS_TIEMPO.indexOf(cfg.dimensiones[0]) !== -1;
    var tipo = $('chartTipo').value;
    var noSumable = CALCULADAS().indexOf(col.metrica) !== -1;
    var nota = '';
    if ((tipo === 'dona' || tipo === 'apiladas') && noSumable) {
      nota = L('Las métricas calculadas (CTR, CPC, costos…) no se pueden sumar, así que "', 'Calculated metrics (CTR, CPC, costs…) cannot be added up, so "') + ($('chartTipo').selectedOptions[0].text) + L('" no aplica: se muestra en barras.', '" does not apply: shown as bars.');
      tipo = 'barras';
    }
    $('chartNote').textContent = nota;

    // Modelo de datos: etiquetas (eje) y series
    var etiquetas, series = [];
    if (esTiempo) {
      etiquetas = Array.from(new Set(res.filas.map(function (f) { return String(f[0]); }))).sort();
      var porSerie = {};
      res.filas.forEach(function (f) {
        var s = nd > 1 ? String(valorTxt(f[1])) : col.nombre;
        if (!porSerie[s]) porSerie[s] = {};
        if (typeof f[col.i] === 'number') porSerie[s][String(f[0])] = (porSerie[s][String(f[0])] || 0) + f[col.i];
      });
      var suma = function (o) { return Object.keys(o).reduce(function (a, k) { return a + o[k]; }, 0); };
      Object.keys(porSerie).filter(function (n) { return Object.keys(porSerie[n]).some(function (k) { return porSerie[n][k]; }); })
        .sort(function (a, b) { return suma(porSerie[b]) - suma(porSerie[a]); }).slice(0, 8)
        .forEach(function (n) { series.push({ nombre: n, datos: etiquetas.map(function (x) { return porSerie[n][x] !== undefined ? porSerie[n][x] : null; }) }); });
    } else {
      var top = res.filas.filter(function (f) { return typeof f[col.i] === 'number'; })
        .sort(function (a, b) { return b[col.i] - a[col.i]; }).slice(0, tipo === 'dona' ? 8 : 12);
      etiquetas = top.map(function (f) { return f.slice(0, nd).map(valorTxt).join(' · '); });
      series.push({ nombre: col.nombre, datos: top.map(function (f) { return f[col.i]; }) });
    }

    if (tipo === 'auto') tipo = esTiempo ? 'linea' : (etiquetas.length > 6 ? 'barrash' : 'barras');

    var chartType, datasets, opciones = { indexAxis: 'x', apilado: false, relleno: false };
    if (tipo === 'dona') {
      chartType = 'doughnut';
      var valores, labels;
      if (esTiempo) { // en el tiempo: la dona reparte el total de cada serie
        labels = series.map(function (s) { return s.nombre; });
        valores = series.map(function (s) { return s.datos.reduce(function (a, v) { return a + (v || 0); }, 0); });
        if (series.length === 1) { labels = etiquetas; valores = series[0].datos.map(function (v) { return v || 0; }); }
      } else { labels = etiquetas; valores = series[0].datos; }
      etiquetas = labels;
      datasets = [{ label: col.nombre, data: valores, backgroundColor: labels.map(function (_, k) { return COLORES[k % COLORES.length]; }), borderColor: '#fff', borderWidth: 2 }];
    } else {
      var esLinea = tipo === 'linea' || tipo === 'area';
      chartType = esLinea ? 'line' : 'bar';
      opciones.indexAxis = tipo === 'barrash' ? 'y' : 'x';
      opciones.apilado = tipo === 'apiladas';
      opciones.relleno = tipo === 'area';
      datasets = series.map(function (s, k) {
        var color = series.length === 1 && !esLinea ? COLORES[0] : COLORES[k % COLORES.length];
        return {
          label: s.nombre, data: s.datos, borderColor: color,
          backgroundColor: opciones.relleno ? color + '33' : color,
          fill: opciones.relleno ? 'origin' : false,
          tension: .3, pointRadius: esLinea ? (etiquetas.length > 40 ? 0 : 3) : 0, borderWidth: esLinea ? 2.5 : 0,
          borderRadius: esLinea ? 0 : 6, maxBarThickness: 38, spanGaps: true
        };
      });
    }

    $('chartTitle').textContent = col.nombre + (esTiempo ? L(' en el tiempo', ' over time') : ' · top ' + etiquetas.length);
    if (grafico) grafico.destroy();
    var ejeValor = opciones.indexAxis === 'y' ? 'x' : 'y';
    var formato = function (v) { return typeof v === 'number' ? (NF[col.tipo] || NF.r).format(v) : v; };
    var escalas = chartType === 'doughnut' ? {} : {
      x: { stacked: opciones.apilado, grid: { display: false }, ticks: { font: { family: 'Inter', size: 11 }, color: '#645C7C', maxRotation: 0, autoSkip: true } },
      y: { stacked: opciones.apilado, grid: { color: '#F0EEF5' }, ticks: { font: { family: 'Inter', size: 11 }, color: '#645C7C' } }
    };
    if (escalas[ejeValor]) escalas[ejeValor].ticks.callback = function (v) { return formato(v); };
    if (opciones.indexAxis === 'y' && escalas.y) escalas.y.ticks.callback = function (v) { var l = this.getLabelForValue(v); return l.length > 34 ? l.slice(0, 33) + '…' : l; };

    grafico = new Chart($('chart'), {
      type: chartType, data: { labels: etiquetas, datasets: datasets },
      options: {
        maintainAspectRatio: false, indexAxis: opciones.indexAxis, cutout: chartType === 'doughnut' ? '58%' : undefined,
        interaction: { mode: chartType === 'doughnut' ? 'nearest' : 'index', intersect: chartType === 'doughnut' },
        plugins: {
          legend: { display: chartType === 'doughnut' || datasets.length > 1, position: chartType === 'doughnut' ? 'right' : 'bottom',
            labels: { usePointStyle: true, pointStyle: 'circle', boxWidth: 7, boxHeight: 7, padding: 14, font: { family: 'Inter', size: 12 } } },
          tooltip: { callbacks: { label: function (ctx) {
            var v = chartType === 'doughnut' ? ctx.parsed : ctx.parsed[ejeValor];
            var extra = '';
            if (chartType === 'doughnut') { var t = ctx.dataset.data.reduce(function (a, b) { return a + (b || 0); }, 0); if (t) extra = ' (' + NF.p.format(v / t) + ')'; }
            return ' ' + (chartType === 'doughnut' ? ctx.label : ctx.dataset.label) + ': ' + (v === null ? '–' : formato(v)) + extra;
          } } }
        },
        scales: escalas
      }
    });
  }

  /* ================= Tabla ================= */

  function pintarTabla(cols, res) {
    if (!res.filas.length) { $('tableCard').classList.add('hidden'); return; }
    $('tableCard').classList.remove('hidden');
    var filas = res.filas.slice();
    if (orden.col !== null) {
      var c = orden.col;
      filas.sort(function (a, b) {
        var x = a[c], y = b[c];
        if (x === '' || x === null) return 1; if (y === '' || y === null) return -1;
        var r = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), LANG);
        return orden.asc ? r : -r;
      });
    }
    var th = cols.map(function (c) {
      var s = orden.col === c.i ? (orden.asc ? '▲' : '▼') : '';
      return '<th data-col="' + c.i + '" class="' + (c.tipo === 't' ? '' : 'num') + '">' + esc(c.nombre) + '<span class="s">' + s + '</span></th>';
    }).join('');
    var celda = function (f, c) {
      return '<td class="' + (c.tipo === 't' ? '' : 'num') + '">' + (c.rol === 'delta' ? delta(f[c.i], c.metrica) : fmt(f[c.i], c.tipo)) + '</td>';
    };
    var cuerpo = filas.map(function (f) { return '<tr>' + cols.map(function (c) { return celda(f, c); }).join('') + '</tr>'; }).join('');
    var total = res.total && res.total.length ? '<tr class="total">' + cols.map(function (c) { return celda(res.total, c); }).join('') + '</tr>' : '';
    $('tabla').innerHTML = '<thead><tr>' + th + '</tr></thead><tbody>' + cuerpo + total + '</tbody>';
    $('nFilas').textContent = filas.length + (filas.length === 1 ? L(' fila', ' row') : L(' filas', ' rows'));
    $('tabla').querySelectorAll('th').forEach(function (h) {
      h.addEventListener('click', function () {
        var c = Number(h.dataset.col);
        orden = { col: c, asc: orden.col === c ? !orden.asc : cols[c].tipo === 't' };
        pintarTabla(cols, res);
      });
    });
  }

  /* ================= Narrativa (análisis escrito) ================= */

  function puedeEditar() { return !!(ultimo && ultimo.res.puedeEditarNarrativa); }

  function pintarNarrativas() {
    var hayDatos = !!ultimo && (!!ultimo.sc || ultimo.res.filas.length > 0);
    var nars = (ultimo && ultimo.res.narrativas) || {};
    $('narResumenCard').classList.toggle('hidden', !hayDatos || (!nars.resumen && !puedeEditar()));
    document.querySelectorAll('.nar').forEach(function (el) { pintarNarrativa(el, el.dataset.sec); });
  }

  function pintarNarrativa(el, sec) {
    var n = (ultimo.res.narrativas || {})[sec];
    if (editando[sec] !== undefined) {
      el.innerHTML = '<textarea maxlength="5000" placeholder="' + esc(L('Escribe aquí el análisis: qué pasó, por qué y qué recomiendas hacer.', 'Write the analysis here: what happened, why, and what you recommend.')) + '"></textarea>' +
        '<div class="nar-actions">' +
        '<button class="btn-sm primary" data-a="guardar"><i data-lucide="check"></i>' + L('Guardar', 'Save') + '</button>' +
        '<button class="btn-sm orange" data-a="borrador"><i data-lucide="sparkles"></i>' + L('Sugerir borrador con los datos', 'Suggest a draft from the data') + '</button>' +
        '<button class="btn-sm" data-a="cancelar">' + L('Cancelar', 'Cancel') + '</button></div>';
      var ta = el.querySelector('textarea');
      ta.value = editando[sec];
      ta.addEventListener('input', function () { editando[sec] = ta.value; });
      el.querySelector('[data-a=guardar]').addEventListener('click', function () { guardarNarrativa(sec, ta.value); });
      el.querySelector('[data-a=cancelar]').addEventListener('click', function () { delete editando[sec]; pintarNarrativa(el, sec); });
      el.querySelector('[data-a=borrador]').addEventListener('click', function () {
        var b = borrador(sec);
        ta.value = ta.value.trim() ? ta.value.trim() + '\n\n' + b : b;
        editando[sec] = ta.value; ta.focus();
      });
      iconos(); ta.focus();
      return;
    }
    if (n && n.texto) {
      el.innerHTML = '<div class="nar-text"></div><div class="nar-meta"><span></span>' +
        (puedeEditar() ? '<button class="btn-link">' + L('Editar', 'Edit') + '</button>' : '') + '</div>';
      el.querySelector('.nar-text').textContent = n.texto; // texto plano: nunca se interpreta como HTML
      el.querySelector('.nar-meta span').textContent = L('Por ', 'By ') + n.autor + ' · ' + n.actualizado;
      var b = el.querySelector('.btn-link');
      if (b) b.addEventListener('click', function () { editando[sec] = n.texto; pintarNarrativa(el, sec); });
      return;
    }
    if (puedeEditar() && (ultimo.sc || ultimo.res.filas.length)) {
      el.innerHTML = '<button class="nar-empty"><i data-lucide="pen-line"></i>' + esc(T(SECCIONES[sec].vacio)) + '</button>';
      el.querySelector('button').addEventListener('click', function () { editando[sec] = ''; pintarNarrativa(el, sec); });
      iconos();
      return;
    }
    el.innerHTML = '';
  }

  function guardarNarrativa(sec, texto) {
    cargando(true);
    api('narrativa_guardar', ultimo.cfg, { seccion: sec, texto: texto }).then(function (r) {
      ultimo.res.narrativas = ultimo.res.narrativas || {};
      if (r.narrativa) ultimo.res.narrativas[sec] = r.narrativa; else delete ultimo.res.narrativas[sec];
      delete editando[sec];
      pintarNarrativas();
      toast(r.narrativa ? L('Análisis guardado. Lo verá cualquiera que abra este cliente y estas fechas.', 'Analysis saved. Anyone who opens this client and these dates will see it.') : L('Análisis borrado.', 'Analysis deleted.'));
    }).catch(function (e) {
      if (e.codigo === 'auth') { mostrarLogin(e.message); return; }
      toast(e.message);
    }).then(function () { cargando(false); });
  }

  /** Borrador automático a partir de los números en pantalla. Es un punto de partida: el equipo lo edita. */
  function borrador(sec) {
    if (ultimo.sc) return borradorScorecard();
    var cfg = ultimo.cfg, res = ultimo.res, cols = columnas(res, cfg), nd = res.nDimensiones;
    var mets = cols.filter(function (c) { return c.rol === 'act'; });
    var tot = filaTotales(res) || [];
    var clientes = nombresClientes(cfg).join(', ');
    var fuentes = textoFuentes(cfg).toLowerCase();
    var lineas = [];

    if (sec === 'resumen') {
      lineas.push(L('Resumen de ', 'Summary for ') + clientes + ' (' + fuentes + L(') del ', '), ') + res.periodo.inicio + L(' al ', ' to ') + res.periodo.fin + ':');
      var cambios = [];
      mets.forEach(function (c) {
        var v = tot[c.i];
        if (v === '' || v === undefined) return;
        var t = '• ' + c.nombre + ': ' + fmtTxt(v, c.tipo);
        if (res.comparacion) {
          var d = tot[c.i + 2];
          if (typeof d === 'number') {
            t += ' (' + (d >= 0 ? '+' : '−') + NF.p.format(Math.abs(d)) + L(' frente al periodo anterior)', ' vs. the previous period)');
            cambios.push({ nombre: c.nombre, d: d, inversa: INVERSAS.indexOf(c.metrica) !== -1 });
          }
        }
        lineas.push(t);
      });
      if (cambios.length) {
        cambios.sort(function (a, b) { return Math.abs(b.d) - Math.abs(a.d); });
        var m = cambios[0];
        var bueno = m.inversa ? m.d < 0 : m.d > 0;
        lineas.push('');
        lineas.push(L('El cambio más fuerte fue en ', 'The biggest change was in ') + m.nombre.toLowerCase() + ' (' + (m.d >= 0 ? L('subió ', 'up ') : L('bajó ', 'down ')) + NF.p.format(Math.abs(m.d)) + L('), lo cual es ', '), which is ') + (bueno ? L('una buena señal', 'a good sign') : L('un punto de atención', 'something to watch')) + '.');
      }
      lineas.push('');
      lineas.push(L('Interpretación: [por qué crees que pasó esto]', 'Interpretation: [why you think this happened]'));
      lineas.push(L('Próximos pasos: [qué recomiendas hacer]', 'Next steps: [what you recommend]'));
    }

    if (sec === 'grafico') {
      var opt = $('chartMetric').selectedOptions[0];
      var col = opt ? cols[Number(opt.value)] : mets[0];
      var conValor = res.filas.filter(function (f) { return typeof f[col.i] === 'number'; });
      if (!conValor.length) return L('Sin datos para ', 'No data for ') + col.nombre + '.';
      var max = conValor.reduce(function (a, f) { return f[col.i] > a[col.i] ? f : a; });
      var min = conValor.reduce(function (a, f) { return f[col.i] < a[col.i] ? f : a; });
      var etq = function (f) { return f.slice(0, nd).map(valorTxt).join(' · '); };
      lineas.push(col.nombre + L(': el valor más alto fue ', ': the highest value was ') + fmtTxt(max[col.i], col.tipo) + ' (' + etq(max) + L(') y el más bajo ', ') and the lowest ') + fmtTxt(min[col.i], col.tipo) + ' (' + etq(min) + ').');
      if (DIMS_TIEMPO.indexOf(cfg.dimensiones[0]) !== -1 && conValor.length > 3 && CALCULADAS().indexOf(col.metrica) === -1) {
        var mitad = Math.floor(conValor.length / 2);
        var s1 = conValor.slice(0, mitad).reduce(function (a, f) { return a + f[col.i]; }, 0);
        var s2 = conValor.slice(mitad).reduce(function (a, f) { return a + f[col.i]; }, 0);
        if (s1) lineas.push(L('Comparando la primera mitad del periodo con la segunda, ', 'Comparing the first half of the period with the second, ') + col.nombre.toLowerCase() + ' ' + (s2 >= s1 ? L('creció ', 'grew ') : L('cayó ', 'fell ')) + NF.p.format(Math.abs(s2 - s1) / s1) + '.');
      }
      lineas.push(L('Lectura: [qué explica este comportamiento]', 'Reading: [what explains this behavior]'));
    }

    if (sec === 'tabla') {
      var c0 = mets[0];
      var tops = res.filas.filter(function (f) { return typeof f[c0.i] === 'number'; }).sort(function (a, b) { return b[c0.i] - a[c0.i]; }).slice(0, 3);
      if (!tops.length) return L('Sin datos para ', 'No data for ') + c0.nombre + '.';
      lineas.push(L('Las filas con más ', 'Rows with the most ') + c0.nombre.toLowerCase() + ':');
      tops.forEach(function (f, k) { lineas.push((k + 1) + '. ' + f.slice(0, nd).map(valorTxt).join(' · ') + ': ' + fmtTxt(f[c0.i], c0.tipo)); });
      lineas.push(L('Observación: [qué hacer con estas campañas o canales]', 'Note: [what to do with these campaigns or channels]'));
    }
    return lineas.join('\n');
  }


  /* ================= Resumen mensual (scorecard) =================
   * Arma el informe mensual por secciones, como el scorecard de Supermetrics:
   * una fila por KPI con valor, variación contra el periodo anterior y nota,
   * más las tablas de detalle (páginas, referencias, blog).
   * Cada sección es una consulta normal a la API, así que no requiere cambios en Apps Script.
   */
  var modo = 'consulta';
  var GAP = 'Google Analytics · Páginas';
  var SC_SECCIONES = [
    { id: 'crm', titulo: ['Pipeline · HubSpot', 'Pipeline · HubSpot'], pla: ['HubSpot'],
      met: ['mqls', 'negocios_cierre', 'tasa_cierre', 'negocios_ganados', 'negocios_perdidos', 'valor_negocios', 'leads', 'negocios_creados'],
      notas: { mqls: ['Por fecha en que el contacto entró a la etapa MQL', 'By the date the contact entered the MQL stage'],
        negocios_cierre: ['Todas las etapas, por fecha de cierre', 'All stages, by close date'],
        tasa_cierre: ['Ganados / (ganados + perdidos)', 'Won / (won + lost)'],
        negocios_perdidos: ['Etapas marcadas como perdidas (Closed Lost, Deferred, Disqualified…)', 'Stages marked as lost (Closed Lost, Deferred, Disqualified…)'],
        leads: ['Contactos creados en el periodo (incluye importaciones masivas)', 'Contacts created in the period (includes bulk imports)'] } },
    { id: 'sitio', titulo: ['Sitio web · Google Analytics 4', 'Website · Google Analytics 4'], pla: ['Google Analytics'],
      met: ['usuarios_activos', 'sesiones', 'vistas', 'tasa_rebote', 'tiempo_prom_usuario', 'tasa_participacion'],
      notas: { usuarios_activos: ['Total exacto del periodo, consultado directo a GA4', 'Exact total for the period, queried directly from GA4'] } },
    { id: 'blog', titulo: ['Blog · GA4 (rutas /blog/)', 'Blog · GA4 (/blog/ paths)'], pla: [GAP], filtro: '/blog/', met: ['vistas', 'usuarios_activos', 'tiempo_prom_usuario', 'tasa_rebote'],
      notas: { usuarios_activos: ['Suma por página y día: quien leyó varios artículos cuenta más de una vez', 'Sum by page and day: someone who read several articles counts more than once'],
        tasa_rebote: ['Sesiones que vieron un artículo y no tuvieron interacción', 'Sessions that viewed an article with no engagement'] } },
    { id: 'ads', titulo: ['Pauta · Google Ads', 'Ads · Google Ads'], pla: ['Google Ads'], met: ['impresiones', 'clics', 'ctr', 'inversion', 'cpc', 'conversiones', 'cpa'] },
    { id: 'lia', titulo: ['Pauta · LinkedIn Ads', 'Ads · LinkedIn Ads'], pla: ['LinkedIn Ads'], met: ['impresiones', 'clics', 'ctr', 'inversion', 'cpc', 'leads', 'cpl'] },
    { id: 'lio', titulo: ['LinkedIn · Página de empresa', 'LinkedIn · Company page'], pla: ['LinkedIn'],
      met: ['seguidores_totales', 'seguidores_nuevos', 'impresiones', 'clics', 'interacciones', 'tasa_interaccion', 'vistas_pagina_li', 'visitantes_unicos_li'],
      notas: { seguidores_totales: ['Al último día del periodo', 'On the last day of the period'],
        impresiones: ['Solo orgánico; lo patrocinado va en LinkedIn Ads', 'Organic only; sponsored is in LinkedIn Ads'] } }
  ];
  var SC_DETALLE = [
    { id: 'tipos', titulo: ['Negocios por tipo', 'Deals by type'], pla: ['HubSpot'], dim: ['tipo_negocio'], met: ['negocios_cierre', 'valor_negocios_cierre'], sub: ['HubSpot · por fecha de cierre', 'HubSpot · by close date'] },
    { id: 'etapas', titulo: ['Negocios por etapa', 'Deals by stage'], pla: ['HubSpot'], dim: ['etapa_negocio'], met: ['negocios_cierre', 'valor_negocios_cierre'], sub: ['HubSpot · por fecha de cierre', 'HubSpot · by close date'] },
    { id: 'paginas', titulo: ['Top páginas por vistas', 'Top pages by views'], pla: [GAP], dim: ['pagina'], met: ['vistas'], sub: ['Google Analytics 4 · todo el sitio · ruta de la página', 'Google Analytics 4 · whole site · page path'] },
    { id: 'referencias', titulo: ['Top referencias por sesiones', 'Top referrals by sessions'], pla: ['Google Analytics'], dim: ['fuente_medio'], met: ['sesiones'], sub: ['Google Analytics 4 · fuente / medio de la sesión', 'Google Analytics 4 · session source / medium'] },
    { id: 'blogposts', titulo: ['Top artículos del blog por vistas', 'Top blog posts by views'], pla: [GAP], dim: ['pagina'], met: ['vistas', 'usuarios_activos'], filtro: '/blog/', sub: ['Google Analytics 4 · rutas /blog/', 'Google Analytics 4 · /blog/ paths'] }
  ];
  var SC_DESTACADOS = [['crm', 'mqls'], ['crm', 'negocios_ganados'], ['crm', 'tasa_cierre'], ['crm', 'valor_negocios'],
    ['sitio', 'usuarios_activos'], ['sitio', 'tasa_rebote'], ['ads', 'inversion'], ['lio', 'seguidores_nuevos']];
  var SC_SIN_VERSION = ['Pendiente: publicar la nueva versión de la API (Apps Script)', 'Pending: publish the new API version (Apps Script)'];

  /** Métricas y dimensiones que el servidor todavía no conoce (API sin publicar): se muestran como pendientes. */
  function scDisponibles(def) {
    var mets = OP.metricasBase.concat(OP.metricasCalc).map(function (m) { return m.id; });
    var dims = OP.dimensiones.map(function (d) { return d.id; });
    var faltan = (def.met || []).filter(function (m) { return mets.indexOf(m) === -1; });
    var dimOk = (def.dim || []).every(function (d) { return dims.indexOf(d) !== -1; });
    return { met: (def.met || []).filter(function (m) { return mets.indexOf(m) !== -1; }), faltan: faltan, dimOk: dimOk };
  }

  function vacioNum(v) { return v === '' || v === null || v === undefined; }

  /** Una consulta de sección; nunca falla: si hay error, la sección lo muestra. */
  function consultaSeccion(base, s, comparar) {
    var disp = scDisponibles(s);
    if (!disp.met.length || !disp.dimOk) return Promise.resolve({ sinVersion: true });
    var cfg = Object.assign({}, base, { plataformas: s.pla, dimensiones: s.dim || [], metricas: disp.met, filtroCampana: s.filtro || '', comparar: comparar });
    return api('consultar', cfg).then(function (res) { return { cfg: cfg, res: res }; }, function (e) { return { cfg: cfg, error: e }; });
  }

  /** Convierte el resultado de una sección en filas KPI: nombre, valor, anterior, variación. */
  function filasKpi(s, r) {
    if (!r || r.error || !r.res) return [];
    var res = r.res, cols = columnas(res, r.cfg), tot = filaTotales(res) || [];
    return cols.filter(function (c) { return c.rol === 'act'; }).map(function (c) {
      return { metrica: c.metrica, nombreEs: res.encabezado[c.i], plataformas: r.cfg.plataformas, tipo: c.tipo, valor: tot[c.i],
        prev: res.comparacion ? tot[c.i + 1] : '', delta: res.comparacion ? tot[c.i + 2] : '',
        nota: (s.notas || {})[c.metrica] || '' };
    });
  }
  function nombreFila(f) { return nombreMetrica(f.metrica, f.nombreEs, f.plataformas); }
  function seccionConDatos(filas) { return filas.some(function (f) { return typeof f.valor === 'number' && f.valor !== 0; }); }

  function consultarScorecard() {
    var c = cfgActual();
    if (!c.clientes.length) {
      toast(L('El resumen mensual es por cliente: elige uno.', 'The monthly scorecard is per client: pick one.'));
      $('cliente').value = OP.clientes[0].id; c = cfgActual();
    }
    if (c.periodo === 'personalizado' && (!c.desde || !c.hasta || c.desde > c.hasta)) { toast(L('Revisa las fechas: "desde" debe ser anterior a "hasta".', 'Check the dates: "from" must be before "to".')); return; }
    var comparar = c.comparar === 'ninguno' ? 'anterior' : c.comparar;
    $('comparar').value = comparar; c.comparar = comparar;
    var base = { clientes: c.clientes, periodo: c.periodo, desde: c.desde, hasta: c.hasta, comparar: comparar, vista: 'scorecard', grafico: c.grafico };
    // Consulta "general" (todas las fuentes): de ahí sale el análisis escrito de este cliente y estas fechas.
    var cfgGeneral = Object.assign({}, base, { plataformas: [], dimensiones: [], metricas: ['sesiones', 'leads'], filtroCampana: '' });
    $('btnConsultar').disabled = true; cargando(true, L('Cargando el resumen mensual…', 'Loading the monthly scorecard…'));
    var defs = SC_SECCIONES.filter(function (s) { return s.met; }).map(function (s) { return { def: s, comparar: comparar } })
      .concat(SC_DETALLE.map(function (d) { return { def: d, comparar: 'ninguno' }; }));
    // Todo el resumen en una sola llamada al servidor (mucho más rápido); si la API es anterior, se hace por secciones.
    var peticion = defs.map(function (x) {
      var disp = scDisponibles(x.def);
      if (!disp.met.length || !disp.dimOk) return null;
      return { id: x.def.id, cfg: Object.assign({}, base, { plataformas: x.def.pla, dimensiones: x.def.dim || [], metricas: disp.met, filtroCampana: x.def.filtro || '', comparar: x.comparar }) };
    }).filter(Boolean);
    var unaLlamada = api('scorecard', null, { general: cfgGeneral, secciones: peticion }).then(function (d) {
      var porId = {};
      peticion.forEach(function (p) {
        var r = d.secciones[p.id] || {};
        porId[p.id] = r.error ? { cfg: p.cfg, error: new Error(r.error) } : { cfg: p.cfg, res: r.datos };
      });
      return { general: d.general, porId: porId, competidores: d.competidores || null };
    });
    var resultado = unaLlamada.catch(function (e) {
      if (!/Acción no válida|Invalid action/.test(e.message)) throw e;
      var trabajos = [api('consultar', cfgGeneral)].concat(defs.map(function (x) { return consultaSeccion(base, x.def, x.comparar); }));
      return Promise.all(trabajos).then(function (r) {
        var porId = {};
        defs.forEach(function (x, k) { porId[x.def.id] = r[1 + k]; });
        return { general: r[0], porId: porId, competidores: null };
      });
    });
    resultado.then(function (d) {
      var secs = {}, det = {};
      SC_SECCIONES.forEach(function (s) {
        var x = d.porId[s.id] || { sinVersion: true }, filas = filasKpi(s, x);
        var faltan = s.met ? scDisponibles(s).faltan.map(function (m) { return { metrica: m }; }) : [];
        secs[s.id] = { def: s, filas: filas, error: x && x.error ? x.error.message : '', conDatos: seccionConDatos(filas), faltan: faltan, sinVersion: !!(x && x.sinVersion) };
      });
      SC_DETALLE.forEach(function (dd) { det[dd.id] = { def: dd, r: d.porId[dd.id] || { sinVersion: true } }; });
      ultimo = { cfg: cfgGeneral, res: d.general, sc: { secs: secs, det: det, competidores: d.competidores } };
      editando = {};
      pintarScorecard();
    }).catch(function (e) {
      if (e.codigo === 'auth') { mostrarLogin(e.message); return; }
      $('avisos').innerHTML = '<div class="aviso error">' + esc(e.message) + '</div>';
    }).then(function () { $('btnConsultar').disabled = false; cargando(false); });
  }

  function pintarScorecard() {
    var cfg = ultimo.cfg, res = ultimo.res, sc = ultimo.sc;
    aplicarMarca();
    $('resEyebrow').textContent = nombresClientes(cfg).join(' · ');
    $('resTitulo').textContent = L('Resumen mensual.', 'Monthly scorecard.');
    $('resSub').textContent = textoPeriodo(cfg, res);
    $('avisos').innerHTML = '';
    ['chartCard', 'tableCard', 'vacio'].forEach(function (id) { $(id).classList.add('hidden'); });
    ['btnGuardar', 'btnLink', 'btnCsv', 'btnPdf'].forEach(function (b) { $(b).disabled = false; });
    var H = { kpi: L('KPI', 'KPI'), valor: L('Valor', 'Value'), ant: L('Anterior', 'Previous'), varr: L('Var.', 'Change'), nota: L('Nota', 'Note') };

    // Destacados arriba (como "Executive highlights")
    $('kpis').innerHTML = SC_DESTACADOS.map(function (d) {
      var s = sc.secs[d[0]], f = s && s.conDatos && s.filas.filter(function (x) { return x.metrica === d[1]; })[0];
      if (!f) return '';
      return '<div class="kpi"><div class="k-lbl">' + esc(nombreFila(f)) + '</div><div class="k-val">' + fmt(f.valor, f.tipo) + '</div>' +
        (res.comparacion ? '<div class="k-delta">' + delta(f.delta, f.metrica) + ' <span class="k-prev">vs ' + fmt(f.prev, f.tipo) + '</span></div>' : '') + '</div>';
    }).join('');

    var html = '';
    SC_SECCIONES.forEach(function (def) {
      var s = sc.secs[def.id];
      var filas = '';
      if (s.conDatos) {
        filas = s.filas.map(function (f) {
          return '<tr><td>' + esc(nombreFila(f)) + '</td><td class="num"><b>' + fmt(f.valor, f.tipo) + '</b></td><td class="num">' + fmt(f.prev, f.tipo) +
            '</td><td class="num">' + delta(f.delta, f.metrica) + '</td><td class="sc-nota">' + esc(T(f.nota)) + '</td></tr>';
        }).join('');
      } else if (def.met && !s.sinVersion) {
        filas = '<tr class="sc-pend"><td colspan="5">' + esc(s.error ? L('No se pudo consultar: ', 'Could not load: ') + s.error : L('Sin datos de esta fuente para este cliente en el periodo.', 'No data from this source for this client in the period.')) + '</td></tr>';
      }
      filas += (s.faltan || []).map(function (p) {
        return '<tr class="sc-pend"><td>' + esc(nombreMetrica(p.metrica, p.metrica)) + '</td><td class="num">–</td><td class="num">–</td><td class="num">–</td><td class="sc-nota">' + esc(T(SC_SIN_VERSION)) + '</td></tr>';
      }).join('');
      html += '<div class="card sc-card"><div class="card-head"><div class="eyebrow">' + esc(T(def.titulo)) + '</div></div>' +
        '<div class="table-wrap sc-wrap"><table class="sc-tabla"><colgroup><col style="width:34%"><col style="width:13%"><col style="width:13%"><col style="width:11%"><col style="width:29%"></colgroup><thead><tr><th>' + H.kpi + '</th><th class="num">' + H.valor + '</th><th class="num">' + H.ant + '</th><th class="num">' + H.varr + '</th><th>' + H.nota + '</th></tr></thead><tbody>' +
        filas + '</tbody></table></div></div>';
      if (def.id === 'lio') html += htmlCompetidores(sc.competidores, res);
    });

    SC_DETALLE.forEach(function (def) {
      var d = sc.det[def.id], r = d.r;
      var filas2 = scFilasDetalle(r);
      if (!filas2.length) {
        html += '<div class="card sc-card"><div class="card-head"><div class="eyebrow">' + esc(T(def.titulo)) + '</div></div><p class="hint">' +
          esc(r && r.sinVersion ? T(SC_SIN_VERSION) + '.' : r && r.error ? L('No se pudo consultar: ', 'Could not load: ') + r.error.message : L('Sin datos en el periodo.', 'No data in the period.')) + '</p></div>';
        return;
      }
      var res2 = r.res, cols = columnas(res2, r.cfg);
      var th = '<th class="num">#</th>' + cols.map(function (c) { return '<th class="' + (c.tipo === 't' ? '' : 'num') + '">' + esc(c.nombre) + '</th>'; }).join('');
      var cuerpo = filas2.map(function (f, k) {
        return '<tr><td class="num">' + (k + 1) + '</td>' + cols.map(function (c) { return '<td class="' + (c.tipo === 't' ? 'sc-larga' : 'num') + '">' + fmt(f[c.i], c.tipo) + '</td>'; }).join('') + '</tr>';
      }).join('');
      var tot = res2.total && res2.total.length ? '<tr class="total"><td></td>' + cols.map(function (c, k) {
        return '<td class="' + (c.tipo === 't' ? '' : 'num') + '">' + (k === 0 ? 'Total' : c.tipo === 't' ? '' : fmt(res2.total[c.i], c.tipo)) + '</td>'; }).join('') + '</tr>' : '';
      html += '<div class="card sc-card"><div class="card-head"><div class="eyebrow">' + esc(T(def.titulo)) + '</div><span class="hint">' + esc(T(def.sub)) + ' · ' + filas2.length + L(' filas', ' rows') + '</span></div>' +
        '<div class="table-wrap sc-wrap sc-det"><table><thead><tr>' + th + '</tr></thead><tbody>' + cuerpo + tot + '</tbody></table></div></div>';
    });

    $('scorecard').innerHTML = html;
    $('scorecard').classList.remove('hidden');
    pintarNarrativas();
  }

  /* ---------- Competencia de LinkedIn (la lee cada mes una tarea programada desde LinkedIn › Competencia) ---------- */
  var COMP_COLS = [
    ['seguidores', ['Seguidores', 'Followers'], false], ['nuevos', ['Nuevos seguidores', 'New followers'], true],
    ['publicaciones', ['Publicaciones', 'Posts'], true], ['comentarios', ['Comentarios', 'Comments'], true],
    ['reacciones', ['Reacciones', 'Reactions'], true]
  ];
  function textoMeses(c) { return c && c.meses && c.meses.length ? c.meses.join(', ') : ''; }
  function pctComp(f, k) { var v = f[k + 'Pct']; return typeof v === 'number' ? v / 100 : ''; }
  function nombreComp(f) { return f.propio ? f.competidor + L(' (tú)', ' (you)') : f.competidor; }
  function htmlCompetidores(c, res) {
    if (!c) return ''; // API anterior: la sección aún no existe
    var cab = '<div class="card-head comp-head"><div><div class="eyebrow">' + esc(L('LinkedIn · Esfuerzos', 'LinkedIn efforts')) + '</div>' +
      '<h3 class="comp-title">' + esc(L('Análisis de competencia', 'Competitor analysis')) + '</h3></div>';
    if (!c.filas.length) {
      return '<div class="card sc-card comp-card">' + cab + '</div><p class="hint">' +
        esc(L('Aún no hay datos de competencia para este periodo. Se cargan solos el día 1 de cada mes desde LinkedIn › Análisis › Competencia.',
          'No competitor data for this period yet. It loads automatically on the 1st of each month from LinkedIn › Analytics › Competitors.')) + '</p></div>';
    }
    var th = '<th>' + esc(L('Competidor', 'Competitor')) + '</th>' + COMP_COLS.map(function (k) {
      return '<th class="num">' + esc(T(k[1])) + (k[2] ? ' <span class="comp-d">(Δ%)</span>' : '') + '</th>'; }).join('');
    var cuerpo = c.filas.map(function (f) {
      return '<tr' + (f.propio ? ' class="comp-propio"' : '') + '><td><b>' + esc(nombreComp(f)) + '</b></td>' + COMP_COLS.map(function (k) {
        return '<td class="num">' + fmt(f[k[0]], 'n') + (k[2] ? '<div class="comp-delta">' + delta(pctComp(f, k[0]), k[0]) + '</div>' : '') + '</td>';
      }).join('') + '</tr>';
    }).join('');
    return '<div class="card sc-card comp-card">' + cab + '<span class="hint">' +
      esc(L('LinkedIn › Análisis › Competencia · ', 'LinkedIn › Analytics › Competitors · ') + textoMeses(c)) + '</span></div>' +
      '<div class="table-wrap sc-wrap"><table class="comp-table"><thead><tr>' + th + '</tr></thead><tbody>' + cuerpo + '</tbody></table></div></div>';
  }

  /** Filas de una tabla de detalle, ordenadas de mayor a menor y sin filas en cero. */
  function scFilasDetalle(r) {
    if (!r || r.error || !r.res || !r.res.filas.length) return [];
    var res = r.res, cols = columnas(res, r.cfg).filter(function (c) { return c.rol === 'act'; }), c0 = cols[0];
    return res.filas.filter(function (f) { return cols.some(function (c) { return typeof f[c.i] === 'number' && f[c.i] !== 0; }); })
      .sort(function (a, b) { return (b[c0.i] || 0) - (a[c0.i] || 0); });
  }

  /** Borrador del análisis a partir de las secciones del resumen mensual. */
  function borradorScorecard() {
    var sc = ultimo.sc, res = ultimo.res, lineas = [];
    lineas.push(L('Resumen de ', 'Summary for ') + nombresClientes(ultimo.cfg).join(', ') + L(' del ', ', ') + res.periodo.inicio + L(' al ', ' to ') + res.periodo.fin + ':');
    var suben = [], bajan = [];
    SC_SECCIONES.forEach(function (def) {
      var s = sc.secs[def.id];
      if (!s.conDatos) return;
      s.filas.forEach(function (f) {
        if (typeof f.delta !== 'number' || Math.abs(f.delta) < 0.05 || ['inversion', 'email_enviados', 'email_entregados'].indexOf(f.metrica) !== -1) return; // volumen o gasto: ni bueno ni malo en sí
        var bueno = INVERSAS.indexOf(f.metrica) !== -1 ? f.delta < 0 : f.delta > 0;
        (bueno ? suben : bajan).push({ t: T(def.titulo) + ', ' + nombreFila(f).toLowerCase() + ': ' + fmtTxt(f.valor, f.tipo) +
          ' (' + (f.delta > 0 ? '+' : '-') + NF.p.format(Math.abs(f.delta)) + ')', m: Math.abs(f.delta) });
      });
    });
    var top = function (arr) { return arr.sort(function (a, b) { return b.m - a.m; }).slice(0, 4); };
    if (suben.length) { lineas.push('', L('Lo que mejoró:', 'What improved:')); top(suben).forEach(function (x) { lineas.push('- ' + x.t); }); }
    if (bajan.length) { lineas.push('', L('Lo que hay que mirar:', 'What to watch:')); top(bajan).forEach(function (x) { lineas.push('- ' + x.t); }); }
    if (!suben.length && !bajan.length) lineas.push(L('Sin cambios mayores al 5% frente al periodo anterior.', 'No changes larger than 5% vs. the previous period.'));
    lineas.push('', L('Por qué pasó: [contexto: campañas, eventos, cambios en el sitio]', 'Why it happened: [context: campaigns, events, website changes]'),
      L('Siguiente paso: [qué recomendamos hacer el próximo mes]', 'Next step: [what we recommend for next month]'));
    return lineas.join('\n');
  }

  function csvScorecard() {
    var sc = ultimo.sc, filas = [[L('Sección', 'Section'), 'KPI', L('Valor', 'Value'), L('Anterior', 'Previous'), L('Variación', 'Change'), L('Nota', 'Note')]];
    var num = function (v) { return typeof v === 'number' ? Math.round(v * 10000) / 10000 : (v || ''); };
    SC_SECCIONES.forEach(function (def) {
      var s = sc.secs[def.id];
      if (s.conDatos) s.filas.forEach(function (f) { filas.push([T(def.titulo), nombreFila(f), num(f.valor), num(f.prev), num(f.delta), T(f.nota)]); });
    });
    if (sc.competidores && sc.competidores.filas.length) {
      filas.push([], [L('LinkedIn · Competencia', 'LinkedIn · Competitors') + ' (' + textoMeses(sc.competidores) + ')']);
      var cabC = [L('Competidor', 'Competitor')];
      COMP_COLS.forEach(function (k) { cabC.push(T(k[1])); if (k[2]) cabC.push(T(k[1]) + ' Δ%'); });
      filas.push(cabC);
      sc.competidores.filas.forEach(function (f) {
        var fila = [nombreComp(f)];
        COMP_COLS.forEach(function (k) { fila.push(num(f[k[0]])); if (k[2]) fila.push(num(pctComp(f, k[0]))); });
        filas.push(fila);
      });
    }
    SC_DETALLE.forEach(function (def) {
      var r = sc.det[def.id].r, det = scFilasDetalle(r);
      if (!det.length) return;
      filas.push([], [T(def.titulo)]);
      filas.push(columnas(r.res, r.cfg).map(function (c) { return c.nombre; }));
      det.forEach(function (f) { filas.push(f.map(function (v) { return typeof v === 'string' ? valorTxt(v) : num(v); })); });
    });
    return filas;
  }


  /* ================= PDF ================= */

  var LIBS_PDF = [
    'https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js',
    'https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.4/dist/jspdf.plugin.autotable.min.js'
  ];
  function cargarScript(src) {
    return new Promise(function (ok, mal) {
      var s = document.createElement('script');
      s.src = src; s.onload = ok;
      s.onerror = function () { mal(new Error(L('No se pudo cargar el generador de PDF. Revisa tu conexión a internet.', 'Could not load the PDF generator. Check your internet connection.'))); };
      document.head.appendChild(s);
    });
  }
  /** Las librerías de PDF se cargan solo la primera vez que alguien descarga un PDF. */
  function cargarLibsPdf() {
    var listo = function () { return window.jspdf && window.jspdf.jsPDF && window.jspdf.jsPDF.API && window.jspdf.jsPDF.API.autoTable; };
    if (listo()) return Promise.resolve();
    var p = window.jspdf ? Promise.resolve() : cargarScript(LIBS_PDF[0]);
    return p.then(function () { return listo() ? null : cargarScript(LIBS_PDF[1]); });
  }

  function pdf() {
    if (!ultimo || (!ultimo.sc && !ultimo.res.filas.length)) return;
    $('btnPdf').disabled = true; cargando(true);
    var sinGuardar = Object.keys(editando).some(function (k) { return String(editando[k] || '').trim(); });
    cargarLibsPdf().then(function () {
      if (ultimo.sc) construirPdfScorecard(); else construirPdf();
      toast(sinGuardar ? L('PDF descargado. Incluye el análisis que estás escribiendo, pero todavía no está guardado: dale a "Guardar".', 'PDF downloaded. It includes the analysis you are writing, but it is not saved yet: click "Save".') : L('PDF descargado.', 'PDF downloaded.'));
    }).catch(function (e) { toast(e.message); })
      .then(function () { $('btnPdf').disabled = false; cargando(false); });
  }

  /** Las fuentes estándar del PDF solo tienen caracteres latinos: se reemplazan los demás. */
  function txtPdf(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/Δ\s?/g, 'Var. ').replace(/▲/g, '+').replace(/▼/g, '-').replace(/[−–—]/g, '-')
      .replace(/→/g, 'a').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/…/g, '...')
      .replace(/[  ]/g, ' ').replace(/[\u2022\u25CF]/g, '-').replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '');
  }
  function deltaTxt(v) {
    if (v === '' || v === null || v === undefined) return '-';
    return (v > 0 ? '+' : v < 0 ? '-' : '') + NF.p.format(Math.abs(v));
  }
  function colorDelta(v, metrica) {
    if (typeof v !== 'number' || Math.abs(v) < 0.0005) return [142, 135, 159];
    var bueno = INVERSAS.indexOf(metrica) !== -1 ? v < 0 : v > 0;
    return bueno ? [31, 122, 77] : [179, 38, 30];
  }

  /* ---------- Marca en el PDF: colores del cliente (o de 27zero) ---------- */
  function rgb(hex) { var h = String(hex || '').replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function mezcla(c, k) { return c.map(function (x) { return Math.round(x + (255 - x) * k); }); } // k=0.9 → tinte muy claro
  function textoSobre(c) { return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) > 160 ? [30, 30, 30] : [255, 255, 255]; }
  function coloresPdf() {
    var p = rgb(marca.principal), a = rgb(marca.acento);
    return { v900: p, v700: p, v300: mezcla(p, 0.55), v50: mezcla(p, 0.92), o500: a, o700: a, headTxt: textoSobre(p),
      ink: [21, 16, 31], ink7: [47, 40, 67], ink5: [100, 92, 124], ink4: [142, 135, 159], ink2: [225, 222, 233] };
  }
  /** Banda superior: nombre del cliente con su marca (o "27zero." si es un informe de varios clientes). */
  function encabezadoPdf(doc, C, W, M, fuente, eyebrow) {
    var color = function (fn, c) { doc[fn](c[0], c[1], c[2]); };
    color('setFillColor', C.v900); doc.rect(0, 0, W, 62, 'F');
    color('setFillColor', C.o500); doc.rect(0, 62, W, 3, 'F');
    var ahora = new Intl.DateTimeFormat(LOCALE(), { timeZone: TZ, dateStyle: 'long', timeStyle: 'short' }).format(new Date());
    var unCliente = marca !== MARCA_27 || (ultimo && ultimo.cfg.clientes.length === 1);
    var nombre = unCliente && ultimo ? nombresClientes(ultimo.cfg)[0] : '27zero';
    var serif = marca.fuente && /sans|montserrat|inter|arial/i.test(marca.fuente) ? 'helvetica' : 'times';
    fuente(serif, 'bold', 20, C.headTxt); doc.text(txtPdf(nombre), M, 33);
    var wl = doc.getTextWidth(txtPdf(nombre));
    if (nombre === '27zero') { color('setTextColor', C.o500); doc.text('.', M + wl, 33); }
    eyebrow(L('Reportes', 'Reports') + (nombre !== '27zero' ? ' · 27zero' : ''), M, 50, C.headTxt[0] > 200 ? mezcla(C.v900, 0.6) : [90, 90, 90]);
    fuente('helvetica', 'normal', 8, C.headTxt[0] > 200 ? [230, 230, 236] : [60, 60, 60]);
    doc.text(txtPdf(L('Generado el ', 'Generated on ') + ahora), W - M, 31, { align: 'right' });
    if (usuario) doc.text(txtPdf(L('por ', 'by ') + (usuario.nombre || usuario.email)), W - M, 44, { align: 'right' });
  }
  function piePdf(doc, C, W, H, M, fuente, titulo, clientes, res) {
    var total = doc.internal.getNumberOfPages();
    for (var pg = 1; pg <= total; pg++) {
      doc.setPage(pg);
      doc.setDrawColor(C.ink2[0], C.ink2[1], C.ink2[2]); doc.setLineWidth(0.6); doc.line(M, H - 32, W - M, H - 32);
      fuente('helvetica', 'normal', 7.5, C.ink4);
      doc.text(txtPdf(titulo + '  ·  ' + clientes + '  ·  ' + res.periodo.inicio + L(' al ', ' to ') + res.periodo.fin), M, H - 20);
      doc.text(L('Página ', 'Page ') + pg + L(' de ', ' of ') + total, W - M, H - 20, { align: 'right' });
    }
  }

  function construirPdf() {
    var jsPDF = window.jspdf.jsPDF;
    var cfg = ultimo.cfg, res = ultimo.res, cols = columnas(res, cfg), nd = res.nDimensiones;
    // En el PDF no se repite la columna "anterior": se deja el valor actual y su variación.
    var colsDim = cols.filter(function (c) { return c.tipo === 't'; });
    var colsMet = cols.filter(function (c) { return c.tipo !== 't' && c.rol !== 'prev'; });
    var apaisado = colsDim.length + colsMet.length > 7;
    var doc = new jsPDF({ orientation: apaisado ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' });
    var W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 40, ANCHO = W - 2 * M;
    var C = coloresPdf();
    var y;
    var clientes = nombresClientes(cfg).join(', ');
    var fuentes = textoFuentes(cfg);

    function color(fn, c) { doc[fn](c[0], c[1], c[2]); }
    function fuente(f, est, tam, col) { doc.setFont(f, est); doc.setFontSize(tam); color('setTextColor', col); }
    function espacio(alto) { if (y + alto > H - 50) { doc.addPage(); y = M; } }
    function eyebrow(texto, x, yy, col) { fuente('courier', 'bold', 8.5, col || C.v700); doc.text(txtPdf(texto).toUpperCase(), x, yy, { charSpace: 1.2 }); }

    // ---- Encabezado de marca
    encabezadoPdf(doc, C, W, M, fuente, eyebrow);

    // ---- Título
    y = 96;
    eyebrow(clientes, M, y); y += 24;
    fuente('times', 'bold', 22, C.ink);
    var titulo = doc.splitTextToSize(txtPdf(fuentes + '.'), ANCHO);
    doc.text(titulo, M, y); y += titulo.length * 24;
    fuente('helvetica', 'normal', 10, C.ink5);
    doc.text(txtPdf(textoPeriodo(cfg, res)), M, y);
    y += 20;

    // ---- Avisos
    res.avisos.forEach(function (a) {
      var l = doc.splitTextToSize(txtPdf(avisoTxt(a)), ANCHO - 16);
      espacio(l.length * 12 + 10);
      color('setFillColor', [255, 244, 236]); doc.roundedRect(M, y - 10, ANCHO, l.length * 12 + 8, 4, 4, 'F');
      fuente('helvetica', 'normal', 8.5, C.o700); doc.text(l, M + 8, y); y += l.length * 12 + 6;
    });
    y += 6;

    // ---- KPIs
    var fila = filaTotales(res) || [];
    var kpis = cols.filter(function (c) { return c.rol === 'act'; }).slice(0, apaisado ? 12 : 8);
    var porFila = apaisado ? 6 : 4, gap = 10, kw = (ANCHO - gap * (porFila - 1)) / porFila, kh = 60;
    kpis.forEach(function (c, k) {
      var col = k % porFila;
      if (col === 0) { if (k) y += kh + gap; espacio(kh + 4); }
      var x = M + col * (kw + gap);
      color('setDrawColor', C.ink2); doc.setLineWidth(0.8); doc.roundedRect(x, y, kw, kh, 8, 8, 'S');
      fuente('courier', 'bold', 7, C.ink5);
      doc.text(doc.splitTextToSize(txtPdf(c.nombre).toUpperCase(), kw - 20)[0], x + 10, y + 16);
      var v = fila[c.i], vacio = v === '' || v === null || v === undefined;
      fuente('times', 'bold', 16, C.ink); doc.text(txtPdf(vacio ? '-' : fmtTxt(v, c.tipo)), x + 10, y + 36);
      if (vacio) { fuente('helvetica', 'normal', 6.5, C.ink4); doc.text(L('No se suma: ver la tabla', 'Not added: see the table'), x + 10, y + 50); }
      else if (res.comparacion) {
        var d = fila[c.i + 2];
        fuente('helvetica', 'bold', 7.5, colorDelta(d, c.metrica)); doc.text(txtPdf(deltaTxt(d)), x + 10, y + 50);
        var wd = doc.getTextWidth(txtPdf(deltaTxt(d)));
        fuente('helvetica', 'normal', 7.5, C.ink4); doc.text(txtPdf(' vs ' + fmtTxt(fila[c.i + 1], c.tipo)), x + 10 + wd, y + 50);
      }
    });
    if (kpis.length) y += kh + 22;

    // ---- Bloques de texto (narrativa)
    function bloqueTexto(titulo, texto, autor) {
      if (!texto) return;
      var lineas = doc.splitTextToSize(txtPdf(texto), ANCHO - 18);
      espacio(40);
      eyebrow(titulo, M, y); y += 16;
      fuente('helvetica', 'normal', 10, C.ink7);
      lineas.forEach(function (l) {
        if (y + 14 > H - 50) { doc.addPage(); y = M; fuente('helvetica', 'normal', 10, C.ink7); }
        color('setFillColor', C.o500); doc.rect(M, y - 9, 2.5, 13, 'F');
        doc.text(l, M + 12, y); y += 14;
      });
      if (autor) { fuente('helvetica', 'italic', 8, C.ink4); doc.text(txtPdf(autor), M + 12, y + 2); y += 12; }
      y += 12;
    }
    // Lo guardado, más lo que se esté escribiendo en ese momento (aunque todavía no se haya guardado).
    var nars = {};
    Object.keys(res.narrativas || {}).forEach(function (k) { nars[k] = res.narrativas[k]; });
    Object.keys(editando).forEach(function (k) {
      if (String(editando[k] || '').trim()) nars[k] = { texto: editando[k].trim(), autor: L('Borrador sin guardar', 'Unsaved draft'), actualizado: '' };
    });
    var firma = function (n) { return !n ? '' : (n.actualizado ? L('Por ', 'By ') + n.autor + ' · ' + n.actualizado : n.autor); };
    if (nars.resumen) bloqueTexto(T(SECCIONES.resumen.titulo), nars.resumen.texto, firma(nars.resumen));

    // ---- Gráfico (la misma imagen que se ve en pantalla)
    var canvas = $('chart');
    if (!$('chartCard').classList.contains('hidden') && canvas && canvas.width) {
      var fondo = document.createElement('canvas');
      fondo.width = canvas.width; fondo.height = canvas.height;
      var ctx = fondo.getContext('2d');
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, fondo.width, fondo.height); ctx.drawImage(canvas, 0, 0);
      var gw = ANCHO, gh = gw * canvas.height / canvas.width, maxH = apaisado ? 230 : 260;
      if (gh > maxH) { gw = gw * maxH / gh; gh = maxH; }
      var libre = H - 50 - y - 30; // si queda bastante espacio en la hoja, se achica para no dejarla vacía
      if (gh > libre && libre >= 150) { gw = gw * libre / gh; gh = libre; }
      espacio(gh + 30);
      eyebrow($('chartTitle').textContent, M, y); y += 10;
      doc.addImage(fondo.toDataURL('image/png'), 'PNG', M + (ANCHO - gw) / 2, y, gw, gh);
      y += gh + 18;
      if (nars.grafico) bloqueTexto(T(SECCIONES.grafico.titulo), nars.grafico.texto, firma(nars.grafico));
    }

    // ---- Tabla
    var cuerpoRaw = res.filas.slice();
    if (orden.col !== null) { // respeta el orden que se eligió en pantalla
      var oc = orden.col;
      cuerpoRaw.sort(function (a, b) {
        var p = a[oc], q = b[oc];
        if (p === '' || p === null) return 1; if (q === '' || q === null) return -1;
        var r = typeof p === 'number' && typeof q === 'number' ? p - q : String(p).localeCompare(String(q), LANG);
        return orden.asc ? r : -r;
      });
    }
    var hayTotal = res.total && res.total.length;
    if (hayTotal) cuerpoRaw.push(res.total);
    var celdaTxt = function (f, c) {
      var v = f[c.i];
      if (c.rol === 'delta') return txtPdf(deltaTxt(v));
      if (v === '' || v === null || v === undefined) return c.tipo === 't' ? '' : '-';
      return txtPdf(fmtTxt(v, c.tipo));
    };
    // Si hay muchas métricas, la tabla se parte en bloques que repiten las dimensiones.
    var porBloque = Math.max(3, (apaisado ? 11 : 7) - colsDim.length);
    var bloques = [];
    for (var b0 = 0; b0 < colsMet.length; b0 += porBloque) bloques.push(colsMet.slice(b0, b0 + porBloque));
    if (!bloques.length) bloques.push([]);
    bloques.forEach(function (bloque, nb) {
      var colsT = colsDim.concat(bloque);
      espacio(70);
      eyebrow(L('Tabla · ', 'Table · ') + res.filas.length + (res.filas.length === 1 ? L(' fila', ' row') : L(' filas', ' rows')) +
        (bloques.length > 1 ? L(' · parte ', ' · part ') + (nb + 1) + L(' de ', ' of ') + bloques.length : ''), M, y);
      y += 8;
      var estilosCol = {};
      colsT.forEach(function (c, k) { if (c.tipo !== 't') estilosCol[k] = { halign: 'right' }; });
      doc.autoTable({
        startY: y,
        margin: { left: M, right: M, bottom: 50 },
        head: [colsT.map(function (c) { return txtPdf(c.nombre); })],
        body: cuerpoRaw.map(function (f) { return colsT.map(function (c) { return celdaTxt(f, c); }); }),
        styles: { font: 'helvetica', fontSize: 8, cellPadding: 4, textColor: C.ink, lineColor: C.ink2, lineWidth: 0.4, overflow: 'linebreak' },
        headStyles: { fillColor: C.v700, textColor: C.headTxt, fontStyle: 'bold', valign: 'bottom' },
        columnStyles: estilosCol,
        rowPageBreak: 'avoid',
        didParseCell: function (data) {
          if (data.section !== 'body') return;
          var esTotal = hayTotal && data.row.index === cuerpoRaw.length - 1;
          if (esTotal) { data.cell.styles.fontStyle = 'bold'; data.cell.styles.fillColor = C.v50; }
          var c = colsT[data.column.index];
          if (c && c.rol === 'delta') data.cell.styles.textColor = colorDelta(cuerpoRaw[data.row.index][c.i], c.metrica);
        }
      });
      y = doc.lastAutoTable.finalY + 20;
    });
    if (nars.tabla) bloqueTexto(T(SECCIONES.tabla.titulo), nars.tabla.texto, firma(nars.tabla));

    // ---- Pie de página en todas las hojas
    piePdf(doc, C, W, H, M, fuente, L('27zero · Reportes', '27zero · Reports'), clientes, res);

    var slug = function (s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase(); };
    doc.save('27zero_' + slug(clientes) + '_' + res.periodo.inicio + '_' + res.periodo.fin + '.pdf');
  }

  /** PDF del resumen mensual: destacados, análisis, una tabla por sección y el detalle. */
  function construirPdfScorecard() {
    var jsPDF = window.jspdf.jsPDF;
    var cfg = ultimo.cfg, res = ultimo.res, sc = ultimo.sc;
    var doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    var W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 40, ANCHO = W - 2 * M;
    var C = coloresPdf();
    var y, clientes = nombresClientes(cfg).join(', ');
    function color(fn, c) { doc[fn](c[0], c[1], c[2]); }
    function fuente(f, est, tam, col) { doc.setFont(f, est); doc.setFontSize(tam); color('setTextColor', col); }
    function espacio(alto) { if (y + alto > H - 50) { doc.addPage(); y = M; } }
    function eyebrow(texto, x, yy, col) { fuente('courier', 'bold', 8.5, col || C.v700); doc.text(txtPdf(texto).toUpperCase(), x, yy, { charSpace: 1.2 }); }

    encabezadoPdf(doc, C, W, M, fuente, eyebrow);

    y = 96; eyebrow(clientes, M, y); y += 24;
    fuente('times', 'bold', 22, C.ink); doc.text(L('Resumen mensual.', 'Monthly scorecard.'), M, y); y += 22;
    fuente('helvetica', 'normal', 10, C.ink5);
    doc.text(txtPdf(textoPeriodo(cfg, res)), M, y);
    y += 24;

    // Destacados
    var dest = SC_DESTACADOS.map(function (d) {
      var s = sc.secs[d[0]]; return s && s.conDatos && s.filas.filter(function (x) { return x.metrica === d[1]; })[0];
    }).filter(Boolean);
    var porFila = 4, gap = 10, kw = (ANCHO - gap * (porFila - 1)) / porFila, kh = 60;
    dest.forEach(function (f, k) {
      var col = k % porFila;
      if (col === 0) { if (k) y += kh + gap; espacio(kh + 4); }
      var x = M + col * (kw + gap);
      color('setDrawColor', C.ink2); doc.setLineWidth(0.8); doc.roundedRect(x, y, kw, kh, 8, 8, 'S');
      color('setFillColor', C.o500); doc.rect(x, y, kw, 3, 'F');
      fuente('courier', 'bold', 7, C.ink5); doc.text(doc.splitTextToSize(txtPdf(nombreFila(f)).toUpperCase(), kw - 20)[0], x + 10, y + 16);
      fuente('times', 'bold', 16, C.ink); doc.text(txtPdf(fmtTxt(f.valor, f.tipo)), x + 10, y + 36);
      if (res.comparacion) {
        fuente('helvetica', 'bold', 7.5, colorDelta(f.delta, f.metrica)); doc.text(txtPdf(deltaTxt(f.delta)), x + 10, y + 50);
        var wd = doc.getTextWidth(txtPdf(deltaTxt(f.delta)));
        fuente('helvetica', 'normal', 7.5, C.ink4); doc.text(txtPdf(' vs ' + fmtTxt(f.prev, f.tipo)), x + 10 + wd, y + 50);
      }
    });
    if (dest.length) y += kh + 22;

    // Análisis escrito (guardado o el que se está escribiendo)
    var n = (res.narrativas || {}).resumen, texto = n && n.texto, autor = n ? L('Por ', 'By ') + n.autor + ' · ' + n.actualizado : '';
    if (String(editando.resumen || '').trim()) { texto = editando.resumen.trim(); autor = L('Borrador sin guardar', 'Unsaved draft'); }
    if (texto) {
      espacio(40); eyebrow(T(SECCIONES.resumen.titulo), M, y); y += 16;
      fuente('helvetica', 'normal', 10, C.ink7);
      doc.splitTextToSize(txtPdf(texto), ANCHO - 18).forEach(function (l) {
        if (y + 14 > H - 50) { doc.addPage(); y = M; fuente('helvetica', 'normal', 10, C.ink7); }
        color('setFillColor', C.o500); doc.rect(M, y - 9, 2.5, 13, 'F'); doc.text(l, M + 12, y); y += 14;
      });
      fuente('helvetica', 'italic', 8, C.ink4); doc.text(txtPdf(autor), M + 12, y + 2); y += 24;
    }

    function tabla(titulo, sub, head, body, opciones) {
      espacio(Math.min(40 + body.length * 20, 320)); // evita partir una sección corta entre dos hojas
      eyebrow(titulo, M, y);
      if (sub) { fuente('helvetica', 'normal', 7.5, C.ink4); doc.text(txtPdf(sub), W - M, y, { align: 'right' }); }
      y += 8;
      doc.autoTable(Object.assign({
        startY: y, margin: { left: M, right: M, bottom: 50 }, head: [head], body: body,
        styles: { font: 'helvetica', fontSize: 8, cellPadding: 4, textColor: C.ink, lineColor: C.ink2, lineWidth: 0.4, overflow: 'linebreak' },
        headStyles: { fillColor: C.v700, textColor: C.headTxt, fontStyle: 'bold' }, rowPageBreak: 'avoid'
      }, opciones || {}));
      y = doc.lastAutoTable.finalY + 22;
    }

    SC_SECCIONES.forEach(function (def) {
      var s = sc.secs[def.id], body = [], meta = [];
      if (s.conDatos) s.filas.forEach(function (f) {
        body.push([txtPdf(nombreFila(f)), txtPdf(fmtTxt(f.valor, f.tipo)), txtPdf(deltaTxt(f.delta)), txtPdf(T(f.nota))]); meta.push(f);
      });
      else if (def.met && !s.sinVersion) { body.push([txtPdf(s.error ? L('No se pudo consultar', 'Could not load') : L('Sin datos de esta fuente en el periodo', 'No data from this source in the period')), '-', '-', '']); meta.push(null); }
      (s.faltan || []).forEach(function (p) { body.push([txtPdf(nombreMetrica(p.metrica, p.metrica)), '-', '-', txtPdf(T(SC_SIN_VERSION))]); meta.push(null); });
      if (!body.length) return;
      tabla(T(def.titulo), '', ['KPI', L('Valor', 'Value'), L('Var. vs anterior', 'Change vs previous'), L('Nota', 'Note')], body, {
        columnStyles: { 0: { cellWidth: 170 }, 1: { halign: 'right', cellWidth: 80, fontStyle: 'bold' }, 2: { halign: 'right', cellWidth: 80 }, 3: { textColor: C.ink5, fontSize: 7.5 } },
        didParseCell: function (data) {
          if (data.section !== 'body') return;
          var f = meta[data.row.index];
          if (!f) { data.cell.styles.textColor = C.ink4; data.cell.styles.fontStyle = 'normal'; return; }
          if (data.column.index === 2) data.cell.styles.textColor = colorDelta(f.delta, f.metrica);
        }
      });
    });

    var comp = sc.competidores;
    if (comp && comp.filas.length) {
      var cuerpoC = comp.filas.map(function (f) {
        return [txtPdf(nombreComp(f))].concat(COMP_COLS.map(function (k) {
          return txtPdf(fmtTxt(f[k[0]], 'n')) + (k[2] ? '\n' + txtPdf(deltaTxt(pctComp(f, k[0]))) : '');
        }));
      });
      var acento = rgb(marca.acento), acentoTxt = claro(marca.acento) ? [30, 30, 30] : [255, 255, 255];
      tabla(L('LinkedIn · Análisis de competencia', 'LinkedIn efforts · Competitor analysis'), textoMeses(comp),
        [txtPdf(L('Competidor', 'Competitor'))].concat(COMP_COLS.map(function (k) { return txtPdf(T(k[1]) + (k[2] ? ' (Δ%)' : '')); })), cuerpoC,
        { columnStyles: { 0: { cellWidth: 150 }, 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' } },
          didParseCell: function (data) {
            if (data.section !== 'body') return;
            var f = comp.filas[data.row.index];
            if (f && f.propio) { data.cell.styles.fillColor = acento; data.cell.styles.textColor = acentoTxt; data.cell.styles.fontStyle = 'bold'; }
          },
          didDrawCell: function (data) {
            // pinta el Δ% (segunda línea) en verde o rojo, salvo en la fila propia resaltada
            if (data.section !== 'body' || data.column.index < 2) return;
            var f = comp.filas[data.row.index], k = COMP_COLS[data.column.index - 1];
            if (!f || f.propio || !k || !k[2]) return;
            var v = pctComp(f, k[0]), t = deltaTxt(v);
            var lineas = data.cell.text || [];
            if (lineas.length < 2) return;
            var fs = data.cell.styles.fontSize, lh = fs * 1.15;
            var yy = data.cell.y + data.cell.padding('top') + lh * 2 - (lh - fs) - 1;
            var fc = data.cell.styles.fillColor; if (Array.isArray(fc)) doc.setFillColor(fc[0], fc[1], fc[2]); else if (typeof fc === 'number') doc.setFillColor(fc); else doc.setFillColor(255, 255, 255);
            var ancho = doc.getTextWidth(t) + 2;
            doc.rect(data.cell.x + data.cell.width - data.cell.padding('right') - ancho, yy - fs + 1, ancho, fs + 1, 'F');
            var c3 = colorDelta(v, k[0]); doc.setTextColor(c3[0], c3[1], c3[2]);
            doc.text(t, data.cell.x + data.cell.width - data.cell.padding('right'), yy, { align: 'right' });
          } });
    }

    var LIMITE = 30;
    SC_DETALLE.forEach(function (def) {
      var r = sc.det[def.id].r, filas = scFilasDetalle(r);
      if (!filas.length) return;
      var res2 = r.res, cols = columnas(res2, r.cfg);
      var body = filas.slice(0, LIMITE).map(function (f, k) {
        return [String(k + 1)].concat(cols.map(function (c) { return c.tipo === 't' ? txtPdf(valorTxt(f[c.i])) : txtPdf(fmtTxt(f[c.i], c.tipo)); }));
      });
      if (res2.total && res2.total.length) body.push([''].concat(cols.map(function (c, k) { return k === 0 ? 'Total' : c.tipo === 't' ? '' : txtPdf(fmtTxt(res2.total[c.i], c.tipo)); })));
      var estilos = { 0: { cellWidth: 24, halign: 'right', textColor: C.ink4 } };
      cols.forEach(function (c, k) { if (c.tipo !== 't') estilos[k + 1] = { halign: 'right', cellWidth: 70 }; });
      tabla(T(def.titulo), (filas.length > LIMITE ? 'Top ' + LIMITE + L(' de ', ' of ') + filas.length + L(' · el CSV trae todas', ' · the CSV has all of them') : filas.length + L(' filas', ' rows')),
        ['#'].concat(cols.map(function (c) { return txtPdf(c.nombre); })), body, {
          columnStyles: estilos,
          didParseCell: function (data) { if (data.section === 'body' && res2.total && data.row.index === body.length - 1) { data.cell.styles.fontStyle = 'bold'; data.cell.styles.fillColor = C.v50; } }
        });
    });

    piePdf(doc, C, W, H, M, fuente, L('27zero · Resumen mensual', '27zero · Monthly scorecard'), clientes, res);
    var slug = function (s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase(); };
    doc.save('27zero_' + L('resumen-mensual_', 'monthly-scorecard_') + slug(clientes) + '_' + res.periodo.inicio + '_' + res.periodo.fin + '.pdf');
  }


  /* ================= Exportar, enlace, guardados ================= */

  function csv() {
    var res = ultimo.res;
    var filas = [columnas(res, ultimo.cfg).map(function (c) { return c.nombre; })].concat(res.filas.map(function (f) { return f.map(valorTxt); }));
    if (res.total && res.total.length) filas.push(res.total.map(valorTxt));
    if (ultimo.sc) filas = csvScorecard();
    var txt = filas.map(function (f) {
      return f.map(function (v) {
        var s = v === null || v === undefined ? '' : (typeof v === 'number' ? String(Math.round(v * 10000) / 10000) : String(v));
        return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(',');
    }).join('\n');
    var blob = new Blob(['﻿' + txt], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = '27zero_' + (ultimo.sc ? L('resumen-mensual_', 'monthly-scorecard_') : '') + res.periodo.inicio + '_' + res.periodo.fin + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
  }

  function codificar(cfg) { return btoa(unescape(encodeURIComponent(JSON.stringify(cfg)))); }
  // La dirección ya no guarda cada consulta: así, al abrir o recargar el portal siempre aparece el resumen mensual.
  // Los enlaces para compartir se generan solo con "Copiar enlace".
  function escribirHash() { /* intencionalmente vacío */ }
  function limpiarHash() { if (location.hash) history.replaceState(null, '', location.pathname + location.search); }
  function leerHash() {
    var m = location.hash.match(/#q=([^&]+)/);
    if (!m) return null;
    try { return JSON.parse(decodeURIComponent(escape(atob(m[1])))); } catch (e) { return null; }
  }

  function copiarEnlace() {
    var url = location.href.split('#')[0] + '#q=' + codificar(cfgActual());
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () {
      toast(L('Enlace copiado. Quien lo abra necesita acceso a estos datos.', 'Link copied. Whoever opens it needs access to this data.'));
    }).catch(function () { window.prompt(L('Copia este enlace:', 'Copy this link:'), url); });
  }

  function claveGuardados() { return 'z27_reportes_' + (usuario ? usuario.email : 'anon'); }

  function guardar() {
    var nombre = window.prompt(L('Nombre del reporte:', 'Report name:'));
    if (!nombre) return;
    var lista = leerLocal(claveGuardados(), []).filter(function (r) { return r.nombre !== nombre; });
    lista.unshift({ nombre: nombre.slice(0, 60), cfg: cfgActual() });
    guardarLocal(claveGuardados(), lista.slice(0, 30));
    pintarGuardados();
    toast(L('Reporte guardado en este navegador.', 'Report saved in this browser.'));
  }

  function pintarGuardados() {
    var lista = leerLocal(claveGuardados(), []);
    var el = $('guardados');
    if (!lista.length) { el.innerHTML = '<div class="hint">' + esc(L('Guarda un informe para volver a él con un clic.', 'Save a report to come back to it in one click.')) + '</div>'; return; }
    el.innerHTML = '';
    lista.forEach(function (r, i) {
      var d = document.createElement('div'); d.className = 'guardado';
      d.innerHTML = '<span></span><button title="' + esc(L('Eliminar', 'Delete')) + '"><i data-lucide="x"></i></button>';
      d.querySelector('span').textContent = r.nombre;
      d.querySelector('span').addEventListener('click', function () { aplicarCfg(r.cfg); mostrarModo(modo === 'scorecard' ? 'scorecard' : 'plantillas'); consultar(); });
      d.querySelector('button').addEventListener('click', function () {
        lista.splice(i, 1); guardarLocal(claveGuardados(), lista); pintarGuardados();
      });
      el.appendChild(d);
    });
    iconos();
  }

  /* ================= Modos: scorecard (inicio), plantillas, informe personalizado ================= */

  var panelAbierto = null;
  /** Marca el botón activo sin abrir ni cerrar paneles. */
  function marcarModo(m) {
    $('btnModoScorecard').classList.toggle('on', m === 'scorecard');
    $('btnModoPlantillas').classList.toggle('on', m === 'plantillas');
    $('btnModoPersonalizado').classList.toggle('on', m === 'personalizado');
  }
  /** Abre el panel de plantillas o del informe personalizado (o ninguno, en el scorecard). */
  function mostrarModo(m) {
    panelAbierto = m === 'plantillas' || m === 'personalizado' ? m : null;
    $('panelPlantillas').classList.toggle('hidden', panelAbierto !== 'plantillas');
    $('panelBuilder').classList.toggle('hidden', panelAbierto !== 'personalizado');
    if (m) marcarModo(m);
    else marcarModo(modo === 'scorecard' ? 'scorecard' : '');
  }

  /** Lo primero que se ve al entrar: el resumen mensual del primer cliente, el mes pasado contra el anterior. */
  function iniciarScorecard(desdeBoton) {
    if (!$('cliente').value || $('cliente').value === TODOS) $('cliente').value = OP.clientes[0] && OP.clientes[0].id;
    modo = 'scorecard';
    if (!desdeBoton || !ultimo || !ultimo.sc) {
      if (!desdeBoton || ['mes_pasado', 'este_mes', 'personalizado'].indexOf($('periodo').value) === -1) {
        $('periodo').value = 'mes_pasado'; alCambiarPeriodo();
      }
      $('comparar').value = 'anterior';
    }
    mostrarModo('scorecard');
    consultar();
  }

  /* ---------- Marca del cliente en el informe ---------- */
  function clienteDeMarca() {
    var ids = ultimo && ultimo.cfg ? ultimo.cfg.clientes : clientesSeleccionados();
    if (!ids || ids.length !== 1) return null;
    return OP.clientes.filter(function (c) { return c.id === ids[0]; })[0] || null;
  }
  function claro(hex) { var c = rgb(hex); return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) > 160; }
  /** Aplica colores, tipografía y logo del cliente al área del informe (el portal sigue con la marca de 27zero). */
  function aplicarMarca() {
    var c = clienteDeMarca(), m = c && c.marca ? c.marca : {};
    marca = m.principal ? { principal: m.principal, acento: m.acento || m.principal, secundario: m.secundario || m.acento || m.principal, fuente: m.fuente || '', logo: m.logo || '' } : MARCA_27;
    var el = $('results');
    el.style.setProperty('--b1', marca.principal);
    el.style.setProperty('--b2', marca.acento);
    el.style.setProperty('--b3', marca.secundario);
    el.style.setProperty('--b1-txt', claro(marca.principal) ? '#1E1E1E' : '#FFFFFF');
    el.style.setProperty('--b2-txt', claro(marca.acento) ? '#1E1E1E' : '#FFFFFF');
    el.style.setProperty('--bfont', marca.fuente ? "'" + marca.fuente + "', Georgia, serif" : 'Lora, Georgia, serif');
    el.classList.toggle('con-marca', marca !== MARCA_27);
    var logo = $('brandLogo');
    if (marca.logo) { logo.src = marca.logo; logo.alt = c ? c.nombre : ''; logo.classList.remove('hidden'); }
    else { logo.classList.add('hidden'); logo.removeAttribute('src'); }
    COLORES = marca === MARCA_27 ? COLORES_27.slice() : [marca.principal, marca.acento, marca.secundario].concat(COLORES_27.slice(3));
    if (marca.fuente && !/^(georgia|lora|inter|arial|times)/i.test(marca.fuente)) cargarFuente(marca.fuente);
  }
  var fuentesCargadas = {};
  function cargarFuente(nombre) {
    if (fuentesCargadas[nombre]) return;
    fuentesCargadas[nombre] = true;
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(nombre).replace(/%20/g, '+') + ':wght@600;700&display=swap';
    document.head.appendChild(l);
  }

  /* ================= Usuarios (solo admin) ================= */

  var USR = { lista: [], clientes: [], editando: null };
  function abrirUsuarios() {
    $('usuariosModal').classList.remove('hidden');
    $('usrForm').classList.add('hidden');
    cargando(true);
    api('usuarios_listar').then(function (d) { USR.lista = d.usuarios; USR.clientes = d.clientes; pintarUsuarios(); })
      .catch(function (e) { if (e.codigo === 'auth') { mostrarLogin(e.message); return; } toast(e.message); })
      .then(function () { cargando(false); });
  }
  function cerrarUsuarios() { $('usuariosModal').classList.add('hidden'); }
  function nombreCliente(id) { var c = USR.clientes.filter(function (x) { return x.id === id; })[0]; return c ? c.nombre : id; }

  function pintarUsuarios() {
    var q = $('usrBuscar').value.trim().toLowerCase();
    var lista = USR.lista.filter(function (u) { return !q || (u.email + ' ' + u.nombre).toLowerCase().indexOf(q) !== -1; });
    var th = '<thead><tr><th>' + L('Usuario', 'User') + '</th><th>' + L('Rol', 'Role') + '</th><th>' + L('Clientes', 'Clients') + '</th><th>' + L('Acceso', 'Access') + '</th><th>' + L('Estado', 'Status') + '</th><th></th></tr></thead>';
    var filas = lista.map(function (u) {
      var cli = u.rol === 'admin' ? L('Todos', 'All') : u.clientes.map(nombreCliente).join(', ');
      var acc = u.rol === 'admin' || u.acceso === 'completo' ? L('Completo', 'Full') : L('Solo resumen mensual', 'Scorecard only');
      return '<tr class="' + (u.activo ? '' : 'usr-off') + '"><td><b>' + esc(u.nombre || '—') + '</b><div class="hint">' + esc(u.email) + '</div></td>' +
        '<td>' + (u.rol === 'admin' ? L('Equipo 27zero', '27zero team') : L('Cliente', 'Client')) + '</td><td class="usr-wrap">' + esc(cli) + '</td><td>' + acc + '</td>' +
        '<td>' + (u.activo ? '<span class="up">' + L('Activo', 'Active') + '</span>' : '<span class="flat">' + L('Inactivo', 'Inactive') + '</span>') + '</td>' +
        '<td><button class="btn-sm" data-email="' + esc(u.email) + '">' + L('Editar', 'Edit') + '</button></td></tr>';
    }).join('');
    $('usrTabla').innerHTML = th + '<tbody>' + (filas || '<tr><td colspan="6" class="hint">' + L('Sin usuarios.', 'No users.') + '</td></tr>') + '</tbody>';
    $('usrTabla').querySelectorAll('[data-email]').forEach(function (b) {
      b.addEventListener('click', function () { editarUsuario(USR.lista.filter(function (u) { return u.email === b.dataset.email; })[0]); });
    });
  }

  function editarUsuario(u) {
    USR.editando = u ? u.email : null;
    $('usrFormTitulo').textContent = u ? L('Editar usuario', 'Edit user') : L('Nuevo usuario', 'New user');
    $('usrEmail').value = u ? u.email : ''; $('usrEmail').disabled = !!u;
    $('usrNombre').value = u ? u.nombre : '';
    $('usrRol').value = u ? u.rol : 'cliente';
    $('usrAcceso').value = u ? u.acceso : 'scorecard';
    $('usrActivo').checked = u ? u.activo : true;
    $('usrClientes').innerHTML = USR.clientes.map(function (c) {
      var on = u && u.clientes.indexOf(c.id) !== -1;
      return '<label><input type="checkbox" value="' + esc(c.id) + '"' + (on ? ' checked' : '') + '> ' + esc(c.nombre) + '</label>';
    }).join('');
    $('usrClienteCampos').classList.toggle('hidden', $('usrRol').value === 'admin');
    $('usrForm').classList.remove('hidden');
    (u ? $('usrNombre') : $('usrEmail')).focus();
  }

  function guardarUsuario() {
    var datos = {
      email: $('usrEmail').value.trim(), nombre: $('usrNombre').value.trim(), rol: $('usrRol').value,
      clientes: Array.prototype.map.call($('usrClientes').querySelectorAll('input:checked'), function (i) { return i.value; }),
      acceso: $('usrAcceso').value, activo: $('usrActivo').checked
    };
    if (!USR.editando && USR.lista.some(function (u) { return u.email === datos.email.toLowerCase(); })) {
      toast(L('Ese correo ya existe: búscalo en la lista y edítalo.', 'That email already exists: find it in the list and edit it.')); return;
    }
    cargando(true);
    api('usuario_guardar', null, { usuario: datos }).then(function (d) {
      USR.lista = d.usuarios; USR.clientes = d.clientes;
      $('usrForm').classList.add('hidden');
      pintarUsuarios();
      toast(L('Usuario guardado. Ya puede entrar con esa cuenta de Google.', 'User saved. They can now sign in with that Google account.'));
    }).catch(function (e) { if (e.codigo === 'auth') { mostrarLogin(e.message); return; } toast(e.message); })
      .then(function () { cargando(false); });
  }

  /* ================= Eventos ================= */

  function eventos() {
    $('btnConsultar').addEventListener('click', function () { modo = 'consulta'; marcarModo('personalizado'); consultar(); });
    $('btnModoScorecard').addEventListener('click', function () { mostrarModo('scorecard'); iniciarScorecard(true); });
    $('btnModoPlantillas').addEventListener('click', function () { mostrarModo(panelAbierto === 'plantillas' ? null : 'plantillas'); });
    $('btnModoPersonalizado').addEventListener('click', function () { mostrarModo(panelAbierto === 'personalizado' ? null : 'personalizado'); });
    document.querySelectorAll('[data-lang]').forEach(function (b) { b.addEventListener('click', function () { cambiarIdioma(b.dataset.lang); }); });
    $('btnUsuarios').addEventListener('click', abrirUsuarios);
    $('usuariosCerrar').addEventListener('click', cerrarUsuarios);
    $('usuariosModal').addEventListener('click', function (e) { if (e.target === $('usuariosModal')) cerrarUsuarios(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('usuariosModal').classList.contains('hidden')) cerrarUsuarios(); });
    $('usrNuevo').addEventListener('click', function () { editarUsuario(null); });
    $('usrCancelar').addEventListener('click', function () { $('usrForm').classList.add('hidden'); });
    $('usrRol').addEventListener('change', function () { $('usrClienteCampos').classList.toggle('hidden', $('usrRol').value === 'admin'); });
    $('usrBuscar').addEventListener('input', pintarUsuarios);
    $('usrForm').addEventListener('submit', function (e) { e.preventDefault(); guardarUsuario(); });
    $('btnSalir').addEventListener('click', salir);
    $('btnCsv').addEventListener('click', csv);
    $('btnPdf').addEventListener('click', pdf);
    $('btnLink').addEventListener('click', copiarEnlace);
    $('btnGuardar').addEventListener('click', guardar);
    $('cliente').addEventListener('change', alCambiarCliente);
    $('periodo').addEventListener('change', alCambiarPeriodo);
    $('desde').addEventListener('change', alCambiarFecha);
    $('hasta').addEventListener('change', alCambiarFecha);
    $('comparar').addEventListener('change', refrescarSiHayResultado);
    var repintarGrafico = function () {
      if (!ultimo) return;
      pintarGrafico(columnas(ultimo.res, ultimo.cfg), ultimo.res, ultimo.cfg);
      ultimo.cfg = Object.assign({}, ultimo.cfg, { grafico: cfgActual().grafico });
      escribirHash(ultimo.cfg);
    };
    $('chartMetric').addEventListener('change', repintarGrafico);
    $('chartTipo').addEventListener('change', repintarGrafico);
    document.querySelectorAll('[data-plantilla]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = PLANTILLAS[b.dataset.plantilla];
        var dims = p.dim.slice();
        if ($('cliente').value === TODOS && dims.indexOf('cliente') === -1) dims.splice(DIMS_TIEMPO.indexOf(dims[0]) !== -1 ? 1 : 0, 0, 'cliente');
        aplicarCfg({ vista: p.vista, clientes: clientesSeleccionados(), plataformas: p.pla, periodo: p.periodo, comparar: p.comparar || 'ninguno', dimensiones: dims, metricas: p.met, filtroCampana: p.filtro || '', grafico: { tipo: $('chartTipo').value } });
        mostrarModo(null); marcarModo('plantillas');
        consultar();
      });
    });
    document.querySelectorAll('[data-todos]').forEach(function (a) {
      a.addEventListener('click', function () {
        sel.pla = sel.pla.length === OP.plataformas.length ? [] : OP.plataformas.slice();
        pintarChips();
      });
    });
    document.querySelectorAll('[data-limpiar]').forEach(function (a) {
      a.addEventListener('click', function () { sel[a.dataset.limpiar] = []; pintarChips(); });
    });
  }

  /* ================= Inicio ================= */

  document.addEventListener('DOMContentLoaded', function () {
    aplicarIdioma();
    eventos(); iconos();
    if (DEMO) { arrancar(); return; }
    try { token = sessionStorage.getItem('z27_token'); } catch (e) { token = null; }
    if (tokenVigente(token)) arrancar(); else mostrarLogin();
  });
})();
