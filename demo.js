/* 27zero Reportes — modo demo. ARCHIVO GENERADO por build_demo.py: no editar a mano. */
(function () {
  'use strict';
  if (!(window.APP_CONFIG && window.APP_CONFIG.DEMO)) return;

  /* ---------- Equivalentes mínimos de los servicios de Apps Script ---------- */
  var OFFSET_BOGOTA_ = -5 * 3600000; // Colombia no tiene horario de verano
  var Utilities = {
    formatDate: function (d, tz, f) {
      var o = new Date(d.getTime() + (tz === 'UTC' ? 0 : OFFSET_BOGOTA_));
      var p = function (n) { return (n < 10 ? '0' : '') + n; };
      var s = o.getUTCFullYear() + '-' + p(o.getUTCMonth() + 1) + '-' + p(o.getUTCDate());
      if (f.indexOf('HH') !== -1) s += ' ' + p(o.getUTCHours()) + ':' + p(o.getUTCMinutes());
      return s;
    },
    computeDigest: function (alg, txt) { var h = 0; for (var i = 0; i < txt.length; i++) h = (h * 31 + txt.charCodeAt(i)) | 0; return String(h); },
    base64EncodeWebSafe: function (x) { return String(x) + '________________________________'; },
    DigestAlgorithm: { SHA_256: 'sha256' }
  };
  var SpreadsheetApp = { getActive: function () { return { getSpreadsheetTimeZone: function () { return 'America/Bogota'; }, getSheetByName: function () { return null; } }; } };
  function log_() {}

  /* ===== 00_Config.gs ===== */
/**
 * ============================================================
 *  27zero · Piloto de datos de marketing en Google Sheets
 *  00_Config.gs — nombres de hojas, columnas, menú y credenciales
 * ============================================================
 *
 *  Fuentes: GA4, Google Ads (script aparte en Google Ads),
 *           LinkedIn Ads, LinkedIn página (orgánico), HubSpot.
 *
 *  Las credenciales NUNCA se escriben en la hoja: se guardan en
 *  las Propiedades del script (menú 27zero Datos › Credenciales).
 */

var HOJAS = {
  CLIENTES: 'config_clientes',
  GENERAL: 'config_general',
  GA4: 'raw_ga4',
  GA4_PAGINAS: 'raw_ga4_paginas',
  GADS: 'raw_google_ads',
  LI_ADS: 'raw_linkedin_ads',
  LI_ORG: 'raw_linkedin_org',
  HUBSPOT: 'raw_hubspot',
  UNIFICADO: 'datos_unificados',
  LOG: 'log'
};

var ENCABEZADOS = {
  config_clientes: ['cliente_id', 'cliente_nombre', 'activo', 'ga4_property_id', 'gads_customer_id',
    'li_ad_account_id', 'li_org_id', 'hubspot_activo', 'notas',
    'marca_color_principal', 'marca_color_acento', 'marca_color_secundario', 'marca_fuente_titulos', 'marca_logo_url'],
  config_general: ['parametro', 'valor', 'descripcion'],
  raw_ga4: ['fecha', 'cliente_id', 'canal', 'fuente_medio', 'campana', 'sesiones', 'usuarios',
    'usuarios_nuevos', 'sesiones_comprometidas', 'eventos_clave', 'ingresos', 'actualizado',
    'usuarios_activos', 'vistas', 'tiempo_interaccion_seg'],
  raw_ga4_paginas: ['fecha', 'cliente_id', 'pagina', 'vistas', 'usuarios_activos', 'tiempo_interaccion_seg', 'actualizado',
    'sesiones', 'sesiones_comprometidas'],
  raw_google_ads: ['fecha', 'cliente_id', 'cuenta_id', 'campana_id', 'campana', 'tipo_campana', 'moneda',
    'impresiones', 'clics', 'inversion', 'conversiones', 'valor_conversiones', 'actualizado'],
  raw_linkedin_ads: ['fecha', 'cliente_id', 'cuenta_id', 'campana_id', 'campana', 'moneda', 'impresiones',
    'clics', 'clics_landing', 'inversion', 'conversiones', 'leads', 'interacciones', 'actualizado'],
  raw_linkedin_org: ['fecha', 'cliente_id', 'org_id', 'impresiones', 'impresiones_unicas', 'clics',
    'reacciones', 'comentarios', 'compartidos', 'tasa_interaccion', 'seguidores_organicos_nuevos',
    'seguidores_pagados_nuevos', 'actualizado', 'vistas_pagina', 'visitantes_unicos', 'seguidores_totales'],
  raw_hubspot: ['fecha', 'cliente_id', 'metrica', 'fuente', 'cantidad', 'valor', 'actualizado', 'tipo_negocio', 'etapa_negocio'],
  datos_unificados: ['fecha', 'cliente_id', 'cliente', 'plataforma', 'categoria', 'canal', 'campana', 'moneda',
    'impresiones', 'clics', 'inversion', 'conversiones', 'valor_conversiones', 'sesiones', 'usuarios',
    'leads', 'negocios_creados', 'negocios_ganados', 'valor_negocios', 'seguidores_nuevos', 'interacciones',
    'fuente_medio', 'pagina', 'usuarios_activos', 'vistas', 'sesiones_comprometidas', 'tiempo_interaccion_seg',
    'mqls', 'negocios_cierre', 'valor_negocios_cierre', 'negocios_perdidos', 'tipo_negocio', 'etapa_negocio',
    'vistas_pagina_li', 'visitantes_unicos_li', 'seguidores_totales'],
  log: ['momento', 'fuente', 'cliente_id', 'estado', 'filas', 'mensaje'],
  linkedin_competidores: ['mes', 'cliente_id', 'competidor', 'es_cliente', 'seguidores_totales', 'nuevos_seguidores', 'nuevos_var_pct', 'publicaciones', 'publicaciones_var_pct', 'comentarios', 'comentarios_var_pct', 'reacciones', 'reacciones_var_pct', 'periodo_linkedin', 'capturado'],
  usuarios: ['email', 'nombre', 'rol', 'clientes', 'activo', 'acceso'],
  narrativas: ['clave', 'seccion', 'clientes', 'desde', 'hasta', 'texto', 'autor', 'actualizado']
};

var PARAMETROS_DEFECTO = [
  ['dias_ventana', 7, 'Días hacia atrás que se re-descargan en cada actualización diaria (corrige conversiones tardías).'],
  ['dias_historico', 90, 'Días hacia atrás para la carga histórica (una sola vez). LinkedIn guarda datos diarios solo ~6 meses.'],
  ['linkedin_version', '202611', 'Versión de la API de LinkedIn (formato AAAAMM). Actualizar cuando LinkedIn retire la versión.'],
  ['hubspot_version', '2026-03', 'Versión de la API de HubSpot (formato AAAA-MM).'],
  ['hubspot_propiedad_fuente', 'hs_analytics_source', 'Propiedad de HubSpot que define la fuente del contacto/negocio.'],
  ['hubspot_propiedad_mql', 'hs_v2_date_entered_marketingqualifiedlead', 'Propiedad de fecha con la que un contacto cuenta como MQL (fecha en que entró a la etapa MQL).'],
  ['hubspot_dias_historico', 400, 'Días hacia atrás para la carga histórica de HubSpot (más de un año, para comparar meses).'],
  ['web_client_id', '', 'ID de cliente OAuth (Google Cloud) del portal web 27zero Reportes. Termina en .apps.googleusercontent.com'],
  ['narrativa_clientes_editan', 'NO', 'SI = los usuarios con rol cliente también pueden escribir el análisis en el portal. NO = solo lo leen.']
];

/* ---------------- Menú ---------------- */

function onOpen() {
  var ui = SpreadsheetApp.getUi();
  ui.createMenu('27zero Datos')
    .addItem('Abrir consultas', 'abrirConsultas')
    .addSeparator()
    .addItem('Preparar hojas (primera vez)', 'prepararHojas')
    .addSeparator()
    .addItem('Actualizar GA4', 'actualizarGA4')
    .addItem('Actualizar LinkedIn Ads', 'actualizarLinkedInAds')
    .addItem('Actualizar LinkedIn página', 'actualizarLinkedInOrganico')
    .addItem('Actualizar HubSpot', 'actualizarHubSpot')
    .addItem('Reconstruir datos_unificados', 'construirUnificado')
    .addSeparator()
    .addSubMenu(ui.createMenu('Carga histórica')
      .addItem('Historia de 2 años (todo)', 'cargarHistoria2Anios')
      .addItem('Ver avance', 'verAvanceHistoria')
      .addItem('Cancelar', 'cancelarHistoria')
      .addSeparator()
      .addItem('GA4', 'historicoGA4')
      .addItem('LinkedIn Ads', 'historicoLinkedInAds')
      .addItem('LinkedIn página', 'historicoLinkedInOrganico')
      .addItem('HubSpot', 'historicoHubSpot'))
    .addSubMenu(ui.createMenu('Credenciales')
      .addItem('LinkedIn Ads', 'credencialesLinkedInAds')
      .addItem('LinkedIn página', 'credencialesLinkedInOrganico')
      .addItem('HubSpot (por cliente)', 'credencialHubSpot')
      .addItem('Ver estado', 'verEstadoCredenciales'))
    .addSubMenu(ui.createMenu('Programación')
      .addItem('Activar actualización diaria', 'instalarProgramacion')
      .addItem('Desactivar actualización diaria', 'quitarProgramacion'))
    .addToUi();
}

/* ---------------- Preparación de hojas ---------------- */

function prepararHojas() {
  Object.keys(ENCABEZADOS).forEach(function (nombre) { hoja_(nombre); });
  var sh = hoja_(HOJAS.GENERAL);
  var existentes = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(function (r) { return r[0]; }) : [];
  PARAMETROS_DEFECTO.forEach(function (p) {
    if (existentes.indexOf(p[0]) === -1) sh.appendRow(p);
  });
  SpreadsheetApp.getActive().toast('Hojas listas. Completa config_clientes y las credenciales.', '27zero Datos', 8);
}

/* ---------------- Parámetros y clientes ---------------- */

var CACHE_PARAMS_ = null;

function getParam_(nombre) {
  if (!CACHE_PARAMS_) {
    CACHE_PARAMS_ = {};
    PARAMETROS_DEFECTO.forEach(function (p) { CACHE_PARAMS_[p[0]] = p[1]; });
    var sh = SpreadsheetApp.getActive().getSheetByName(HOJAS.GENERAL);
    if (sh && sh.getLastRow() > 1) {
      sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().forEach(function (r) {
        if (r[0] !== '' && r[1] !== '') CACHE_PARAMS_[String(r[0]).trim()] = r[1];
      });
    }
  }
  return CACHE_PARAMS_[nombre];
}

function esSi_(v) {
  if (v === true) return true;
  return ['SI', 'SÍ', 'YES', 'TRUE', '1', 'X'].indexOf(String(v).trim().toUpperCase()) !== -1;
}

function getClientes_() {
  var sh = SpreadsheetApp.getActive().getSheetByName(HOJAS.CLIENTES);
  if (!sh || sh.getLastRow() < 2) return [];
  var datos = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues();
  var enc = datos.shift().map(function (h) { return String(h).trim(); });
  return datos.map(function (fila) {
    var o = {};
    enc.forEach(function (h, i) { o[h] = (fila[i] === null || fila[i] === undefined) ? '' : String(fila[i]).trim(); });
    return o;
  }).filter(function (c) { return c.cliente_id && esSi_(c.activo); });
}

/* ---------------- Credenciales ---------------- */

function credencialesLinkedInAds() { pedirCredencialesLinkedIn_('LI_ADS', 'LinkedIn Ads'); }
function credencialesLinkedInOrganico() { pedirCredencialesLinkedIn_('LI_ORG', 'LinkedIn página'); }

function pedirCredencialesLinkedIn_(prefijo, nombre) {
  var ui = SpreadsheetApp.getUi();
  var props = PropertiesService.getScriptProperties();
  var campos = [
    ['ACCESS_TOKEN', 'Access token (obligatorio).'],
    ['REFRESH_TOKEN', 'Refresh token (opcional; solo si tu app de LinkedIn los tiene habilitados).'],
    ['CLIENT_ID', 'Client ID de la app (opcional; necesario para renovar el token solo).'],
    ['CLIENT_SECRET', 'Client Secret de la app (opcional; necesario para renovar el token solo).']
  ];
  for (var i = 0; i < campos.length; i++) {
    var r = ui.prompt(nombre + ' · ' + campos[i][0], campos[i][1] + '\n\nDeja vacío para conservar el valor actual.', ui.ButtonSet.OK_CANCEL);
    if (r.getSelectedButton() !== ui.Button.OK) return;
    var v = r.getResponseText().trim();
    if (v) {
      props.setProperty(prefijo + '_' + campos[i][0], v);
      if (campos[i][0] === 'ACCESS_TOKEN') props.setProperty(prefijo + '_TOKEN_FECHA', String(Date.now()));
    }
  }
  ui.alert('Credenciales de ' + nombre + ' guardadas.');
}

function credencialHubSpot() {
  var ui = SpreadsheetApp.getUi();
  var r1 = ui.prompt('HubSpot', 'Escribe el cliente_id (tal como está en config_clientes):', ui.ButtonSet.OK_CANCEL);
  if (r1.getSelectedButton() !== ui.Button.OK) return;
  var cid = r1.getResponseText().trim();
  if (!cid) return;
  var r2 = ui.prompt('HubSpot · ' + cid, 'Pega la Service Key del portal de HubSpot de este cliente\n(permisos de lectura: contactos y negocios).', ui.ButtonSet.OK_CANCEL);
  if (r2.getSelectedButton() !== ui.Button.OK) return;
  var key = r2.getResponseText().trim();
  if (!key) return;
  PropertiesService.getScriptProperties().setProperty('HUBSPOT_KEY_' + cid, key);
  ui.alert('Service Key de HubSpot guardada para ' + cid + '.');
}

function verEstadoCredenciales() {
  var p = PropertiesService.getScriptProperties().getProperties();
  var lineas = [];
  [['LI_ADS', 'LinkedIn Ads'], ['LI_ORG', 'LinkedIn página']].forEach(function (x) {
    if (!p[x[0] + '_ACCESS_TOKEN']) { lineas.push(x[1] + ': SIN TOKEN'); return; }
    var edad = p[x[0] + '_TOKEN_FECHA'] ? Math.floor((Date.now() - Number(p[x[0] + '_TOKEN_FECHA'])) / 86400000) : '?';
    var auto = (p[x[0] + '_REFRESH_TOKEN'] && p[x[0] + '_CLIENT_ID'] && p[x[0] + '_CLIENT_SECRET']) ? 'se renueva solo' : 'renovación manual (vence a los 60 días)';
    lineas.push(x[1] + ': token cargado hace ' + edad + ' días · ' + auto);
  });
  var hs = Object.keys(p).filter(function (k) { return k.indexOf('HUBSPOT_KEY_') === 0; })
    .map(function (k) { return k.replace('HUBSPOT_KEY_', ''); });
  lineas.push('HubSpot: ' + (hs.length ? 'clientes con llave → ' + hs.join(', ') : 'ninguna llave cargada'));
  SpreadsheetApp.getUi().alert('Estado de credenciales\n\n' + lineas.join('\n'));
}

/* ---------------- Programación diaria ---------------- */

var TAREAS_DIARIAS_ = [
  ['actualizarGA4', 5],
  ['actualizarLinkedInAds', 6],
  ['actualizarLinkedInOrganico', 7],
  ['actualizarHubSpot', 8],
  ['construirUnificado', 9]
];

function instalarProgramacion() {
  quitarProgramacion(true);
  TAREAS_DIARIAS_.forEach(function (t) {
    ScriptApp.newTrigger(t[0]).timeBased().everyDays(1).atHour(t[1]).create();
  });
  SpreadsheetApp.getActive().toast('Actualización diaria activada (5:00–9:00 a. m., zona horaria de la hoja).', '27zero Datos', 8);
}

function quitarProgramacion(silencioso) {
  var nombres = TAREAS_DIARIAS_.map(function (t) { return t[0]; });
  ScriptApp.getProjectTriggers().forEach(function (tr) {
    if (nombres.indexOf(tr.getHandlerFunction()) !== -1) ScriptApp.deleteTrigger(tr);
  });
  if (silencioso !== true) SpreadsheetApp.getActive().toast('Actualización diaria desactivada.', '27zero Datos', 5);
}

  /* ===== 01_Utilidades.gs ===== */
/**
 * 01_Utilidades.gs — fechas, escritura en hojas, log y llamadas HTTP
 */

var DIA_MS_ = 86400000;
var LIMITE_TIEMPO_MS_ = 4.5 * 60 * 1000; // Apps Script corta a los 6 min; dejamos margen

function tz_() { return SpreadsheetApp.getActive().getSpreadsheetTimeZone(); }

/** Devuelve la hoja; si no existe la crea con sus encabezados. */
function hoja_(nombre) {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(nombre);
  if (!sh) sh = ss.insertSheet(nombre);
  var enc = ENCABEZADOS[nombre];
  if (enc && sh.getLastRow() > 0) {
    // Hojas que ya existían: si se agregaron columnas nuevas, se amplía la hoja y se actualiza el encabezado.
    if (sh.getMaxColumns() < enc.length) {
      var desde = sh.getMaxColumns();
      sh.insertColumnsAfter(desde, enc.length - desde);
      // Las columnas nuevas heredan el formato de la anterior (p. ej. fecha): se limpia para que los números sigan siendo números.
      sh.getRange(1, desde + 1, sh.getMaxRows(), enc.length - desde).clearFormat();
    }
    var actual = sh.getRange(1, 1, 1, enc.length).getValues()[0];
    if (actual.join('|') !== enc.join('|')) {
      // Columnas que cambian de nombre (nuevas): sin formato heredado, para que los números no se lean como fechas.
      enc.forEach(function (h, i) {
        if (String(actual[i]) !== h && h !== 'fecha' && h !== 'actualizado' && sh.getMaxRows() > 1) {
          sh.getRange(2, i + 1, sh.getMaxRows() - 1, 1).setNumberFormat('#,##0.########');
        }
      });
      sh.getRange(1, 1, 1, enc.length).setValues([enc]).setFontWeight('bold').setBackground('#EDEDED');
    }
  }
  if (enc && sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, enc.length).setValues([enc]).setFontWeight('bold').setBackground('#EDEDED');
    sh.setFrozenRows(1);
    if (enc[0] === 'fecha') sh.getRange('A:A').setNumberFormat('yyyy-mm-dd');
  }
  return sh;
}

/* ---------------- Fechas ---------------- */

function isoUTC_(ms) { return Utilities.formatDate(new Date(ms), 'UTC', 'yyyy-MM-dd'); }

function construirRango_(iniUTC, finUTC) {
  var a = new Date(iniUTC), b = new Date(finUTC);
  return {
    inicio: isoUTC_(iniUTC), fin: isoUTC_(finUTC),
    inicioMs: iniUTC, finMs: finUTC,
    inicioPartes: { y: a.getUTCFullYear(), m: a.getUTCMonth() + 1, d: a.getUTCDate() },
    finPartes: { y: b.getUTCFullYear(), m: b.getUTCMonth() + 1, d: b.getUTCDate() }
  };
}

/** Rango que termina AYER (zona horaria de la hoja) y cubre `dias` días. */
function rangoFechas_(dias) {
  dias = Math.max(1, Number(dias) || 7);
  var hoy = Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd').split('-').map(Number);
  var finUTC = Date.UTC(hoy[0], hoy[1] - 1, hoy[2]) - DIA_MS_;
  var iniUTC = finUTC - (dias - 1) * DIA_MS_;
  return construirRango_(iniUTC, finUTC);
}

/** Parte un rango en tramos de `tam` días. */
function partirRango_(r, tam) {
  var tramos = [];
  for (var ini = r.inicioMs; ini <= r.finMs; ini += tam * DIA_MS_) {
    tramos.push(construirRango_(ini, Math.min(ini + (tam - 1) * DIA_MS_, r.finMs)));
  }
  return tramos;
}

/** Medianoche local (zona de la hoja) de una fecha 'yyyy-MM-dd', en ms. */
function msLocal_(fecha) {
  return Utilities.parseDate(fecha + ' 00:00:00', tz_(), 'yyyy-MM-dd HH:mm:ss').getTime();
}

/** Normaliza una celda de fecha (Date o texto) a 'yyyy-MM-dd'. */
function fechaClave_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, tz_(), 'yyyy-MM-dd');
  return String(v).slice(0, 10);
}

