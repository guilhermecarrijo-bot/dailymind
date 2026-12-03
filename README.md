# DailyMind - App de Autocuidado

> **Projeto Acadêmico:** Aplicação Full Stack de autocuidado para pessoas neurodivergentes, com registro de humor, sono, energia, lembretes diários e sugestões personalizadas.

---

## Sobre o Projeto

O **DailyMind** é um aplicativo de autocuidado pensado para pessoas com dificuldades de organização e divergências cognitivas, como **TDAH, autismo** ou outros perfis neurodivergentes. O sistema conta com uma **área autenticada** (cadastro/login), um **dashboard** diário e gráficos de evolução, ajudando o usuário a perceber mudanças no próprio comportamento ao longo do tempo.

### Problema Identificado

Muitas pessoas neurodivergentes enfrentam desafios para manter em ordem sua rotina diária. Tarefas importantes como beber água, se alimentar, estudar e cumprir compromissos acabam sendo esquecidas, gerando desânimo e prejudicando o desempenho nos estudos e no autocuidado.

### Solução Proposta

O DailyMind oferece uma solução simples que ajuda a organizar a rotina com **lembretes leves**, **registro de humor**, **sono** e **nível de energia**, com **notificações discretas** (badge) e **sugestões de autocuidado** baseadas no humor do dia — tudo em uma interface acolhedora, sem pressão.

---

## Funcionalidades do Sistema

### Autenticação e Perfil
- **Cadastro de conta** — Criação de conta com nome, e-mail, senha, idade e ocupação
- **Login / Logout** — Sessão HttpOnly validada e revogada pelo backend
- **Edição de perfil** — Atualização de nome, idade e ocupação

### Registro Diário
- **Humor** — Registro de emoção do dia via emojis (😊 😔 😰 😫 😤 😐 ...), atualizado automaticamente se já registrado no dia
- **Sono** — Registro de horas de sono (0–24h) e qualidade
- **Energia** — Registro do nível de energia de 1 a 10

### Lembretes Diários
- **Criação** — Lembrete com título e ícone (📌 ⏰ 💧 🍎 📖 ...)
- **Concluir / Reabrir** — Marcação de lembretes como concluídos
- **Remoção** — Exclusão de lembretes
- **Badge de pendentes** — Contador de lembretes em aberto na barra de navegação

### Inteligência e Visualização
- **Sugestões personalizadas** — Recomendações de autocuidado baseadas no humor do dia
- **Gráficos de evolução** — Visualização mensal de humor (linha) e sono (barras) com **Chart.js**
- **Notificações discretas** — Badge de alertas sem pressão

---

## Tecnologias Utilizadas

### Backend (API RESTful)
- **Node.js** — Ambiente de execução JavaScript no servidor
- **Express.js** — Framework web minimalista para rotas e middlewares
- **pg (node-postgres)** — Conexão com o PostgreSQL, com pool e consultas parametrizadas
- **Helmet** — Middleware para cabeçalhos de segurança HTTP
- **CORS** — Habilitação de Cross-Origin Resource Sharing
- **Validator** — Lib para sanitização e validação de entradas
- **Dotenv** — Gerenciamento de variáveis de ambiente
- **crypto** — Hash adaptativo de senhas (scrypt), geração de tokens e HMAC de sessão

### Frontend (Interface do Usuário)
- **HTML5 Semântico** — Marcação acessível e estruturada
- **Tailwind CSS** — Framework CSS utilitário (CDN) para design responsivo
- **JavaScript ES6+ (Vanilla)** — Lógica do cliente e chamadas assíncronas via Fetch
- **Chart.js** — Biblioteca de gráficos para a evolução de humor e sono

### Banco de Dados
- **PostgreSQL** — No Supabase em produção; no computador, um PostgreSQL local sobe sozinho (pacote `embedded-postgres`, só para desenvolvimento e testes)

---

## Estrutura do Projeto

