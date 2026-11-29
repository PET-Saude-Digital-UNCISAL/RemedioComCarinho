# Meus Remédios

> **Versão 1 — um aparelho só.** Paciente e cuidador usam o mesmo celular ou tablet.
> Os passos da versão 2 (cada um com seu aparelho) estão no fim deste arquivo.

App (PWA) para acompanhar os remédios do dia, com leitura em voz alta.
A área do cuidador tem senha (inicial: `1234`).

**Responsivo:** funciona em celular (a partir de 320 px de largura, em pé ou deitado),
tablet e computador. Em telas largas, os remédios aparecem em duas colunas e a área do
cuidador fica lado a lado.

### O que a versão 1 faz
- **Rotina de hoje:** lista dos remédios com nome, quantidade, como tomar e horário; filtro por período (todos, manhã, tarde, noite); botão "Tomei"; leitura em voz alta.
- **Meu progresso:** quantos foram tomados, estrela do dia (todos no horário e na dose certa) e Estrelas da semana.
- **Cuidador (com senha):** cadastrar, editar e excluir remédios; tolerância de horário; troca de senha.
- **Lembrete na hora:** alerta grande na tela, vibração, voz e notificação (com o app aberto).
- **Acessibilidade:** letra grande (botão A+), alto contraste, tema escuro automático, botões grandes, fonte feita para baixa visão.
- **Funciona sem internet** depois de instalado.

## 1. Rodar no seu computador