function num_(v) {
  if (v === null || v === undefined || v === '') return 0;
  var n = Number(v);
  return isNaN(n) ? 0 : n;
}

function pad2_(n) { return (n < 10 ? '0' : '') + n; }

/* ---------------- Escritura ---------------- */

/**
 * Reemplaza en `nombreHoja` las filas de un cliente dentro de [inicio, fin]
 * por `filas` nuevas. Así re-descargar una ventana nunca duplica datos.
 * Columnas fijas: A = fecha, B = cliente_id.
 */
function escribirVentana_(nombreHoja, clienteId, inicio, fin, filas) {
  var lock = LockService.getScriptLock();
  lock.waitLock(60000);
  try {
    var sh = hoja_(nombreHoja);
    var n = ENCABEZADOS[nombreHoja].length;
    var ultima = sh.getLastRow();
    var existentes = ultima > 1 ? sh.getRange(2, 1, ultima - 1, n).getValues() : [];
    var cid = String(clienteId);
    var conservar = existentes.filter(function (r) {
      var f = fechaClave_(r[0]);
      return !(String(r[1]) === cid && f >= inicio && f <= fin);
    });
    // Evita que un texto como "=algo" o "+marca" se interprete como fórmula o número.
    filas = filas.map(function (r) {
      return r.map(function (v) { return (typeof v === 'string' && /^[=+\-@]/.test(v)) ? "'" + v : v; });
    });
    var todas = conservar.concat(filas);
    todas.sort(function (a, b) {
      var fa = fechaClave_(a[0]), fb = fechaClave_(b[0]);
      if (fa !== fb) return fa < fb ? -1 : 1;
      return String(a[1]).localeCompare(String(b[1]));
    });
    if (ultima > 1) sh.getRange(2, 1, ultima - 1, n).clearContent();
    if (todas.length) sh.getRange(2, 1, todas.length, n).setValues(todas);
    SpreadsheetApp.flush();
    return filas.length;
  } finally {
    lock.releaseLock();
  }
}

/* ---------------- Log ---------------- */

function log_(fuente, clienteId, estado, filas, mensaje) {
  var sh = hoja_(HOJAS.LOG);
  sh.appendRow([new Date(), fuente, clienteId || '', estado, filas || 0, String(mensaje || '').slice(0, 500)]);
  if (sh.getLastRow() > 3000) sh.deleteRows(2, 1000);
}

/* ---------------- Ejecución por cliente ---------------- */

/**
 * Recorre los clientes activos que cumplen `filtro` y ejecuta `fn(cliente)`.
 * Un error en un cliente no detiene a los demás; todo queda en la hoja log.
 */
function ejecutarPorCliente_(fuente, filtro, fn) {
  var t0 = Date.now();
  var clientes;
  try {
    clientes = getClientes_().filter(filtro);
  } catch (e) {
    log_(fuente, '', 'ERROR', 0, e.message);
    return;
  }
  if (!clientes.length) { log_(fuente, '', 'SIN CLIENTES', 0, 'Ningún cliente activo tiene configurada esta fuente.'); return; }
  for (var i = 0; i < clientes.length; i++) {
    var c = clientes[i];
    if (Date.now() - t0 > LIMITE_TIEMPO_MS_) {
      log_(fuente, c.cliente_id, 'PENDIENTE', 0, 'Se acabó el tiempo de ejecución; quedaron clientes sin procesar. Vuelve a ejecutar.');
      break;
    }
    try {
      var filas = fn(c);
      log_(fuente, c.cliente_id, 'OK', filas, '');
    } catch (e) {
      log_(fuente, c.cliente_id, 'ERROR', 0, e.message);
    }
  }
}

function tieneValor_(campo) {
  return function (c) { return c[campo] && String(c[campo]).trim() !== ''; };
}

/* ---------------- HTTP ---------------- */

/** GET/POST con reintentos para 429 y errores 5xx. Devuelve JSON. */
function fetchJson_(url, opciones) {
  opciones = opciones || {};
  opciones.muteHttpExceptions = true;
  var intentos = 0;
  while (true) {
    var resp = UrlFetchApp.fetch(url, opciones);
    var code = resp.getResponseCode();
    if (code >= 200 && code < 300) {
      var txt = resp.getContentText();
      return txt ? JSON.parse(txt) : {};
    }
    if ((code === 429 || code >= 500) && intentos < 3) {
      intentos++;
      Utilities.sleep(2000 * intentos);
      continue;
    }
    throw new Error('HTTP ' + code + ' en ' + url.split('?')[0] + ': ' + resp.getContentText().slice(0, 300));
  }
}

  /* ===== 07_Consultas.gs ===== */
/**
 * 07_Consultas.gs — Constructor de consultas tipo Supermetrics
 *
 * Panel lateral (Consultas.html) donde se elige cliente, plataformas, fechas,
 * dimensiones y métricas. El resultado se escribe en una pestaña nueva.
 * Las consultas guardadas se vuelven a calcular solas cada día
 * (al final de construirUnificado), con las fechas relativas actualizadas.
 */

var HOJA_CONSULTAS_ = '_consultas';
var PLATAFORMA_PAGINAS_ = 'Google Analytics · Páginas';

