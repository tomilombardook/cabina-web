// Cabina Campo: analizar un partido entero en el iPad o el celular, sin compu.
import * as D from './datos.js';
import * as V from './videos.js';
import { I } from './iconos.js';
import { HERRAMIENTAS, COLORES, pintar, tocar, zonaDe } from './dibujo.js';
import { VideoYT, idsDe, linkA, tapaDe } from './youtube.js';
import { grabar, tipoVideo } from './exportar.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const mm = (t) => { t = Math.max(0, Math.floor(t || 0)); const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = String(t % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${String(m).padStart(2, '0')}:${s}`; };
const gb = (b) => (b > 1e9 ? `${(b / 1e9).toFixed(1).replace('.', ',')} GB` : `${Math.max(1, Math.round(b / 1e6))} MB`);
const fecha = (f) => (f ? new Date(f + 'T12:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'short' }).replace('.', '') : '');
const hoy = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const cuantas = (n, una, varias) => `${n} ${n === 1 ? una : varias}`;
const enInicio = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const esApple = /iP(ad|hone|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

const S = { p: 'partidos', propio: true, cat: '', partidos: [], planteles: [], etq: [], m: null, k: 0, tab: 'tag', q: 0, cur: null, clip: false, vel: 1, sonido: false,
  fc: '', fj: '', fs: false, dib: null, pres: null, quieto: 0, falta: false, error: '', esp: { usado: 0, total: 0 } };
let video, nativo, lienzo, hojaA = null, archivos = [], grabando = null, ultimo = null;

/* ---------- datos ---------- */
const E = () => S.m?.ev.find((e) => e.id === S.cur);
const etq = (id) => S.etq.find((x) => x.id === id) || { id: '', n: 'Momento', c: '#939BA7', antes: 6, desp: 6 };
const plantel = (nombre, cat, propio = true) => S.planteles.find((p) => p.id === D.claveEquipo(nombre, cat) && p.propio === propio);
const plantelDe = (m, q) => (q ? plantel(m.rival, m.cat, !m.propio) || plantel(m.rival, m.cat, m.propio) : plantel(m.equipo, m.cat, m.propio));
const ape = (nombre) => { const a = (nombre || '').trim().split(/\s+/); return a.length > 1 ? a.slice(1).join(' ') : a[0]; };
const nomb = (m, e) => e.j.map((n) => `${n} ${ape(plantelDe(m, e.q)?.j.find((x) => x.n === n)?.nombre)}`.trim()).join(', ');
const quien = (m, e) => nomb(m, e) || (e.q ? m.rival : m.equipo);
const mini = (m, e) => { const yt = m.partes[e?.p || 0]?.yt, u = e?.m || (yt ? tapaDe(yt) : ''); return `<span class="min"${u ? ` style="background-image:url(${u})"` : ''}></span>`; };
/** Las jugadas de un plantel en todos los partidos; con n, las de ese jugador. */
const jugadasDe = (pl, n) => S.partidos.flatMap((m) => [0, 1].filter((q) => plantelDe(m, q) === pl).flatMap((q) => m.ev.filter((e) => e.q === q && (n == null || e.j.includes(n))).map((e) => ({ m, e })))).sort((a, b) => (b.m.fecha || '').localeCompare(a.m.fecha || '') || b.m.creado - a.m.creado || a.e.p - b.e.p || a.e.t - b.e.t);
const lista = () => S.m.ev.filter((e) => (!S.fc || e.c === S.fc) && (!S.fs || e.s) && (!S.fj || e.q + '-' + e.j.join('-') === S.fj || e.j.some((n) => `${e.q}-${n}` === S.fj))).sort((a, b) => a.p - b.p || a.t - b.t);
const parte = () => S.m.partes[S.k];
let cola = Promise.resolve();
const guardar = (caja, x) => (cola = cola.then(() => D.guardar(caja, x)).then(() => { S.error = ''; }, () => { S.error = 'No se pudo guardar. Fijate si queda espacio.'; pinta(); }));
const guardaM = () => guardar('partidos', S.m);

/* ---------- pantalla ---------- */
const puesto = new Map();
function r(nombre, html) { const n = $(`[data-r=${nombre}]`); if (n && puesto.get(n) !== html) { const y = n.scrollTop; n.innerHTML = html; n.scrollTop = y; puesto.set(n, html); } }
const sel = (attr, v, ops, rot) => `<select data-c="${attr}" aria-label="${rot}">${ops.map(([k, t]) => `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
const riel = () => `<nav class="riel"><img src="iconos/icono-192.png" width="38" height="38" alt="Cabina Campo">${[['partidos', 'film', 'Partidos'], ['planteles', 'gen', 'Planteles'], ['ajustes', 'aju', 'Ajustes']].map(([p, i, n]) => `<button data-a="ir:${p}" class="${S.p === p || (p === 'planteles' && S.p === 'plantel') ? 'on' : ''}">${I(i)}<span>${n}</span></button>`).join('')}</nav>`;
const cats = () => [...new Set([...S.partidos, ...S.planteles].map((x) => x.cat).filter(Boolean))].sort((a, b) => a.localeCompare(b));
const filtros = () => `<div class="seg"><button data-a="propio:1" class="${S.propio ? 'on' : ''}">Propios</button><button data-a="propio:" class="${S.propio ? '' : 'on'}">Rivales</button></div>${cats().length ? sel('cat', S.cat, [['', 'Todas las categorías'], ...cats().map((c) => [c, c])], 'Categoría') : ''}`;
const inicio = () => (esApple && !enInicio ? '<div class="nota"><b>Antes de empezar, agregala a la pantalla de inicio.</b> En Safari tocá Compartir y «Agregar a inicio». Abierta desde ahí funciona sin internet y no pierde los partidos.</div>' : '');
const estadoVideo = (m) => {
  if (m.partes.some((p) => V.copias.has(p.id))) return `<span class="punto a"></span>Guardando el video, ${Math.floor(100 * Math.min(...m.partes.filter((p) => V.copias.has(p.id)).map((p) => V.copias.get(p.id).va)))}%`;
  if (!m.partes.length) return '<span class="punto r"></span>Falta el video';
  if (m.partes.every((p) => p.yt)) return '<span class="punto"></span>En YouTube';
  if (m.partes.every((p) => p.guardado || p.yt)) return '<span class="punto"></span>Guardado acá';
  return '<span class="punto r"></span>El video no está guardado';
};
const P = {
  partidos: () => {
    const l = S.partidos.filter((m) => m.propio === S.propio && (!S.cat || m.cat === S.cat)).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '') || b.creado - a.creado);
    return `<header class="tit"><h1>Partidos</h1>${filtros()}<span class="crece"></span><button class="bt p" data-a="nuevo">${I('mas')}<span>Nuevo partido</span></button></header><div class="cuerpo">${inicio()}${l.length ? l.map((m) => {
      const mi = [...m.ev].reverse().find((e) => e.m);
      return `<div class="par"><button data-a="abrir:${m.id}">${mini(m, mi)}<span class="crece"><b>${esc(m.equipo)} <span class="tn">${esc(m.res || 'vs')}</span> ${esc(m.rival)}</b><span class="gris">${[m.cat, fecha(m.fecha), m.comp].filter(Boolean).map(esc).join(' · ')}</span></span><span class="der gris"><b>${cuantas(m.ev.length, 'jugada', 'jugadas')}</b><span>${estadoVideo(m)}</span></span></button><button class="ic" data-a="datos:${m.id}" aria-label="Editar el partido">${I('aju')}</button></div>`;
    }).join('') : `<div class="vacio"><h2>${S.partidos.length ? 'No hay partidos acá' : 'Cargá tu primer partido'}</h2><p>Elegís un video de ${esApple ? 'tu iPad' : 'este aparato'} o pegás un link de YouTube, marcás las jugadas y te quedan cortadas.</p><button class="bt p" data-a="nuevo">Nuevo partido</button></div>`}</div>`;
  },
  planteles: () => {
    const l = S.planteles.filter((p) => p.propio === S.propio && (!S.cat || p.cat === S.cat)).sort((a, b) => a.nombre.localeCompare(b.nombre));
    return `<header class="tit"><h1>Planteles</h1>${filtros()}<span class="crece"></span><button class="bt p" data-a="plantel:">${I('mas')}<span>Nuevo plantel</span></button></header><div class="cuerpo">${l.length ? l.map((p) => `<div class="par"><button data-a="verP:${S.planteles.indexOf(p)}"><span class="crece"><b>${esc(p.nombre)}</b><span class="gris">${esc(p.cat || 'Sin categoría')}</span></span><span class="gris">${cuantas(p.j.length, 'jugador', 'jugadores')}</span></button></div>`).join('') : '<div class="vacio"><h2>Todavía no hay planteles</h2><p>Con el plantel cargado, cada jugada queda con el nombre del jugador. Sin plantel se etiqueta por número.</p><button class="bt p" data-a="plantel:">Nuevo plantel</button></div>'}</div>`;
  },
  plantel: () => {
    const pl = S.pl, j = pl.j.find((x) => x.n === S.jn), l = jugadasDe(pl, S.jn), cu = l.filter((x) => !S.pf || x.e.c === S.pf), pj = new Set(l.map((x) => x.m)).size, yt = cu.filter(({ m, e }) => m.partes[e.p]?.yt).length;
    let ult; return `<header class="tit"><button class="ic" data-a="ir:planteles" aria-label="Volver a Planteles">${I('ca')}</button><h1 class="corta">${esc(pl.nombre)}</h1><span class="chapa${pl.propio ? '' : ' r'}">${pl.propio ? 'Propio' : 'Rival'}${pl.cat ? ` · ${esc(pl.cat)}` : ''}</span><span class="crece"></span><button class="bt" data-a="plantel:${S.planteles.indexOf(pl)}">Editar</button></header><div class="pla"><div class="lis jgs"><button data-a="jug:" class="${S.jn == null ? 'on' : ''}"><b></b><span class="crece corta">Todo el equipo</span><span class="gris tn">${jugadasDe(pl).length}</span></button>${pl.j.map((x) => `<button data-a="jug:${x.n}" class="${S.jn === x.n ? 'on' : ''}"><b>${x.n}</b><span class="crece corta">${esc(x.nombre || 'Sin nombre')}</span><span class="gris tn">${jugadasDe(pl, x.n).length || ''}</span></button>`).join('')}</div>
<div class="lis fj"><div class="fjc"><h2>${esc(j ? `${j.n} ${j.nombre}` : 'Todo el equipo')}</h2><p class="gris">${cuantas(l.length, 'jugada', 'jugadas')} en ${cuantas(pj, 'partido', 'partidos')}</p><div class="tips">${S.etq.map((x) => [x, l.filter((y) => y.e.c === x.id).length]).filter((x) => x[1]).map(([x, n]) => `<button data-a="pf:${x.id}" class="${S.pf === x.id ? 'on' : ''}" aria-pressed="${S.pf === x.id}"><i class="sq" style="background:${x.c}"></i>${esc(x.n)} <b class="tn">${n}</b></button>`).join('')}</div>${yt ? `<button class="bt" data-a="linksP">${I('env')}Compartir ${cuantas(yt, 'link', 'links')}</button>` : ''}</div>
${cu.map(({ m, e }) => `${m === ult ? '' : `<h3>${esc((ult = m).equipo)} <span class="tn">${esc(m.res || 'vs')}</span> ${esc(m.rival)} <span class="gris">${fecha(m.fecha)}</span></h3>`}<div class="ju"><button data-a="irA:${m.id}:${e.id}">${mini(m, e)}<span><b><i class="sq" style="background:${etq(e.c).c}"></i>${esc(etq(e.c).n)}${e.s ? I('est') : ''}</b><span class="gris ch"><span class="tn">${mm(e.t)}</span> · ${esc(quien(m, e))}${e.n ? ` · ${esc(e.n)}` : ''}</span></span></button></div>`).join('') || '<p class="gris ayuda">Todavía no hay jugadas. Aparecen solas cuando etiquetás un partido con este equipo y le ponés el número.</p>'}</div></div>`;
  },
  ajustes: () => `<header class="tit"><h1>Ajustes</h1></header><div class="cuerpo aj">${inicio()}
<section><h2>Etiquetas</h2><p class="gris">Los segundos dicen cuánto se corta antes y después de tocar el botón.</p>${S.etq.map((e, i) => `<div class="et"><input type="color" value="${e.c}" data-c="etc:${i}" aria-label="Color de ${esc(e.n)}"><input type="text" value="${esc(e.n)}" data-c="etn:${i}" maxlength="24" aria-label="Nombre"><label>Antes<input type="number" inputmode="numeric" min="0" max="60" value="${e.antes}" data-c="eta:${i}"></label><label>Después<input type="number" inputmode="numeric" min="1" max="60" value="${e.desp}" data-c="etd:${i}"></label><button class="ic" data-a="etx:${i}" aria-label="Quitar ${esc(e.n)}">${I('x')}</button></div>`).join('')}<button class="bt f" data-a="etmas">${I('mas')}Agregar etiqueta</button></section>
<section><h2>Espacio</h2><p>Cabina Campo usa ${gb(S.esp.usado)}${S.esp.total ? `, y le quedan hasta ${gb(S.esp.total - S.esp.usado)}` : ''}.</p><p class="gris">Para liberar lugar, abrí los datos de un partido y quitá el video. Las jugadas quedan.</p></section>
<section><h2>Copia de seguridad</h2><p class="gris">Guarda partidos, jugadas, dibujos y planteles en un archivo. Los videos no van: pesan demasiado. Los links de YouTube sí.</p><div class="fila"><button class="bt" data-a="copia">${I('env')}Guardar una copia</button><label class="bt f">Traer una copia<input type="file" accept=".json,application/json" data-c="traer" hidden></label></div></section>
<section><h2>Privacidad</h2><p class="gris">Los videos y los datos quedan en este aparato. No se suben a ningún lado. Los partidos de YouTube se ven desde YouTube, que sabe qué video se abrió.</p></section></div>`,
};

function arma() {
  if (S.p !== 'partido') { soltar(); $('#app').innerHTML = `<div class="ip"><div data-r="riel"></div><main class="pan" data-r="pan"></main></div>`; return; }
  $('#app').innerHTML = `<div class="pan partido"><header class="tit" data-r="cab"></header><div class="ana"><div class="cen"><div class="vhost"><video playsinline preload="auto"></video><div class="yt"></div><canvas></canvas><div data-r="falta"></div></div><div data-r="tr"></div><div data-r="lt" class="lt"></div></div><aside class="lado" data-r="lado"></aside></div><div data-r="pie" class="pie"></div></div>`;
  video = nativo = $('video'); lienzo = $('canvas'); escuchar(nativo); punteros();
}
function escuchar(v) {
  v.muted = !S.sonido;
  const mio = (n, f) => v.addEventListener(n, () => { if (v === video) f(); });
  mio('seeked', () => { S.ant = S.inicio ? -1 : video.currentTime; S.inicio = false; if (S.pend != null) { const t = S.pend; S.pend = null; video.currentTime = t; } });
  for (const x of ['play', 'pause']) mio(x, () => pinta());
  for (const x of ['loadedmetadata', 'durationchange']) mio(x, () => { const p = parte(); if (p && video.duration && Math.abs((p.dur || 0) - video.duration) > .5) { p.dur = video.duration; guardaM(); } if (x === 'loadedmetadata') { S.falta = false; pinta(); } });
  mio('error', () => { if (v !== nativo) S.falta = v.error; else if (v.getAttribute('src')) S.falta = 'mal'; else return; pinta(); });
}
function soltar() { if (video && video !== nativo) video.sacar(); if (nativo) { nativo.pause(); nativo.removeAttribute('src'); nativo.load(); } video = nativo = null; S.srcDe = null; }

const trans = () => {
  const e = E();
  return `<div class="trs"><button class="ic" data-a="salto:-1" aria-label="Jugada anterior">${I('ant')}</button><button class="ic" data-a="mover:-5" aria-label="Atrás 5 segundos">${I('ca')}</button><button class="ic gr" data-a="play" aria-label="${video && !video.paused ? 'Pausa' : 'Reproducir'}">${I(video && !video.paused || S.quieto ? 'pau' : 'play')}</button><button class="ic" data-a="mover:5" aria-label="Adelante 5 segundos">${I('cs')}</button><button class="ic" data-a="salto:1" aria-label="Jugada siguiente">${I('sig')}</button><span class="rl tn" id="reloj">${mm(video?.currentTime)}</span>${[.25, .5, 1, 2].map((v) => `<button class="vel ${S.vel === v ? 'on' : ''}" data-a="vel:${v}">${{ .25: '¼', .5: '½', 1: '1', 2: '2' }[v]}x</button>`).join('')}<span class="crece"></span><button class="ic" data-a="sonido" aria-label="${S.sonido ? 'Silenciar' : 'Activar el sonido'}">${I(S.sonido ? 'son' : 'mudo')}</button><button class="bt" data-a="dibujar"${S.falta ? ' disabled' : ''}>${I('lap')}<span>${e?.d?.length && e.p === S.k && video && video.currentTime >= e.a - .1 && video.currentTime <= e.b + .1 ? 'Editar dibujo' : 'Dibujar'}</span></button></div>`;
};
const linea = () => {
  const dur = parte()?.dur || 1, l = S.m.ev.filter((e) => e.p === S.k), paso = [60, 300, 600, 900, 1800].find((x) => dur / x <= 9) || 3600;
  const usadas = [...S.etq, ...(l.some((e) => !S.etq.some((x) => x.id === e.c)) ? [etq('')] : [])];
  return `<div class="nms"><div class="reg"></div>${usadas.map((x) => `<button class="nm${S.fc === x.id && x.id ? ' on' : ''}" data-a="fil:${x.id}"><i style="background:${x.c}"></i>${esc(x.n)}<span class="tn">${l.filter((e) => etq(e.c).id === x.id).length}</span></button>`).join('')}</div><div class="pistas"><div class="reg" data-regla>${Array.from({ length: Math.floor(dur / paso) + 1 }, (_, i) => `<span style="left:${100 * i * paso / dur}%">${dur >= 600 || paso >= 300 ? `${i * paso / 60}'` : mm(i * paso)}</span>`).join('')}</div>${usadas.map((x) => `<div class="pista">${l.filter((e) => etq(e.c).id === x.id).map((e) => `<button data-a="ver:${e.id}" class="${e.q ? 'ri' : ''}${e.id === S.cur ? ' on' : ''}" aria-label="${esc(x.n)}, ${mm(e.t)}" style="--k:${x.c};background:${x.c};left:${100 * e.a / dur}%;width:${100 * (e.b - e.a) / dur}%"></button>`).join('')}</div>`).join('')}<div class="cab" id="cab"></div></div>`;
};
const numeros = (e) => { const pl = plantelDe(S.m, e.q), ns = pl?.j.length ? pl.j.map((x) => x.n) : Array.from({ length: 23 }, (_, i) => i + 1), l = [...new Set([...ns, ...e.j])].sort((a, b) => a - b); return `<div class="dor">${l.map((n) => `<button data-a="num:${n}" class="${e.j.includes(n) ? 'on' : ''}" title="${esc(pl?.j.find((x) => x.n === n)?.nombre || '')}">${n}</button>`).join('')}</div>`; };
const detalle = (e, nuevo) => `<div class="caja">${nuevo ? `<div class="fila"><b class="crece">${esc(etq(e.c).n)} <span class="gris tn">${mm(e.t)}</span></b><button class="ic" data-a="nota" aria-label="Nota">${I('nota')}</button><button class="ic" data-a="deshacer" aria-label="Deshacer">${I('des')}</button></div>` : ''}${numeros(e)}${nomb(S.m, e) && plantelDe(S.m, e.q) ? `<p class="ch">${esc(nomb(S.m, e))}</p>` : ''}${nuevo ? '' : `${e.n ? `<p class="nt">${esc(e.n)}</p>` : ''}
<div class="bts"><button class="bt" data-a="borde:a">Empieza acá</button><button class="bt" data-a="borde:b">Termina acá</button><button class="bt" data-a="nota">${I('nota')}${e.n ? 'Cambiar nota' : 'Nota'}</button><button class="bt" data-a="grabar:una">${I('env')}Compartir</button>${sel('tipo', etq(e.c).id, [...S.etq.map((x) => [x.id, x.n]), ['', 'Momento']], 'Tipo de jugada')}<button class="bt" data-a="borrar">${I('bas')}Borrar</button></div>`}</div>`;
const lado = () => {
  const m = S.m, u = m.ev.find((e) => e.id === ultimo), l = S.tab === 'lis' ? lista() : [];
  const pes = `<div class="pes"><button data-a="tab:tag" class="${S.tab === 'tag' ? 'on' : ''}">Etiquetar</button><button data-a="tab:lis" class="${S.tab === 'lis' ? 'on' : ''}">Jugadas (${m.ev.length})</button></div>`;
  if (S.tab === 'tag') return `${pes}<div class="cu"><div class="seg w"><button data-a="q:0" class="${S.q ? '' : 'on'}">${esc(m.equipo)}</button><button data-a="q:1" class="${S.q ? 'on' : ''}">${esc(m.rival)}</button></div><div class="tg">${S.etq.map((x) => `<button data-a="tag:${x.id}" style="--k:${x.c}">${esc(x.n)}<span class="tn">${m.ev.filter((e) => e.c === x.id && e.q === S.q).length || ''}</span></button>`).join('')}</div><button class="bt f w" data-a="tag:">${I('mas')}Marcar momento</button>${u ? detalle(u, true) : '<p class="gris ayuda">Tocá una etiqueta cuando pasa la jugada. El video sigue y acá le sumás el jugador.</p>'}</div>`;
  const js = [...new Set(m.ev.flatMap((e) => e.j.map((n) => `${e.q}-${n}`)))].sort((a, b) => a[0] - b[0] || a.slice(2) - b.slice(2)).map((k) => [k, `${nomb(m, { q: +k[0], j: [+k.slice(2)] })}${k[0] === '1' ? ` (${m.rival})` : ''}`]);
  return `${pes}<div class="fil">${sel('fc', S.fc, [['', 'Todas'], ...S.etq.map((x) => [x.id, `${x.n} (${m.ev.filter((e) => e.c === x.id).length})`])], 'Tipo de jugada')}${sel('fj', S.fj, [['', 'Jugadores'], ...js], 'Jugador')}<button class="ic ${S.fs ? 'am' : ''}" data-a="fs" aria-label="Solo destacadas" aria-pressed="${S.fs}">${I('est')}</button></div><div class="lis">${l.map((e) => `<div class="ju${e.id === S.cur ? ' on' : ''}"><button data-a="ver:${e.id}">${mini(m, e)}<span><b><i class="sq" style="background:${etq(e.c).c}"></i>${esc(etq(e.c).n)}${e.d?.length ? I('lap') : ''}</b><span class="gris ch">${m.partes.length > 1 ? `${e.p + 1}.ª parte · ` : ''}<span class="tn">${mm(e.t)}</span> · ${esc(quien(m, e))}</span></span></button><button class="ic ${e.s ? 'am' : ''}" data-a="est:${e.id}" aria-label="Destacar" aria-pressed="${!!e.s}">${I('est')}</button></div>${e.id === S.cur ? detalle(e) : ''}`).join('') || `<p class="gris ayuda">${m.ev.length ? 'Ninguna jugada con ese filtro.' : 'Todavía no marcaste jugadas.'}</p>`}</div>${l.length ? `<div class="abajo"><button class="bt" data-a="grabar:lista">${I('env')}Compartir ${l.length}</button><button class="bt p" data-a="presentar">${I('play')}Presentar</button></div>` : ''}`;
};
const ladoDib = () => { const d = S.dib, t = d.l[d.sel]; return `<div class="cu"><div class="hz">${HERRAMIENTAS.map(([k, n]) => `<button data-a="her:${k}" class="${d.h === k ? 'on' : ''}">${I(k === 'mover' ? 'mover' : k)}<span>${n}</span></button>`).join('')}</div><p class="gris ayuda">${HERRAMIENTAS.find((x) => x[0] === d.h)[2]}</p><div class="col" role="group" aria-label="Color">${COLORES.map((c) => `<button data-a="col:${c}" class="${d.c === c ? 'on' : ''}" style="background:${c}" aria-label="Color ${c}"></button>`).join('')}</div><div class="fila"><span class="gris crece">Tamaño</span><div class="seg">${[['Chico', .026], ['Medio', .035], ['Grande', .05]].map(([n, v]) => `<button data-a="tam:${v}" class="${d.r === v ? 'on' : ''}">${n}</button>`).join('')}</div></div><div class="fila"><span class="gris crece">Se frena</span><div class="seg">${[2, 3, 5, 8].map((v) => `<button data-a="pausa:${v}" class="${d.pausa === v ? 'on' : ''}">${v} s</button>`).join('')}</div></div><div class="fila"><span class="gris crece">Cuadro</span><button class="bt" data-a="cuadro:-1" aria-label="Cuadro anterior">${I('ca')}</button><button class="bt" data-a="cuadro:1" aria-label="Cuadro siguiente">${I('cs')}</button></div><div class="bts"><button class="bt" data-a="dDes"${d.hist.length ? '' : ' disabled'}>${I('des')}Deshacer</button><button class="bt" data-a="dBor"${t ? '' : ' disabled'}>${I('bas')}Borrar</button></div></div><div class="abajo"><button class="bt" data-a="dNo">Cancelar</button><button class="bt p" data-a="dSi">Guardar</button></div>`; };
const falta = () => { const p = parte(); if (!S.falta) return '';
  if (p?.yt) { const [t, x] = { red: ['Hace falta internet', 'Este partido se ve desde YouTube.'], bloqueado: ['YouTube no deja ver este video acá', 'Puede que el dueño lo haya bloqueado, que sea privado o que ya no esté. Si tenés el archivo, elegilo.'], noesta: ['El video ya no está en YouTube', 'Puede ser privado o que lo hayan borrado.'] }[S.falta] || ['YouTube no pudo abrir el video', 'Fijate que el link sea el correcto.']; return `<div class="falta"><h2>${t}</h2><p>${x}</p><div class="fila"><button class="bt p" data-a="reintenta">Probar de nuevo</button><label class="bt">Elegir el archivo<input type="file" accept="video/*,.mp4,.mov,.m4v" data-c="reponer" hidden></label></div></div>`; } return `<div class="falta"><h2>${S.falta === 'mal' ? 'Este aparato no puede abrir ese video' : p ? 'Volvé a elegir el video' : 'Falta el video'}</h2><p>${S.falta === 'mal' ? 'Suele pasar con archivos AVI, MKV o WMV. Probá con uno MP4 o MOV.' : p ? `«${esc(p.archivo)}» no está guardado acá. Las jugadas están.` : 'Las jugadas se marcan sobre el video.'}</p><label class="bt p">Elegir video<input type="file" accept="video/*,.mp4,.mov,.m4v" data-c="reponer" hidden></label></div>`; };

export function pinta() {
  const clave = S.p === 'partido' ? 'partido' + S.m.id : 'casa';
  if (S.armado !== clave) { S.armado = clave; puesto.clear(); arma(); }
  document.body.classList.toggle('dibujando', !!S.dib); document.body.classList.toggle('presentando', !!S.pres); document.body.classList.toggle('en-lista', S.tab === 'lis');
  if (S.p !== 'partido') { r('riel', riel()); r('pan', P[S.p]()); } else {
    const m = S.m, e = E(), c = m.partes.find((p) => V.copias.has(p.id));
    r('cab', `<button class="ic" data-a="ir:${S.vuelve && S.pl ? 'plantel' : 'partidos'}" aria-label="Volver">${I('ca')}</button><h1 class="corta">${esc(m.equipo)} <span class="tn">${esc(m.res || 'vs')}</span> ${esc(m.rival)}</h1><span class="chapa${m.propio ? '' : ' r'}">${m.propio ? 'Propio' : 'Rival'}${m.cat ? ` · ${esc(m.cat)}` : ''}</span><span class="crece"></span>${m.partes.length > 1 ? `<div class="seg">${m.partes.map((p, i) => `<button data-a="parte:${i}" class="${i === S.k ? 'on' : ''}">${i + 1}.ª parte</button>`).join('')}</div>` : ''}<span class="gris ch est">${S.error ? `<span class="punto r"></span>${S.error}` : estadoVideo(m)}</span>`);
    r('tr', trans()); r('lt', linea()); r('lado', S.dib ? ladoDib() : lado()); r('falta', falta());
    r('pie', S.pres && e ? `<div class="crece"><h2>${esc(etq(e.c).n)} <span class="gris">${esc(quien(m, e))}</span></h2>${e.n ? `<p>${esc(e.n)}</p>` : ''}</div><span class="gris tn">${S.pres.i + 1} de ${S.pres.l.length}</span><button class="ic" data-a="pasa:-1" aria-label="Anterior">${I('ant')}</button><button class="ic" data-a="play" aria-label="Reproducir o pausar">${I(video && !video.paused || S.quieto ? 'pau' : 'play')}</button><button class="ic" data-a="pasa:1" aria-label="Siguiente">${I('sig')}</button><button class="bt" data-a="noPres">Salir</button>` : '');
  }
}
let relojAviso;
function aviso(t, boton = '') { const n = $('#aviso'); n.innerHTML = `<span>${esc(t)}</span>${boton}`; n.classList.add('on'); clearTimeout(relojAviso); relojAviso = setTimeout(() => n.classList.remove('on'), 6000); }

/* ---------- video ---------- */
async function abrirParte(k) {
  S.k = k; const p = parte();
  if (!p) { S.falta = 'no'; pinta(); return false; }
  if (S.srcDe === p.id && !S.falta) return true;
  if (video !== nativo) { video.sacar(); $('.yt').innerHTML = ''; video = nativo; }
  $('.vhost').classList.toggle('es-yt', !!p.yt); S.pend = null;
  if (p.yt) {
    nativo.pause(); nativo.removeAttribute('src'); nativo.load(); S.srcDe = null; S.falta = false;
    const v = video = new VideoYT($('.yt'), p.yt, !S.sonido); escuchar(v); pinta();
    await new Promise((s) => { v.addEventListener('loadedmetadata', s, { once: true }); v.addEventListener('error', s, { once: true }); });
    if (v !== video || !v.readyState) return false;
    S.srcDe = p.id; return true;
  }
  const url = await V.buscar(p), v = video;
  if (!v || S.k !== k) return false;
  if (!url) { S.srcDe = null; v.removeAttribute('src'); v.load(); S.falta = 'no'; pinta(); return false; }
  S.falta = false; S.srcDe = p.id; v.src = url; v.load(); pinta();
  await new Promise((s) => { v.addEventListener('loadedmetadata', s, { once: true }); v.addEventListener('error', s, { once: true }); });
  return v === video && v.readyState > 0;
}
function buscar(t) { if (!video) return; S.quieto = 0; t = Math.max(0, Math.min(t, (video.duration || 1e9) - .05)); if (video.seeking) S.pend = t; else video.currentTime = t; }
const andar = () => { if (video) { video.playbackRate = S.vel; video.play().catch(() => {}); } };
async function verClip(id, seguir = true) {
  const e = S.m.ev.find((x) => x.id === id); if (!e) return;
  S.cur = id; S.clip = true; S.quieto = 0; pinta();
  if (!(await abrirParte(e.p)) || S.cur !== id) return;
  S.inicio = true; buscar(e.a); if (seguir) andar(); pinta();
}
const caja = () => { const w = lienzo.clientWidth, h = lienzo.clientHeight, a = (video.videoWidth || 16) / (video.videoHeight || 9), k = Math.min(w / a, h); return { x: (w - k * a) / 2, y: (h - k) / 2, w: k * a, h: k }; };
let firma = '';
function paso() {
  requestAnimationFrame(paso);
  if (!video || S.p !== 'partido') return;
  const t = video.currentTime, e = E(), rel = $('#reloj'), cab = $('#cab'), ahora = performance.now();
  if (rel && rel.textContent !== mm(t)) rel.textContent = mm(t);
  if (cab) cab.style.left = `${100 * t / (parte()?.dur || 1)}%`;
  if (S.clip && e && !S.dib && !video.seeking && S.srcDe === S.m.partes[e.p]?.id) {
    if (S.quieto && ahora - S.quieto > (e.pausa || 3) * 1000) { S.quieto = 0; S.ant = t; andar(); }
    else if (!video.paused) {
      if (e.d?.length && S.ant < e.td && t >= e.td) { video.pause(); S.quieto = ahora; }
      else if (t >= e.b || video.ended) { video.pause(); if (S.pres) { if (S.pres.i < S.pres.l.length - 1) A.pasa(1); } else S.clip = false; }
      S.ant = t;
    }
  }
  const d = S.dib, muestra = d ? d.l : e?.d?.length && (S.quieto || (video.paused && Math.abs(t - e.td) < .06)) ? e.d : null;
  const w = lienzo.clientWidth, h = lienzo.clientHeight, dpr = Math.min(2, devicePixelRatio || 1), k = S.quieto ? (ahora - S.quieto) / 600 : 1;
  const f = muestra ? `${w}x${h}|${Math.min(1, k)}|${d ? d.v + '|' + d.sel : e.id}` : '';
  if (f === firma) return; firma = f;
  if (lienzo.width !== Math.round(w * dpr) || lienzo.height !== Math.round(h * dpr)) { lienzo.width = Math.round(w * dpr); lienzo.height = Math.round(h * dpr); }
  const c = lienzo.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
  if (muestra && video === nativo) pintar(c, caja(), muestra, k, d ? d.sel : -1);
}
requestAnimationFrame(paso);
function miniatura() { try { const c = document.createElement('canvas'); c.width = 176; c.height = 99; const a = video.videoWidth / video.videoHeight, w = Math.min(176, 99 * a); if (!video.videoWidth) return ''; c.getContext('2d').drawImage(video, (176 - w) / 2, (99 - w / a) / 2, w, w / a); return c.toDataURL('image/jpeg', .6); } catch { return ''; } }

/* ---------- dibujar con el dedo ---------- */
function punteros() {
  let ini = null, activo = null;
  const donde = (ev) => { const b = lienzo.getBoundingClientRect(), k = caja(); return [Math.max(0, Math.min(1, (ev.clientX - b.left - k.x) / k.w)), Math.max(0, Math.min(1, (ev.clientY - b.top - k.y) / k.h))]; };
  const asp = () => (video.videoWidth || 16) / (video.videoHeight || 9);
  lienzo.addEventListener('pointerdown', (ev) => {
    const d = S.dib; if (!d || activo != null) return;
    ev.preventDefault(); activo = ev.pointerId; try { lienzo.setPointerCapture(activo); } catch { /* puntero ya suelto */ }
    const p = donde(ev), h = d.h, antes = JSON.stringify(d.l); ini = { p, antes, h, movio: false };
    if (h === 'mover') { const x = tocar(d.l, p, asp(), d.sel); d.sel = x ? x.i : -1; ini.x = x; ini.base = x && structuredClone(d.l[x.i].p); }
    else if (h === 'aro' || h === 'foco') { d.l.push({ h, c: d.c, r: d.r, p: [p] }); d.sel = -1; }
    else if (h === 'union') { const u = d.l[d.une]; if (u) u.p.push(p); else d.une = d.l.push({ h, c: d.c, r: d.r, p: [p] }) - 1; }
    else if (h === 'flecha') d.l.push({ h, c: d.c, p: [p] });
    else if (h === 'pase') d.l.push({ h, c: d.c, p: [p, p] });
    else if (h === 'zona') d.l.push({ h, c: d.c, p: zonaDe(p, p) });
    d.v++;
  });
  lienzo.addEventListener('pointermove', (ev) => {
    const d = S.dib; if (!d || ev.pointerId !== activo || !ini) return;
    const p = donde(ev), t = d.l.at(-1); if (Math.hypot(p[0] - ini.p[0], p[1] - ini.p[1]) > .008) ini.movio = true;
    if (ini.h === 'mover') { if (!ini.x || !ini.movio) return; const m = d.l[ini.x.i], dx = p[0] - ini.p[0], dy = p[1] - ini.p[1]; m.p = ini.base.map((q, i) => (ini.x.a < 0 || ini.x.a === i ? [q[0] + dx, q[1] + dy] : q)); }
    else if (ini.h === 'aro' || ini.h === 'foco') t.p[0] = p;
    else if (ini.h === 'union') d.l[d.une].p.splice(-1, 1, p);
    else if (ini.h === 'flecha') { const u = t.p.at(-1); if (Math.hypot(p[0] - u[0], p[1] - u[1]) > .012) t.p.push(p); }
    else if (ini.h === 'pase') t.p[1] = p;
    else if (ini.h === 'zona') t.p = zonaDe(ini.p, p);
    d.v++;
  });
  const fin = (ev) => {
    const d = S.dib; if (ev.pointerId !== activo) return; activo = null; if (!d || !ini) return;
    const i = ini; ini = null;
    if (['flecha', 'pase', 'zona'].includes(i.h) && !i.movio) { d.l.pop(); d.v++; aviso(HERRAMIENTAS.find((x) => x[0] === i.h)[2]); return; }
    if (i.h === 'cartel') { if (ev.type === 'pointerup') { const j = E(); hoja(`<h2>Cartel</h2><input type="text" id="cartel" maxlength="28" placeholder="Apellido o frase corta" value="${esc(j?.j.length === 1 ? nomb(S.m, j) : '')}"><div class="abajo"><button type="button" class="bt" data-a="cerrar">Cancelar</button><button class="bt p">Poner</button></div>`, () => { const s = $('#cartel').value.trim(); if (s) { d.hist.push(i.antes); d.l.push({ h: 'cartel', c: d.c, p: [i.p], s }); d.v++; } pinta(); }); } return; }
    if (JSON.stringify(d.l) !== i.antes) d.hist.push(i.antes);
    pinta();
  };
  lienzo.addEventListener('pointerup', fin); lienzo.addEventListener('pointercancel', fin);
}

/* ---------- hojas ---------- */
function hoja(html, alEnviar) { hojaA = alEnviar; $('#hoja').innerHTML = `<div class="velo"><form class="hoja" role="dialog" aria-modal="true">${html}</form></div>`; const i = $('#hoja input[type=text],#hoja textarea'); if (i && !esApple) i.focus(); }
const cerrar = () => { hojaA = null; $('#hoja').innerHTML = ''; };
$('#hoja').addEventListener('submit', async (ev) => { ev.preventDefault(); const f = hojaA; if (f && (await f(new FormData(ev.target))) !== false && hojaA === f) cerrar(); });
const campo = (n, rot, v = '', mas = '') => `<label class="cam"><span>${rot}</span><input type="text" name="${n}" value="${esc(v)}" autocomplete="off" ${mas}></label>`;
const elegidos = () => (archivos.length ? archivos.map((a, i) => `<div class="arch">${I('film')}<span class="crece corta">${archivos.length > 1 ? `${i + 1}.ª parte: ` : ''}${esc(a.name)}</span><span class="gris">${gb(a.size)}</span></div>`).join('') : '');
function fichaPartido(m) {
  archivos = [];
  const eqs = [...new Set([...S.partidos.map((x) => x.equipo), ...S.planteles.map((x) => x.nombre)])], ult = [...S.partidos].sort((a, b) => b.creado - a.creado).find((x) => x.propio);
  hoja(`<h2>${m ? 'Datos del partido' : 'Nuevo partido'}</h2>
${m ? '' : `<label class="bt f w" id="elige">${I('film')}Elegir el video<input type="file" accept="video/*,.mp4,.mov,.m4v" multiple data-c="archivos" hidden></label><div id="arch"></div>${campo('yt', 'O pegá el link de YouTube', '', 'inputmode="url" placeholder="https://youtu.be/…" autocapitalize="off"')}<p class="gris ch">Si cada tiempo está en un video aparte, elegí los dos archivos o pegá los dos links.</p>`}
<div class="seg w"><label><input type="radio" name="propio" value="1" ${(m ? m.propio : S.propio) ? 'checked' : ''}><span>Análisis propio</span></label><label><input type="radio" name="propio" value="" ${(m ? m.propio : S.propio) ? '' : 'checked'}><span>Análisis de rival</span></label></div>
<datalist id="eqs">${eqs.map((x) => `<option value="${esc(x)}">`).join('')}</datalist><datalist id="cts">${cats().map((x) => `<option value="${esc(x)}">`).join('')}</datalist>
<div class="dos">${campo('equipo', 'Equipo que analizás', m?.equipo ?? (S.propio ? ult?.equipo : ''), 'list="eqs" required maxlength="40"')}${campo('rival', 'Contra quién', m?.rival, 'list="eqs" required maxlength="40"')}${campo('cat', 'Categoría', m?.cat ?? ult?.cat, 'list="cts" maxlength="30" placeholder="Reserva, Cuarta…"')}<label class="cam"><span>Fecha</span><input type="date" name="fecha" value="${m?.fecha ?? hoy()}"></label>${campo('comp', 'Competencia', m?.comp, 'maxlength="40"')}${campo('res', 'Resultado', m?.res, 'maxlength="9" placeholder="1 - 0" inputmode="text"')}</div>
${m ? `<div class="bts">${m.partes.some((p) => p.guardado || V.copias.has(p.id)) ? `<button type="button" class="bt" data-a="sinVideo:${m.id}">Quitar el video (${gb(m.partes.reduce((s, p) => s + p.peso, 0))})</button>` : ''}<button type="button" class="bt rojo" data-a="borraM:${m.id}">Borrar el partido</button></div>` : ''}
<div class="abajo"><button type="button" class="bt" data-a="cerrar">Cancelar</button><button class="bt p">${m ? 'Guardar' : 'Empezar'}</button></div>`, async (f) => {
    const x = Object.fromEntries(['equipo', 'rival', 'cat', 'fecha', 'comp', 'res'].map((k) => [k, (f.get(k) || '').trim()])); x.propio = !!f.get('propio');
    if (m) { Object.assign(m, x); await guardar('partidos', m); pinta(); return; }
    const ids = archivos.length ? [] : idsDe(f.get('yt'));
    if (!archivos.length && !ids.length) { aviso(f.get('yt').trim() ? 'Ese link no es de un video de YouTube.' : 'Primero elegí el video o pegá el link.'); return false; }
    const n = { id: D.nuevoId(), creado: Date.now(), ...x, partes: ids.length ? ids.map((yt) => ({ id: D.nuevoId(), yt, archivo: '', peso: 0, dur: 0, guardado: false })) : archivos.map((a) => ({ id: D.nuevoId(), archivo: a.name, peso: a.size, dur: 0, guardado: false })), ev: [] };
    S.partidos.push(n); S.propio = n.propio; S.cat = ''; await guardar('partidos', n); cerrar();
    const fs = archivos; for (let i = 0; i < fs.length; i++) await V.traer(n.partes[i], fs[i], alCopiar(n, n.partes[i]));
    A.abrir(n.id);
  });
}
const alCopiar = (m, p) => async (x) => {
  if (x.listo) { p.guardado = true; await guardar('partidos', m); aviso('El video quedó guardado. Ya podés trabajar sin internet.'); }
  if (x.error) aviso(x.error === 'QuotaExceededError' ? 'El video no entra acá. Podés trabajar igual, pero la próxima vez lo vas a tener que elegir de nuevo.' : 'No se pudo guardar el video. Podés trabajar igual; la próxima vez elegilo de nuevo.');
  if (!hojaA) pinta();
};
function fichaPlantel(p) {
  const fila = (j = { n: '', nombre: '' }) => `<div class="jug"><input type="text" name="n" inputmode="numeric" maxlength="2" value="${j.n}" aria-label="Número" placeholder="N.º"><input type="text" name="nombre" maxlength="60" value="${esc(j.nombre)}" aria-label="Nombre" placeholder="Nombre y apellido"></div>`;
  const vacias = Math.max(1, 18 - (p?.j.length || 0));
  hoja(`<h2>${p ? 'Plantel' : 'Nuevo plantel'}</h2><div class="seg w"><label><input type="radio" name="propio" value="1" ${(p ? p.propio : S.propio) ? 'checked' : ''}><span>Propio</span></label><label><input type="radio" name="propio" value="" ${(p ? p.propio : S.propio) ? '' : 'checked'}><span>De un rival</span></label></div><datalist id="cts">${cats().map((x) => `<option value="${esc(x)}">`).join('')}</datalist><div class="dos">${campo('eq', 'Equipo', p?.nombre, 'required maxlength="40"')}${campo('cat', 'Categoría', p?.cat, 'list="cts" maxlength="30"')}</div><p class="gris ch">Usá el mismo nombre y la misma categoría que en los partidos: así se unen solos.</p><div id="jugs">${(p?.j || []).map(fila).join('')}${Array.from({ length: vacias }, () => fila()).join('')}</div><button type="button" class="bt f" data-a="otroJ">${I('mas')}Otro jugador</button>${p ? `<button type="button" class="bt rojo" data-a="borraP:${S.planteles.indexOf(p)}">Borrar el plantel</button>` : ''}<div class="abajo"><button type="button" class="bt" data-a="cerrar">Cancelar</button><button class="bt p">Guardar</button></div>`, async (f) => {
    const ns = f.getAll('n'), nm = f.getAll('nombre'), j = [];
    for (let i = 0; i < ns.length; i++) { const n = +ns[i].trim(); if (!ns[i].trim() && !nm[i].trim()) continue; if (!Number.isInteger(n) || n < 1 || n > 99) { aviso(`A ${nm[i].trim() || 'un jugador'} le falta el número.`); return false; } if (j.some((x) => x.n === n)) { aviso(`El ${n} está repetido.`); return false; } j.push({ n, nombre: nm[i].trim() }); }
    const x = { nombre: f.get('eq').trim(), cat: f.get('cat').trim(), propio: !!f.get('propio'), j: j.sort((a, b) => a.n - b.n) }; x.id = D.claveEquipo(x.nombre, x.cat);
    if (S.planteles.some((q) => q !== p && q.id === x.id)) { aviso('Ya hay un plantel con ese equipo y esa categoría.'); return false; }
    if (p && p.id !== x.id) await D.borrar('planteles', p.id);
    S.planteles = S.planteles.filter((q) => q !== p); S.planteles.push(x); S.propio = x.propio; if (S.pl === p || !p) { S.pl = x; if (!x.j.some((q) => q.n === S.jn)) S.jn = null; } await guardar('planteles', x); pinta();
  });
}
const pregunta = (t, texto, boton, f) => hoja(`<h2>${esc(t)}</h2><p>${esc(texto)}</p><div class="abajo"><button type="button" class="bt" data-a="cerrar">Cancelar</button><button class="bt rojo">${esc(boton)}</button></div>`, f);

/* ---------- compartir ---------- */
async function entregar(archivo) {
  if (navigator.canShare?.({ files: [archivo] }) && navigator.maxTouchPoints > 0) { try { await navigator.share({ files: [archivo] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(archivo); a.download = archivo.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
/** Las jugadas de YouTube se pasan como links que abren en el minuto. */
async function pasarLinks(js) {
  let m0; const t = js.map(({ m, e }) => `${m === m0 ? '' : `${m0 ? '\n' : ''}${(m0 = m).equipo} - ${m.rival}${m.fecha ? `, ${fecha(m.fecha)}` : ''}\n`}${etq(e.c).n}, ${quien(m, e)} (${mm(e.t)}): ${linkA(m.partes[e.p].yt, e.a)}${e.n ? `\n${e.n}` : ''}`).join('\n');
  if (navigator.share && navigator.maxTouchPoints > 0) { try { await navigator.share({ text: t }); return; } catch (x) { if (x.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(t); aviso(`${cuantas(js.length, 'link copiado', 'links copiados')}. Pegalos donde quieras.`); } catch { hoja(`<h2>Links de las jugadas</h2><textarea rows="8" readonly>${esc(t)}</textarea><div class="abajo"><button type="button" class="bt p" data-a="cerrar">Listo</button></div>`); $('#hoja textarea').select(); }
}
async function hacerVideo(evs) {
  const deYT = evs.filter((e) => S.m.partes[e.p]?.yt); if (deYT.length) { video.pause(); return pasarLinks(deYT.map((e) => ({ m: S.m, e }))); }
  if (!tipoVideo()) { aviso('Este navegador no puede armar el video. Actualizá el sistema y probá de nuevo.'); return; }
  video.pause(); const m = S.m, js = [];
  for (const e of evs) { const p = m.partes[e.p], url = p && (await V.buscar(p)); if (url) js.push({ url, a: e.a, b: Math.min(e.b, p.dur || e.b), d: e.d, td: e.td, pausa: e.pausa || 3, titulo: etq(e.c).n, sub: quien(m, e), color: etq(e.c).c }); }
  if (!js.length) { aviso('Falta el video de esas jugadas.'); return; }
  const dura = js.reduce((s, j) => s + j.b - j.a + (j.d?.length ? j.pausa : 0), 0), c = grabando = { parar: false };
  hoja(`<h2>Armando el video</h2><p>${js.length < evs.length ? `Entran ${js.length} de ${evs.length}: a las otras les falta el video. ` : ''}${cuantas(js.length, 'jugada', 'jugadas')}. Tarda lo que dura: ${mm(dura)}. No cierres la app.</p><div class="bar"><i id="va"></i></div><div class="abajo"><button type="button" class="bt" data-a="parar">Cancelar</button></div>`);
  let luz; try { luz = await navigator.wakeLock?.request('screen'); } catch { /* no es imprescindible */ }
  try {
    const b = await grabar(js, (k) => { const n = $('#va'); if (n) n.style.width = `${Math.min(100, 100 * k)}%`; }, c);
    if (!b) { cerrar(); return; }
    const nombre = `${m.equipo} - ${m.rival}${js.length === 1 ? ` - ${js[0].titulo}` : ''}`.replace(/[\\/:*?"<>|]/g, ''), f = new File([b], `${nombre}.${b.type.includes('mp4') ? 'mp4' : 'webm'}`, { type: b.type });
    hoja(`<h2>Listo</h2><p>${esc(f.name)}, ${gb(f.size)}.</p><div class="abajo"><button type="button" class="bt" data-a="cerrar">Cerrar</button><button class="bt p">${I('env')}${navigator.maxTouchPoints > 0 ? 'Compartir' : 'Guardar'}</button></div>`, async () => { await entregar(f); return false; });
  } catch (e) { cerrar(); aviso(`${e.message}. Probá de nuevo con menos jugadas.`); } finally { grabando = null; luz?.release?.(); }
}

/* ---------- acciones ---------- */
const A = {
  ir: async (p) => { $('#aviso').classList.remove('on'); if (S.dib) S.dib = null; S.pres = null; S.quieto = 0; S.p = p; S.m = null; S.falta = false; if (p === 'ajustes') S.esp = await V.espacio(); pinta(); },
  propio: (v) => { S.propio = !!v; pinta(); }, nuevo: () => fichaPartido(), datos: (id) => fichaPartido(S.partidos.find((m) => m.id === id)), cerrar,
  plantel: (i) => fichaPlantel(i === '' ? null : S.planteles[+i]), otroJ: () => $('#jugs').append($('#jugs .jug:last-child').cloneNode(true)) || $$('#jugs .jug:last-child input').forEach((x) => { x.value = ''; }),
  abrir: async (id) => { S.vuelve = false; S.m = S.partidos.find((m) => m.id === id); Object.assign(S, { p: 'partido', k: 0, cur: null, clip: false, fc: '', fj: '', fs: false, q: 0, tab: 'tag', vel: 1, dib: null, pres: null, falta: false }); ultimo = null; pinta(); await abrirParte(S.m.ev.find((e) => e.id === S.cur)?.p || 0); },
  parte: async (k) => { S.clip = false; S.cur = null; await abrirParte(+k); pinta(); },
  play: () => { if (S.quieto) { S.quieto = 0; S.ant = video.currentTime; andar(); } else if (video.paused) { const e = E(); if (S.clip && e && video.currentTime >= e.b - .05) verClip(e.id); else andar(); } else video.pause(); pinta(); },
  mover: (s) => { S.clip = false; buscar(video.currentTime + +s); pinta(); }, vel: (v) => { S.vel = +v; video.playbackRate = S.vel; pinta(); }, sonido: () => { S.sonido = !S.sonido; video.muted = !S.sonido; pinta(); },
  salto: (d) => { const l = lista(), t = video.currentTime, i = l.findIndex((e) => e.id === S.cur), n = i >= 0 ? l[i + +d] : +d > 0 ? l.find((e) => e.p > S.k || (e.p === S.k && e.a > t)) : l.findLast((e) => e.p < S.k || (e.p === S.k && e.a < t)); if (n) verClip(n.id); },
  tab: (t) => { S.tab = t; pinta(); }, q: (q) => { S.q = +q; pinta(); }, fil: (id) => { S.fc = S.fc === id ? '' : id; if (id) S.tab = 'lis'; pinta(); },
  reintenta: async () => { S.srcDe = null; await abrirParte(S.k); pinta(); },
  fs: () => { S.fs = !S.fs; pinta(); },
  tag: (id) => {
    if (S.falta || !video.readyState) { aviso('Primero elegí el video.'); return; }
    const t = video.currentTime, x = etq(id), e = { id: D.nuevoId(), p: S.k, t, a: Math.max(0, t - x.antes), b: Math.min(video.duration || 1e9, t + x.desp), c: id, q: S.q, j: [], n: '', s: 0, d: [], td: 0, pausa: 3, m: miniatura() };
    S.m.ev.push(e); ultimo = e.id; S.cur = e.id; S.clip = false; guardaM(); pinta(); const b = $(`[data-a="tag:${id}"]`); b?.classList.add('fl'); setTimeout(() => $(`[data-a="tag:${id}"]`)?.classList.remove('fl'), 180);
  },
  deshacer: () => { S.m.ev = S.m.ev.filter((e) => e.id !== ultimo); if (S.cur === ultimo) S.cur = null; ultimo = null; guardaM(); pinta(); },
  num: (n) => { const e = S.tab === 'tag' ? S.m.ev.find((x) => x.id === ultimo) : E(); if (!e) return; n = +n; e.j = e.j.includes(n) ? e.j.filter((x) => x !== n) : [...e.j, n]; guardaM(); pinta(); },
  ver: (id) => { S.tab = 'lis'; if (S.fc && S.m.ev.find((e) => e.id === id)?.c !== S.fc) S.fc = ''; verClip(id); $('.ju.on')?.scrollIntoView({ block: 'nearest' }); },
  est: (id) => { const e = S.m.ev.find((x) => x.id === id); e.s = e.s ? 0 : 1; guardaM(); pinta(); },
  borde: (k) => { const e = E(), t = video.currentTime; if (e.p !== S.k || (k === 'a' ? t > e.b - .5 : t < e.a + .5)) { aviso(k === 'a' ? 'El comienzo tiene que quedar antes del final.' : 'El final tiene que quedar después del comienzo.'); return; } e[k] = t; e.t = Math.max(e.a, Math.min(e.b, e.t)); if (e.d.length && (e.td < e.a || e.td > e.b)) aviso('El dibujo quedó afuera del corte: no se va a ver.'); else aviso(`La jugada va de ${mm(e.a)} a ${mm(e.b)}.`); S.clip = false; guardaM(); pinta(); },
  nota: () => { const e = S.tab === 'tag' ? S.m.ev.find((x) => x.id === ultimo) : E(); if (!e) return; video.pause(); hoja(`<h2>Nota</h2><textarea name="n" rows="4" maxlength="1000" placeholder="Lo que le vas a decir al equipo">${esc(e.n)}</textarea><div class="abajo"><button type="button" class="bt" data-a="cerrar">Cancelar</button><button class="bt p">Guardar</button></div>`, (f) => { e.n = f.get('n').trim(); guardaM(); pinta(); }); },
  borrar: () => { const e = E(), m = S.m; m.ev = m.ev.filter((x) => x !== e); S.cur = null; S.clip = false; if (ultimo === e.id) ultimo = null; guardaM(); pinta(); A.volver = () => { m.ev.push(e); guardar('partidos', m); $('#aviso').classList.remove('on'); pinta(); }; aviso('Jugada borrada.', '<button data-a="volver">Deshacer</button>'); },
  sinVideo: (id) => { const m = S.partidos.find((x) => x.id === id); pregunta('¿Quitar el video?', 'Las jugadas, notas y dibujos quedan. Para volver a verlas vas a tener que elegir el video de nuevo.', 'Quitar el video', async () => { for (const p of m.partes) { await V.borrarVideo(p.id); p.guardado = false; } await guardar('partidos', m); pinta(); }); },
  borraM: (id) => { const m = S.partidos.find((x) => x.id === id); pregunta('¿Borrar el partido?', `Se borran el video y ${cuantas(m.ev.length, 'jugada', 'jugadas')} de ${m.equipo} contra ${m.rival}. No se puede deshacer. El video original de tu galería no se toca.`, 'Borrar', async () => { for (const p of m.partes) await V.borrarVideo(p.id); await D.borrar('partidos', id); S.partidos = S.partidos.filter((x) => x !== m); pinta(); }); },
  borraP: (i) => { const p = S.planteles[+i]; pregunta('¿Borrar el plantel?', `${p.nombre}, ${cuantas(p.j.length, 'jugador', 'jugadores')}. Las jugadas quedan con el número.`, 'Borrar', async () => { await D.borrar('planteles', p.id); S.planteles = S.planteles.filter((x) => x !== p); if (S.p === 'plantel') S.p = 'planteles'; S.pl = null; pinta(); }); },
  verP: (i) => { Object.assign(S, { p: 'plantel', pl: S.planteles[+i], jn: null, pf: '' }); pinta(); }, jug: (n) => { S.jn = n === '' ? null : +n; S.pf = ''; pinta(); }, pf: (id) => { S.pf = S.pf === id ? '' : id; pinta(); },
  irA: async (x) => { const [mid, eid] = x.split(':'); const v = A.abrir(mid); S.vuelve = true; S.tab = 'lis'; S.cur = eid; pinta(); await v; if (S.m?.id === mid && S.cur === eid) verClip(eid); },
  linksP: () => pasarLinks(jugadasDe(S.pl, S.jn).filter(({ m, e }) => (!S.pf || e.c === S.pf) && m.partes[e.p]?.yt)),
  dibujar: () => {
    if (parte()?.yt) { video.pause(); hoja('<h2>Para dibujar hace falta el archivo</h2><p>YouTube no deja trabajar sobre su imagen. Si tenés el video en este aparato, elegilo: las jugadas que marcaste quedan. Tiene que empezar en el mismo momento que el de YouTube.</p><div class="abajo"><button type="button" class="bt" data-a="cerrar">Ahora no</button><label class="bt p">Elegir el archivo<input type="file" accept="video/*,.mp4,.mov,.m4v" data-c="reponer" hidden></label></div>'); return; }
    if (S.falta || !video.videoWidth) return; video.pause(); S.quieto = 0; let e = E(); const t = video.currentTime;
    if (!e || e.p !== S.k || t < e.a - .1 || t > e.b + .1) { A.tag(''); e = E(); S.nuevoPor = e.id; } else S.nuevoPor = null;
    const tiene = e.d.length; S.dib = { e, l: structuredClone(e.d), h: 'aro', c: COLORES[0], r: .035, pausa: e.pausa || 3, sel: -1, une: -1, hist: [], v: 0 }; if (tiene) buscar(e.td); pinta();
  },
  her: (h) => { const d = S.dib; d.h = h; d.une = -1; if (h !== 'mover') d.sel = -1; pinta(); }, pausa: (v) => { S.dib.pausa = +v; pinta(); },
  col: (c) => { const d = S.dib; d.c = c; d.une = -1; if (d.l[d.sel]) { d.hist.push(JSON.stringify(d.l)); d.l[d.sel].c = c; d.v++; } pinta(); },
  tam: (v) => { const d = S.dib; d.r = +v; if (d.l[d.sel]?.r) { d.hist.push(JSON.stringify(d.l)); d.l[d.sel].r = +v; d.v++; } pinta(); },
  cuadro: (s) => { const e = S.dib.e; buscar(Math.max(e.a, Math.min(e.b, video.currentTime + s / 25))); },
  dDes: () => { const d = S.dib; if (d.hist.length) d.l = JSON.parse(d.hist.pop()); d.sel = d.une = -1; d.v++; pinta(); }, dBor: () => { const d = S.dib; d.hist.push(JSON.stringify(d.l)); d.l.splice(d.sel, 1); d.sel = d.une = -1; d.v++; pinta(); },
  dNo: () => { const id = S.nuevoPor; S.dib = null; S.nuevoPor = null; if (id) { ultimo = id; A.deshacer(); } pinta(); },
  dSi: () => { const d = S.dib; if (!d.l.length && S.nuevoPor) { A.dNo(); return; } Object.assign(d.e, { d: d.l, td: Math.max(d.e.a, video.currentTime), pausa: d.pausa, m: miniatura() || d.e.m }); S.dib = null; S.nuevoPor = null; S.tab = 'lis'; S.cur = d.e.id; if (!lista().includes(d.e)) S.fc = S.fj = '', S.fs = false; S.clip = false; guardaM(); aviso('Dibujo guardado. El video se frena ahí cuando pasa la jugada.'); pinta(); },
  presentar: () => { const l = lista().map((e) => e.id), i = Math.max(0, l.indexOf(S.cur)); S.pres = { l, i }; $('#aviso').classList.remove('on'); verClip(l[i]); navigator.wakeLock?.request('screen').then((x) => { if (S.pres) S.luz = x; else x.release(); }, () => {}); },
  pasa: (d) => { const p = S.pres, i = p.i + +d; if (i >= 0 && i < p.l.length) { p.i = i; verClip(p.l[i]); } }, noPres: () => { S.pres = null; S.luz?.release?.(); S.luz = null; video.pause(); S.quieto = 0; pinta(); },
  grabar: (q) => hacerVideo(q === 'una' ? [E()] : lista()), parar: () => { if (grabando) grabando.parar = true; cerrar(); },
  etmas: () => { S.etq.push({ id: D.nuevoId(), n: 'Nueva', c: '#54B7E3', antes: 6, desp: 6 }); guardaEtq(); pinta(); },
  etx: (i) => { const e = S.etq[+i], n = S.partidos.reduce((s, m) => s + m.ev.filter((x) => x.c === e.id).length, 0), q = () => { S.etq = S.etq.filter((x) => x !== e); guardaEtq(); pinta(); }; if (n) pregunta(`¿Quitar «${e.n}»?`, `La usan ${cuantas(n, 'jugada', 'jugadas')}. No se borran: quedan como «Momento».`, 'Quitar', q); else q(); },
  copia: () => entregar(new File([JSON.stringify({ app: 'cabina-campo', v: 1, partidos: S.partidos, planteles: S.planteles, etiquetas: S.etq })], `Cabina Campo - copia ${hoy()}.json`, { type: 'application/json' })),
};
const guardaEtq = () => guardar('ajustes', { id: 'etiquetas', v: S.etq });
const cambios = {
  cat: (n) => { S.cat = n.value; pinta(); }, fc: (n) => { S.fc = n.value; pinta(); }, fj: (n) => { S.fj = n.value; pinta(); }, tipo: (n) => { E().c = n.value; if (S.fc) S.fc = n.value; guardaM(); pinta(); },
  archivos: (n) => { if (n.files.length) archivos = [...n.files].sort((a, b) => a.name.localeCompare(b.name, 'es', { numeric: true })); $('#arch').innerHTML = elegidos(); },
  reponer: async (n) => {
    const f = n.files[0], m = S.m; if (!f) return; let p = parte();
    if (!p) { p = { id: D.nuevoId(), archivo: f.name, peso: f.size, dur: 0, guardado: false }; m.partes.push(p); } else if (!p.yt && p.peso !== f.size && m.ev.length && S.falta !== 'mal') aviso('No es el mismo archivo de antes: fijate que las jugadas caigan en su lugar.');
    if (p.yt) { delete p.yt; aviso('Listo, ahora usa el archivo. Fijate que las jugadas caigan en su lugar.'); }
    cerrar(); Object.assign(p, { archivo: f.name, peso: f.size, guardado: false }); S.srcDe = null; await guardar('partidos', m); await V.traer(p, f, alCopiar(m, p)); if (S.m === m) await abrirParte(S.k); pinta();
  },
  etc: (n, i) => { S.etq[i].c = n.value; guardaEtq(); }, etn: (n, i) => { const v = n.value.trim(); if (v) { S.etq[i].n = v; guardaEtq(); } else n.value = S.etq[i].n; },
  eta: (n, i) => { S.etq[i].antes = n.value = Math.max(0, Math.min(60, Math.round(+n.value) || 0)); guardaEtq(); }, etd: (n, i) => { S.etq[i].desp = n.value = Math.max(1, Math.min(60, Math.round(+n.value) || 1)); guardaEtq(); },
  traer: async (n) => {
    let c = null; try { c = D.revisarCopia(JSON.parse(await n.files[0].text())); } catch { /* se avisa abajo */ } n.value = '';
    if (!c) { aviso('Ese archivo no es una copia de Cabina Campo.'); return; }
    const nm = c.partidos.filter((x) => !S.partidos.some((m) => m.id === x.id)), np = c.planteles.filter((x) => !S.planteles.some((p) => p.id === x.id)), ne = c.etiquetas.filter((x) => !S.etq.some((e) => e.id === x.id));
    for (const m of nm) await guardar('partidos', m); for (const p of np) await guardar('planteles', p); S.partidos.push(...nm); S.planteles.push(...np); S.etq.push(...ne); if (ne.length) guardaEtq();
    aviso(`${cuantas(nm.length, 'partido nuevo', 'partidos nuevos')} y ${cuantas(np.length, 'plantel nuevo', 'planteles nuevos')}. Lo que ya tenías no se tocó.`); pinta();
  },
};
document.addEventListener('click', (ev) => { const n = ev.target.closest('[data-a]'); if (!n || n.disabled) return; const [a, ...x] = n.dataset.a.split(':'); A[a]?.(x.join(':')); });
document.addEventListener('change', (ev) => { const k = ev.target.dataset?.c; if (!k) return; const [a, i] = k.split(':'); cambios[a]?.(ev.target, +i); });
{ // correr la línea de tiempo con el dedo
  let va = null; const mover = (ev) => { const b = va.getBoundingClientRect(); buscar((ev.clientX - b.left) / b.width * (parte()?.dur || 0)); };
  document.addEventListener('pointerdown', (ev) => { const n = ev.target.closest('[data-regla]'); if (n && !S.dib) { va = n; S.clip = false; mover(ev); } });
  document.addEventListener('pointermove', (ev) => { if (va?.isConnected) mover(ev); }); for (const x of ['pointerup', 'pointercancel']) document.addEventListener(x, () => { va = null; });
}
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') { if (grabando) A.parar(); else if (hojaA) cerrar(); else if (S.pres) A.noPres(); return; }
  if (S.p !== 'partido' || hojaA || ev.target.matches('input,textarea,select') || ev.metaKey || ev.ctrlKey) return;
  const f = { ' ': () => !S.dib && A.play(), ArrowLeft: () => (S.dib ? A.cuadro(-1) : S.pres ? A.pasa(-1) : A.mover(-5)), ArrowRight: () => (S.dib ? A.cuadro(1) : S.pres ? A.pasa(1) : A.mover(5)) }[ev.key];
  if (f) { ev.preventDefault(); f(); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden && grabando) { A.parar(); aviso('Se cortó el armado del video porque saliste de la app. Probá de nuevo sin salir.'); } });
addEventListener('beforeunload', (ev) => { if (V.copias.size || grabando) ev.preventDefault(); });

(async () => {
  try {
    [S.partidos, S.planteles] = await Promise.all([D.todos('partidos'), D.todos('planteles')]); S.etq = (await D.leer('ajustes', 'etiquetas'))?.v || structuredClone(D.ETIQUETAS);
    pinta();
  } catch { $('#app').innerHTML = '<div class="vacio"><h2>No se pueden guardar datos</h2><p>Si estás en una pestaña privada, abrila en una común.</p></div>'; }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
