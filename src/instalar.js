// Botão "Instalar na tela inicial" (Android/Chrome/Edge) e dica para iPhone.

let pedido = null;
const ouvintes = new Set();
const avisar = () => ouvintes.forEach(fn => { try { fn(); } catch (e) { /* tela fechada */ } });

window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); pedido = e; avisar(); });
window.addEventListener('appinstalled', () => { pedido = null; avisar(); });

export const aoMudar = fn => { ouvintes.clear(); ouvintes.add(fn); };

const instalado = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
const ehIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

/** 'instalado' | 'disponivel' | 'ios' | 'manual' */
export function situacao() {
  if (instalado()) return 'instalado';
  if (pedido) return 'disponivel';
  if (ehIOS()) return 'ios';
  return 'manual';
}

export async function instalar() {
  if (!pedido) return;
  pedido.prompt();
  try { await pedido.userChoice; } catch (e) { /* ignora */ }
  pedido = null; avisar();
}