```text
dailymind/
├── api/                            # Servidor Backend em Node.js
│   ├── db/                         # Dados do PostgreSQL local (criado em runtime, fora do Git)
│   ├── src/
│   │   ├── config/
│   │   │   ├── conexaoBanco.js     # Pool de conexões do PostgreSQL (DATABASE_URL)
│   │   │   └── esquemaPostgres.sql # Esquema do banco (fonte única)
│   │   ├── controladores/
│   │   │   ├── usuarioControlador.js # Cadastro, login e perfil de usuários
│   │   │   ├── humorControlador.js   # Registro e consulta de humor
│   │   │   ├── sonoControlador.js    # Registro e consulta de sono
│   │   │   ├── energiaControlador.js # Registro e consulta de energia
│   │   │   ├── lembreteControlador.js# CRUD de lembretes e badge de pendentes
│   │   │   ├── sugestaoControlador.js# Sugestões de autocuidado por humor
│   │   │   └── leadControlador.js    # Módulo legado de pré-cadastro (lead)
│   │   ├── rotas/
│   │   │   ├── dailyMindRotas.js   # Endpoints ativos da aplicação
│   │   │   └── leadRotas.js        # Rotas legadas de leads (não montadas)
│   │   ├── utilitarios/
│   │   │   └── validadores.js      # Sanitização e validação dos inputs
│   │   ├── app.js                  # Configuração do Express e Middlewares
│   │   └── server.js               # Inicialização da porta e servidor
│   ├── .env                        # Variáveis de ambiente
│   ├── scripts/                    # PostgreSQL local (npm run dev / npm test) e exportação do esquema
│   ├── iniciarBanco.js             # Aplica o esquema + dados padrão + conta administradora
│   └── package.json                # Dependências e scripts do Node.js
│
├── frontend/                       # Interface Web (SPA)
│   ├── css/
│   │   └── estilo.css              # Estilos CSS adicionais
│   ├── js/
│   ├── js/
│   │   └── app.js                  # Lógica da aplicação (auth, registros, lembretes e gráficos)
│   ├── index.html                  # Telas da aplicação (login, dashboard, gráficos, lembretes e perfil)
│
├── db/
│   └── supabase_schema.sql         # Esquema para rodar no SQL Editor do Supabase
│
├── doc/                            # Documentação do projeto
│   └── descricao_projeto/          # Documentos de descrição e requisitos
│
├── .gitignore                      # Arquivos ignorados pelo Git
└── README.md                       # Documentação oficial do repositório
```

---

## Modelagem do Banco de Dados (PostgreSQL)

O esquema completo está em `api/src/config/esquemaPostgres.sql` (fonte única). O `iniciarBanco.js` aplica esse esquema a cada início, de forma idempotente, e o mesmo conteúdo fica em `db/supabase_schema.sql` para rodar manualmente no **SQL Editor** do Supabase (gerado com `npm run esquema:exportar`; um teste automático confere que os dois estão iguais).

| Tabela | Conteúdo |
|---|---|
| `usuarios` | Conta, perfil, papel (`role`), status (`ativo`), identificação e origem da conta |
| `humor`, `sono`, `energia` | Um registro por pessoa e por dia |
| `lembretes`, `tarefas`, `metas` | Itens de cada pessoa |
| `sugestoes` | Catálogo global de sugestões de autocuidado |
| `sessoes` | Sessões de login (só o resumo HMAC do token) |
| `acessos` | Histórico de entradas, usado pelo painel administrativo |

- Ids: `INTEGER GENERATED BY DEFAULT AS IDENTITY`; chaves estrangeiras com `ON DELETE CASCADE`.
- Datas continuam em texto (`AAAA-MM-DD` ou `AAAA-MM-DD HH:MM:SS`), no fuso `FUSO_HORARIO` (padrão `America/Sao_Paulo`), como o front já espera.
- Campos sim/não (`ativo`, `concluido`, `progresso_manual`...) continuam `INTEGER` 0/1.
- **RLS ligado em todas as tabelas, sem políticas:** a API pública do Supabase (chaves `anon`/`authenticated`) não lê nem altera nada. A API do DailyMind conecta como dona das tabelas e tem acesso normal.

### Índices e Seed

O `iniciarBanco.js` cria os índices e preenche o catálogo global `sugestoes` com 26 modelos de autocuidado (categorias `feliz`, `triste`, `ansioso`, `cansado`, `irritado`, `neutro`), sem duplicar os que já existem.

> **Obs.:** O módulo de **leads** (pré-cadastro da antiga landing page) permanece no código como legado (`leadControlador.js` / `leadRotas.js`), porém não faz mais parte do banco nem das rotas ativas.

---

## Endpoints da API

Todas as rotas usam o prefixo `/api`. Cadastro, login, health check e `GET /sugestoes` são públicos; as demais exigem o cookie de sessão `HttpOnly`. O usuário é identificado pela sessão: enviar um ID no caminho ou no corpo não concede acesso a outra conta.

