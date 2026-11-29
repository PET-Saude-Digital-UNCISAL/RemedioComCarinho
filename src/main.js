// ============================================================
// main.js — liga tudo: estado da tela, abas, eventos e lembretes.
// ============================================================
import * as dados from './dados.js';
import { hhmm, today } from './regras.js';
import { statusHoje, atualizarEstrelaDeHoje } from './situacao.js';
import * as voz from './voz.js';
import { IC } from './icones.js';
import { $, aviso } from './util.js';
import { renderFiltros, renderLista, textoInstrucoes, textoDoRemedio } from './telas/hoje.js';
import { renderProgresso, textoProgresso } from './telas/progresso.js';
import { renderCuidador, aoEntrar as entrarCuidador } from './telas/cuidador.js';
import * as lembrete from './telas/lembrete.js';

const tela = { aba: 'hoje', filtro: 'todos', modo: 'paciente' };

// ---------- desenhar ----------
function botaoOuvir() {
  const b = $('#ouvir');
  if (b) b.innerHTML = voz.estaFalando() ? IC.parar + 'Parar a leitura' : IC.falar + 'Ouvir as instruções';
  const p = $('#ouvir-progresso');
  if (p) p.innerHTML = voz.estaFalando() ? IC.parar + 'Parar a leitura' : IC.falar + 'Ouvir meu progresso';
}

function render() {
  const cfg = dados.config();
  document.documentElement.classList.toggle('letra-grande', !!cfg.letraGrande);
  $('#data-hoje').textContent = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  $('#modo').innerHTML = tela.modo === 'paciente' ? IC.cadeado + 'Cuidador' : IC.voltar + 'Paciente';
  $('#paciente').hidden = tela.modo !== 'paciente';
  $('#cuidador').hidden = tela.modo !== 'cuidador';

  if (tela.modo === 'cuidador') {
    renderCuidador($('#cuidador'), { aoSair: () => { tela.modo = 'paciente'; render(); } });
    return;
  }
  $('#aba-hoje').setAttribute('aria-selected', tela.aba === 'hoje');
  $('#aba-progresso').setAttribute('aria-selected', tela.aba === 'progresso');
  $('#v-hoje').hidden = tela.aba !== 'hoje';
  $('#v-progresso').hidden = tela.aba !== 'progresso';

  if (tela.aba === 'hoje') {
    renderFiltros($('#filtros'), tela.filtro);
    renderLista($('#lista'), tela.filtro);
  } else {
    renderProgresso($('#v-progresso'));
  }
  botaoOuvir();
}

// ---------- ações ----------
async function alternarTomado(id) {
  const r = dados.remedios().find(x => x.id === id);
  if (!r) return;
  const dia = today();
  if (dados.registrosDoDia(dia)[id]) {
    await dados.desmarcarTomado(id, dia);
    await atualizarEstrelaDeHoje();
    render(); aviso('Registro desfeito.');
    return;
  }
  await dados.marcarTomado(id, dia, hhmm(new Date()));
  const resumo = await atualizarEstrelaDeHoje();
  render();
  const s = statusHoje(r);
  const msg = resumo.ganhouEstrela ? 'Muito bem! Você tomou todos no horário e ganhou a estrela de hoje!'
    : s.tipo === 'ok' ? 'Muito bem! Registrado no horário certo.'
    : 'Registrado, mas fora do horário combinado.';
  aviso(msg);
  if (dados.config().vozAutomatica) voz.falar(msg);
}

function falarOuParar(texto) {
  if (voz.estaFalando()) { voz.parar(); return; }
  if (!voz.falar(texto)) aviso('Este navegador não tem leitura por voz.');
}

