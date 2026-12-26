// Los videos del aparato. Se elige un archivo, se puede usar enseguida, y mientras tanto se copia adentro de la app.
export const abiertos = new Map(); // id de la parte -> { url }: lo que se está usando en esta sesión
export const copias = new Map();   // id de la parte -> { va, obrero }

const poner = (id, archivo) => { const v = abiertos.get(id); if (v) URL.revokeObjectURL(v.url); const url = URL.createObjectURL(archivo); abiertos.set(id, { url }); return url; };

export async function buscar(parte) {
  if (abiertos.has(parte.id)) return abiertos.get(parte.id).url;
  if (!parte.guardado) return null;
  try {
    const f = await (await (await navigator.storage.getDirectory()).getFileHandle(parte.id)).getFile();
    return f.size === parte.peso ? poner(parte.id, f) : null;
  } catch { return null; }
}
export async function espacio() {
  try { const { usage = 0, quota = 0 } = await navigator.storage.estimate(); return { usado: usage, total: quota }; } catch { return { usado: 0, total: 0 }; }
}
/** Abre el archivo y arranca la copia. alCambiar(estado) recibe {va}, {listo} o {error}. */
export async function traer(parte, archivo, alCambiar) {
  poner(parte.id, archivo);
  const { usado, total } = await espacio();
  if (!navigator.storage?.getDirectory || (total && total - usado < archivo.size * 1.02)) { alCambiar({ error: 'QuotaExceededError' }); return; }
  navigator.storage.persist?.().catch(() => {});
  const obrero = new Worker(new URL('copiar.js', import.meta.url)), c = { va: 0, obrero };
  copias.set(parte.id, c);
  const fin = async (x) => { obrero.terminate(); copias.delete(parte.id); if (x.error) await quitarArchivo(parte.id); alCambiar(x); };
  obrero.onmessage = ({ data }) => { if (data.va != null) { c.va = data.va; alCambiar(data); } else fin(data); };
  obrero.onerror = () => fin({ error: 'Error' });
  obrero.postMessage({ archivo, id: parte.id });
}
async function quitarArchivo(id) { try { await (await navigator.storage.getDirectory()).removeEntry(id); } catch { /* no estaba */ } }
export async function borrarVideo(id) {
  copias.get(id)?.obrero.terminate(); copias.delete(id);
  const v = abiertos.get(id); if (v) URL.revokeObjectURL(v.url); abiertos.delete(id);
  await quitarArchivo(id);
}
