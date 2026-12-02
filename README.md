# get-bmc-notification-audience-frontend

Front interno para gerar as bases de contatos das **notificações ativas de WhatsApp** dos eventos BMC e baixá-las em CSV. Consome a API em [`../backend`](../backend/API.md).

Stack: React 19, Vite, TypeScript, papaparse. Login com Google Identity Services e/ou com e-mail da empresa + senha compartilhada.

## Como rodar

```bash
npm install
cp .env.example .env   # e preencha os valores
npm run dev            # http://localhost:5173
```

| Script | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento (porta fixa 5173) |
| `npm run build` | Checa os tipos e gera o build estático em `dist/` |
| `npm run preview` | Serve o build de `dist/` localmente |

## Variáveis de ambiente

| Variável | Descrição |
|---|---|
| `VITE_API_URL` | URL da API (padrão: `http://localhost:3000`) |
| `VITE_GOOGLE_CLIENT_ID` | O **mesmo** `GOOGLE_CLIENT_ID` configurado na API |
| `VITE_GOOGLE_HD` | Domínio do Workspace. Só filtra as contas mostradas no login, quem valida é a API |
| `VITE_GOOGLE_LOGIN_ENABLED` | Mostra o botão do Google (padrão: `true`). `false` esconde, por exemplo enquanto o login Google estiver indisponível |
| `VITE_PASSWORD_LOGIN_ENABLED` | `true` mostra o formulário de e-mail e senha (padrão: `false`). A API precisa estar com `PASSWORD_LOGIN_ENABLED=true` |
| `VITE_AUTH_DEV_BYPASS` | `true` pula o login. Só funciona no `npm run dev`, e a API precisa estar com `AUTH_DEV_BYPASS_EMAIL` |

A origem do front (ex.: `http://localhost:5173`) precisa estar em `CORS_ORIGINS` no `.env` da API. Em produção, a origem publicada também precisa estar nas **origens JavaScript autorizadas** da credencial OAuth no Google Cloud.

## Como funciona

- **Login:** a tela mostra as formas ligadas nas variáveis `VITE_*_LOGIN_ENABLED`: o formulário de e-mail e senha, o botão do Google, ou os dois (separados por "ou"). O token de qualquer uma delas vai como `Authorization: Bearer` em toda chamada.
  - **Google:** o ID token dura 1 hora. Quando vence, ou quando a API responde 401, o front tenta renovar em silêncio (`auto_select`) e, se não conseguir, volta para a tela de login.
  - **E-mail e senha:** o colaborador digita o próprio e-mail `@digitalbot.com.br` e a senha compartilhada, que vão para o `POST /auth/login`. O token devolvido dura 8 horas e não é renovado: quando vence, ou quando a API responde 401, volta para a tela de login com o aviso de sessão expirada. Senha errada mostra "e-mail ou senha incorretos" e limpa o campo; depois de 5 erros em 15 minutos, a API bloqueia o IP e a tela diz em quantos minutos tentar de novo (header `Retry-After`).
  - Um 403 (conta de fora do domínio) desloga e mostra o aviso.
- **Fluxo:** tipo de notificação → ID do evento → data (obrigatória, carregada de `/audience-available-dates` e mostrada com o horário de Buenos Aires) → marca (`beneficio`/`convocatoria`) → províncias (`convocatoria`, opcional) → link de imagem (obrigatório) → gerar (`GET /audience`) → baixar CSV.
- **Lanzamiento:** tipo → marca → upload de um ou mais relatórios da Blip (CSV separado por `|`) → link de imagem → gerar (`POST /audience`) → baixar CSV. Sem evento, data nem províncias.
  - **Vários arquivos:** a Blip às vezes divide o relatório em partes com o mesmo modelo. O botão aceita vários arquivos de uma vez, e escolher de novo **adiciona** à lista (as partes podem estar em pastas diferentes). Cada arquivo aparece com o nome, as linhas e um botão para remover.
  - **Limpeza no navegador:** o relatório tem uma linha por evento, então a mesma pessoa aparece muitas vezes (ex.: 132.586 linhas = 1.000 usuários). Cada arquivo é lido no navegador (`readUserIds` em [src/lib/csv.ts](src/lib/csv.ts)) e reduzido aos `UserId` de WhatsApp **válidos** (`<8 a 15 dígitos>@wa.gw.msging.net`, com ou sem `+` no número, a mesma regra da API, sem diferenciar maiúsculas e ignorando espaços; o `+` é tirado para não contar o mesmo usuário duas vezes, e a API limpa de novo) e **sem repetidos**. Ao juntar os arquivos, as repetições entre eles também saem. Só essa lista vai para a API, numa única chamada, e a API valida de novo. As linhas em si não ficam guardadas, só a contagem.
  - Não há limite de linhas no front: depois da limpeza, a lista fica muito abaixo do limite da API (200.000 usuários).
  - Antes de chamar a API, cada arquivo é conferido sozinho: sem a coluna `UserId`, vazio, sem nenhum UserId válido, ilegível ou já adicionado (mesmo nome, tamanho e data) é recusado com o nome dele na mensagem, sem afetar os outros.
  - A lista mostra, por arquivo, as linhas e os usuários válidos. Embaixo, o total: "N linhas em K arquivos → M usuários únicos para enviar". O resumo do resultado mostra os nomes dos arquivos e "N linhas nos arquivos, M usuários únicos, X na base".
