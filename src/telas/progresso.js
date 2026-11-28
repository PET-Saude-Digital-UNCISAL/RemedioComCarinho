// Aba "Meu progresso": doses de hoje + Estrelas da semana.
import * as dados from '../dados.js';
import { DIAS, DIAS_EXTENSO, dk, monday, today } from '../regras.js';
import { resumoHoje } from '../situacao.js';
import { IC, estrela } from '../icones.js';
import { esc } from '../util.js';

function mensagem(r) {
  if (!r.total) return 'Ainda não há remédios cadastrados para hoje.';
  if (r.ganhouEstrela) return 'Parabéns! Você tomou tudo no horário certo e ganhou a estrela de hoje.';
  if (r.teveProblema) return 'Hoje teve remédio atrasado ou fora do horário. Amanhã tem uma nova estrela esperando por você.';
  return `Faltam ${r.total - r.tomados}. Tome cada um no horário para ganhar a estrela de hoje.`;
}

function semana() {
  const seg = monday(), hoje = today(), est = dados.estrelas();
  return DIAS.map((nome, i) => {
    const d = new Date(seg); d.setDate(seg.getDate() + i);
    const k = dk(d);
    return { nome, extenso: DIAS_EXTENSO[i], dia: d.getDate(), ganhou: !!est[k], hoje: k === hoje, futuro: k > hoje };
  });
}

export function textoProgresso() {
  const r = resumoHoje();
  const total = semana().filter(d => d.ganhou).length;
  return `Hoje você tomou ${r.tomados} de ${r.total} remédios. ${mensagem(r)} Nesta semana você tem ${total} ${total === 1 ? 'estrela' : 'estrelas'}.`;
}

export function renderProgresso(el) {
  const r = resumoHoje();
  const pct = r.total ? Math.round(r.tomados / r.total * 100) : 0;
  const dias = semana();
  const total = dias.filter(d => d.ganhou).length;

  el.innerHTML = `
    <div class="destaque">${estrela(r.ganhouEstrela, 'estrela-grande')}
      <div class="destaque-txt">
        <div class="contagem">${r.tomados} de ${r.total}</div>
        <div>remédios tomados hoje · ${r.noHorario} no horário certo</div>
        <div class="barra" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>
        <p class="forte">${esc(mensagem(r))}</p>
      </div>
    </div>
    <div class="linha"><button class="prim larga" id="ouvir-progresso">${IC.falar}Ouvir meu progresso</button></div>
    <h2>Estrelas da semana</h2>
    <p class="mute">${total} ${total === 1 ? 'estrela' : 'estrelas'} nesta semana. Você ganha a estrela do dia ao tomar todos os remédios no horário e na dose certa.</p>
    <div class="semana">${dias.map(d => `
      <div class="dia ${d.hoje ? 'hoje' : ''} ${d.futuro ? 'futuro' : ''}"
           aria-label="${d.extenso}: ${d.futuro ? 'ainda não chegou' : d.ganhou ? 'ganhou estrela' : d.hoje ? 'em andamento' : 'sem estrela'}">
        <b>${d.nome}</b><small>${d.dia}</small>${estrela(d.ganhou)}
      </div>`).join('')}
    </div>
    ${dados.ehExemplo() ? '<p class="nota">Os dias anteriores desta semana são dados de exemplo. O cuidador pode apagá-los em Configurações.</p>' : ''}`;
}
