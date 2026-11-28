// Área do cuidador (protegida por senha).
import * as dados from '../dados.js';
import { ordenar } from '../regras.js';
import { statusHoje, resumoHoje, atualizarEstrelaDeHoje } from '../situacao.js';
import * as instalar from '../instalar.js';
import { IC, estrela } from '../icones.js';
import { esc, aviso } from '../util.js';

let editando = null;       // id do remédio em edição
let confirmarExclusao = null;
let confirmarApagar = false;

export function aoEntrar() { editando = null; confirmarExclusao = null; confirmarApagar = false; }

export function renderCuidador(el, { aoSair }) {
  const r = resumoHoje();
  const cfg = dados.config();
  const lista = ordenar(dados.remedios());
  const e = lista.find(x => x.id === editando) || { nome: '', qtd: '', como: '', hora: '' };

  el.innerHTML = `
  <div class="linha topo-cuidador"><button class="sec" id="sair">${IC.voltar}Voltar para o paciente</button></div>

  <section class="painel"><h2>Situação de hoje ${r.ganhouEstrela ? estrela(true) : ''}</h2>
    <p class="mute">${r.tomados} de ${r.total} tomados · ${r.noHorario} no horário (tolerância de ${cfg.tolerancia} min)</p>
    ${lista.map(x => { const s = statusHoje(x); return `
      <div class="item"><span class="ponto ${s.tipo}"></span><span class="t">${esc(x.hora)}</span>
      <span class="n">${esc(x.nome)}<small>${esc(s.texto)}</small></span></div>`; }).join('') || '<p>Nenhum remédio cadastrado.</p>'}
  </section>

  <form class="painel" id="form-remedio" novalidate>
    <h2>${editando ? 'Editar remédio' : 'Registrar remédio'}</h2>
    <label for="f-nome">Nome do remédio</label>
    <input id="f-nome" value="${esc(e.nome)}" placeholder="Ex.: Losartana 50 mg" autocomplete="off">
    <div class="duas">
      <div><label for="f-qtd">Quantidade / dose</label>
        <input id="f-qtd" list="lista-qtd" value="${esc(e.qtd)}" placeholder="Ex.: 1 comprimido" autocomplete="off"></div>
      <div><label for="f-hora">Horário</label>
        <input id="f-hora" type="time" value="${esc(e.hora)}"></div>
    </div>
    <label for="f-como">Como tomar</label>
    <input id="f-como" list="lista-como" value="${esc(e.como)}" placeholder="Ex.: Depois do almoço, com água" autocomplete="off">
    <datalist id="lista-qtd"><option value="1 comprimido"><option value="2 comprimidos"><option value="Meio comprimido"><option value="1 cápsula"><option value="10 gotas"><option value="5 ml"></datalist>
    <datalist id="lista-como"><option value="Em jejum, com um copo de água"><option value="Depois do café da manhã"><option value="Depois do almoço"><option value="Depois do jantar"><option value="Antes de dormir"><option value="Com comida"></datalist>
    <p class="erro" id="f-erro"></p>
    <div class="linha">
      <button class="prim" type="submit">${editando ? 'Salvar alterações' : 'Adicionar remédio'}</button>
      ${editando ? '<button class="sec" type="button" id="f-cancelar">Cancelar</button>' : ''}
    </div>
  </form>

  <section class="painel"><h2>Remédios cadastrados (${lista.length})</h2>
    ${lista.map(x => `
      <div class="item"><span class="t">${esc(x.hora)}</span>
        <span class="n">${esc(x.nome)}<small>${esc(x.qtd)} · ${esc(x.como)}</small></span>
        <button class="sec" data-editar="${x.id}">Editar</button>
        <button class="${confirmarExclusao === x.id ? 'perigo' : 'sec'}" data-excluir="${x.id}">${confirmarExclusao === x.id ? 'Confirmar exclusão' : 'Excluir'}</button>
      </div>`).join('') || '<p>Nenhum remédio ainda.</p>'}
  </section>

  <section class="painel"><h2>Configurações</h2>
    <label for="c-tol">Tolerância de horário para ganhar a estrela</label>
    <select id="c-tol">${[15, 30, 45, 60].map(v => `<option value="${v}" ${cfg.tolerancia === v ? 'selected' : ''}>${v} minutos antes ou depois</option>`).join('')}</select>

    <label class="check"><input type="checkbox" id="c-voz" ${cfg.vozAutomatica ? 'checked' : ''}>Ler os lembretes e confirmações em voz alta</label>

    <h3>Lembretes e instalação</h3>
    <div class="linha">
      <button class="sec" type="button" id="c-notif">Ativar notificações</button>
      <button class="sec" type="button" id="c-instalar" hidden>Instalar na tela inicial</button>
    </div>
    <p class="nota" id="c-notif-st"></p>
    <p class="nota" id="c-instalar-st"></p>

    <h3>Senha do cuidador</h3>
    <label for="c-senha">Nova senha (4 a 8 números)</label>
    <div class="linha sem-margem"><input id="c-senha" type="password" inputmode="numeric" maxlength="8" class="cresce">
      <button class="prim" type="button" id="c-senha-salvar">Salvar senha</button></div>
    <p class="erro" id="c-senha-erro"></p>

    <h3>Dados</h3>
    <div class="linha">
      <button class="sec" type="button" id="c-exemplo">Restaurar exemplo</button>
      <button class="${confirmarApagar ? 'perigo' : 'sec'}" type="button" id="c-apagar">${confirmarApagar ? 'Confirmar: apagar tudo' : 'Apagar todos os dados'}</button>
    </div>
    <p class="nota">Os dados ficam guardados só neste aparelho.</p>
  </section>`;

  ligarEventos(el, aoSair);
}

