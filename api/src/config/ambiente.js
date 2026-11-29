const path = require('path')

require('dotenv').config({ path: path.resolve(__dirname, '../../.env') })

const chaveSessao = process.env.CHAVE_SESSAO || undefined

if (chaveSessao && Buffer.byteLength(chaveSessao) < 32) {
  throw new Error('CHAVE_SESSAO deve ter pelo menos 32 bytes.')
}

const ambiente = process.env.NODE_ENV || 'development'

if (!chaveSessao) {
  throw new Error('CHAVE_SESSAO é obrigatória. Execute configurarAmbiente.js antes de iniciar a API.')
}

const porta = process.env.PORT || 3000

if (!Number.isInteger(Number(porta)) || Number(porta) <= 0) {
  throw new Error('PORT invalido.')
}

const frontendOrigin = process.env.FRONTEND_ORIGIN || ''
if (frontendOrigin === '*') {
  throw new Error('FRONTEND_ORIGIN nao pode ser "*" quando ha cookies com credenciais.')
}

const dbPath = process.env.DAILYMIND_DB_PATH
  ? path.resolve(process.env.DAILYMIND_DB_PATH)
  : path.join(path.resolve(__dirname, '../../db'), 'dailymind.db')

const pastaPublica = path.resolve(__dirname, '../../frontend')
const foraDePastaPublica = !path.resolve(dbPath).startsWith(pastaPublica + path.sep) && path.resolve(dbPath) !== pastaPublica

const normalizarOrigem = origem => (origem || '').trim().replace(/\/+$/, '')

const origensPermitidasConfiguradas = (process.env.ORIGEM_PERMITIDA || 'http://localhost:8000,http://127.0.0.1:8000')
  .split(',')
  .map(normalizarOrigem)
  .filter(Boolean)

// Em produção no Render a própria URL pública do serviço precisa ser aceita
// para que as requisições same-origin (ex.: login via POST) passem pelo CORS.
const origensDoRender = [
  frontendOrigin,
  process.env.RENDER_EXTERNAL_URL,
  process.env.RENDER_EXTERNAL_HOSTNAME ? `https://${process.env.RENDER_EXTERNAL_HOSTNAME}` : ''
]
  .map(normalizarOrigem)
  .filter(Boolean)

// Endereço público do site, usado para montar o retorno do login social
// (precisa ser idêntico ao cadastrado no Google Cloud e no Microsoft Entra).
const urlPublica = normalizarOrigem(process.env.URL_PUBLICA || process.env.RENDER_EXTERNAL_URL || `http://localhost:${porta}`)

// Modo de testes: usa um banco separado e um simulador local de Google/Outlook.
// Nunca é ativado em produção nem com o banco de dados real.
const caminhoBancoReal = path.join(path.resolve(__dirname, '../../db'), 'dailymind.db')
const modoTeste = process.env.DAILYMIND_MODO_TESTE === '1' && ambiente !== 'production'
if (modoTeste && (!process.env.DAILYMIND_DB_PATH || path.resolve(dbPath) === caminhoBancoReal)) {
  throw new Error('O modo de testes exige um banco separado (DAILYMIND_DB_PATH) e nunca usa o banco real.')
}

// Envio de e-mail (código de verificação do cadastro). Sem SMTP_HOST, fora de
// produção o código aparece no terminal do servidor.
const smtp = Object.freeze({
  host: (process.env.SMTP_HOST || '').trim(),
  porta: Number(process.env.SMTP_PORT || 587),
  seguro: ['true', '1'].includes(String(process.env.SMTP_SEGURO || '').trim().toLowerCase()),
  usuario: (process.env.SMTP_USUARIO || '').trim(),
  senha: process.env.SMTP_SENHA || '',
  remetente: (process.env.EMAIL_REMETENTE || process.env.SMTP_USUARIO || 'DailyMind <nao-responda@dailymind.local>').trim()
})

// Recursos que ficam desligados até a migração do banco para o PostgreSQL.
// O código continua no projeto; para religar, defina a variável como "1" (ou "true").
const ligado = (nome) => ['true', '1'].includes(String(process.env[nome] || '').trim().toLowerCase())
const recursos = Object.freeze({
  // Botões e rotas de login com Google, Outlook e Facebook.
  loginSocial: ligado('LOGIN_SOCIAL_ATIVO'),
  // Código de 6 dígitos por e-mail antes de criar a conta (exige SMTP em produção).
  verificacaoEmail: ligado('VERIFICAR_EMAIL_CADASTRO')
})

const loginSocial = Object.freeze({
  google: Object.freeze({
    clientId: (process.env.GOOGLE_CLIENT_ID || '').trim(),
    clientSecret: (process.env.GOOGLE_CLIENT_SECRET || '').trim()
  }),
  outlook: Object.freeze({
    clientId: (process.env.MICROSOFT_CLIENT_ID || '').trim(),
    clientSecret: (process.env.MICROSOFT_CLIENT_SECRET || '').trim(),
    tenant: (process.env.MICROSOFT_TENANT || 'common').trim()
  }),
  facebook: Object.freeze({
    clientId: (process.env.FACEBOOK_APP_ID || '').trim(),
    clientSecret: (process.env.FACEBOOK_APP_SECRET || '').trim()
  })
})

const origensPermitidas = [...new Set([
  ...origensPermitidasConfiguradas,
  ...origensDoRender,
  `http://localhost:${porta}`,
  `http://127.0.0.1:${porta}`
])]

module.exports = Object.freeze({
  ambiente,
  porta,
  chaveSessao,
  adminEmail: (process.env.ADMIN_EMAIL || 'administrador@dailymind.com.br').trim().toLowerCase(),
  adminSenha: process.env.ADMIN_PASSWORD || '',
  caminhoBanco: dbPath,
  frontendOrigin: frontendOrigin,
  origensPermitidas,
  urlPublica,
  modoTeste,
  loginSocial,
  recursos,
  smtp
})