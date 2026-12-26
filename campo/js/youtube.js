// Un partido que está en YouTube. Se ve con el reproductor oficial; acá se lo maneja como si fuera un <video>,
// para que etiquetar y ver jugadas funcione igual. No se dibuja encima ni se graba: YouTube no lo permite.

/** Todos los videos que haya en un texto: sirve pegar uno o dos links juntos. */
export function idsDe(texto) {
  const ids = [];
  for (const [, id] of String(texto).matchAll(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:(?:shorts|live|embed|v)\/|watch\?(?:[^\s#]*&)?v=))([\w-]{11})(?![\w-])/g)) if (!ids.includes(id)) ids.push(id);
  return ids;
}
export const linkA = (id, t) => `https://youtu.be/${id}?t=${Math.max(0, Math.floor(t))}`;
export const tapaDe = (id) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;

let api;
const cargar = () => api ??= new Promise((si, no) => {
  const n = document.createElement('script'), mal = () => { clearTimeout(r); n.remove(); api = null; no(new Error('red')); }, r = setTimeout(mal, 12000);
  window.onYouTubeIframeAPIReady = () => { clearTimeout(r); si(window.YT); };
  n.src = 'https://www.youtube.com/iframe_api'; n.onerror = mal; document.head.append(n);
});

export class VideoYT extends EventTarget {
  constructor(lugar, id, mudo) {
    super();
    Object.assign(this, { estado: -1, listo: false, muerto: false, seeking: false, error: '', videoWidth: 16, videoHeight: 9, crudo: 0, desde: 0, vel: 1, mudo });
    lugar.innerHTML = '<div></div>';
    cargar().then((YT) => {
      if (this.muerto) return;
      this.yt = new YT.Player(lugar.firstChild, {
        width: '100%', height: '100%', videoId: id, host: 'https://www.youtube-nocookie.com',
        playerVars: { playsinline: 1, controls: 0, disablekb: 1, fs: 0, rel: 0, mute: mudo ? 1 : 0, origin: location.origin },
        events: {
          onReady: () => this.arranca(),
          onStateChange: ({ data }) => this.cambia(data),
          onError: ({ data }) => this.falla(data === 101 || data === 150 ? 'bloqueado' : data === 100 ? 'noesta' : 'mal'),
        },
      });
    }).catch(() => this.falla('red'));
  }
  avisa(n) { if (!this.muerto) this.dispatchEvent(new Event(n)); }
  falla(e) { this.error = e; this.avisa('error'); }
  async arranca() { // la duración puede tardar un poco más que el reproductor
    for (let i = 0; i < 20 && !this.muerto && !this.yt.getDuration(); i++) await new Promise((r) => setTimeout(r, 150));
    if (this.muerto || this.error) return;
    this.listo = true; this.yt.setPlaybackRate(this.vel); this.avisa('loadedmetadata');
  }
  cambia(e) {
    const andaba = !this.paused; this.crudo = this.yt.getCurrentTime() || 0; this.desde = performance.now(); this.estado = e;
    if (andaba !== !this.paused) this.avisa(this.paused ? 'pause' : 'play');
    if (!andaba && e === 1 && this.duration) this.avisa('durationchange');
  }
  get readyState() { return this.listo ? 4 : 0; }
  get duration() { return this.listo ? this.yt.getDuration() || 0 : 0; }
  get paused() { return this.estado !== 1 && this.estado !== 3; }
  get ended() { return this.estado === 0; }
  /** YouTube avisa el tiempo cada un cuarto de segundo: en el medio se calcula. */
  get currentTime() {
    if (!this.listo) return 0;
    if (this.seeking) return this.meta;
    const t = this.yt.getCurrentTime() || 0, ahora = performance.now();
    if (t !== this.crudo) { this.crudo = t; this.desde = ahora; }
    return this.estado === 1 ? t + Math.min(.4, (ahora - this.desde) / 1000) * this.vel : t;
  }
  set currentTime(t) {
    if (!this.listo) return;
    this.meta = t; this.seeking = true; this.yt.seekTo(t, true); clearInterval(this.reloj);
    const ini = performance.now();
    this.reloj = setInterval(() => {
      const x = this.yt.getCurrentTime() || 0;
      if (Math.abs(x - t) > 1 && performance.now() - ini < 4000) return;
      clearInterval(this.reloj); this.seeking = false; this.crudo = x; this.desde = performance.now(); this.avisa('seeked');
    }, 60);
  }
  async play() { if (this.listo) this.yt.playVideo(); }
  pause() { if (this.listo) this.yt.pauseVideo(); }
  get playbackRate() { return this.vel; }
  set playbackRate(v) { if (v !== this.vel || !this.listo) { this.vel = v; if (this.listo) this.yt.setPlaybackRate(v); } }
  get muted() { return this.mudo; }
  set muted(v) { this.mudo = v; if (this.listo) this.yt[v ? 'mute' : 'unMute'](); }
  sacar() { this.muerto = true; clearInterval(this.reloj); try { this.yt?.destroy(); } catch { /* ya no estaba */ } }
}
