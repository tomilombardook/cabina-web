// Los dibujos sobre el cuadro parado. Los puntos van de 0 a 1 sobre el video, así sirven en cualquier tamaño.
// Un trazo: { h: herramienta, c: color, p: [[x, y]…], r: radio, s: texto }
export const HERRAMIENTAS = [
  ['aro', 'Aro', 'Tocá los pies del jugador.'],
  ['foco', 'Spotlight', 'Tocá los pies del jugador: oscurece el resto.'],
  ['union', 'Unir', 'Tocá un jugador y después el otro. Seguí con el próximo.'],
  ['flecha', 'Flecha', 'Arrastrá el dedo por donde va.'],
  ['pase', 'Pase', 'Arrastrá desde el que pasa hasta el que recibe.'],
  ['zona', 'Zona', 'Arrastrá sobre el pasto. Con Mover corregís las esquinas.'],
  ['cartel', 'Cartel', 'Tocá arriba del jugador y escribí.'],
  ['mover', 'Mover', 'Arrastrá un dibujo, o uno de sus puntos.'],
];
export const COLORES = ['#54B7E3', '#F2C230', '#E5484D', '#FFFFFF'];
let sombra;
const PI2 = Math.PI * 2;
const alfa = (c, a) => c + Math.round(a * 255).toString(16).padStart(2, '0');
const suave = (k) => 1 - (1 - k) ** 3;