| Recurso | Rotas principais |
|---|---|
| Saúde e autenticação | `GET /health`, `POST /usuarios/cadastro`, `POST /usuarios/login`, `GET /usuarios/sessao`, `POST /usuarios/logout` |
| Perfil | `GET /usuarios/:id`, `PUT /usuarios/perfil` |
| Humor | `POST /humor`, `GET /humor/:usuario_id`, `GET /humor/:usuario_id/hoje`, `PUT /humor/:id`, `DELETE /humor/:id` |
| Sono | `POST /sono`, `GET /sono/:usuario_id`, `GET /sono/:usuario_id/hoje`, `PUT /sono/:id`, `DELETE /sono/:id` |
| Energia | `POST /energia`, `GET /energia/:usuario_id`, `GET /energia/:usuario_id/hoje`, `PUT /energia/:id`, `DELETE /energia/:id` |
| Lembretes | `POST /lembretes`, `GET /lembretes/:usuario_id`, `PUT /lembretes/:id`, `PUT /lembretes/:id/toggle`, `DELETE /lembretes/:id`, `GET /lembretes/:usuario_id/pendentes` |
| Tarefas | `POST /tarefas`, `GET /tarefas/:usuario_id`, `GET /tarefas/:usuario_id/hoje`, `GET /tarefas/:usuario_id/pendentes`, `GET /tarefas/item/:id`, `PUT /tarefas/:id/toggle`, `PUT /tarefas/:id`, `DELETE /tarefas/:id` |
| Metas | `POST /metas`, `GET /metas/:usuario_id`, `GET /metas/:usuario_id/ativas`, `GET /metas/:usuario_id/estatisticas`, `GET /metas/item/:id`, `PUT /metas/:id`, `PUT /metas/:id/progresso`, `PUT /metas/:id/concluir`, `DELETE /metas/:id` |
| Sugestões | `GET /sugestoes`, `GET /sugestoes/:usuario_id` |

Respostas usam JSON com `sucesso`; erros incluem `401` (sessão ausente/inválida), `403` (sem acesso ao registro), `404` (registro inexistente), `409` (e-mail duplicado) e `422` (dados inválidos). Tarefas e metas permanecem disponíveis pela API, mas não têm telas no frontend original. O schema existente não relaciona essas duas tabelas. As sugestões são calculadas com registros reais, mas o catálogo `sugestoes` não tem colunas de usuário/data para guardar histórico personalizado.

O cadastro recebe `nome`, `email`, `senha` (8 a 128 caracteres) e, opcionalmente, `idade` e `ocupacao`. Após cadastro ou login, o servidor define o cookie de sessão; chamadas privadas devem mantê-lo e não precisam usar um ID como credencial.

---

## Como Executar o Projeto

### Pré-requisitos
- **Node.js** (v22 ou superior) e **npm** instalados

### Iniciar o Projeto

1. **Navegue até a pasta `api` e instale as dependências:**
   ```bash
   cd api
   npm install
   ```

2. **Inicie o servidor de desenvolvimento:**
    ```bash
    npm run dev
    ```
    O comando prepara `api/.env` (com uma chave de sessão persistente) e, se `DATABASE_URL` estiver vazia, **sobe um PostgreSQL local sozinho**: nada precisa ser instalado. Os dados ficam em `api/db/postgres-local` (ignorado pelo Git) e continuam lá entre uma execução e outra. Na primeira vez leva alguns segundos a mais.

    Para usar outro banco (por exemplo, um projeto do Supabase só para testes), preencha `DATABASE_URL` em `api/.env`. Cuidado para não apontar para o banco de produção. `api/.env.example` documenta todas as variáveis: `DATABASE_URL`, `CHAVE_SESSAO`, `ORIGEM_PERMITIDA`, `FRONTEND_ORIGIN`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `FUSO_HORARIO` etc.

