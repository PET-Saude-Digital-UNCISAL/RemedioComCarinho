// Lembrete na hora do remédio: alerta grande na tela, vibração,
// voz e (se permitido) notificação do aparelho.
// Funciona com o app ABERTO. Lembrete com o app fechado exige
// servidor de push — fica para a versão 2.
import * as dados from '../dados.js';
import { mins, nowMin, ordenar, periodo, today } from '../regras.js';
import { falar, parar } from '../voz.js';
import { IC } from '../icones.js';
import { $, esc, aviso } from '../util.js';

const jaAvisado = {};   // chave: data+id
const adiado = {};      // chave → horário (ms) para avisar de novo
let aberto = null;
let aoTomar = () => {};

export const configurar = ({ tomar }) => { aoTomar = tomar; };
export const estaAberto = () => !!aberto;

/** Chamado a cada 30 s: abre o alerta se algum remédio estiver na hora. */
export function verificar() {
  if (aberto) return;
  const agora = nowMin(), dia = today(), tol = dados.config().tolerancia;
  const registros = dados.registrosDoDia(dia);
  for (const r of ordenar(dados.remedios())) {
    const k = dia + r.id, alvo = mins(r.hora);
    if (registros[r.id]) continue;
    const voltou = adiado[k] && Date.now() >= adiado[k];
    if (jaAvisado[k] && !voltou) continue;
    if (voltou || (agora >= alvo && agora <= alvo + tol)) {
      jaAvisado[k] = true; delete adiado[k];
      mostrar(r); return;
    }
  }
}

function mostrar(r) {
  aberto = r.id;
  const caixa = $('#alerta-caixa');
  caixa.className = 'caixa alerta p-' + periodo(r.hora);
  caixa.innerHTML = `
    <div class="hora">${esc(r.hora)}</div>
    <p class="forte">Hora do remédio</p>
    <h3>${esc(r.nome)}</h3>
    <p class="qtd">${esc(r.qtd)}</p>
    <p>${esc(r.como)}</p>
    <div class="coluna">
      <button class="tomar" id="a-tomar">${IC.ok}Tomei agora</button>
      <button class="sec" id="a-ouvir">${IC.falar}Ouvir de novo</button>
      <button class="sec" id="a-adiar">Lembrar em 10 minutos</button>
    </div>`;
  $('#alerta').hidden = false;
  $('#a-tomar').focus();

  const texto = `Está na hora do remédio. ${r.nome}. ${r.qtd}. ${r.como}.`;
  try { navigator.vibrate?.([400, 200, 400, 200, 400]); } catch (e) { /* ignora */ }
  try {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('Hora do remédio: ' + r.nome, { body: `${r.qtd} · ${r.como}`, icon: '/icones/icone-192.png', tag: r.id });
    }
  } catch (e) { /* alguns celulares só aceitam notificação pelo service worker */ }
  if (dados.config().vozAutomatica) falar(texto);

  const fechar = () => { $('#alerta').hidden = true; aberto = null; parar(); };
  $('#a-tomar').onclick = () => { fechar(); aoTomar(r.id); };
  $('#a-ouvir').onclick = () => falar(texto);
  $('#a-adiar').onclick = () => {
    adiado[today() + r.id] = Date.now() + 10 * 60000;
    fechar(); aviso('Vou lembrar de novo em 10 minutos.');
  };
}