/** Una flecha o un pase, cortado en lo que ya se dibujó (k de 0 a 1). Las distancias son en píxeles. */
function camino(p, k) {
  const L = [0];
  for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const hasta = L.at(-1) * k, q = [p[0]];
  for (let i = 1; i < p.length; i++) {
    if (L[i] <= hasta) { q.push(p[i]); continue; }
    const f = (hasta - L[i - 1]) / (L[i] - L[i - 1] || 1);
    q.push([p[i - 1][0] + (p[i][0] - p[i - 1][0]) * f, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f]);
    break;
  }
  return q;
}
function linea(ctx, q) {
  ctx.beginPath(); ctx.moveTo(...q[0]);
  for (let i = 1; i < q.length - 1; i++) ctx.quadraticCurveTo(...q[i], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2);
  ctx.lineTo(...q.at(-1));
}
const arcoDe = ([a, b]) => { // el pase va por arriba, más alto cuanto más largo
  const h = Math.hypot(b[0] - a[0], b[1] - a[1]) * .28;
  return Array.from({ length: 25 }, (_, i) => { const u = i / 24; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - h * 4 * u * (1 - u)]; });
};
function punta(ctx, q, g, c) {
  const b = q.at(-1); let a = q[0];
  for (let i = q.length - 2; i >= 0; i--) if (Math.hypot(b[0] - q[i][0], b[1] - q[i][1]) > g * 2.5) { a = q[i]; break; }
  const an = Math.atan2(b[1] - a[1], b[0] - a[0]), l = g * 4.4;
  ctx.beginPath(); ctx.moveTo(b[0] + Math.cos(an) * g * 1.6, b[1] + Math.sin(an) * g * 1.6);
  ctx.lineTo(b[0] - Math.cos(an - .5) * l, b[1] - Math.sin(an - .5) * l); ctx.lineTo(b[0] - Math.cos(an + .5) * l, b[1] - Math.sin(an + .5) * l);
  ctx.closePath(); ctx.fillStyle = c; ctx.fill();
}
function aro(ctx, [x, y], rx, c, k) {
  const ry = rx * .34, g = rx * .2, de = -Math.PI * .28, a = de, b = de + (PI2 - Math.PI * .44) * k; // atrás queda abierto: ahí están las piernas
  const vuelta = (dy, col, w) => { ctx.beginPath(); ctx.ellipse(x, y + dy, rx, ry, 0, a, b); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); };
  ctx.lineCap = 'butt';
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, PI2); ctx.fillStyle = alfa(c, .22 * k); ctx.fill();
  vuelta(g * .75, '#0007', g * 1.1); vuelta(g * .35, '#8d97a3', g); vuelta(0, '#fff', g); vuelta(0, c, g * .42);
}
export function pintar(ctx, r, trazos, k = 1, sel = -1) {
  const P = (p) => [r.x + p[0] * r.w, r.y + p[1] * r.h], g = r.w * .0042;
  k = suave(Math.min(1, Math.max(0, k)));
  ctx.save(); ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip(); ctx.lineJoin = 'round';
  const luces = trazos.filter((t) => t.h === 'foco');
  if (luces.length) { // lo oscuro se arma aparte: así dos luces que se cruzan no se tapan
    const m = ctx.getTransform(), o = sombra ??= document.createElement('canvas'), oc = o.getContext('2d');
    if (o.width !== ctx.canvas.width || o.height !== ctx.canvas.height) { o.width = ctx.canvas.width; o.height = ctx.canvas.height; }
    oc.setTransform(1, 0, 0, 1, 0, 0); oc.globalCompositeOperation = 'source-over'; oc.clearRect(0, 0, o.width, o.height);
    oc.setTransform(m); oc.fillStyle = `rgba(4,8,12,${.62 * k})`; oc.fillRect(r.x, r.y, r.w, r.h); oc.globalCompositeOperation = 'destination-out'; oc.fillStyle = '#000';
    for (const t of luces) { const [x, y] = P(t.p[0]), rx = t.r * r.w * 1.15; oc.beginPath(); oc.moveTo(x + rx * .62, r.y); oc.lineTo(x + rx, y); oc.ellipse(x, y, rx, rx * .34, 0, 0, Math.PI); oc.lineTo(x - rx * .62, r.y); oc.closePath(); oc.fill(); }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(o, 0, 0); ctx.setTransform(m);
    for (const t of luces) { const [x, y] = P(t.p[0]), rx = t.r * r.w * 1.15, l = ctx.createLinearGradient(0, r.y, 0, y); l.addColorStop(0, `rgba(255,255,255,${.3 * k})`); l.addColorStop(1, `rgba(255,255,255,${.06 * k})`);
      ctx.beginPath(); ctx.moveTo(x + rx * .62, r.y); ctx.lineTo(x + rx, y); ctx.ellipse(x, y, rx, rx * .34, 0, 0, Math.PI); ctx.lineTo(x - rx * .62, r.y); ctx.closePath(); ctx.fillStyle = l; ctx.fill(); }
  }
  for (const t of trazos) if (t.h === 'zona') {
    const q = t.p.map(P), en = (u, v) => { const a = q[0], b = q[1], c = q[2], d = q[3]; return [0, 1].map((i) => (a[i] * (1 - u) + b[i] * u) * (1 - v) + (d[i] * (1 - u) + c[i] * u) * v); };
    const marco = () => { ctx.beginPath(); q.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.closePath(); };
    ctx.globalAlpha = k; marco(); ctx.fillStyle = alfa(t.c, .3); ctx.fill();
    for (let i = 0; i < 6; i += 2) { ctx.beginPath(); [[i / 6, 0], [(i + 1) / 6, 0], [(i + 1) / 6, 1], [i / 6, 1]].forEach(([u, v], n) => (n ? ctx.lineTo(...en(u, v)) : ctx.moveTo(...en(u, v)))); ctx.fillStyle = alfa(t.c, .16); ctx.fill(); }
    marco(); ctx.strokeStyle = '#fff'; ctx.lineWidth = g * .9; ctx.stroke(); ctx.globalAlpha = 1;
  }
  for (const t of trazos) if (t.h === 'union') {
    const q = camino(t.p.map(P), k), ry = t.r * r.w * .34;
    if (q.length > 1) for (const [dy, c, w] of [[g, '#0007', 2.2], [0, '#fff', 1.9], [0, t.c, 1.1]]) { ctx.beginPath(); q.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1] + dy) : ctx.moveTo(p[0], p[1] + dy))); ctx.strokeStyle = c; ctx.lineWidth = g * w; ctx.stroke(); }
    t.p.forEach((p) => aro(ctx, P(p), ry / .34, t.c, k));
  }
  for (const t of trazos) if (t.h === 'aro' || t.h === 'foco') aro(ctx, P(t.p[0]), t.r * r.w, t.c, k);
  for (const t of trazos) if ((t.h === 'flecha' || t.h === 'pase') && t.p.length > 1 && k > .02) {
    const p = t.p.map(P), q = camino(t.h === 'pase' ? arcoDe([p[0], p.at(-1)]) : p, k);
    ctx.lineCap = t.h === 'pase' ? 'butt' : 'round';
    if (t.h === 'pase') { ctx.beginPath(); ctx.moveTo(...p[0]); ctx.lineTo(...p.at(-1)); ctx.strokeStyle = '#0005'; ctx.lineWidth = g * 1.4; ctx.stroke(); }
    ctx.save(); ctx.translate(0, g * .9); linea(ctx, q); ctx.strokeStyle = '#0008'; ctx.lineWidth = g * 2.4; if (t.h === 'flecha') ctx.stroke(); ctx.restore();
    if (t.h === 'pase') ctx.setLineDash([g * 4, g * 2.2]);
    linea(ctx, q); ctx.strokeStyle = t.c; ctx.lineWidth = g * 2; ctx.stroke(); ctx.setLineDash([]);
    punta(ctx, q, g * 1.5, t.c);
  }
  for (const t of trazos) if (t.h === 'cartel' && t.s) {
    const [x, y] = P(t.p[0]), h = r.w * .024; ctx.font = `600 ${h}px Poppins, sans-serif`; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
    const w = ctx.measureText(t.s).width + h * 1.2, cy = y - h * 1.5; ctx.globalAlpha = k;
    ctx.fillStyle = '#101317'; ctx.fillRect(x - w / 2, cy - h * .8, w, h * 1.6); ctx.fillStyle = t.c; ctx.fillRect(x - w / 2, cy - h * .8, h * .16, h * 1.6);
    ctx.beginPath(); ctx.moveTo(x - h * .4, cy + h * .78); ctx.lineTo(x + h * .4, cy + h * .78); ctx.lineTo(x, cy + h * 1.3); ctx.fillStyle = '#101317'; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText(t.s, x + h * .08, cy + h * .06); ctx.globalAlpha = 1;
  }
  if (trazos[sel]) for (const p of asas(trazos[sel])) { ctx.beginPath(); ctx.arc(...P(p), Math.max(6, g * 2), 0, PI2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#101317'; ctx.lineWidth = 2; ctx.stroke(); }
  ctx.restore();
}
const asas = (t) => (t.h === 'flecha' ? [t.p[0], t.p.at(-1)] : t.p);

/** Qué hay bajo el dedo: { i: trazo, a: punto o -1 para moverlo entero }. asp = ancho / alto del video. */
export function tocar(trazos, [x, y], asp, sel = -1) {
  const d = (p) => Math.hypot(p[0] - x, (p[1] - y) / asp), orden = trazos.map((_, i) => i).reverse();
  if (sel >= 0) orden.unshift(...orden.splice(orden.indexOf(sel), 1));
  for (const i of orden) { const t = trazos[i]; if (t.p.length > 1) { const a = t.p.findIndex((p) => (t.h !== 'flecha' || p === t.p[0] || p === t.p.at(-1)) && d(p) < .028); if (a >= 0) return { i, a }; } }
  for (const i of orden) {
    const t = trazos[i];
    if (t.h === 'zona') { let den = false; for (let a = 0, b = 3; a < 4; b = a++) { const [x1, y1] = t.p[a], [x2, y2] = t.p[b]; if ((y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1) den = !den; } if (den) return { i, a: -1 }; continue; }
    if (t.p.length === 1) { const c = t.h === 'cartel' ? [t.p[0][0], t.p[0][1] - .036 * asp] : t.p[0]; if (d(c) < Math.max(.035, t.r || 0)) return { i, a: -1 }; continue; }
    for (let a = 1; a < t.p.length; a++) { const [x1, y1] = t.p[a - 1], [x2, y2] = t.p[a], dx = x2 - x1, dy = (y2 - y1) / asp, u = Math.max(0, Math.min(1, ((x - x1) * dx + ((y - y1) / asp) * dy) / (dx * dx + dy * dy || 1))); if (d([x1 + (x2 - x1) * u, y1 + (y2 - y1) * u]) < .025) return { i, a: -1 }; }
  }
  return null;
}
export const zonaDe = (a, b) => { const x1 = Math.min(a[0], b[0]), x2 = Math.max(a[0], b[0]), y1 = Math.min(a[1], b[1]), y2 = Math.max(a[1], b[1]), e = (x2 - x1) * .1; return [[x1 + e, y1], [x2 - e, y1], [x2, y2], [x1, y2]]; };