var DIMENSIONES_ = {
  fecha:      { nombre: 'Fecha',          fn: function (r) { return r.fecha; } },
  semana:     { nombre: 'Semana (lunes)', fn: function (r) { return lunes_(r.fecha); } },
  mes:        { nombre: 'Mes',            fn: function (r) { return r.fecha.slice(0, 7); } },
  cliente:    { nombre: 'Cliente',        fn: function (r) { return r.cliente; } },
  plataforma: { nombre: 'Plataforma',     fn: function (r) { return r.plataforma; } },
  categoria:  { nombre: 'Categoría',      fn: function (r) { return r.categoria; } },
  canal:      { nombre: 'Canal',          fn: function (r) { return r.canal || '(sin canal)'; } },
  campana:    { nombre: 'Campaña',        fn: function (r) { return r.campana || '(sin campaña)'; } },
  fuente_medio: { nombre: 'Fuente / medio', fn: function (r) { return r.fuente_medio || '(sin dato)'; } },
  pagina:     { nombre: 'Página',         fn: function (r) { return r.pagina || '(sin página)'; } },
  tipo_negocio:  { nombre: 'Tipo de negocio',  fn: function (r) { return r.tipo_negocio || '(sin tipo)'; } },
  etapa_negocio: { nombre: 'Etapa del negocio', fn: function (r) { return r.etapa_negocio || '(sin etapa)'; } },
  moneda:     { nombre: 'Moneda',         fn: function (r) { return r.moneda || '—'; } }
};
var DIMS_TIEMPO_ = ['fecha', 'semana', 'mes'];

// tipo: n = número entero, d = dinero, p = porcentaje, r = razón, s = duración en segundos (se muestra como 1m 45s)
// nombre: nombre en el portal cuando se mezclan plataformas.
// por:    [nombre oficial en esa plataforma, nombre técnico en su API]. Si el resultado viene
//         de UNA sola plataforma, el portal muestra el nombre oficial de esa plataforma.
var GA_ = 'Google Analytics', GAP_ = 'Google Analytics · Páginas', ADS_ = 'Google Ads',
  LIA_ = 'LinkedIn Ads', LIO_ = 'LinkedIn', HS_ = 'HubSpot';
function por_(pares) { var o = {}; for (var i = 0; i < pares.length; i += 2) o[pares[i]] = pares[i + 1]; return o; }

var METRICAS_BASE_ = {
  impresiones: { nombre: 'Impresiones', tipo: 'n', grupo: 'Pauta y LinkedIn',
    por: por_([ADS_, ['Impresiones', 'metrics.impressions'], LIA_, ['Impresiones', 'impressions'], LIO_, ['Impresiones', 'impressionCount']]) },
  clics: { nombre: 'Clics', tipo: 'n', grupo: 'Pauta y LinkedIn',
    por: por_([ADS_, ['Clics', 'metrics.clicks'], LIA_, ['Clics', 'clicks'], LIO_, ['Clics', 'clickCount']]) },
  inversion: { nombre: 'Inversión', tipo: 'd', grupo: 'Pauta y LinkedIn',
    por: por_([ADS_, ['Costo', 'metrics.cost_micros'], LIA_, ['Gasto total', 'costInLocalCurrency']]) },
  conversiones: { nombre: 'Conversiones', tipo: 'r', grupo: 'Pauta y LinkedIn',
    por: por_([ADS_, ['Conversiones', 'metrics.conversions'], LIA_, ['Conversiones', 'externalWebsiteConversions'], GA_, ['Eventos clave', 'keyEvents']]) },
  valor_conversiones: { nombre: 'Valor de conversiones', tipo: 'd', grupo: 'Pauta y LinkedIn',
    por: por_([ADS_, ['Valor de conv.', 'metrics.conversions_value'], GA_, ['Ingresos totales', 'totalRevenue']]) },
  interacciones: { nombre: 'Interacciones', tipo: 'n', grupo: 'Pauta y LinkedIn',
    por: por_([LIA_, ['Interacciones', 'totalEngagements'], LIO_, ['Interacciones (reacciones + comentarios + compartidos + clics)', 'likeCount + commentCount + shareCount + clickCount']]) },
  seguidores_nuevos: { nombre: 'Nuevos seguidores', tipo: 'n', grupo: 'Pauta y LinkedIn',
    por: por_([LIO_, ['Nuevos seguidores', 'organicFollowerGain + paidFollowerGain']]) },
  // Un total acumulado no se suma día a día: se toma el valor del último día del periodo.
  seguidores_totales: { nombre: 'Seguidores totales', tipo: 'n', grupo: 'Pauta y LinkedIn', agregacion: 'ultimo',
    formula: 'Valor al último día del periodo', por: por_([LIO_, ['Seguidores totales', 'networkSizes · firstDegreeSize']]) },
  vistas_pagina_li: { nombre: 'Vistas de la página', tipo: 'n', grupo: 'Pauta y LinkedIn',
    por: por_([LIO_, ['Vistas de página', 'organizationPageStatistics · allPageViews.pageViews']]) },
  visitantes_unicos_li: { nombre: 'Visitantes únicos', tipo: 'n', grupo: 'Pauta y LinkedIn',
    por: por_([LIO_, ['Visitantes únicos', 'organizationPageStatistics · allPageViews.uniquePageViews']]) },

  sesiones: { nombre: 'Sesiones', tipo: 'n', grupo: 'Sitio web (GA4)', por: por_([GA_, ['Sesiones', 'sessions'], GAP_, ['Sesiones (que vieron la página)', 'sessions']]) },
  usuarios_activos: { nombre: 'Usuarios activos', tipo: 'n', grupo: 'Sitio web (GA4)',
    por: por_([GA_, ['Usuarios activos', 'activeUsers'], GAP_, ['Usuarios activos', 'activeUsers']]) },
  usuarios: { nombre: 'Total de usuarios', tipo: 'n', grupo: 'Sitio web (GA4)', por: por_([GA_, ['Total de usuarios', 'totalUsers']]) },
  vistas: { nombre: 'Vistas', tipo: 'n', grupo: 'Sitio web (GA4)',
    por: por_([GA_, ['Vistas', 'screenPageViews'], GAP_, ['Vistas', 'screenPageViews']]) },
  sesiones_comprometidas: { nombre: 'Sesiones con interacción', tipo: 'n', grupo: 'Sitio web (GA4)',
    por: por_([GA_, ['Sesiones con interacción', 'engagedSessions'], GAP_, ['Sesiones con interacción', 'engagedSessions']]) },
  tiempo_interaccion_seg: { nombre: 'Duración de la interacción del usuario', tipo: 's', grupo: 'Sitio web (GA4)',
    por: por_([GA_, ['Duración de la interacción del usuario', 'userEngagementDuration'], GAP_, ['Duración de la interacción del usuario', 'userEngagementDuration']]) },

  mqls: { nombre: 'MQLs', tipo: 'n', grupo: 'CRM (HubSpot)',
    por: por_([HS_, ['MQLs', 'contacts · hs_v2_date_entered_marketingqualifiedlead']]) },
  leads: { nombre: 'Leads', tipo: 'n', grupo: 'CRM (HubSpot)',
    por: por_([HS_, ['Contactos creados', 'contacts · createdate'], LIA_, ['Clientes potenciales', 'oneClickLeads']]) },
  negocios_creados: { nombre: 'Negocios creados', tipo: 'n', grupo: 'CRM (HubSpot)', por: por_([HS_, ['Negocios creados', 'deals · createdate']]) },
  negocios_ganados: { nombre: 'Negocios ganados', tipo: 'n', grupo: 'CRM (HubSpot)', por: por_([HS_, ['Negocios cerrados ganados', 'deals · hs_is_closed_won + closedate']]) },
  valor_negocios: { nombre: 'Importe de negocios ganados', tipo: 'd', grupo: 'CRM (HubSpot)', por: por_([HS_, ['Importe de negocios ganados', 'deals · amount']]) },
  negocios_perdidos: { nombre: 'Negocios perdidos', tipo: 'n', grupo: 'CRM (HubSpot)', por: por_([HS_, ['Negocios cerrados perdidos', 'deals · hs_is_closed_lost + closedate']]) },
  negocios_cierre: { nombre: 'Negocios con cierre en el periodo', tipo: 'n', grupo: 'CRM (HubSpot)', por: por_([HS_, ['Negocios con cierre en el periodo', 'deals · closedate (todas las etapas)']]) },
  valor_negocios_cierre: { nombre: 'Importe de negocios con cierre en el periodo', tipo: 'd', grupo: 'CRM (HubSpot)', por: por_([HS_, ['Importe de negocios con cierre en el periodo', 'deals · amount + closedate (todas las etapas)']]) }
};

var METRICAS_CALC_ = {
  ctr: { nombre: 'CTR', tipo: 'p', grupo: 'Pauta y LinkedIn', formula: 'Clics / Impresiones',
    por: por_([ADS_, ['CTR', 'metrics.ctr'], LIA_, ['CTR', 'clicks / impressions'], LIO_, ['CTR', 'clickCount / impressionCount']]),
    fn: function (s) { return div_(s.clics, s.impresiones); } },
  cpc: { nombre: 'CPC', tipo: 'd', grupo: 'Pauta y LinkedIn', formula: 'Inversión / Clics',
    por: por_([ADS_, ['CPC prom.', 'metrics.average_cpc'], LIA_, ['CPC promedio', 'costInLocalCurrency / clicks']]),
    fn: function (s) { return costo_(s.inversion, s.clics); } },
  cpm: { nombre: 'CPM', tipo: 'd', grupo: 'Pauta y LinkedIn', formula: 'Inversión / Impresiones × 1000',
    por: por_([ADS_, ['CPM prom.', 'metrics.average_cpm'], LIA_, ['CPM promedio', 'costInLocalCurrency / impressions × 1000']]),
    fn: function (s) { var v = costo_(s.inversion, s.impresiones); return v === '' ? '' : v * 1000; } },
  tasa_conversion: { nombre: 'Tasa de conversión', tipo: 'p', grupo: 'Pauta y LinkedIn', formula: 'Conversiones / Clics',
    por: por_([ADS_, ['Tasa de conv.', 'metrics.conversions_from_interactions_rate'], LIA_, ['Tasa de conversión', 'externalWebsiteConversions / clicks']]),
    fn: function (s) { return div_(s.conversiones, s.clics); } },
  cpa: { nombre: 'Costo por conversión', tipo: 'd', grupo: 'Pauta y LinkedIn', formula: 'Inversión / Conversiones',
    por: por_([ADS_, ['Costo/conv.', 'metrics.cost_per_conversion'], LIA_, ['Costo por conversión', 'costInLocalCurrency / externalWebsiteConversions']]),
    fn: function (s) { return costo_(s.inversion, s.conversiones); } },
  cpl: { nombre: 'Costo por lead', tipo: 'd', grupo: 'Pauta y LinkedIn', formula: 'Inversión / Leads',
    por: por_([LIA_, ['Costo por cliente potencial', 'costInLocalCurrency / oneClickLeads']]),
    fn: function (s) { return costo_(s.inversion, s.leads); } },
  roas: { nombre: 'ROAS', tipo: 'r', grupo: 'Pauta y LinkedIn', formula: 'Valor de conversiones / Inversión',
    por: por_([ADS_, ['Valor de conv./costo', 'metrics.conversions_value / metrics.cost_micros']]),
    fn: function (s) { return div_(s.valor_conversiones, s.inversion); } },
  tasa_interaccion: { nombre: 'Tasa de interacción', tipo: 'p', grupo: 'Pauta y LinkedIn', formula: 'Interacciones / Impresiones',
    por: por_([LIA_, ['Tasa de interacción', 'totalEngagements / impressions'], LIO_, ['Tasa de interacción', 'engagement']]),
    fn: function (s) { return div_(s.interacciones, s.impresiones); } },

  tasa_rebote: { nombre: 'Porcentaje de rebote', tipo: 'p', grupo: 'Sitio web (GA4)', formula: '1 − Sesiones con interacción / Sesiones',
    por: por_([GA_, ['Porcentaje de rebote', 'bounceRate'], GAP_, ['Porcentaje de rebote', 'bounceRate (por ruta de página)']]),
    fn: function (s) { var v = div_(s.sesiones_comprometidas, s.sesiones); return v === '' ? '' : 1 - v; } },
  tasa_participacion: { nombre: 'Porcentaje de interacciones', tipo: 'p', grupo: 'Sitio web (GA4)', formula: 'Sesiones con interacción / Sesiones',
    por: por_([GA_, ['Porcentaje de interacciones', 'engagementRate']]),
    fn: function (s) { return div_(s.sesiones_comprometidas, s.sesiones); } },
  tiempo_prom_sesion: { nombre: 'Tiempo de interacción medio por sesión', tipo: 's', grupo: 'Sitio web (GA4)', formula: 'Duración de la interacción / Sesiones',
    por: por_([GA_, ['Tiempo de interacción medio por sesión', 'userEngagementDuration / sessions']]),
    fn: function (s) { return div_(s.tiempo_interaccion_seg, s.sesiones); } },
  tiempo_prom_usuario: { nombre: 'Tiempo de interacción medio por usuario activo', tipo: 's', grupo: 'Sitio web (GA4)', formula: 'Duración de la interacción / Usuarios activos',
    por: por_([GA_, ['Tiempo de interacción medio por usuario activo', 'userEngagementDuration / activeUsers'], GAP_, ['Tiempo de interacción medio por usuario activo', 'userEngagementDuration / activeUsers']]),
    fn: function (s) { return div_(s.tiempo_interaccion_seg, s.usuarios_activos); } },
  vistas_por_sesion: { nombre: 'Vistas por sesión', tipo: 'r', grupo: 'Sitio web (GA4)', formula: 'Vistas / Sesiones',
    por: por_([GA_, ['Vistas por sesión', 'screenPageViewsPerSession']]),
    fn: function (s) { return div_(s.vistas, s.sesiones); } },

  tasa_cierre: { nombre: 'Tasa de cierre (win rate)', tipo: 'p', grupo: 'CRM (HubSpot)', formula: 'Ganados / (Ganados + Perdidos)',
    por: por_([HS_, ['Tasa de cierre', 'hs_is_closed_won / (hs_is_closed_won + hs_is_closed_lost)']]),
    fn: function (s) { return div_(s.negocios_ganados, num_(s.negocios_ganados) + num_(s.negocios_perdidos)); } },
  costo_por_negocio: { nombre: 'Costo por negocio ganado', tipo: 'd', grupo: 'CRM (HubSpot)', formula: 'Inversión (Ads) / Negocios ganados (HubSpot)',
    por: {}, fn: function (s) { return costo_(s.inversion, s.negocios_ganados); } }
};

