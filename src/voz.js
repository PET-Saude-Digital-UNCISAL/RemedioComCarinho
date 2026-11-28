// ============================================================
// voz.js — leitura em voz alta (Web Speech API, gratuita,
// já vem no navegador). Usa voz em português do Brasil.
// ============================================================

export const podeFalar = 'speechSynthesis' in window;

let falando = false;
const ouvintes = new Set();
const avisar = () => ouvintes.forEach(fn => fn(falando));

/** Registra uma função chamada sempre que a voz começa ou para. */
export const aoMudar = fn => ouvintes.add(fn);
export const estaFalando = () => falando;

function escolherVoz() {
  try {
    const vozes = speechSynthesis.getVoices();
    return vozes.find(v => /pt[-_]BR/i.test(v.lang)) || vozes.find(v => /^pt/i.test(v.lang)) || null;
  } catch (e) { return null; }
}

// Ajuda a voz a pronunciar abreviações comuns.
const paraFala = t => t
  .replace(/\bmg\b/gi, ' miligramas')
  .replace(/\bml\b/gi, ' mililitros')
  .replace(/\bUI\b/g, ' unidades');

/** "07:30" → "7 horas e 30" */
export function horaFalada(h) {
  const [a, b] = h.split(':').map(Number);
  return `${a} ${a === 1 ? 'hora' : 'horas'}${b ? ' e ' + b : ''}`;
}

export function falar(texto) {
  if (!podeFalar) return false;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(paraFala(texto));
    u.lang = 'pt-BR';
    const v = escolherVoz(); if (v) u.voice = v;
    u.rate = 0.9; // um pouco mais devagar, mais fácil de entender
    u.onend = u.onerror = () => { falando = false; avisar(); };
    falando = true; avisar();
    speechSynthesis.speak(u);
    return true;
  } catch (e) { falando = false; avisar(); return false; }
}

export function parar() {
  try { speechSynthesis.cancel(); } catch (e) { /* ignora */ }
  falando = false; avisar();
}

// Alguns navegadores carregam as vozes depois de um tempo.
if (podeFalar) try { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => {}; } catch (e) { /* ignora */ }