- **Reenganche:** tipo → ID do evento → data → link do redirect → upload da base da convocatoria → link de imagem → gerar (`POST /audience`) → baixar CSV. Sem marca nem províncias (não exclui opt-out: a convocatoria já excluiu).
  - **Link do redirect:** o link enviado na NA de convocatoria, no formato `https://redirect-api.digitalbot.com.br/<hash>` (espaços em volta e `/` no fim são tolerados). Fora desse formato, o campo mostra o erro e o botão não libera. Só o hash vai para a API (`parseRedirectHash` em [src/constants.ts](src/constants.ts)).
  - **Base da convocatoria:** o CSV baixado aqui na convocatoria do evento. Cada arquivo é lido no navegador (`readAudienceCsv` em [src/lib/csv.ts](src/lib/csv.ts)), que usa só as colunas `phone` e `1` (nome) e guarda os contatos com telefone válido (o CSV traz `+549…`; fica só com os dígitos, `.replace(/\D/g, "")`, de 8 a 15), sem repetidos. Aceita mais de um arquivo, como o `lanzamiento` (as repetições entre eles também saem). Arquivo sem as colunas `phone` e `1`, vazio, sem telefone válido, ilegível ou já adicionado é recusado.
  - A API cruza a base com quem clicou no link e tira os inscritos no evento na data (`excluded.subscribed`). Quem clicou mas não está na base (ex.: recebeu o link encaminhado) aparece na aba "Fora da base" (`excluded.notInBase`), só com o telefone. O CSV sai como o da `confirmacion` (`phone,urllink,1`), com nome `audiencia_reenganche_<data do evento>.csv`. O resumo mostra o evento, a data, o hash e os totais dos arquivos.
- **Ganadores:** tipo → colar a base enviada pelo cliente → link de imagem → gerar → baixar CSV. Sem evento, data, marca nem chamada à API: a base é formatada no navegador (`parseGanadores` em [src/lib/ganadores.ts](src/lib/ganadores.ts)) e não exclui opt-out.
  - Formato: uma pessoa por linha, `Nombre | Apellido | Teléfono`. A linha de cabeçalho é opcional (reconhecida por não ter dígitos e citar "Nombre" e "Teléfono"); linhas em branco são ignoradas.
  - Nome e telefone seguem as mesmas regras da API: nome = `Nombre Apellido` (só um se forem iguais) com a inicial de cada palavra maiúscula; telefone = só dígitos, sem `549`/`54`/`9` no começo, com `549` na frente (ex.: `11 1111-2222` → `5491111112222`; o `+` só no CSV). O tamanho não é validado, e um `0` ou `15` locais não são removidos.
  - Linhas sem exatamente 3 colunas, sem telefone ou com telefone repetido são descartadas (fica a primeira ocorrência). A tela mostra "N linhas → M contatos para o CSV" e lista as descartadas com o número da linha e o motivo (até 20, depois "e mais N").
  - CSV igual ao da `confirmacion` (`phone,urllink,1`), com nome `audiencia_ganadores_<data de geração>.csv`. O resumo mostra "N linhas coladas, K descartadas". Trocar de tipo apaga o texto colado.