/** Texto de ayuda: cómo se llama esta métrica en cada plataforma y su nombre técnico. */
function ayudaMetrica_(id) {
  var d = METRICAS_BASE_[id] || METRICAS_CALC_[id];
  var partes = Object.keys(d.por || {}).map(function (p) { return p + ': ' + d.por[p][0] + ' (' + d.por[p][1] + ')'; });
  if (d.formula) partes.push('Cálculo: ' + d.formula + ', sobre los totales');
  return partes.join(' · ');
}

/** Nombre a mostrar: el oficial de la plataforma si el resultado viene de una sola. */
function nombreMetrica_(id, plataformas) {
  var d = METRICAS_BASE_[id] || METRICAS_CALC_[id];
  if (plataformas.length === 1 && d.por && d.por[plataformas[0]]) return d.por[plataformas[0]][0];
  return d.nombre;
}

var PERIODOS_ = {
  ayer: 'Ayer', ultimos_7: 'Últimos 7 días', ultimos_30: 'Últimos 30 días', ultimos_90: 'Últimos 90 días',
  este_mes: 'Este mes', mes_pasado: 'Mes pasado', este_anio: 'Este año', anio_pasado: 'Año pasado',
  ultimos_12m: 'Últimos 12 meses', ultimos_24m: 'Últimos 24 meses', personalizado: 'Personalizado'
};

function div_(a, b) { return b ? a / b : ''; }
/** Costos: vacío si no hubo inversión (p. ej. filas de HubSpot o GA4), para no mostrar un costo de 0. */
function costo_(inv, b) { return inv ? div_(inv, b) : ''; }

/* ================== Panel ================== */

function abrirConsultas() {
  var html = HtmlService.createHtmlOutputFromFile('Consultas').setTitle('27zero · Consultas');
  SpreadsheetApp.getUi().showSidebar(html);
}

/** Opciones para llenar el panel. */
function getOpcionesConsulta() {
  var clientes = [];
  var sh = SpreadsheetApp.getActive().getSheetByName(HOJAS.CLIENTES);
  if (sh && sh.getLastRow() > 1) {
    sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().forEach(function (r) {
      if (r[0] !== '') clientes.push({ id: String(r[0]), nombre: String(r[1] || r[0]) });
    });
  }
  var rango = { min: '', max: '' };
  var cache = null, claveRango = 'rango_' + versionDatos_();
  try { cache = CacheService.getScriptCache(); var r0 = cache.get(claveRango); if (r0) rango = JSON.parse(r0); } catch (e) { cache = null; }
  if (!rango.min) {
    var su = SpreadsheetApp.getActive().getSheetByName(HOJAS.UNIFICADO);
    if (su && su.getLastRow() > 1) {
      var fechas = su.getRange(2, 1, su.getLastRow() - 1, 1).getValues().map(function (r) { return fechaClave_(r[0]); }).filter(String).sort();
      rango = { min: fechas[0], max: fechas[fechas.length - 1] };
      if (cache) try { cache.put(claveRango, JSON.stringify(rango), 21600); } catch (e) { /* sin caché */ }
    }
  }
  var dims = Object.keys(DIMENSIONES_).map(function (k) { return { id: k, nombre: DIMENSIONES_[k].nombre }; });
  var base = Object.keys(METRICAS_BASE_).map(function (k) { return { id: k, nombre: METRICAS_BASE_[k].nombre, grupo: METRICAS_BASE_[k].grupo, ayuda: ayudaMetrica_(k) }; });
  var calc = Object.keys(METRICAS_CALC_).map(function (k) { return { id: k, nombre: METRICAS_CALC_[k].nombre, grupo: METRICAS_CALC_[k].grupo, ayuda: ayudaMetrica_(k), calculada: true }; });
  var periodos = Object.keys(PERIODOS_).map(function (k) { return { id: k, nombre: PERIODOS_[k] }; });
  return {
    clientes: clientes,
    plataformas: ['Google Analytics', PLATAFORMA_PAGINAS_, 'Google Ads', 'LinkedIn Ads', 'LinkedIn', 'HubSpot'],
    dimensiones: dims, metricasBase: base, metricasCalc: calc, periodos: periodos,
    rangoDatos: rango, guardadas: listarConsultas_()
  };
}

/* ================== Ejecución ================== */

/** Ejecuta una consulta desde el panel. Devuelve un resumen para mostrar. */
function ejecutarConsulta(cfg) {
  validarCfg_(cfg);
  var res = calcularConsulta_(cfg);
  var nombreHoja = escribirConsulta_(cfg, res);
  guardarConsulta_(cfg);
  SpreadsheetApp.getActive().getSheetByName(nombreHoja).activate();
  return { hoja: nombreHoja, filas: res.filas.length, periodo: res.periodo.inicio + ' a ' + res.periodo.fin, avisos: res.avisos };
}

function refrescarConsulta(nombre) {
  var cfg = leerConsultas_()[nombre];
  if (!cfg) throw new Error('No existe la consulta "' + nombre + '".');
  var res = calcularConsulta_(cfg);
  escribirConsulta_(cfg, res);
  guardarConsulta_(cfg);
  return { hoja: cfg.nombre, filas: res.filas.length, periodo: res.periodo.inicio + ' a ' + res.periodo.fin, avisos: res.avisos };
}

function eliminarConsulta(nombre, borrarPestana) {
  var todas = leerConsultas_();
  delete todas[nombre];
  escribirConsultas_(todas);
  if (borrarPestana) {
    var sh = SpreadsheetApp.getActive().getSheetByName(nombre);
    if (sh) SpreadsheetApp.getActive().deleteSheet(sh);
  }
  return listarConsultas_();
}

/** Se llama al final de construirUnificado: refresca las consultas con autoactualizar. */
function refrescarConsultasGuardadas_() {
  var todas = leerConsultas_();
  Object.keys(todas).forEach(function (n) {
    if (!todas[n].autoActualizar) return;
    try {
      var res = calcularConsulta_(todas[n]);
      escribirConsulta_(todas[n], res);
      log_('Consulta', n, 'OK', res.filas.length, '');
    } catch (e) {
      log_('Consulta', n, 'ERROR', 0, e.message);
    }
  });
}

function validarCfg_(cfg) {
  if (!cfg || !cfg.nombre) throw new Error('Ponle un nombre a la consulta.');
  cfg.nombre = String(cfg.nombre).replace(/[\[\]\*\?\/\\:]/g, ' ').trim().slice(0, 90);
  var reservadas = Object.keys(HOJAS).map(function (k) { return HOJAS[k]; }).concat(['LEEME', 'diccionario', HOJA_CONSULTAS_]);
  if (reservadas.indexOf(cfg.nombre) !== -1) throw new Error('Ese nombre es de una pestaña del sistema. Usa otro.');
  if (!cfg.metricas || !cfg.metricas.length) throw new Error('Elige al menos una métrica.');
  if (cfg.periodo === 'personalizado' && (!cfg.desde || !cfg.hasta || cfg.desde > cfg.hasta)) throw new Error('Revisa las fechas personalizadas.');
}

/* ---------- Periodos ---------- */

function resolverPeriodo_(cfg) {
  var hoy = Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd').split('-').map(Number);
  var y = hoy[0], m = hoy[1] - 1, d = hoy[2];
  var ayer = Date.UTC(y, m, d) - DIA_MS_;
  var ini, fin = ayer;
  switch (cfg.periodo) {
    case 'ayer': ini = ayer; break;
    case 'ultimos_7': ini = ayer - 6 * DIA_MS_; break;
    case 'ultimos_90': ini = ayer - 89 * DIA_MS_; break;
    case 'este_mes': ini = Date.UTC(y, m, 1); break;
    case 'mes_pasado': ini = Date.UTC(y, m - 1, 1); fin = Date.UTC(y, m, 1) - DIA_MS_; break;
    case 'este_anio': ini = Date.UTC(y, 0, 1); break;
    case 'anio_pasado': ini = Date.UTC(y - 1, 0, 1); fin = Date.UTC(y, 0, 1) - DIA_MS_; break;
    case 'ultimos_12m': ini = Date.UTC(y - 1, m, d); break;
    case 'ultimos_24m': ini = Date.UTC(y - 2, m, d); break;
    case 'personalizado':
      var a = cfg.desde.split('-').map(Number), b = cfg.hasta.split('-').map(Number);
      ini = Date.UTC(a[0], a[1] - 1, a[2]); fin = Date.UTC(b[0], b[1] - 1, b[2]); break;
    default: ini = ayer - 29 * DIA_MS_; // ultimos_30
  }
  if (ini > fin) ini = fin;
  return { inicio: isoUTC_(ini), fin: isoUTC_(fin), iniMs: ini, finMs: fin };
}

function periodoComparacion_(p, modo) {
  if (modo === 'anterior') {
    var largo = p.finMs - p.iniMs + DIA_MS_;
    return { inicio: isoUTC_(p.iniMs - largo), fin: isoUTC_(p.finMs - largo) };
  }
  if (modo === 'anio' || modo === 'anio2') {
    var n = modo === 'anio2' ? 2 : 1;
    var menosAnio = function (ms) { var x = new Date(ms); return Date.UTC(x.getUTCFullYear() - n, x.getUTCMonth(), x.getUTCDate()); };
    return { inicio: isoUTC_(menosAnio(p.iniMs)), fin: isoUTC_(menosAnio(p.finMs)) };
  }
  return null;
}

function lunes_(fecha) {
  var p = fecha.split('-').map(Number);
  var ms = Date.UTC(p[0], p[1] - 1, p[2]);
  var dia = new Date(ms).getUTCDay(); // 0 = domingo
  return isoUTC_(ms - ((dia + 6) % 7) * DIA_MS_);
}

/* ---------- Cálculo ---------- */

var UNIFICADO_EN_MEMORIA_ = null;
/** Lee datos_unificados una sola vez por ejecución (el resumen mensual hace varias consultas seguidas). */
function leerUnificado_() {
  if (UNIFICADO_EN_MEMORIA_) return UNIFICADO_EN_MEMORIA_;
  var sh = SpreadsheetApp.getActive().getSheetByName(HOJAS.UNIFICADO);
  if (!sh || sh.getLastRow() < 2) return [];
  var enc = ENCABEZADOS[HOJAS.UNIFICADO];
  UNIFICADO_EN_MEMORIA_ = sh.getRange(2, 1, sh.getLastRow() - 1, enc.length).getValues().map(function (r) {
    var o = {};
    enc.forEach(function (h, i) { o[h] = r[i]; });
    o.fecha = fechaClave_(o.fecha);
    o.cliente_id = String(o.cliente_id);
    return o;
  });
  return UNIFICADO_EN_MEMORIA_;
}

/** Cambia cada vez que se reconstruye datos_unificados: sirve para invalidar la caché del portal. */
function versionDatos_() {
  try { return PropertiesService.getScriptProperties().getProperty('DATOS_VERSION') || 'v0'; } catch (e) { return 'v0'; }
}

function sumasVacias_() {
  var s = {};
  Object.keys(METRICAS_BASE_).forEach(function (k) { s[k] = 0; });
  return s;
}

