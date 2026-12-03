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

// Fuso horário usado para o "hoje" dos registros e para as datas gravadas pelo banco.
// O Render roda em UTC; sem isto, depois das 21h o "hoje" já seria o dia seguinte.
const fusoHorario = (process.env.FUSO_HORARIO || 'America/Sao_Paulo').trim()
try {
  new Intl.DateTimeFormat('pt-BR', { timeZone: fusoHorario })
} catch (_) {
  throw new Error(`FUSO_HORARIO inválido: ${fusoHorario}`)
}
process.env.TZ = fusoHorario

// Banco de dados: PostgreSQL (Supabase em produção). A connection string nunca é registrada em log.
const databaseUrl = (process.env.DATABASE_URL || '').trim()
if (!databaseUrl) {
  throw new Error('DATABASE_URL não definida. Em produção, configure a connection string do Supabase; no computador, use "npm run dev" (sobe um PostgreSQL local).')
}
let hostBanco
try {
  hostBanco = new URL(databaseUrl).hostname
} catch (_) {
  throw new Error('DATABASE_URL inválida: use o formato postgresql://usuario:senha@host:porta/banco.')
}
const bancoLocal = ['localhost', '127.0.0.1', '::1'].includes(hostBanco)

// Uma origem é só "protocolo://host[:porta]": um caminho no fim (ex.: ".../dailymind/")
// ou letras maiúsculas no endereço configurado não podem impedir a comparação.
const normalizarOrigem = origem => {
  const texto = (origem || '').trim().replace(/\/+$/, '')
  try {
    return new URL(texto).origin
  } catch (_) {
    return texto
  }
}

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

// Modo de testes: usa um banco separado e um simulador local das redes sociais.
// Nunca é ativado em produção e só aceita um PostgreSQL deste computador (nunca o Supabase).
const modoTeste = process.env.DAILYMIND_MODO_TESTE === '1' && ambiente !== 'production'
if (modoTeste && !bancoLocal) {
  throw new Error('O modo de testes só usa um PostgreSQL local, nunca o banco real.')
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

// Recursos que ficam desligados por enquanto (até configurar as chaves dos provedores e o SMTP).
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
  databaseUrl,
  bancoLocal,
  fusoHorario,
  frontendOrigin: frontendOrigin,
  origensPermitidas,
  urlPublica,
  modoTeste,
  loginSocial,
  recursos,
  smtp
})