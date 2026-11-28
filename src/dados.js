// ============================================================
// dados.js — ÚNICO arquivo que sabe ONDE os dados ficam guardados.
//
// Versão 1: tudo fica no próprio aparelho (localStorage).
// Versão 2: troque o conteúdo deste arquivo para usar o Supabase,
// mantendo os MESMOS nomes de funções. O resto do app não muda.
//
// Padrão usado:
//  - iniciar() carrega tudo para a memória (é async: no Supabase
//    vira uma consulta ao banco).
//  - Leituras (remedios(), config()...) são rápidas e síncronas,
//    leem da memória.
//  - Gravações são async: atualizam a memória na hora e depois
//    persistem (localStorage hoje, Supabase amanhã).
// ============================================================
import { dk, monday, today } from './regras.js';

const CHAVE = 'meus-remedios-v1';
const DIAS_DE_HISTORICO = 90;

let estado = null;

const novoId = () =>
  (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2, 11));

function vazio() {
  return {
    remedios: [],      // [{ id, nome, qtd, como, hora: 'HH:MM' }]
    registros: {},     // { 'AAAA-MM-DD': { idRemedio: 'HH:MM' } }
    estrelas: {},      // { 'AAAA-MM-DD': true | false }
    config: { senha: '1234', tolerancia: 30, letraGrande: false, vozAutomatica: true },
    exemplo: false,
  };
}

function exemplo() {
  const e = vazio();
  e.exemplo = true;
  e.remedios = [
    { nome: 'Losartana 50 mg', qtd: '1 comprimido', como: 'Em jejum, com um copo de água', hora: '07:00' },
    { nome: 'Metformina 850 mg', qtd: '1 comprimido', como: 'Logo depois do café da manhã', hora: '08:00' },
    { nome: 'Vitamina D', qtd: '1 cápsula', como: 'Depois do almoço', hora: '12:30' },
    { nome: 'Metformina 850 mg', qtd: '1 comprimido', como: 'Logo depois do jantar', hora: '19:30' },
    { nome: 'Sinvastatina 20 mg', qtd: '1 comprimido', como: 'Antes de dormir', hora: '21:30' },
  ].map(r => ({ id: novoId(), ...r }));
  // estrelas de exemplo nos dias anteriores desta semana
  const seg = monday(), hoje = today();
  [true, true, false, true, true, true].forEach((v, i) => {
    const d = new Date(seg); d.setDate(seg.getDate() + i);
    if (dk(d) < hoje) e.estrelas[dk(d)] = v;
  });
  return e;
}

function limparAntigos() {
  const limite = new Date(); limite.setDate(limite.getDate() - DIAS_DE_HISTORICO);
  const corte = dk(limite);
  for (const k of Object.keys(estado.registros)) if (k < corte) delete estado.registros[k];
  for (const k of Object.keys(estado.estrelas)) if (k < corte) delete estado.estrelas[k];
}

async function persistir() {
  limparAntigos();
  try { localStorage.setItem(CHAVE, JSON.stringify(estado)); }
  catch (e) { console.warn('Não foi possível salvar no aparelho', e); }
}

// ---------- carregar ----------
export async function iniciar() {
  let salvo = null;
  try { salvo = JSON.parse(localStorage.getItem(CHAVE)); } catch (e) { /* ignora */ }
  if (salvo && Array.isArray(salvo.remedios)) {
    estado = { ...vazio(), ...salvo, config: { ...vazio().config, ...salvo.config } };
  } else {
    estado = exemplo();
    await persistir();
  }
}

// ---------- leituras ----------
export const remedios = () => estado.remedios.map(r => ({ ...r }));
export const registrosDoDia = (data) => ({ ...(estado.registros[data] || {}) });
export const estrelas = () => ({ ...estado.estrelas });
export const config = () => ({ ...estado.config });
export const ehExemplo = () => estado.exemplo;

// ---------- remédios ----------
export async function salvarRemedio(r) {
  const limpo = { nome: r.nome.trim(), qtd: r.qtd.trim(), como: r.como.trim(), hora: r.hora };
  if (r.id) {
    const atual = estado.remedios.find(x => x.id === r.id);
    if (atual) Object.assign(atual, limpo);
  } else {
    estado.remedios.push({ id: novoId(), ...limpo });
  }
  await persistir();
}

export async function excluirRemedio(id) {
  estado.remedios = estado.remedios.filter(r => r.id !== id);
  await persistir();
}

// ---------- doses ----------
export async function marcarTomado(idRemedio, data, hora) {
  estado.registros[data] = estado.registros[data] || {};
  estado.registros[data][idRemedio] = hora;
  await persistir();
}

export async function desmarcarTomado(idRemedio, data) {
  if (estado.registros[data]) delete estado.registros[data][idRemedio];
  await persistir();
}

// ---------- estrelas ----------
export async function definirEstrela(data, ganhou) {
  if (estado.estrelas[data] === ganhou) return;
  estado.estrelas[data] = ganhou;
  await persistir();
}

// ---------- configurações ----------
export async function salvarConfig(parcial) {
  estado.config = { ...estado.config, ...parcial };
  await persistir();
}

// Na versão 2, a senha do cuidador vira o login do Supabase.
export const conferirSenha = (senha) => senha === estado.config.senha;

// ---------- manutenção ----------
export async function restaurarExemplo() {
  const cfg = estado.config;
  estado = exemplo();
  estado.config = { ...estado.config, senha: cfg.senha, letraGrande: cfg.letraGrande };
  await persistir();
}

export async function apagarTudo() {
  const cfg = estado.config;
  estado = vazio();
  estado.config = { ...estado.config, senha: cfg.senha, letraGrande: cfg.letraGrande };
  await persistir();
}
