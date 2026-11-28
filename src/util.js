// Pequenas funções usadas em várias telas.

export const $ = s => document.querySelector(s);

/** Escapa texto digitado pelo usuário antes de colocar no HTML. */
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let timer;
/** Mensagem curta na parte de baixo da tela. */
export function aviso(texto) {
  const el = $('#toast');
  el.textContent = texto; el.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => { el.hidden = true; }, 3200);
}
