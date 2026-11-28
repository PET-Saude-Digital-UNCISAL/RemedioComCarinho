// Aba "Rotina de hoje" (tela principal do paciente).
import * as dados from '../dados.js';
import { PERIODOS, periodo, ordenar, foiTomado } from '../regras.js';
import { statusHoje } from '../situacao.js';
import { horaFalada } from '../voz.js';
import { IC } from '../icones.js';
import { esc } from '../util.js';

export const FILTROS = [
  ['todos', 'Todos'],
  ['manha', 'Manhã'],
  ['tarde', 'Tarde'],
  ['noite', 'Noite'],
];

export const visiveis = filtro =>
  ordenar(dados.remedios()).filter(r => filtro === 'todos' || periodo(r.hora) === filtro);

export function renderFiltros(el, filtro) {
  el.innerHTML = FILTROS.map(([k, nome]) =>
    `<button data-filtro="${k}" aria-pressed="${filtro === k}">${IC[k]}<span>${nome}</span></button>`).join('');
}

export function renderLista(el, filtro) {
  const lista = visiveis(filtro);
  if (!dados.remedios().length) {
    el.innerHTML = '<div class="vazio">Nenhum remédio cadastrado ainda. Peça ao cuidador para registrar na área do cuidador.</div>';
    return;
  }
  if (!lista.length) {
    el.innerHTML = `<div class="vazio">Nenhum remédio no período da ${PERIODOS[filtro].nome.toLowerCase()}.</div>`;
    return;
  }
  el.innerHTML = lista.map(r => {
    const p = periodo(r.hora), s = statusHoje(r), feito = foiTomado(s);
    return `<article class="card p-${p} st-${s.tipo}">
      <div class="hora">${esc(r.hora)}<span>${IC[p]}${PERIODOS[p].nome}</span></div>
      <div>
        <h3>${esc(r.nome)}</h3>
        <p class="qtd">${esc(r.qtd)}</p>
        <p class="como">${esc(r.como)}</p>
        <p class="st">${s.tipo === 'ok' ? IC.ok : ''}${esc(s.texto)}</p>
      </div>
      <div class="acoes">
        <button class="tomar" data-tomar="${r.id}">${feito ? 'Desfazer' : IC.ok + 'Tomei'}</button>
        <button class="sec" data-ouvir="${r.id}" aria-label="Ouvir ${esc(r.nome)}">${IC.falar}</button>
      </div>
    </article>`;
  }).join('');
}

const saudacao = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
};

export function textoDoRemedio(r) {
  const tomado = foiTomado(statusHoje(r));
  return `Às ${horaFalada(r.hora)}: ${r.nome}. ${r.qtd}. ${r.como}.${tomado ? ' Este você já tomou.' : ''}`;
}

export function textoInstrucoes(filtro) {
  const lista = visiveis(filtro);
  const trecho = filtro === 'todos' ? '' : ` no período da ${PERIODOS[filtro].nome.toLowerCase()}`;
  if (!lista.length) return `${saudacao()}. Não há remédios${trecho} para hoje.`;
  return `${saudacao()}. Hoje você tem ${lista.length} ${lista.length === 1 ? 'remédio' : 'remédios'}${trecho}. `
    + lista.map(textoDoRemedio).join(' ')
    + ' Quando tomar, toque no botão verde: Tomei.';
}