function ligarEventos(el, aoSair) {
  const q = s => el.querySelector(s);
  const redesenhar = () => renderCuidador(el, { aoSair });

  q('#sair').onclick = aoSair;

  q('#form-remedio').onsubmit = async ev => {
    ev.preventDefault();
    const r = { id: editando, nome: q('#f-nome').value, qtd: q('#f-qtd').value, como: q('#f-como').value, hora: q('#f-hora').value };
    if (!r.nome.trim() || !r.qtd.trim() || !r.como.trim() || !/^\d{2}:\d{2}$/.test(r.hora)) {
      q('#f-erro').textContent = 'Preencha todos os campos, incluindo o horário.'; return;
    }
    await dados.salvarRemedio(r);
    await atualizarEstrelaDeHoje();
    aviso(editando ? 'Remédio atualizado.' : 'Remédio adicionado.');
    editando = null; redesenhar();
  };
  const cancelar = q('#f-cancelar');
  if (cancelar) cancelar.onclick = () => { editando = null; redesenhar(); };

  el.querySelectorAll('[data-editar]').forEach(b => b.onclick = () => {
    editando = b.dataset.editar; confirmarExclusao = null; redesenhar();
    q('#form-remedio').scrollIntoView({ block: 'start' }); q('#f-nome').focus();
  });
  el.querySelectorAll('[data-excluir]').forEach(b => b.onclick = async () => {
    const id = b.dataset.excluir;
    if (confirmarExclusao === id) {
      await dados.excluirRemedio(id); await atualizarEstrelaDeHoje();
      if (editando === id) editando = null;
      confirmarExclusao = null; aviso('Remédio excluído.');
    } else confirmarExclusao = id;
    redesenhar();
  });

  q('#c-tol').onchange = async e => { await dados.salvarConfig({ tolerancia: +e.target.value }); await atualizarEstrelaDeHoje(); redesenhar(); };
  q('#c-voz').onchange = e => dados.salvarConfig({ vozAutomatica: e.target.checked });

  // notificações
  const st = q('#c-notif-st');
  const mostrarNotif = () => {
    if (!('Notification' in window)) st.textContent = 'Este navegador não oferece notificações. Os lembretes aparecem na tela com o app aberto.';
    else if (Notification.permission === 'granted') st.textContent = 'Notificações ativadas.';
    else if (Notification.permission === 'denied') st.textContent = 'Notificações bloqueadas. Libere nas configurações do navegador. Os lembretes continuam aparecendo na tela com o app aberto.';
    else st.textContent = 'Os lembretes aparecem na tela com o app aberto. Ative as notificações para receber também o aviso do aparelho.';
  };
  mostrarNotif();
  q('#c-notif').onclick = async () => { try { await Notification.requestPermission(); } catch (e) { /* ignora */ } mostrarNotif(); };

  // instalação
  const bInst = q('#c-instalar'), stInst = q('#c-instalar-st');
  const mostrarInst = () => {
    const s = instalar.situacao();
    bInst.hidden = s !== 'disponivel';
    stInst.textContent = s === 'instalado' ? 'O app já está instalado neste aparelho.'
      : s === 'ios' ? 'No iPhone: abra no Safari, toque em Compartilhar e depois em "Adicionar à Tela de Início".'
      : s === 'disponivel' ? '' : 'Para instalar, use o menu do navegador e escolha "Instalar app" ou "Adicionar à tela inicial".';
  };
  mostrarInst();
  instalar.aoMudar(mostrarInst);
  bInst.onclick = async () => { await instalar.instalar(); mostrarInst(); };

  // senha
  q('#c-senha-salvar').onclick = async () => {
    const s = q('#c-senha').value;
    if (!/^\d{4,8}$/.test(s)) { q('#c-senha-erro').textContent = 'Use de 4 a 8 números.'; return; }
    await dados.salvarConfig({ senha: s });
    q('#c-senha').value = ''; q('#c-senha-erro').textContent = ''; aviso('Senha alterada.');
  };

  q('#c-exemplo').onclick = async () => { await dados.restaurarExemplo(); editando = null; aviso('Exemplo restaurado.'); redesenhar(); };
  q('#c-apagar').onclick = async () => {
    if (confirmarApagar) { await dados.apagarTudo(); confirmarApagar = false; editando = null; aviso('Dados apagados.'); }
    else confirmarApagar = true;
    redesenhar();
  };
}