function agregar_(filas, dims) {
  var grupos = {}, orden = [];
  filas.forEach(function (r) {
    var claves = dims.map(function (d) { return String(DIMENSIONES_[d].fn(r)); });
    var k = claves.join('\u0001');
    if (!grupos[k]) { grupos[k] = { claves: claves, s: sumasVacias_(), ult: {} }; orden.push(k); }
    var g = grupos[k];
    Object.keys(METRICAS_BASE_).forEach(function (m) {
      if (METRICAS_BASE_[m].agregacion !== 'ultimo') { g.s[m] += num_(r[m]); return; }
      // Métricas de saldo (ej. seguidores totales): vale el último día con dato; si hay varios clientes ese día, se suman.
      if (r[m] === '' || r[m] === null || r[m] === undefined) return;
      var u = g.ult[m];
      if (!u || r.fecha > u.fecha) g.ult[m] = { fecha: r.fecha, valor: num_(r[m]) };
      else if (r.fecha === u.fecha) u.valor += num_(r[m]);
    });
  });
  orden.forEach(function (k) {
    var g = grupos[k];
    Object.keys(g.ult).forEach(function (m) { g.s[m] = g.ult[m].valor; });
  });
  return { grupos: grupos, orden: orden };
}

function valorMetrica_(m, s) {
  if (METRICAS_BASE_[m]) return s[m];
  return METRICAS_CALC_[m].fn(s);
}

function calcularConsulta_(cfg) {
  var avisos = [];
  var periodo = resolverPeriodo_(cfg);
  var comp = periodoComparacion_(periodo, cfg.comparar);
  var dims = (cfg.dimensiones || []).filter(function (d) { return DIMENSIONES_[d]; });
  var metricas = cfg.metricas.filter(function (m) { return METRICAS_BASE_[m] || METRICAS_CALC_[m]; });

  if (comp && dims.some(function (d) { return DIMS_TIEMPO_.indexOf(d) !== -1; })) {
    avisos.push('La comparación solo se aplica sin dimensiones de tiempo; se mostró sin comparar.');
    comp = null;
  }

  var clientes = cfg.clientes || [], plataformas = cfg.plataformas || [];
  var filtro = String(cfg.filtroCampana || '').toLowerCase().trim();
  var todas = leerUnificado_().filter(function (r) {
    if (clientes.length && clientes.indexOf(r.cliente_id) === -1) return false;
    if (plataformas.length && plataformas.indexOf(r.plataforma) === -1) return false;
    // Las páginas son una vista distinta del mismo tráfico: solo entran si se eligen a propósito.
    if (!plataformas.length && r.plataforma === PLATAFORMA_PAGINAS_) return false;
    if (filtro && (String(r.campana) + ' ' + String(r.pagina)).toLowerCase().indexOf(filtro) === -1) return false;
    return true;
  });
  var actual = todas.filter(function (r) { return r.fecha >= periodo.inicio && r.fecha <= periodo.fin; });
  // Periodos largos: avisa si se piden fechas anteriores a la historia cargada.
  var primeraFecha = todas.reduce(function (min, r) { return !min || r.fecha < min ? r.fecha : min; }, '');
  if (primeraFecha && comp && comp.inicio < primeraFecha) {
    avisos.push('Solo hay datos desde ' + primeraFecha + ': el periodo de comparación (' + comp.inicio + ' a ' + comp.fin + ') está incompleto y la variación puede no ser real.');
  } else if (primeraFecha && periodo.inicio < primeraFecha) {
    avisos.push('Solo hay datos desde ' + primeraFecha + ': el periodo pedido empieza antes, así que los totales cubren menos días.');
  }
  var previo = comp ? todas.filter(function (r) { return r.fecha >= comp.inicio && r.fecha <= comp.fin; }) : [];

  // Si hay métricas de dinero y más de una moneda, se separa por moneda para no sumar peras con manzanas.
  var usaDinero = metricas.some(function (m) { return (METRICAS_BASE_[m] || METRICAS_CALC_[m]).tipo === 'd'; });
  var monedas = {};
  actual.forEach(function (r) { if (r.moneda && num_(r.inversion)) monedas[r.moneda] = true; });
  if (usaDinero && Object.keys(monedas).length > 1 && dims.indexOf('moneda') === -1) {
    dims.push('moneda');
    avisos.push('Hay inversión en varias monedas (' + Object.keys(monedas).join(', ') + '): se agregó la dimensión Moneda.');
  }

  // Conversiones: cada plataforma usa su propia atribución, así que no se suman entre plataformas.
  var METRICAS_CONV = ['conversiones', 'valor_conversiones', 'cpa', 'tasa_conversion', 'roas'];
  var usaConv = metricas.some(function (m) { return METRICAS_CONV.indexOf(m) !== -1; });
  var platConv = {};
  actual.forEach(function (r) { if (num_(r.conversiones)) platConv[r.plataforma] = true; });
  var variasPlatConv = usaConv && Object.keys(platConv).length > 1;
  if (variasPlatConv && dims.indexOf('plataforma') === -1) {
    dims.push('plataforma');
    avisos.push('Las conversiones vienen de varias plataformas (' + Object.keys(platConv).join(', ') + '), cada una con su propia atribución: se separó por Plataforma.');
  }
  if (variasPlatConv) avisos.push('El total de conversiones no suma plataformas distintas; compáralas fila por fila.');

  if (plataformas.indexOf('Google Analytics') !== -1 && plataformas.indexOf(PLATAFORMA_PAGINAS_) !== -1 &&
      metricas.some(function (m) { return ['vistas', 'usuarios_activos', 'tiempo_interaccion_seg'].indexOf(m) !== -1; })) {
    avisos.push('Elegiste Google Analytics y Google Analytics · Páginas juntas: las vistas y el tiempo se cuentan en las dos. Usa una sola.');
  }

  var aggA = agregar_(actual, dims);
  var aggP = comp ? agregar_(previo, dims) : null;

  // Usuarios: el total del periodo se pide exacto a GA4 (no se puede sumar día a día).
  var METRICAS_USUARIOS = ['usuarios', 'usuarios_activos', 'tiempo_prom_usuario'];
  var exA = null, exP = null;
  var incluyeGA4 = !plataformas.length || plataformas.indexOf('Google Analytics') !== -1 || plataformas.indexOf(PLATAFORMA_PAGINAS_) !== -1;
  if (incluyeGA4 && !filtro && typeof usuariosExactosGA4_ === 'function' &&
      metricas.some(function (m) { return METRICAS_USUARIOS.indexOf(m) !== -1; })) {
    exA = usuariosExactosGA4_(clientes, periodo.inicio, periodo.fin);
    if (comp) exP = usuariosExactosGA4_(clientes, comp.inicio, comp.fin);
  }
  function aplicarExactos(g, ex) { if (g && ex) { g.s.usuarios = ex.usuarios; g.s.usuarios_activos = ex.usuarios_activos; } }
  if (!dims.length) { aplicarExactos(aggA.grupos[''], exA); if (aggP) aplicarExactos(aggP.grupos[''], exP); }

  var filas = aggA.orden.map(function (k) {
    var g = aggA.grupos[k];
    var fila = g.claves.slice();
    metricas.forEach(function (m) {
      var v = valorMetrica_(m, g.s);
      fila.push(v);
      if (comp) {
        var gp = aggP.grupos[k];
        var vp = gp ? valorMetrica_(m, gp.s) : '';
        fila.push(vp);
        fila.push(vp === '' || vp === 0 || v === '' ? '' : (v - vp) / Math.abs(vp));
      }
    });
    return fila;
  });

  var esTiempo = dims.length && DIMS_TIEMPO_.indexOf(dims[0]) !== -1;
  var nd = dims.length;
  filas.sort(function (a, b) {
    if (esTiempo) return String(a[0]).localeCompare(String(b[0]));
    return num_(b[nd]) - num_(a[nd]);
  });

  // Fila de totales (las razones se recalculan sobre las sumas, no se promedian)
  var totA = agregar_(actual, []).grupos[''];
  var totP = comp ? agregar_(previo, []).grupos[''] : null;
  aplicarExactos(totA, exA); aplicarExactos(totP, exP);
  if (exA && dims.length) avisos.push('Usuarios: el total es el valor exacto de GA4 para el periodo. Las filas suman días o canales, así que pueden dar más que el total.');
  var total = ['Total'].concat(dims.slice(1).map(function () { return ''; }));
  // Sin dimensiones, la única fila ya es el total.
  var variasMonedas = Object.keys(monedas).length > 1;
  if (nd) metricas.forEach(function (m) {
    var v = totA ? valorMetrica_(m, totA.s) : 0;
    var esConv = variasPlatConv && METRICAS_CONV.indexOf(m) !== -1;
    if (esConv || (variasMonedas && (METRICAS_BASE_[m] || METRICAS_CALC_[m]).tipo === 'd')) {
      total.push(''); if (comp) { total.push(''); total.push(''); }
      return; // no se suman monedas distintas
    }
    total.push(v);
    if (comp) {
      var vp = totP ? valorMetrica_(m, totP.s) : '';
      total.push(vp);
      total.push(vp === '' || vp === 0 || v === '' ? '' : (v - vp) / Math.abs(vp));
    }
  });
  if (!nd) total = [];

  var platsEnDatos = {};
  actual.forEach(function (r) { platsEnDatos[r.plataforma] = true; });
  platsEnDatos = Object.keys(platsEnDatos);
  var encabezado = dims.map(function (d) { return DIMENSIONES_[d].nombre; });
  var tipos = dims.map(function () { return 't'; });
  metricas.forEach(function (m) {
    var def = METRICAS_BASE_[m] || METRICAS_CALC_[m];
    var nombre = nombreMetrica_(m, platsEnDatos);
    encabezado.push(nombre); tipos.push(def.tipo);
    if (comp) { encabezado.push(nombre + ' (anterior)'); tipos.push(def.tipo); encabezado.push('Δ ' + nombre); tipos.push('p'); }
  });

  if (!actual.length) avisos.push('No hay datos para esos filtros en el periodo ' + periodo.inicio + ' a ' + periodo.fin + '.');
  return { encabezado: encabezado, tipos: tipos, filas: filas, total: total, periodo: periodo, comp: comp, avisos: avisos };
}

/* ---------- Escritura ---------- */

function escribirConsulta_(cfg, res) {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(cfg.nombre) || ss.insertSheet(cfg.nombre);
  sh.clear();
  var n = res.encabezado.length;
  var datos = [res.encabezado].concat(res.filas.map(function (f) {
    return f.map(function (v) { return (typeof v === 'string' && /^[=+\-@]/.test(v)) ? "'" + v : v; });
  }));
  if (res.total.length) datos.push(res.total.slice());

  sh.getRange(1, 1, 1, n).setFontWeight('bold').setBackground('#3E128C').setFontColor('#FFFFFF');
  sh.setFrozenRows(1);
  if (res.total.length) sh.getRange(datos.length, 1, 1, n).setFontWeight('bold').setBackground('#F4F0FC');
  var formatos = { n: '#,##0', d: '#,##0.00', p: '0.0%', r: '#,##0.00', s: '[m]"m "ss"s"', t: '@' };
  // Duraciones: Sheets las entiende como fracción de día; se convierten los segundos para mostrar 1m 45s.
  res.tipos.forEach(function (t, i) {
    if (t !== 's') return;
    for (var f = 1; f < datos.length; f++) if (typeof datos[f][i] === 'number') datos[f][i] = datos[f][i] / 86400;
  });
  sh.getRange(1, 1, datos.length, n).setValues(datos);
  res.tipos.forEach(function (t, i) {
    if (datos.length > 1 && t !== 't') sh.getRange(2, i + 1, datos.length - 1, 1).setNumberFormat(formatos[t]);
  });
  sh.autoResizeColumns(1, n);

  var nota = 'Consulta: ' + cfg.nombre +
    '\nPeriodo: ' + (PERIODOS_[cfg.periodo] || cfg.periodo) + ' (' + res.periodo.inicio + ' a ' + res.periodo.fin + ')' +
    (res.comp ? '\nComparado con: ' + res.comp.inicio + ' a ' + res.comp.fin : '') +
    '\nClientes: ' + ((cfg.clientes || []).join(', ') || 'todos') +
    '\nPlataformas: ' + ((cfg.plataformas || []).join(', ') || 'todas') +
    (cfg.filtroCampana ? '\nCampaña contiene: ' + cfg.filtroCampana : '') +
    '\nActualizada: ' + Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd HH:mm') +
    (cfg.autoActualizar ? ' · se actualiza sola cada día' : '') +
    (res.avisos.length ? '\n\n' + res.avisos.join('\n') : '');
  sh.getRange(1, 1).setNote(nota);
  return cfg.nombre;
}

/* ---------- Consultas guardadas ---------- */

function hojaConsultas_() {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(HOJA_CONSULTAS_);
  if (!sh) {
    sh = ss.insertSheet(HOJA_CONSULTAS_);
    sh.getRange(1, 1, 1, 3).setValues([['nombre', 'configuracion', 'actualizada']]).setFontWeight('bold');
    sh.hideSheet();
  }
  return sh;
}

function leerConsultas_() {
  var sh = hojaConsultas_();
  var o = {};
  if (sh.getLastRow() > 1) {
    sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().forEach(function (r) {
      if (r[0]) { try { o[r[0]] = JSON.parse(r[1]); } catch (e) { /* fila dañada: se ignora */ } }
    });
  }
  return o;
}

