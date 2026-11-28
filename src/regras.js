// ============================================================
// regras.js — regras do negócio, sem tela e sem armazenamento.
// Datas, períodos do dia, status de cada dose e a regra da estrela.
// ============================================================

export const pad = n => String(n).padStart(2, '0');
export const dk = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => dk(new Date());
export const hhmm = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const mins = h => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
export const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };

/** Segunda-feira da semana atual (meio-dia, para evitar problemas de fuso). */
export function monday() {
  const d = new Date(); d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

export const PERIODOS = {
  manha: { nome: 'Manhã' },
  tarde: { nome: 'Tarde' },
  noite: { nome: 'Noite' },
};

/** Manhã: 05:00–11:59 · Tarde: 12:00–17:59 · Noite: 18:00–04:59 */
export function periodo(hora) {
  const h = +hora.split(':')[0];
  if (h >= 5 && h < 12) return 'manha';
  if (h >= 12 && h < 18) return 'tarde';
  return 'noite';
}

export const DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
export const DIAS_EXTENSO = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];

export const ordenar = lista => [...lista].sort((a, b) => mins(a.hora) - mins(b.hora));

/**
 * Status de um remédio hoje.
 *  ok    → tomado dentro da tolerância
 *  fora  → tomado, mas fora da tolerância
 *  atraso→ passou da tolerância e não foi tomado
 *  agora → dentro da janela de tomar
 *  espera→ ainda não chegou a hora
 */
export function statusDoRemedio(remedio, horaTomada, tolerancia, agora = nowMin()) {
  const alvo = mins(remedio.hora);
  if (horaTomada) {
    const ok = Math.abs(mins(horaTomada) - alvo) <= tolerancia;
    return ok
      ? { tipo: 'ok', texto: `Tomado às ${horaTomada}` }
      : { tipo: 'fora', texto: `Tomado às ${horaTomada}, fora do horário` };
  }
  if (agora > alvo + tolerancia) return { tipo: 'atraso', texto: 'Atrasado, ainda não tomado' };
  if (agora >= alvo - tolerancia) return { tipo: 'agora', texto: 'Está na hora' };
  return { tipo: 'espera', texto: `Tomar às ${remedio.hora}` };
}

export const foiTomado = s => s.tipo === 'ok' || s.tipo === 'fora';

/** Resumo do dia + regra da estrela: TODOS tomados dentro da tolerância. */
export function resumoDoDia(lista, registros, tolerancia, agora = nowMin()) {
  const st = lista.map(r => statusDoRemedio(r, registros[r.id], tolerancia, agora));
  const tomados = st.filter(foiTomado).length;
  const noHorario = st.filter(s => s.tipo === 'ok').length;
  return {
    total: lista.length,
    tomados,
    noHorario,
    ganhouEstrela: lista.length > 0 && noHorario === lista.length,
    teveProblema: st.some(s => s.tipo === 'fora' || s.tipo === 'atraso'),
  };
}
