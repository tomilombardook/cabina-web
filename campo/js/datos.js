// Lo que se guarda en el aparato: partidos (con sus jugadas), planteles y ajustes. Los videos van aparte, en videos.js.
let base;
const abrir = () => base ??= new Promise((si, no) => {
  const p = indexedDB.open('cabina-campo', 1);
  p.onupgradeneeded = () => ['partidos', 'planteles', 'ajustes'].forEach((n) => p.result.createObjectStore(n, { keyPath: 'id' }));
  p.onsuccess = () => si(p.result);
  p.onerror = () => { base = null; no(p.error); };
});
async function con(caja, modo, f) {
  const t = (await abrir()).transaction(caja, modo);
  const r = f(t.objectStore(caja));
  return new Promise((si, no) => { t.oncomplete = () => si(r.result); t.onerror = t.onabort = () => no(t.error); });
}
export const todos = (caja) => con(caja, 'readonly', (c) => c.getAll());
export const leer = (caja, id) => con(caja, 'readonly', (c) => c.get(id));
export const guardar = (caja, x) => con(caja, 'readwrite', (c) => c.put(x));
export const borrar = (caja, id) => con(caja, 'readwrite', (c) => c.delete(id));

export const ETIQUETAS = [['Salida', '#4C93D6'], ['Progresión', '#3FAFA8'], ['Ataque posicional', '#5DB460'], ['Centro', '#9CCB6B'], ['Remate', '#36B37E'],
  ['Presión alta', '#E5484D'], ['Recuperación', '#F2C230'], ['Pérdida', '#C2566A'], ['Transición', '#EF8B4A'], ['Pelota parada', '#9582D9']]
  .map(([n, c], i) => ({ id: 'e' + i, n, c, antes: 6, desp: 6 }));
export const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const claveEquipo = (nombre, cat) => (nombre + '|' + (cat || '')).trim().toLowerCase();

/** Una copia que venga de un archivo: se queda solo con lo que la app entiende. Devuelve null si no es una copia de Cabina Campo. */
export function revisarCopia(x) {
  if (x?.app !== 'cabina-campo' || !Array.isArray(x.partidos)) return null;
  const txt = (v, n = 200) => (typeof v === 'string' ? v.slice(0, n) : '');
  const num = (v, d = 0) => (Number.isFinite(v) ? v : d);
  const color = (v) => (/^#[0-9a-f]{6}$/i.test(v) ? v : '#54B7E3');
  const id = (v) => (/^[\w-]{1,40}$/.test(v) ? v : nuevoId());
  const lista = (v) => (Array.isArray(v) ? v : []);
  const punto = (p) => [num(p?.[0]), num(p?.[1])];
  const numeros = (v) => lista(v).filter((n) => Number.isInteger(n) && n > 0 && n < 100);
  const jug = (v) => lista(v).filter((j) => Number.isInteger(j?.n) && j.n > 0 && j.n < 100).map((j) => ({ n: j.n, nombre: txt(j.nombre, 60) }));
  return {
    partidos: x.partidos.map((m) => ({
      id: id(m.id), equipo: txt(m.equipo) || 'Mi equipo', rival: txt(m.rival) || 'Rival', cat: txt(m.cat), propio: m.propio !== false, fecha: /^\d{4}-\d\d-\d\d$/.test(m.fecha) ? m.fecha : '',
      comp: txt(m.comp), res: txt(m.res, 12), creado: num(m.creado, Date.now()),
      // el video no viene en la copia: la parte estrena nombre, así nunca toca el video de otro partido
      partes: lista(m.partes).map((p) => ({ id: nuevoId(), nombre: txt(p.nombre), archivo: txt(p.archivo), peso: num(p.peso), dur: num(p.dur), guardado: false, ...(/^[\w-]{11}$/.test(p.yt) ? { yt: p.yt } : {}) })),
      ev: lista(m.ev).map((e) => ({ id: id(e.id), p: Math.max(0, Math.trunc(num(e.p))), t: num(e.t), a: num(e.a), b: num(e.b), c: id(e.c), q: e.q ? 1 : 0, j: numeros(e.j), n: txt(e.n, 1000), s: e.s ? 1 : 0,
        m: /^data:image\/jpeg;base64,[\w+/=]+$/.test(e.m) ? e.m : '', td: num(e.td), pausa: num(e.pausa, 3),
        d: lista(e.d).filter((d) => ['aro', 'foco', 'flecha', 'pase', 'union', 'zona', 'cartel'].includes(d?.h) && lista(d.p).length).map((d) => ({ h: d.h, c: color(d.c), r: num(d.r, .035), s: txt(d.s, 60), p: d.p.map(punto) })) })),
    })),
    planteles: lista(x.planteles).map((p) => ({ id: txt(p.id), nombre: txt(p.nombre), cat: txt(p.cat), propio: p.propio !== false, j: jug(p.j) })).filter((p) => p.id && p.nombre),
    etiquetas: lista(x.etiquetas).map((e) => ({ id: id(e.id), n: txt(e.n, 40), c: color(e.c), antes: num(e.antes, 6), desp: num(e.desp, 6) })).filter((e) => e.n),
  };
}