function escribirConsultas_(todas) {
  var sh = hojaConsultas_();
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 3).clearContent();
  var filas = Object.keys(todas).map(function (k) { return [k, JSON.stringify(todas[k]), todas[k]._actualizada || '']; });
  if (filas.length) sh.getRange(2, 1, filas.length, 3).setValues(filas);
}

function guardarConsulta_(cfg) {
  var todas = leerConsultas_();
  cfg._actualizada = Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd HH:mm');
  todas[cfg.nombre] = cfg;
  escribirConsultas_(todas);
}

function listarConsultas_() {
  var todas = leerConsultas_();
  return Object.keys(todas).map(function (k) {
    var c = todas[k];
    return { nombre: k, periodo: PERIODOS_[c.periodo] || c.periodo, auto: !!c.autoActualizar, actualizada: c._actualizada || '', cfg: c };
  });
}

  /* ===== 08_API.gs ===== */
/**
 * 08_API.gs — API para el portal web estático (27zero Reportes)
 *
 * Se publica como "Aplicación web": Implementar › Nueva implementación › Aplicación web
 *   - Ejecutar como: Yo (dueño de la hoja)
 *   - Quién tiene acceso: Cualquier usuario
 * La seguridad NO depende de la URL: cada petición trae un token de Google (login)
 * que se verifica aquí, y el email debe estar en la pestaña "usuarios".
 *
 * Roles (pestaña usuarios):
 *   admin   → ve todos los clientes y administra usuarios
 *   cliente → ve solo los cliente_id de su columna "clientes" (separados por coma)
 * Acceso (columna "acceso", solo para rol cliente):
 *   completo  → resumen mensual, plantillas e informe personalizado
 *   scorecard → solo el resumen mensual
 * El filtro por cliente y el acceso se aplican SIEMPRE en el servidor.
 */

var HOJA_USUARIOS_ = 'usuarios';
var ENC_USUARIOS_ = ['email', 'nombre', 'rol', 'clientes', 'activo', 'acceso'];

function doGet() {
  return json_({ ok: true, servicio: '27zero Reportes API', hora: new Date().toISOString() });
}

function doPost(e) {
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var usuario = autenticar_(body.token);
    switch (body.accion) {
      case 'opciones':  return json_({ ok: true, datos: opcionesWeb_(usuario) });
      case 'consultar': return json_({ ok: true, datos: consultarWeb_(usuario, body.cfg || {}) });
      case 'scorecard': return json_({ ok: true, datos: scorecardWeb_(usuario, body.general || {}, body.secciones || []) });
      case 'narrativa_guardar':
        return json_({ ok: true, datos: guardarNarrativaWeb_(usuario, body.cfg || {}, body.seccion, body.texto) });
      case 'usuarios_listar':  return json_({ ok: true, datos: listarUsuariosWeb_(usuario) });
      case 'usuario_guardar':  return json_({ ok: true, datos: guardarUsuarioWeb_(usuario, body.usuario || {}) });
      default:          return json_({ ok: false, error: 'Acción no válida.' });
    }
  } catch (err) {
    var codigo = err.codigo || 'error';
    if (codigo === 'error') console.error(err.stack || err);
    return json_({ ok: false, codigo: codigo, error: err.message });
  }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function errorAuth_(msg) { var e = new Error(msg); e.codigo = 'auth'; return e; }

/* ---------- Autenticación ---------- */

function autenticar_(token) {
  if (!token) throw errorAuth_('Inicia sesión con Google.');
  var clientId = String(getParam_('web_client_id') || '').trim();
  if (!clientId) throw new Error('Falta web_client_id en config_general.');

  var cache = CacheService.getScriptCache();
  var claveCache = 'tok_' + Utilities.base64EncodeWebSafe(
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token)).slice(0, 40);
  var email = cache.get(claveCache);

  if (!email) {
    var resp = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(token), { muteHttpExceptions: true });
    if (resp.getResponseCode() !== 200) throw errorAuth_('La sesión no es válida o venció. Vuelve a iniciar sesión.');
    var info = JSON.parse(resp.getContentText());
    var emisorOk = info.iss === 'accounts.google.com' || info.iss === 'https://accounts.google.com';
    if (info.aud !== clientId || !emisorOk) throw errorAuth_('El token no corresponde a esta aplicación.');
    if (String(info.email_verified) !== 'true') throw errorAuth_('El correo de Google no está verificado.');
    if (Number(info.exp) * 1000 < Date.now()) throw errorAuth_('La sesión venció. Vuelve a iniciar sesión.');
    email = String(info.email).toLowerCase();
    var restante = Math.max(60, Math.min(600, Math.floor(Number(info.exp) - Date.now() / 1000)));
    cache.put(claveCache, email, restante);
  }

  var u = leerUsuarios_()[email];
  if (!u || !esSi_(u.activo)) throw errorAuth_('Tu cuenta (' + email + ') no tiene acceso. Pide acceso a 27zero.');
  var rol = String(u.rol).trim().toLowerCase() === 'admin' ? 'admin' : 'cliente';
  var clientes = String(u.clientes || '').split(',').map(function (s) { return s.trim(); }).filter(String);
  if (rol === 'cliente' && !clientes.length) throw errorAuth_('Tu cuenta no tiene clientes asignados.');
  var acceso = rol === 'admin' ? 'completo' : normalizarAcceso_(u.acceso);
  return { email: email, nombre: u.nombre || email, rol: rol, clientes: clientes, acceso: acceso };
}

function normalizarAcceso_(v) { return String(v || '').trim().toLowerCase() === 'scorecard' ? 'scorecard' : 'completo'; }

/** Con acceso "solo scorecard", el servidor rechaza cualquier consulta que no venga del resumen mensual. */
function exigirAcceso_(usuario, cfg) {
  if (usuario.acceso === 'scorecard' && cfg.vista !== 'scorecard') {
    throw new Error('Tu usuario solo tiene acceso al resumen mensual.');
  }
}

function leerUsuarios_() {
  var sh = SpreadsheetApp.getActive().getSheetByName(HOJA_USUARIOS_);
  var o = {};
  if (!sh || sh.getLastRow() < 2) return o;
  var datos = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues();
  var enc = datos.shift().map(function (h) { return String(h).trim().toLowerCase(); });
  datos.forEach(function (r) {
    var u = {};
    enc.forEach(function (h, i) { u[h] = r[i]; });
    if (u.email) o[String(u.email).trim().toLowerCase()] = u;
  });
  return o;
}

/** Todos los clientes con su marca: [{id, nombre, marca}] */
function todosLosClientes_() {
  var sh = SpreadsheetApp.getActive().getSheetByName(HOJAS.CLIENTES);
  var todos = [];
  if (!sh || sh.getLastRow() < 2) return todos;
  var datos = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues();
  var enc = datos.shift().map(function (h) { return String(h).trim().toLowerCase(); });
  var col = function (r, h) { var i = enc.indexOf(h); return i === -1 ? '' : String(r[i] === null ? '' : r[i]).trim(); };
  var hex = function (v) { return /^#[0-9a-f]{6}$/i.test(v) ? v : ''; };
  datos.forEach(function (r) {
    var id = col(r, 'cliente_id');
    if (!id) return;
    var logo = col(r, 'marca_logo_url');
    todos.push({
      id: id, nombre: col(r, 'cliente_nombre') || id,
      marca: {
        principal: hex(col(r, 'marca_color_principal')), acento: hex(col(r, 'marca_color_acento')),
        secundario: hex(col(r, 'marca_color_secundario')),
        fuente: col(r, 'marca_fuente_titulos').replace(/[^A-Za-z0-9 \-]/g, '').slice(0, 40),
        logo: /^https:\/\//.test(logo) ? logo : ''
      }
    });
  });
  return todos;
}

/** Clientes que el usuario puede ver: [{id, nombre, marca}] */
function clientesPermitidos_(usuario) {
  var todos = todosLosClientes_();
  if (usuario.rol === 'admin') return todos;
  return todos.filter(function (c) { return usuario.clientes.indexOf(c.id) !== -1; });
}

/* ---------- Acciones ---------- */

function opcionesWeb_(usuario) {
  var op = getOpcionesConsulta();
  var permitidos = clientesPermitidos_(usuario);
  return {
    usuario: { email: usuario.email, nombre: usuario.nombre, rol: usuario.rol, acceso: usuario.acceso },
    clientes: permitidos,
    plataformas: op.plataformas,
    dimensiones: op.dimensiones,
    metricasBase: op.metricasBase,
    metricasCalc: op.metricasCalc,
    periodos: op.periodos,
    rangoDatos: op.rangoDatos,
    tipos: tiposMetricas_(),
    puedeEditarNarrativa: puedeEditarNarrativa_(usuario)
  };
}

function tiposMetricas_() {
  var t = {};
  Object.keys(METRICAS_BASE_).forEach(function (k) { t[k] = METRICAS_BASE_[k].tipo; });
  Object.keys(METRICAS_CALC_).forEach(function (k) { t[k] = METRICAS_CALC_[k].tipo; });
  return t;
}

/** Normaliza y recorta la configuración que llega del navegador a lo que el usuario puede ver. */
function limpiarCfgWeb_(usuario, cfg) {
  var permitidos = clientesPermitidos_(usuario).map(function (c) { return c.id; });
  var pedidos = (cfg.clientes || []).map(String);
  // Nunca se confía en el navegador: se recorta a lo permitido.
  var clientes = pedidos.length ? pedidos.filter(function (id) { return permitidos.indexOf(id) !== -1; }) : permitidos;
  if (!clientes.length) throw new Error('No tienes acceso a esos clientes.');

  var limpio = {
    nombre: 'web',
    clientes: clientes,
    plataformas: (cfg.plataformas || []).map(String),
    periodo: PERIODOS_[cfg.periodo] ? cfg.periodo : 'ultimos_30',
    desde: String(cfg.desde || ''), hasta: String(cfg.hasta || ''),
    comparar: ['anterior', 'anio', 'anio2'].indexOf(cfg.comparar) !== -1 ? cfg.comparar : 'ninguno',
    dimensiones: (cfg.dimensiones || []).filter(function (d) { return DIMENSIONES_[d]; }).slice(0, 4),
    metricas: (cfg.metricas || []).filter(function (m) { return METRICAS_BASE_[m] || METRICAS_CALC_[m]; }).slice(0, 15),
    filtroCampana: String(cfg.filtroCampana || '').slice(0, 100)
  };
  if (limpio.periodo === 'personalizado' && (!/^\d{4}-\d{2}-\d{2}$/.test(limpio.desde) || !/^\d{4}-\d{2}-\d{2}$/.test(limpio.hasta) || limpio.desde > limpio.hasta)) {
    throw new Error('Revisa las fechas personalizadas.');
  }
  return limpio;
}

function consultarWeb_(usuario, cfg, sinNarrativas) {
  exigirAcceso_(usuario, cfg);
  var limpio = limpiarCfgWeb_(usuario, cfg);
  if (!limpio.metricas.length) throw new Error('Elige al menos una métrica.');

  var res = calcularConsulta_(limpio);
  var clave = claveNarrativa_(limpio, res.periodo);
  if (sinNarrativas) clave = null;
  return {
    encabezado: res.encabezado,
    tipos: res.tipos,
    filas: res.filas,
    total: res.total,
    periodo: { inicio: res.periodo.inicio, fin: res.periodo.fin },
    comparacion: res.comp,
    avisos: res.avisos,
    nDimensiones: res.encabezado.length - res.tipos.filter(function (t) { return t !== 't'; }).length,
    narrativas: clave ? leerNarrativas_(clave) : {},
    puedeEditarNarrativa: puedeEditarNarrativa_(usuario)
  };
}

/* ---------- Narrativas (análisis escrito por el equipo) ---------- */

var HOJA_NARRATIVAS_ = 'narrativas';
var SECCIONES_NARRATIVA_ = ['resumen', 'grafico', 'tabla'];

/**
 * Una narrativa pertenece a: clientes + fuentes + fechas exactas.
 * Así, "Doctums, Google Ads, octubre" tiene su propio análisis, que se ve
 * sin importar qué métricas o dimensiones se elijan.
 */
function claveNarrativa_(limpio, periodo) {
  return [
    limpio.clientes.slice().sort().join(','),
    limpio.plataformas.length ? limpio.plataformas.slice().sort().join(',') : '*',
    periodo.inicio, periodo.fin
  ].join('|');
}

function puedeEditarNarrativa_(usuario) {
  if (usuario.rol === 'admin') return true;
  return esSi_(getParam_('narrativa_clientes_editan'));
}

function hojaNarrativas_() {
  return hoja_(HOJA_NARRATIVAS_); // la crea con encabezados si no existe
}

function leerNarrativas_(clave) {
  var sh = SpreadsheetApp.getActive().getSheetByName(HOJA_NARRATIVAS_);
  var o = {};
  if (!sh || sh.getLastRow() < 2) return o;
  sh.getRange(2, 1, sh.getLastRow() - 1, 8).getValues().forEach(function (r) {
    if (String(r[0]) === clave && r[5] !== '') {
      o[String(r[1])] = { texto: String(r[5]), autor: String(r[6]), actualizado: r[7] instanceof Date ? Utilities.formatDate(r[7], tz_(), 'yyyy-MM-dd HH:mm') : String(r[7]) };
    }
  });
  return o;
}

/** Inserta, actualiza o (con texto vacío) borra la narrativa de una sección. */
function upsertNarrativa_(clave, seccion, clientes, desde, hasta, texto, autor) {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var sh = hojaNarrativas_();
    var n = sh.getLastRow();
    var filas = n > 1 ? sh.getRange(2, 1, n - 1, 2).getValues() : [];
    var idx = -1;
    for (var i = 0; i < filas.length; i++) {
      if (String(filas[i][0]) === clave && String(filas[i][1]) === seccion) { idx = i + 2; break; }
    }
    var ahora = Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd HH:mm');
    if (!texto) {
      if (idx > 0) sh.deleteRow(idx);
      return null;
    }
    // El apóstrofo inicial obliga a Sheets a guardarlo como texto (nunca como fórmula).
    var fila = [clave, seccion, clientes, desde, hasta, "'" + texto, autor, "'" + ahora];
    if (idx > 0) sh.getRange(idx, 1, 1, 8).setValues([fila]);
    else sh.appendRow(fila);
    return { texto: texto, autor: autor, actualizado: ahora };
  } finally {
    lock.releaseLock();
  }
}