3. **Acesse a aplicação no navegador:**
   - **Aplicação (SPA):** [http://localhost:3000/](http://localhost:3000/)
   - **Health Check da API:** [http://localhost:3000/api/health](http://localhost:3000/api/health)

### Parar o Servidor
- Pressione **Ctrl + C** no terminal (o PostgreSQL local também é encerrado)

### Testes automatizados

Na pasta `api`, execute `npm test`. O comando sobe um PostgreSQL temporário (apagado no final) e cada arquivo de teste usa um banco próprio nele. A `DATABASE_URL` do `.env` nunca é usada nos testes.

### Conta administrativa

A área administrativa usa uma conta própria, definida pelas variáveis `ADMIN_EMAIL` (padrão: `administrador@dailymind.com.br`) e `ADMIN_PASSWORD` (mínimo de 12 caracteres). Sempre que o banco é inicializado, o servidor cria ou atualiza essa conta; qualquer outra conta perde o papel de administrador. Ao trocar a senha, as sessões abertas do administrador são encerradas.

- **Localmente:** na pasta `api`, execute `npm run admin:setup`. A senha é gerada e salva em `api/.env` (nunca envie esse arquivo ao GitHub). Para gerar outra, use `npm run admin:setup -- --rotate`.
- **No Render:** defina `ADMIN_PASSWORD` em **Environment**. O `render.yaml` já define `ADMIN_EMAIL`.

A mesma conta também pode entrar pelo Google ou Outlook, desde que o provedor confirme que o e-mail (`ADMIN_EMAIL`) pertence a quem está entrando: a permissão de administrador é mantida. Pelo Facebook não é possível (ele não garante e-mail verificado).

Ao entrar com essa conta pela tela de login, o painel abre automaticamente. Ele mostra, para o período escolhido: usuários cadastrados e ativos, acessos, emoção mais usada, médias de sono e energia, gráficos de humor, cadastros por mês e atividade diária. A lista de usuários traz data de cadastro, último acesso, número de acessos e registros e a emoção mais usada de cada pessoa, com opções para desativar ou excluir contas. O relatório pode ser exportado em CSV.

### Recursos desligados por enquanto

O login com redes sociais e o código de verificação por e-mail estão prontos, mas ficam **desligados** até serem configurados (chaves dos provedores e SMTP). Enquanto isso, as telas mostram só e-mail e senha, e **Criar minha conta** cria a conta na hora. Para religar, defina no `api/.env` (ou no Render) `LOGIN_SOCIAL_ATIVO=1` e/ou `VERIFICAR_EMAIL_CADASTRO=1`. A área de testes e os testes automatizados continuam testando os dois recursos.

### Criar conta com e-mail e senha (código por e-mail, quando ligado)

Ao clicar em **Criar minha conta**, o DailyMind envia um código de 6 dígitos para o e-mail informado; a conta só é criada (e a pessoa entra) depois do código correto. O código vale 10 minutos, aceita até 5 tentativas e pode ser reenviado após 30 segundos. Se o e-mail já existir, o Mimo avisa que ele já está registrado.

O envio usa SMTP (`SMTP_HOST` e demais variáveis em `api/.env.example`). Sem SMTP configurado, fora de produção o código aparece no terminal do servidor.

### Identificação como pessoa autista

No cadastro (e na conclusão do cadastro por rede social) há a pergunta voluntária "Você se identifica como pessoa autista?" (Sim / Não / Prefiro não informar). Com "Sim", a pessoa pode exibir o símbolo do infinito da neurodiversidade na foto de perfil (ativado por padrão). Tudo pode ser alterado depois no perfil. É um dado pessoal sensível: fica só na conta da pessoa e não aparece na área administrativa.

### Login com Google, Outlook e Facebook (quando ligado)

As telas de Login e Criar Conta têm botões para Google, Outlook e Facebook (OAuth 2.0; OpenID Connect com `state`, `nonce` e PKCE quando o provedor oferece). A conta é reconhecida pelo e-mail na tabela `usuarios`:

- e-mail já cadastrado → entra na conta existente, sem duplicar e sem alterá-la (na tela **Criar Conta**, o cadastro é bloqueado e o Mimo avisa que o e-mail já está registrado);
- primeiro acesso → cria a conta e mostra a tela de conclusão (nome de usuário, idade, ocupação e identificação) antes de liberar o sistema; nos acessos seguintes ela não aparece;
- só são aceitos e-mails verificados pelo provedor (no Outlook: contas pessoais ou corporativas com domínio verificado). Como o Facebook não garante e-mail verificado, ele só entra em contas que ele mesmo criou.

Na área administrativa, cada conta criada por rede social mostra um pequeno ícone da plataforma ao lado do nome.

Para ativar, cadastre o aplicativo em cada provedor e preencha as variáveis em `api/.env` (passo a passo em `api/.env.example`). Sem elas, os botões aparecem, mas avisam que aquele acesso ainda não foi ativado. O login com Apple não é oferecido (exige o Apple Developer Program, que é pago).

### Área de testes

Na pasta `api`, execute `npm run testes` (ou abra `iniciar-area-de-testes.bat`) e acesse [http://127.0.0.1:3001/testes](http://127.0.0.1:3001/testes). Esse modo:

- usa um PostgreSQL local e temporário, com um banco recriado do zero a cada início (apagado ao fechar) — o banco real (`DATABASE_URL`/Supabase) nunca é usado;
- substitui Google, Outlook e Facebook por um simulador local, que passa pelas mesmas validações do login real, e guarda os códigos de e-mail numa caixa de saída local;
- executa e mostra o resultado de cada teste: conta tradicional com código, e-mail repetido, código incorreto, identificação e símbolo, primeiro e segundo acesso por cada rede social, proteções do login social, ícones e funções da área administrativa, acesso de administrador por vários métodos, idiomas e layout — no tema e tamanho de tela escolhidos.

O modo de testes nunca é ativado com `NODE_ENV=production`. Os testes automatizados da API (`npm test`) também cobrem o login social.

---

## Deploy no Render

O projeto já inclui o blueprint `render.yaml`, que cria o Web Service apontando para a pasta `api`.

1. Envie o repositório para o GitHub.
2. No [Render](https://render.com), escolha **New > Blueprint** e selecione o repositório.
3. Confirme a criação do serviço `dailymind`. O Render configura automaticamente:
   - **Root Directory:** `api`
   - **Build Command:** `npm ci`
   - **Start Command:** `npm start`
   - **Health Check:** `/api/health`
   - **NODE_ENV:** `production` e **FUSO_HORARIO:** `America/Sao_Paulo`
4. Em **Environment**, preencha os valores secretos (o `render.yaml` só declara os nomes):
   - **DATABASE_URL:** connection string do **Session pooler** do Supabase (IPv4). No Supabase: **Project Settings > Database > Connection string > Session pooler**, trocando `[YOUR-PASSWORD]` pela senha do banco;
   - **CHAVE_SESSAO:** mínimo de 32 bytes (`node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"`);
   - **ADMIN_PASSWORD:** mínimo de 12 caracteres;
   - **ORIGEM_PERMITIDA:** origens extras liberadas no CORS (ex.: `https://guilhermecarrijo-bot.github.io`).

A cada deploy, o `npm start` roda antes o `iniciarBanco.js`, que cria ou atualiza as tabelas no Supabase. Se a `DATABASE_URL` estiver errada ou faltando, o deploy falha com uma mensagem clara nos **Logs** (a connection string nunca é mostrada). A URL pública do serviço é liberada no CORS automaticamente por meio da variável `RENDER_EXTERNAL_URL`.

Os dados ficam no Supabase, então não se perdem mais a cada deploy ou reinício do Render.

### GitHub Pages

O arquivo `index.html` na raiz redireciona para o aplicativo publicado no Render, já que o GitHub Pages não executa o backend Express.

1. No GitHub, acesse **Settings > Pages**.
2. Em **Build and deployment**, escolha **Deploy from a branch**.
3. Selecione a branch `main` e a pasta `/ (root)` e salve.
4. O `index.html` aponta para `https://dailymind-heyf.onrender.com`. Se a URL do serviço no Render mudar, atualize o endereço nele.

---

## Segurança e Boas Práticas

- **Consultas parametrizadas:** Todo SQL usa parâmetros (`$1`, `$2`...), nunca valores concatenados, para prevenir SQL Injection
- **Banco no Supabase:** RLS ligado em todas as tabelas (a API pública do Supabase não acessa os dados) e `DATABASE_URL` nunca registrada em log
- **Hash de Senhas:** Senhas protegidas com scrypt e salt individual; hashes legados são atualizados no login
- **Limite de Tentativas:** Login limitado a 10 tentativas por conta a cada 15 minutos (e 100 por IP); pedidos de código por e-mail limitados a 20 a cada 10 minutos por IP
- **Sessões:** Token opaco em cookie HttpOnly, revogável e com expiração de sete dias
- **Segredo do Backend:** `CHAVE_SESSAO` configurada fora do código; obrigatória em produção e ignorada pelo Git
- **Autorização:** Rotas privadas restringem consultas e alterações ao usuário da sessão
- **Validação de Entradas:** Validação de e-mail, senha e campos de perfil nos controladores
- **Proteção contra Payload Abusivo:** Middleware JSON com limite de `12mb` por requisição
- **Cabeçalhos de Segurança:** Middleware `helmet` habilitado
- **CORS configurável:** Origem permitida via variável de ambiente `ORIGEM_PERMITIDA`
- **Respostas Padronizadas:** Tratamento de erros com códigos HTTP semânticos (422, 401, 409, 404)

---

## Público-Alvo

- **Pessoas Neurodivergentes** — Pessoas com TDAH, autismo ou outras condições que dificultam a organização
- **Cuidadores e Família** — Pessoas que convivem com neurodivergentes e buscam ferramentas de apoio

---

## Licença e Créditos

Projeto desenvolvido para fins educacionais e acadêmicos.

**Integrantes:** Ana Eduarda Sousa Silva Soares, Byank Chrystinny Santana Lima, Emanuele Oliveira Andrade, Guilherme dos Santos Carrijo e Maria Eduarda Pereira Sastre.

**Disciplina:** Fábrica de Soluções Inteligentes

**Professores:** André Lôbo
