// Arma un video con una o varias jugadas, con sus dibujos. Se graba a medida que se reproduce: tarda lo que duran los clips.
import { pintar } from './dibujo.js';
export const tipoVideo = () => (typeof MediaRecorder === 'undefined' ? '' : ['video/mp4;codecs=avc1.42E01F', 'video/mp4', 'video/webm;codecs=vp8', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t)) || '');
const esperar = (v, ev, ms = 15000) => new Promise((si, no) => {
  const fin = (f, x) => { clearTimeout(r); v.removeEventListener(ev, bien); v.removeEventListener('error', mal); f(x); }, bien = () => fin(si), mal = () => fin(no, new Error('No se pudo leer el video'));
  const r = setTimeout(mal, ms); v.addEventListener(ev, bien); v.addEventListener('error', mal);
});
/** jugadas: [{ url, a, b, d, td, pausa, titulo, sub }]. control.parar corta. alAvanzar(0..1). Devuelve un Blob, o null si se cortó. */
export async function grabar(jugadas, alAvanzar, control) {
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto';
  const lienzo = document.createElement('canvas'), ctx = lienzo.getContext('2d', { alpha: false });
  let url = '', gra, fin, cinta; const partes = [], total = jugadas.reduce((s, j) => s + j.b - j.a + (j.d?.length ? j.pausa : 0), 0); let hecho = 0;
  try {
    for (const j of jugadas) {
      if (control.parar) break;
      if (gra?.state === 'recording') gra.pause();
      if (url !== j.url) { url = v.src = j.url; v.load(); if (v.readyState < 1) await esperar(v, 'loadedmetadata'); }
      const listo = esperar(v, 'seeked'); v.currentTime = Math.max(0.01, j.a); await listo;
      if (!gra) {
        const e = Math.min(1, 1280 / v.videoWidth); lienzo.width = Math.round(v.videoWidth * e / 2) * 2; lienzo.height = Math.round(v.videoHeight * e / 2) * 2;
        ctx.fillRect(0, 0, lienzo.width, lienzo.height);
        cinta = lienzo.captureStream(30); gra = new MediaRecorder(cinta, { mimeType: tipoVideo(), videoBitsPerSecond: 6e6 });
        gra.ondataavailable = (x) => x.data.size && partes.push(x.data);
        fin = new Promise((si, no) => { gra.onstop = si; gra.onerror = () => no(new Error('No se pudo grabar')); });
      }
      const W = lienzo.width, H = lienzo.height, r = { x: 0, y: 0, w: W, h: H }, e = Math.min(W / v.videoWidth, H / v.videoHeight), vw = v.videoWidth * e, vh = v.videoHeight * e;
      const caja = { x: (W - vw) / 2, y: (H - vh) / 2, w: vw, h: vh };
      const cuadro = () => {
        ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.drawImage(v, caja.x, caja.y, vw, vh);
        const h = W * .0185; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = `600 ${h}px Poppins, sans-serif`;
        const w1 = ctx.measureText(j.titulo).width; ctx.font = `500 ${h * .85}px Inter, sans-serif`; const w2 = j.sub ? ctx.measureText(j.sub).width + h * .7 : 0;
        ctx.fillStyle = 'rgba(16,19,23,.86)'; ctx.fillRect(h, r.h - h * 3, w1 + w2 + h * 1.4, h * 2); ctx.fillStyle = j.color; ctx.fillRect(h, r.h - h * 3, h * .22, h * 2);
        if (j.sub) { ctx.fillStyle = '#B9C0CA'; ctx.fillText(j.sub, h * 2.4 + w1, r.h - h * 1.96); }
        ctx.font = `600 ${h}px Poppins, sans-serif`; ctx.fillStyle = '#fff'; ctx.fillText(j.titulo, h * 1.75, r.h - h * 1.95);
      };
      await v.play(); if (gra.state === 'inactive') gra.start(1000); else gra.resume();
      const base = hecho; let quieto = 0, dado = !j.d?.length, ult = performance.now(), sin = 0, antes = -1;
      await new Promise((si, no) => {
        const paso = () => {
          const ahora = performance.now(), t = v.currentTime; ult = ahora;
          if (control.parar) { v.pause(); return si(); }
          if (quieto) {
            const s = (ahora - quieto) / 1000; cuadro(); pintar(ctx, caja, j.d, s / .6);
            if (s >= j.pausa) { quieto = 0; dado = true; v.play().catch(no); }
            alAvanzar((base + t - j.a + Math.min(s, j.pausa)) / total);
          } else {
            cuadro();
            if (!dado && t >= j.td) { v.pause(); quieto = ahora; }
            else if (t >= j.b || v.ended) { v.pause(); hecho = base + j.b - j.a + (j.d?.length ? j.pausa : 0); return si(); }
            if (t === antes) { if (!sin) sin = ahora; else if (ahora - sin > 12000) return no(new Error('El video se frenó')); } else { sin = 0; antes = t; }
            alAvanzar((base + t - j.a + (dado && j.d?.length ? j.pausa : 0)) / total);
          }
          setTimeout(paso, 1000 / 30 - 2);
        };
        paso();
      });
    }
    if (!gra) return null;
    if (gra.state !== 'inactive') gra.stop();
    await fin;
    return control.parar ? null : new Blob(partes, { type: gra.mimeType.split(';')[0] });
  } finally { v.pause(); v.removeAttribute('src'); v.load(); cinta?.getTracks().forEach((t) => t.stop()); }
}