- **Rotas usadas:** `POST /auth/login`, `GET /audience-available-dates`, `GET /audience` e `POST /audience` ([src/api.ts](src/api.ts)). As rotas `/opt-out` da API ainda não são usadas; o opt-out chega pelo `excluded.optOut` do `/audience` (lido da API de opt-out, sem limite de dias, ver [../backend/API.md](../backend/API.md)).
- **Províncias:** a API compara o nome exato do cadastro da Stellantis (ignorando acentos, maiúsculas e espaços). A tela oferece as 24 províncias oficiais e aceita outros nomes digitados.
- **CSV:** gerado no navegador em UTF-8 **sem BOM** (a plataforma de disparo recusa o arquivo com BOM; por isso o Excel mostra os acentos errado, mas o upload funciona) e nome `audiencia_<tipo>_<marca>_<data>.csv` (no `lanzamiento` e no `ganadores`, a data é a da geração; o `ganadores` não tem marca). Colunas: `phone` (com `+`: a API e a leitura dos arquivos trabalham só com dígitos, e o `+` entra só aqui, em `buildCsv`), `urllink` (o "Link de imagem", obrigatório em todos os tipos; a mesma URL em todas as linhas) e `1` (nome). A `convocatoria` tem também `buttonVar` depois de `urllink`, com o telefone sem o `+` (ex.: `+5548991920998` → `5548991920998`). O `lanzamiento` não tem nome e sai só com `phone` e `urllink`. O `reenganche` sai como a `confirmacion`. Os cabeçalhos ficam em `CSV_HEADERS` ([src/constants.ts](src/constants.ts)).
- **Contatos removidos:** quando a resposta traz `excluded` (todos os tipos menos `confirmacion`), o resultado ganha abas: "Base" e uma por motivo (`optOut` e `subscribed`; no `lanzamiento`, só `optOut`; no `reenganche`, `subscribed` e `notInBase`, com quem clicou no link mas não está na base enviada, só com o telefone), com a contagem. As abas saem das chaves de `excluded`, então um motivo novo aparece sozinho (com o nome da chave até ganhar tradução em `excludedReasons`). Os removidos são só para consulta na tela: não entram no CSV e não têm download. No `lanzamiento`, inválidos e duplicados são descartados em silêncio pela API e não aparecem, então "linhas no arquivo" menos "na base" inclui esses descartes além dos opt-outs.
- **Prévia:** mostra 10 contatos e cresce de 50 em 50 até 500, numa área com rolagem própria, em cada aba. O CSV sempre traz a base inteira.
- **Marcas:** Fiat, Jeep, Ram, Peugeot, Citroën, DS Automobiles e Leapmotor (`BRANDS` em [src/constants.ts](src/constants.ts)), as mesmas aceitas pela API. A `convocatoria` da Leapmotor sai vazia enquanto a Stellantis não tiver membros dela.
- **Idioma:** português, espanhol e inglês, com os textos em [src/i18n/messages.ts](src/i18n/messages.ts). Os dicionários são tipados a partir do português, então faltar uma chave em outro idioma quebra o build. O idioma inicial é o do navegador (ou português).
- **Tema:** claro ou escuro, começando pelo do sistema. O `index.html` aplica o tema salvo antes da primeira pintura, para não piscar.
- **Dados pessoais:** a base fica só em memória. Nenhum dado da base vai para `localStorage` nem para serviços de terceiros. O `sessionStorage` guarda apenas o token (do Google ou do login com senha; a senha nunca é guardada), e o `localStorage`, só o tema e o idioma.

## Estrutura

```
src/
  api.ts                    chamadas à API e tratamento de erros (inclusive o POST /auth/login)
  config.ts                 leitura das variáveis VITE_*
  constants.ts              tipos de notificação (a ordem de NOTIFICATION_TYPES é a dos cards), marcas, províncias, colunas do CSV
  auth/AuthContext.tsx      login Google e com senha, expiração do token, logout
  components/AudienceForm.tsx
  components/ProvincePicker.tsx
  components/ResultPanel.tsx     resultado, abas da base e dos removidos
  components/ContactTable.tsx    tabela com a prévia paginada
  components/LoginScreen.tsx     formulário de e-mail e senha e botão do Google
  lib/csv.ts                geração e download do CSV, leitura do relatório do lanzamiento e da base da convocatoria (reenganche)
  lib/ganadores.ts          leitura e formatação da base colada do ganadores
```
