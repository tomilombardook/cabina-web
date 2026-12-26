// Copia el video al espacio de la app, de a pedazos, para no llenar la memoria del iPad.
onmessage = async ({ data: { archivo, id } }) => {
  let acceso;
  try {
    const h = await (await navigator.storage.getDirectory()).getFileHandle(id, { create: true });
    acceso = await h.createSyncAccessHandle();
    acceso.truncate(0);
    const paso = 8 << 20;
    for (let i = 0; i < archivo.size; i += paso) {
      const b = new Uint8Array(await archivo.slice(i, i + paso).arrayBuffer());
      if (acceso.write(b, { at: i }) !== b.length) throw new DOMException('sin lugar', 'QuotaExceededError');
      postMessage({ va: Math.min(1, (i + b.length) / archivo.size) });
    }
    acceso.flush(); acceso.close();
    postMessage({ listo: true });
  } catch (e) {
    try { acceso?.close(); } catch { /* ya estaba cerrado */ }
    postMessage({ error: e.name });
  }
};