Instale uma vez: [Node.js](https://nodejs.org) (versão LTS) e [VS Code](https://code.visualstudio.com).

Na pasta do projeto, no terminal:

```bash
npm install      # baixa o Vite (só na primeira vez)
npm run dev      # abre o app em http://localhost:5173
```

**Testar no celular na mesma rede Wi-Fi:** o comando `npm run dev` também mostra um endereço
como `http://192.168.0.10:5173`. Abra esse endereço no celular.
Obs.: nesse modo o app funciona, mas instalar e usar sem internet só funciona depois de publicado (passo 3), porque exigem `https`.

## 2. Como o código está organizado

```
index.html            estrutura da página
public/
  manifest.webmanifest  nome, ícone e cor do app instalado
  sw.js                 faz o app abrir sem internet
  icones/               ícones do app
src/
  main.js               liga tudo: abas, eventos, lembretes a cada 30 s
  dados.js              ⭐ ÚNICO lugar que guarda/lê dados (hoje: no aparelho)
  regras.js             horários, períodos, status das doses, regra da estrela
  situacao.js           junta dados + regras ("como está o dia de hoje?")
  voz.js                leitura em voz alta (pt-BR)
  instalar.js           botão "Instalar na tela inicial"
  icones.js, util.js    ícones e funções pequenas
  estilo.css            visual
  telas/
    hoje.js             aba Rotina de hoje
    progresso.js        aba Meu progresso + Estrelas da semana
    cuidador.js         área do cuidador
    lembrete.js         alerta na hora do remédio
```

**Onde mexer:**
- Mudar a regra da estrela, os horários de manhã/tarde/noite ou os status → `src/regras.js`
- Mudar o que a voz fala → `textoInstrucoes` em `src/telas/hoje.js` e `textoProgresso` em `src/telas/progresso.js`
- Cores e tamanhos → `src/estilo.css` (variáveis no topo)
- Mostrar só segunda a sexta nas estrelas → `DIAS` em `src/regras.js` e o `.semana` em `estilo.css`

## 3. Publicar de graça (Netlify)

1. Crie uma conta no [GitHub](https://github.com) e suba esta pasta como um repositório
   (pelo VS Code: botão "Publish to GitHub").
2. Crie uma conta no [Netlify](https://www.netlify.com) → **Add new site → Import from GitHub** → escolha o repositório.
3. O arquivo `netlify.toml` já diz tudo ao Netlify (comando `npm run build`, pasta `dist`). Clique em **Deploy**.
4. Você recebe um endereço `https://algum-nome.netlify.app`. Cada vez que enviar mudanças ao GitHub, o site atualiza sozinho.

(Alternativa igualmente gratuita: Cloudflare Pages, com comando `npm run build` e pasta `dist`.)

**Ao publicar uma versão nova:** aumente o número em `VERSAO` no começo de `public/sw.js`
(`meus-remedios-v1` → `meus-remedios-v2`), para os celulares baixarem os arquivos novos.

## 4. Instalar no celular do paciente

- **Android (Chrome):** abra o endereço → menu ⋮ → **Instalar app**. Ou, na área do cuidador, botão **Instalar na tela inicial**.
- **iPhone (Safari):** abra o endereço → botão Compartilhar → **Adicionar à Tela de Início**.

Depois, na área do cuidador: **troque a senha**, toque em **Ativar notificações** e em **Apagar todos os dados** para tirar os exemplos e cadastrar os remédios reais.

## Limitações da versão 1 (de propósito)

- **Lembretes só com o app aberto** (ou em segundo plano recente). Lembrete com o app fechado precisa de servidor de push → versão 2.
- **Dados só neste aparelho.** Se limpar os dados do navegador ou trocar de celular, perde o histórico.
- **A senha só evita mudanças sem querer**; não é segurança forte. Na versão 2 vira login de verdade.
- A voz depende das vozes instaladas no aparelho. Se ficar estranha, instale a voz "Português (Brasil)" nas configurações de texto para fala do celular.

---

# Próximos passos: versão 2 (cada um com seu aparelho)

**Objetivo:** o cuidador cadastra e acompanha pelo próprio celular, em tempo real, e é avisado
quando uma dose atrasa. Tudo continua **gratuito** (plano free do Supabase).

**Antes de começar:** use a versão 1 com o paciente por 1 ou 2 semanas e ajuste o que for preciso.
É mais fácil mudar a usabilidade agora do que depois.

### Passo 5 — Criar o projeto no Supabase
1. Crie uma conta em [supabase.com](https://supabase.com) e um projeto novo (região: São Paulo).
2. Instale a biblioteca: `npm install @supabase/supabase-js`.
3. Guarde a URL e a chave pública (`anon key`) do projeto num arquivo `.env`
   (`VITE_SUPABASE_URL=...` e `VITE_SUPABASE_ANON_KEY=...`) e coloque `.env` no `.gitignore`.
   No Netlify, cadastre as mesmas variáveis em *Site settings → Environment variables*.

### Passo 6 — Criar as tabelas
| Tabela | Campos principais |
|---|---|
| `pacientes` | id, nome, id_cuidador, codigo_vinculo, tolerancia |
| `remedios` | id, id_paciente, nome, qtd, como, hora |
| `doses` | id, id_remedio, data, hora_tomada |
| `estrelas` | id_paciente, data, ganhou |

### Passo 7 — Regras de acesso (RLS) — não pule!
Ative o *Row Level Security* em todas as tabelas e crie regras para que:
- o cuidador só leia e altere os dados dos **próprios** pacientes;
- o aparelho do paciente só leia os próprios remédios e só **registre doses** (não apague nem edite remédios).

### Passo 8 — Login e vínculo
- **Cuidador:** login com e-mail e senha (Supabase Auth). Substitui a senha `1234` da versão 1.
- **Paciente:** não cria conta. O cuidador gera um **código de 6 dígitos** no app dele, o paciente
  digita uma única vez e o aparelho fica vinculado (login anônimo do Supabase + vínculo).

### Passo 9 — Trocar o `src/dados.js`
Reescreva **só este arquivo** para usar o Supabase, mantendo os mesmos nomes de funções
(`iniciar`, `remedios`, `registrosDoDia`, `salvarRemedio`, `marcarTomado`, ...). O resto do app não muda.
- `iniciar()` busca os dados do banco e guarda na memória (como hoje).
- As gravações atualizam a memória na hora e enviam ao Supabase.
- **Sem internet:** guarde as doses numa fila no aparelho e envie quando a conexão voltar.

### Passo 10 — Separar as telas por tipo de usuário
- Aparelho do **paciente:** só Rotina de hoje e Meu progresso (sem o botão Cuidador).
- Aparelho do **cuidador:** a área do cuidador, com a situação de hoje de cada paciente.

### Passo 11 — Tempo real
Ative o *Realtime* do Supabase na tabela `doses`: quando o paciente toca em "Tomei",
a tela do cuidador atualiza sozinha.

### Passo 12 — Avisos com o app fechado
- **Aviso ao cuidador quando uma dose atrasar:** uma função agendada do Supabase (*Edge Function* + *cron*)
  confere as doses a cada poucos minutos e envia uma notificação push ao cuidador.
- **Lembrete ao paciente com o app fechado:** notificações push pelo service worker (`sw.js`).
  Funciona bem no Android; no iPhone, só com o app instalado na tela inicial (iOS 16.4 ou mais novo).
  Se o paciente usar iPhone e isso falhar muito, considere depois um app nativo com Expo.

### Ideias para depois
Histórico dos dias anteriores para o cuidador · remédios que não são diários (dia sim, dia não) ·
data de fim do tratamento · controle de estoque ("faltam 5 comprimidos") · vários cuidadores por paciente.

---

## Logo do PET-Saúde

- Arquivos em `public/logos/`: `pet-saude-cor.png` (fundo claro) e `pet-saude-branco.png` (fundo escuro).
  O app troca entre os dois automaticamente conforme o tema do aparelho.
- Aparece no **rodapé** (fim de todas as telas) e na **tela de abertura** (cerca de 1 segundo ao abrir o app; toque para pular).
- Para mudar o tempo da abertura, ou desligá-la, altere `DURACAO_ABERTURA` em `src/main.js` (`0` desliga).
- Se receber o logo oficial em SVG ou PNG de alta resolução, basta substituir os dois arquivos mantendo os mesmos nomes.