function guardarNarrativaWeb_(usuario, cfg, seccion, texto) {
  if (!puedeEditarNarrativa_(usuario)) throw new Error('Tu usuario puede leer el análisis, pero no editarlo.');
  if (SECCIONES_NARRATIVA_.indexOf(seccion) === -1) throw new Error('Sección no válida.');
  exigirAcceso_(usuario, cfg);
  texto = String(texto || '').replace(/\r\n/g, '\n').trim().slice(0, 5000);
  var limpio = limpiarCfgWeb_(usuario, cfg);
  var periodo = resolverPeriodo_(limpio);
  var clave = claveNarrativa_(limpio, periodo);
  var guardada = upsertNarrativa_(clave, seccion, limpio.clientes.join(','), periodo.inicio, periodo.fin, texto, usuario.nombre || usuario.email);
  return { seccion: seccion, narrativa: guardada };
}

/* ---------- Usuarios (panel de administración del portal) ---------- */

function exigirAdmin_(usuario) {
  if (usuario.rol !== 'admin') throw new Error('Solo el equipo de 27zero puede administrar usuarios.');
}

function listarUsuariosWeb_(usuario) {
  exigirAdmin_(usuario);
  var us = leerUsuarios_();
  var lista = Object.keys(us).sort().map(function (email) {
    var u = us[email];
    var rol = String(u.rol).trim().toLowerCase() === 'admin' ? 'admin' : 'cliente';
    return {
      email: email, nombre: String(u.nombre || ''), rol: rol,
      clientes: String(u.clientes || '').split(',').map(function (x) { return x.trim(); }).filter(String),
      acceso: rol === 'admin' ? 'completo' : normalizarAcceso_(u.acceso),
      activo: esSi_(u.activo)
    };
  });
  return { usuarios: lista, clientes: todosLosClientes_().map(function (c) { return { id: c.id, nombre: c.nombre }; }) };
}

/** Crea o actualiza un usuario (por email). Valida todo en el servidor. */
function guardarUsuarioWeb_(usuario, datos) {
  exigirAdmin_(usuario);
  var email = String(datos.email || '').trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('Escribe un correo válido.');
  var rol = datos.rol === 'admin' ? 'admin' : 'cliente';
  var ids = todosLosClientes_().map(function (c) { return c.id; });
  var clientes = (datos.clientes || []).map(String).filter(function (id) { return ids.indexOf(id) !== -1; });
  if (rol === 'cliente' && !clientes.length) throw new Error('Elige al menos un cliente para este usuario.');
  var activo = datos.activo !== false;
  if (email === usuario.email && (rol !== 'admin' || !activo)) throw new Error('No puedes quitarte a ti mismo el rol de admin ni desactivarte.');
  var fila = [email, String(datos.nombre || '').trim().slice(0, 80), rol, rol === 'admin' ? '' : clientes.join(','),
    activo ? 'SI' : 'NO', rol === 'admin' ? 'completo' : normalizarAcceso_(datos.acceso)];

  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var sh = hoja_(HOJA_USUARIOS_);
    var n = sh.getLastRow();
    var emails = n > 1 ? sh.getRange(2, 1, n - 1, 1).getValues().map(function (r) { return String(r[0]).trim().toLowerCase(); }) : [];
    var idx = emails.indexOf(email);
    if (idx !== -1) sh.getRange(idx + 2, 1, 1, fila.length).setValues([fila]);
    else sh.appendRow(fila);
  } finally {
    lock.releaseLock();
  }
  return listarUsuariosWeb_(usuario);
}

/* ---------- Resumen mensual en una sola llamada ---------- */

/**
 * Calcula todas las secciones del resumen mensual en una sola ejecución (los datos se leen una vez)
 * y guarda el resultado en caché hasta que cambian los datos o el día. Las narrativas nunca se guardan
 * en caché: siempre se leen al momento.
 */
function scorecardWeb_(usuario, general, secciones) {
  general.vista = 'scorecard';
  var resGeneral = consultarWeb_(usuario, general);
  var clientes = limpiarCfgWeb_(usuario, general).clientes; // ya recortado a lo que el usuario puede ver
  var hoy = Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd');
  var lista = (secciones || []).slice(0, 25).map(function (s) {
    var cfg = s.cfg || {};
    cfg.vista = 'scorecard';
    cfg.clientes = clientes; // cada sección usa exactamente los clientes del resumen
    return { id: String(s.id), cfg: cfg };
  });
  var huella = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,
    JSON.stringify([clientes, hoy, lista, general.periodo, general.desde, general.hasta, general.comparar]))).slice(0, 32);
  var clave = 'sc_' + versionDatos_() + '_' + huella;

  var guardado = leerCacheGrande_(clave);
  if (guardado) return { general: resGeneral, secciones: guardado, competidores: leerCompetidores_(clientes, resGeneral.periodo, resGeneral.comparacion), cache: true };

  var out = {};
  lista.forEach(function (s) {
    try { out[s.id] = { datos: consultarWeb_(usuario, s.cfg, true) }; }
    catch (e) { out[s.id] = { error: e.message }; }
  });
  guardarCacheGrande_(clave, out, 21600);
  return { general: resGeneral, secciones: out, competidores: leerCompetidores_(clientes, resGeneral.periodo, resGeneral.comparacion), cache: false };
}

/**
 * Competencia de LinkedIn: LinkedIn no la entrega por API. Una tarea programada lee cada mes
 * (día 1) la pantalla LinkedIn › Análisis › Competencia de cada cliente y escribe una fila por
 * página en linkedin_competidores (mes = mes que cierra). Por competidor: seguidores al último mes
 * del periodo; nuevos seguidores, publicaciones, comentarios y reacciones sumados en el periodo.
 * Δ%: se calcula contra el periodo de comparación si está en la hoja; si no, y el periodo es un
 * solo mes comparado con el mes anterior, se usa el Δ% que muestra LinkedIn (vs. 30 días previos).
 */
function leerCompetidores_(clientes, periodo, comparacion) {
  var sh = hoja_('linkedin_competidores');
  if (sh.getLastRow() < 2) return { filas: [], meses: [] };
  var enc = ENCABEZADOS.linkedin_competidores;
  var datos = sh.getRange(2, 1, sh.getLastRow() - 1, enc.length).getValues();
  var col = {}; enc.forEach(function (h, i) { col[h] = i; });
  var METR = ['nuevos', 'publicaciones', 'comentarios', 'reacciones'];
  var COLS = { nuevos: 'nuevos_seguidores', publicaciones: 'publicaciones', comentarios: 'comentarios', reacciones: 'reacciones' };
  var COLP = { nuevos: 'nuevos_var_pct', publicaciones: 'publicaciones_var_pct', comentarios: 'comentarios_var_pct', reacciones: 'reacciones_var_pct' };
  var mesDe = function (v) { return v instanceof Date ? Utilities.formatDate(v, tz_(), 'yyyy-MM') : String(v).trim().slice(0, 7); };
  function resumir(ini, fin) {
    var m0 = ini.slice(0, 7), m1 = fin.slice(0, 7), porComp = {}, meses = {}, periodos = {};
    datos.forEach(function (r) {
      var mes = mesDe(r[col.mes]), cli = String(r[col.cliente_id]).trim(), comp = String(r[col.competidor]).trim();
      if (!comp || mes < m0 || mes > m1 || clientes.indexOf(cli) === -1) return;
      meses[mes] = true;
      if (r[col.periodo_linkedin]) periodos[String(r[col.periodo_linkedin]).trim()] = true;
      var clave = cli + '|' + comp;
      var c = porComp[clave] || (porComp[clave] = { competidor: comp, cliente: cli, propio: false, seguidores: '', mesSeg: '',
        nuevos: 0, publicaciones: 0, comentarios: 0, reacciones: 0, pctLinkedIn: {}, nMeses: 0 });
      var esCli = r[col.es_cliente];
      if (esCli === true || /^(true|si|sí|1|x)$/i.test(String(esCli).trim())) c.propio = true;
      if (r[col.seguidores_totales] !== '' && mes >= c.mesSeg) { c.seguidores = num_(r[col.seguidores_totales]); c.mesSeg = mes; }
      METR.forEach(function (m) {
        c[m] += num_(r[col[COLS[m]]]);
        var p = r[col[COLP[m]]];
        c.pctLinkedIn[m] = (p === '' || p === null) ? null : num_(p);
      });
      c.nMeses++;
    });
    return { porComp: porComp, meses: Object.keys(meses).sort(), periodos: Object.keys(periodos) };
  }
  var act = resumir(periodo.inicio, periodo.fin);
  var prev = comparacion ? resumir(comparacion.inicio, comparacion.fin) : { porComp: {} };
  // ¿El Δ% de LinkedIn sirve? Solo si el periodo es un mes y se compara con el mes inmediatamente anterior.
  var mesAnt = function (m) { var y = +m.slice(0, 4), mm = +m.slice(5, 7) - 1; if (mm === 0) { y--; mm = 12; } return y + '-' + ('0' + mm).slice(-2); };
  var usarLinkedIn = !!comparacion && periodo.inicio.slice(0, 7) === periodo.fin.slice(0, 7) &&
    comparacion.inicio.slice(0, 7) === comparacion.fin.slice(0, 7) && comparacion.inicio.slice(0, 7) === mesAnt(periodo.inicio.slice(0, 7));
  var filas = Object.keys(act.porComp).map(function (k) {
    var a = act.porComp[k], p = prev.porComp[k], f = { competidor: a.competidor, cliente: a.cliente, propio: a.propio, seguidores: a.seguidores,
      seguidoresPrev: p ? p.seguidores : '' };
    METR.forEach(function (m) {
      f[m] = a[m];
      var d = null;
      if (p) d = p[m] ? Math.round((a[m] - p[m]) / p[m] * 1000) / 10 : (a[m] ? null : 0);
      else if (usarLinkedIn && a.nMeses === 1) d = a.pctLinkedIn[m];
      f[m + 'Pct'] = d;
    });
    return f;
  }).sort(function (x, y) { return (y.seguidores || 0) - (x.seguidores || 0); });
  return { filas: filas, meses: act.meses, periodos: act.periodos };
}