// ---------- eventos ----------
function ligarEventos() {
  $('#aba-hoje').onclick = () => { tela.aba = 'hoje'; voz.parar(); render(); };
  $('#aba-progresso').onclick = () => { tela.aba = 'progresso'; voz.parar(); render(); };

  $('#filtros').onclick = e => {
    const b = e.target.closest('[data-filtro]');
    if (b) { tela.filtro = b.dataset.filtro; render(); }
  };
  $('#lista').onclick = e => {
    const t = e.target.closest('[data-tomar]'), o = e.target.closest('[data-ouvir]');
    if (t) alternarTomado(t.dataset.tomar);
    if (o) { const r = dados.remedios().find(x => x.id === o.dataset.ouvir); if (r) voz.falar(textoDoRemedio(r)); }
  };
  $('#ouvir').onclick = () => falarOuParar(textoInstrucoes(tela.filtro));
  $('#v-progresso').onclick = e => { if (e.target.closest('#ouvir-progresso')) falarOuParar(textoProgresso()); };

  $('#letra').onclick = async () => { await dados.salvarConfig({ letraGrande: !dados.config().letraGrande }); render(); };

  // senha do cuidador
  $('#modo').onclick = () => {
    voz.parar();
    if (tela.modo === 'cuidador') { tela.modo = 'paciente'; render(); return; }
    $('#senha').hidden = false; $('#senha-in').value = ''; $('#senha-erro').textContent = '';
    setTimeout(() => $('#senha-in').focus(), 30);
  };
  $('#senha-cancelar').onclick = () => { $('#senha').hidden = true; };
  $('#senha-form').onsubmit = e => {
    e.preventDefault();
    if (dados.conferirSenha($('#senha-in').value)) {
      $('#senha').hidden = true; tela.modo = 'cuidador'; entrarCuidador(); render(); window.scrollTo(0, 0);
    } else {
      $('#senha-erro').textContent = 'Senha incorreta. Tente de novo.'; $('#senha-in').select();
    }
  };
  document.addEventListener('keydown', e => { if (e.key === 'Escape') $('#senha').hidden = true; });

  voz.aoMudar(botaoOuvir);
  lembrete.configurar({ tomar: alternarTomado });

  // Ao voltar para o app (ex.: desbloqueou o celular), atualiza na hora.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) ciclo(); });
}

// A cada 30 s: atualiza status (atrasado, está na hora...) e confere lembretes.
async function ciclo() {
  await atualizarEstrelaDeHoje();
  if (tela.modo === 'paciente' && !lembrete.estaAberto() && !voz.estaFalando()) {
    const y = window.scrollY; render(); window.scrollTo(0, y);
  }
  if (tela.modo === 'paciente') lembrete.verificar();
}

// ---------- PWA ----------
function registrarServiceWorker() {
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  if (!('serviceWorker' in navigator) || local) return; // em desenvolvimento, sem cache
  navigator.serviceWorker.register('/sw.js').catch(e => console.warn('Service worker não registrado', e));
}

// ---------- início ----------
// ---------- tela de abertura ----------
const DURACAO_ABERTURA = 1000; // ms; mude para 0 para desligar
function fecharAbertura() {
  const el = $('#abertura');
  if (!el || el.classList.contains('saindo')) return Promise.resolve();
  el.classList.add('saindo');
  return new Promise(ok => setTimeout(() => { el.remove(); ok(); }, 400));
}

async function iniciarApp() {
  const inicio = performance.now();
  const abertura = $('#abertura');
  let pulou = false;
  if (abertura) abertura.onclick = () => { pulou = true; fecharAbertura(); };

  await dados.iniciar();
  ligarEventos();
  await atualizarEstrelaDeHoje();
  render();

  // espera completar o tempo mínimo da abertura (ou o toque para pular)
  const falta = DURACAO_ABERTURA - (performance.now() - inicio);
  if (!pulou && falta > 0) await new Promise(ok => setTimeout(ok, falta));
  await fecharAbertura();

  lembrete.verificar(); // depois da abertura, para o alerta não ficar escondido
  setInterval(ciclo, 30000);
  registrarServiceWorker();
}
iniciarApp();
