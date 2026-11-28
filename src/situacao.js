// Junta dados + regras para responder "como está o dia de hoje?".
import * as dados from './dados.js';
import { statusDoRemedio, resumoDoDia, today } from './regras.js';

export const statusHoje = r =>
  statusDoRemedio(r, dados.registrosDoDia(today())[r.id], dados.config().tolerancia);

export const resumoHoje = () =>
  resumoDoDia(dados.remedios(), dados.registrosDoDia(today()), dados.config().tolerancia);

/** Recalcula e grava a estrela de hoje. */
export async function atualizarEstrelaDeHoje() {
  const r = resumoHoje();
  await dados.definirEstrela(today(), r.ganhouEstrela);
  return r;
}