/** CacheService guarda hasta 100 KB por clave: los resultados grandes se parten en trozos. */
function guardarCacheGrande_(clave, valor, segundos) {
  try {
    var txt = JSON.stringify(valor), tam = 90000, partes = {};
    var n = Math.ceil(txt.length / tam);
    if (n > 20) return; // demasiado grande: no se guarda
    for (var i = 0; i < n; i++) partes[clave + '_' + i] = txt.slice(i * tam, (i + 1) * tam);
    partes[clave] = String(n);
    CacheService.getScriptCache().putAll(partes, segundos);
  } catch (e) { /* sin caché: no pasa nada */ }
}
function leerCacheGrande_(clave) {
  try {
    var cache = CacheService.getScriptCache(), n = Number(cache.get(clave));
    if (!n) return null;
    var claves = [];
    for (var i = 0; i < n; i++) claves.push(clave + '_' + i);
    var partes = cache.getAll(claves), txt = '';
    for (var j = 0; j < n; j++) { if (!partes[claves[j]]) return null; txt += partes[claves[j]]; }
    return JSON.parse(txt);
  } catch (e) { return null; }
}

  /* ---------- Datos de ejemplo (inventados) ---------- */
  var semilla = 27;
  function azar() { semilla = (semilla * 16807) % 2147483647; return (semilla - 1) / 2147483646; }
  function ruido(base, var_) { return Math.max(0, base * (1 + (azar() - 0.5) * var_)); }

  var CLIENTES_DEMO = [
    { id: '27zero', nombre: '27zero', escala: 1,
      marca: { principal: '#3E128C', acento: '#E8772A', secundario: '#6A2BD9', fuente: 'Lora', logo: '' } },
    { id: 'doctums_demo', nombre: 'Doctums (demo)', escala: 2.4,
      marca: { principal: '#1E1E1E', acento: '#F5C33F', secundario: '#05B6CB', fuente: 'Georgia', logo: 'marcas/doctums.png' } }
  ];

  function generarFilas() {
    var filas = [];
    var hoy = Utilities.formatDate(new Date(), 'America/Bogota', 'yyyy-MM-dd').split('-').map(Number);
    var hoyMs = Date.UTC(hoy[0], hoy[1] - 1, hoy[2]);
    for (var i = 1; i <= 430; i++) {
      var ms = hoyMs - i * DIA_MS_;
      var fecha = isoUTC_(ms);
      var dow = new Date(ms).getUTCDay();
      var finde = (dow === 0 || dow === 6) ? 0.55 : 1;
      var tendencia = 1 + (430 - i) / 430 * 0.35;
      CLIENTES_DEMO.forEach(function (c) {
        var k = c.escala * finde * tendencia;
        var base = { fecha: fecha, cliente_id: c.id, cliente: c.nombre };
        function fila(extra) { var o = {}; Object.keys(base).forEach(function (x) { o[x] = base[x]; }); Object.keys(extra).forEach(function (x) { o[x] = extra[x]; }); filas.push(o); }

        [['Search · Marca', 'SEARCH', 900, 0.11, 0.55, 0.09], ['Search · Genérica', 'SEARCH', 2600, 0.045, 1.9, 0.04], ['Performance Max', 'PERFORMANCE_MAX', 7000, 0.012, 0.6, 0.03]]
          .forEach(function (g) {
            var imp = Math.round(ruido(g[2] * k, 0.4)), cl = Math.round(imp * ruido(g[3], 0.3)), conv = Math.round(cl * ruido(g[5], 0.8) * 10) / 10;
            fila({ plataforma: 'Google Ads', categoria: 'pago', canal: g[1], campana: g[0], moneda: 'USD', impresiones: imp, clics: cl,
              inversion: Math.round(cl * ruido(g[4], 0.3) * 100) / 100, conversiones: conv, valor_conversiones: Math.round(conv * 120) });
          });

        [['ABM · Decisores', 3200, 0.006, 9.5, 0.004], ['Lead Gen · Webinar', 4200, 0.008, 6.2, 0.012]].forEach(function (g) {
          var imp = Math.round(ruido(g[1] * k, 0.4)), cl = Math.round(imp * ruido(g[2], 0.4));
          fila({ plataforma: 'LinkedIn Ads', categoria: 'pago', canal: 'Paid Social', campana: g[0], moneda: 'USD', impresiones: imp, clics: cl,
            inversion: Math.round(cl * ruido(g[3], 0.3) * 100) / 100, conversiones: Math.round(cl * ruido(0.03, 1)), leads: Math.round(imp * ruido(g[4], 1) / 10),
            interacciones: Math.round(cl * ruido(1.6, 0.4)) });
        });

        [['Organic Search', '(organic)', 520], ['Paid Search', 'Search · Genérica', 210], ['Direct', '(direct)', 260], ['Paid Social', 'Lead Gen · Webinar', 90], ['Referral', '(referral)', 70], ['Email', 'Newsletter EdTech Mentor', 60]]
          .forEach(function (g) {
            var ses = Math.round(ruido(g[2] * k, 0.35));
            var fm = { 'Organic Search': 'google / organic', 'Paid Search': 'google / cpc', 'Direct': '(direct) / (none)', 'Paid Social': 'linkedin / paid', 'Referral': 'educause.edu / referral', 'Email': 'hs_email / email' }[g[0]];
            var comp = Math.round(ses * ruido(0.55, 0.2));
            fila({ plataforma: 'Google Analytics', categoria: 'web', canal: g[0], campana: g[1], fuente_medio: fm, sesiones: ses, usuarios: Math.round(ses * 0.82),
              usuarios_activos: Math.round(ses * 0.8), vistas: Math.round(ses * ruido(2.3, 0.3)), sesiones_comprometidas: comp,
              tiempo_interaccion_seg: Math.round(comp * ruido(95, 0.4)),
              conversiones: Math.round(ses * ruido(0.018, 0.9)), valor_conversiones: 0 });
          });
        [['/', 900], ['/servicios/', 260], ['/blog/ia-en-educacion/', 180], ['/blog/estrategia-edtech-2026/', 140], ['/casos-de-exito/', 120], ['/contacto/', 80], ['/blog/guia-de-marca/', 60]]
          .forEach(function (g) {
            var v = Math.round(ruido(g[1] * k, 0.4)), u = Math.round(v * 0.7);
            var ses = Math.round(v * 0.8);
            fila({ plataforma: 'Google Analytics · Páginas', categoria: 'web', canal: '', campana: '', pagina: g[0], vistas: v, usuarios_activos: u, tiempo_interaccion_seg: Math.round(u * ruido(55, 0.5)),
              sesiones: ses, sesiones_comprometidas: Math.round(ses * ruido(0.5, 0.4)) });
          });

        var impOrg = Math.round(ruido(1800 * k, 0.6));
        fila({ plataforma: 'LinkedIn', categoria: 'organico', canal: 'Organic Social', campana: '', impresiones: impOrg, clics: Math.round(impOrg * ruido(0.02, 0.5)),
          interacciones: Math.round(impOrg * ruido(0.045, 0.5)), seguidores_nuevos: Math.round(ruido(6 * k, 0.9)),
          vistas_pagina_li: Math.round(ruido(40 * k, 0.6)), visitantes_unicos_li: Math.round(ruido(22 * k, 0.6)),
          seguidores_totales: Math.round(1800 * c.escala - i * 4 * c.escala) });

        [['PAID_SEARCH', 2.2], ['ORGANIC_SEARCH', 1.8], ['PAID_SOCIAL', 1.4], ['DIRECT_TRAFFIC', 0.8]].forEach(function (g) {
          var leads = Math.round(ruido(g[1] * k, 1));
          var gan = azar() < 0.05 * c.escala ? 1 : 0;
          fila({ plataforma: 'HubSpot', categoria: 'crm', canal: g[0], campana: '', leads: leads,
            mqls: Math.round(leads * ruido(0.12, 0.8)), negocios_creados: azar() < 0.18 * c.escala ? 1 : 0 });
        });
        // Negocios por fecha de cierre, con tipo y etapa (ganados, perdidos y abiertos)
        [['Closed Won', 0.05], ['Closed Lost', 0.03], ['Disqualified', 0.02], ['Prospecting', 0.04]].forEach(function (e) {
          if (azar() >= e[1] * c.escala * 4) return;
          var monto = Math.round(ruido(9000, 0.7)), gana = e[0] === 'Closed Won', pierde = e[0] === 'Closed Lost' || e[0] === 'Disqualified';
          fila({ plataforma: 'HubSpot', categoria: 'crm', canal: 'DIRECT_TRAFFIC', campana: '',
            tipo_negocio: azar() < 0.8 ? 'New Business' : 'Existing Business', etapa_negocio: e[0],
            negocios_cierre: 1, valor_negocios_cierre: monto, negocios_ganados: gana ? 1 : 0, valor_negocios: gana ? monto : 0, negocios_perdidos: pierde ? 1 : 0 });
        });
      });
    }
    return filas;
  }

  log_ = function () {};
  // Narrativas en memoria (en el portal real viven en la pestaña "narrativas" de la hoja)
  var NARRATIVAS_DEMO = {};
  leerNarrativas_ = function (clave) {
    var o = {};
    Object.keys(NARRATIVAS_DEMO).forEach(function (k) { var p = k.split('#'); if (p[0] === clave) o[p[1]] = NARRATIVAS_DEMO[k]; });
    return o;
  };
  upsertNarrativa_ = function (clave, seccion, clientes, desde, hasta, texto, autor) {
    var k = clave + '#' + seccion;
    if (!texto) { delete NARRATIVAS_DEMO[k]; return null; }
    NARRATIVAS_DEMO[k] = { texto: texto, autor: autor, actualizado: Utilities.formatDate(new Date(), 'America/Bogota', 'yyyy-MM-dd HH:mm') };
    return NARRATIVAS_DEMO[k];
  };
  listarConsultas_ = function () { return []; };
  // Competencia de LinkedIn (en el portal real la carga cada mes una tarea programada en linkedin_competidores)
  leerCompetidores_ = function (clientes, periodo, comparacion) {
    var base = [['Competidor A', 19970, 1200, 73.5, 9, -18.2, 0, -100, 148, -26], ['Competidor B', 114535, 1100, 13, 43, -12.2, 22, -18.5, 1400, -12.8],
      ['Competidor C', 18489, 313, -12.6, 30, 3.4, 22, 15.8, 645, -16.3], ['Doctums (demo)', 2687, 41, -36.9, 17, 13.3, 20, -9.1, 246, -9.2, true],
      ['Competidor D', 9412, 30, -50.8, 18, -37.9, 0, -100, 133, -56]];
    return { meses: [periodo.fin.slice(0, 7)], periodos: ['2 nov 2026 - 1 dic 2026'], filas: base.map(function (b) {
      return { competidor: b[0], propio: !!b[10], seguidores: b[1], nuevos: b[2], nuevosPct: b[3], publicaciones: b[4], publicacionesPct: b[5],
        comentarios: b[6], comentariosPct: b[7], reacciones: b[8], reaccionesPct: b[9] };
    }).sort(function (x, y) { return y.seguidores - x.seguidores; }) };
  };
  var FILAS_DEMO = null;
  leerUnificado_ = function () { if (!FILAS_DEMO) FILAS_DEMO = generarFilas(); return FILAS_DEMO; };
  todosLosClientes_ = function () { return CLIENTES_DEMO.map(function (c) { return { id: c.id, nombre: c.nombre, marca: c.marca }; }); };

  // Para probar roles en demo: ?demo_rol=cliente&demo_acceso=scorecard
  var QS = new URLSearchParams(location.search);
  var USUARIO_DEMO = QS.get('demo_rol') === 'cliente'
    ? { email: 'cliente@doctums.demo', nombre: 'Cliente Doctums (demo)', rol: 'cliente', clientes: ['doctums_demo'], acceso: QS.get('demo_acceso') === 'scorecard' ? 'scorecard' : 'completo' }
    : { email: 'demo@27zero.co', nombre: 'Equipo 27zero (demo)', rol: 'admin', clientes: [], acceso: 'completo' };
  var USUARIOS_DEMO = {
    'demo@27zero.co': { email: 'demo@27zero.co', nombre: 'Equipo 27zero (demo)', rol: 'admin', clientes: '', activo: 'SI', acceso: 'completo' },
    'cliente@doctums.demo': { email: 'cliente@doctums.demo', nombre: 'Cliente Doctums (demo)', rol: 'cliente', clientes: 'doctums_demo', activo: 'SI', acceso: 'scorecard' }
  };
  leerUsuarios_ = function () { return USUARIOS_DEMO; };
  var guardarUsuarioReal_ = guardarUsuarioWeb_;
  guardarUsuarioWeb_ = function (usuario, d) {
    exigirAdmin_(usuario);
    var email = String(d.email || '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('Escribe un correo válido.');
    var rol = d.rol === 'admin' ? 'admin' : 'cliente';
    if (rol === 'cliente' && !(d.clientes || []).length) throw new Error('Elige al menos un cliente para este usuario.');
    USUARIOS_DEMO[email] = { email: email, nombre: d.nombre || '', rol: rol, clientes: rol === 'admin' ? '' : d.clientes.join(','), activo: d.activo === false ? 'NO' : 'SI', acceso: d.acceso };
    return listarUsuariosWeb_(usuario);
  };

  window.DEMO_API = function (accion, cfg, extra) {
    return new Promise(function (ok, mal) {
      setTimeout(function () {
        try {
          if (accion === 'opciones') {
            var op = opcionesWeb_(USUARIO_DEMO);
            var f = leerUnificado_().map(function (r) { return r.fecha; }).sort();
            op.rangoDatos = { min: f[0], max: f[f.length - 1] };
            ok(op);
          } else if (accion === 'consultar') {
            ok(consultarWeb_(USUARIO_DEMO, cfg || {}));
          } else if (accion === 'narrativa_guardar') {
            ok(guardarNarrativaWeb_(USUARIO_DEMO, cfg || {}, extra && extra.seccion, extra && extra.texto));
          } else if (accion === 'scorecard') {
            ok(scorecardWeb_(USUARIO_DEMO, (extra && extra.general) || {}, (extra && extra.secciones) || []));
          } else if (accion === 'usuarios_listar') {
            ok(listarUsuariosWeb_(USUARIO_DEMO));
          } else if (accion === 'usuario_guardar') {
            ok(guardarUsuarioWeb_(USUARIO_DEMO, (extra && extra.usuario) || {}));
          } else { mal(new Error('Acción no válida.')); }
        } catch (e) { mal(e); }
      }, 250);
    });
  };

})();