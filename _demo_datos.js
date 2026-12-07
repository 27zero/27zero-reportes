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
