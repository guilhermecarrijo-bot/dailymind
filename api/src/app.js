const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const path = require('path')
const configuracao = require('./config/ambiente')

const rotasDailyMind = require('./rotas/dailyMindRotas')
const rotasAdmin = require('./rotas/adminRotas')

const app = express()
// O Render (e outros proxies) encaminha o IP real em X-Forwarded-For.
app.set('trust proxy', 1)
// Middlewares de segurança e parsing
app.use(helmet({
  contentSecurityPolicy: false
}))
const corsDoApp = cors({
  origin: (origem, callback) => {
    if (!origem) return callback(null, true)

    let permitida = configuracao.origensPermitidas.includes(origem)
    if (configuracao.ambiente !== 'production') {
      try {
        const urlOrigem = new URL(origem)
        permitida ||= ['localhost', '127.0.0.1'].includes(urlOrigem.hostname)
          || /^(192\.168\.|10\.\d{1,3}\.|172\.(1[6-9]|2\d|3[01])\.)/.test(urlOrigem.hostname)
      } catch (_) { permitida = false }
    }

    if (permitida) return callback(null, true)
    // Recusa com 403 (e não "Erro interno do servidor"), sem encher o log de erros.
    const erro = new Error('Origem não permitida pelo CORS')
    erro.origemRecusada = true
    return callback(erro, false)
  },
  credentials: true
})
app.use(corsDoApp)
app.use(express.json({ limit: '12mb' }))

// Servir arquivos estáticos do frontend
const caminhoFrontend = path.resolve(__dirname, '../../frontend')
app.use(express.static(caminhoFrontend))

// Rotas da API
// Rota de health check
app.get('/api/health', (_, res) => res.json({ sucesso: true, mensagem: 'DailyMind API funcionando!' }))
// Login social (Google e Outlook): rotas públicas, montadas antes das que exigem sessão.
app.use('/api/auth', require('./seguranca/loginSocial').rotas)
// Área de testes: existe apenas no modo de testes, que usa um banco separado.
if (configuracao.modoTeste) {
  app.use('/api/testes', require('./testes/rotasTeste'))
  app.use('/testes', express.static(path.resolve(__dirname, '../testes/area')))
}
app.use('/api/admin', rotasAdmin)
app.use('/api', rotasDailyMind)

// Fallback para o frontend
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next()
  res.sendFile(path.join(caminhoFrontend, 'index.html'))
})

app.use((erro, req, res, next) => {
  if (res.headersSent) return next(erro)
  if (erro.origemRecusada) {
    return res.status(403).json({ sucesso: false, mensagem: 'Origem não permitida.' })
  }
  // Corpo da requisição com JSON malformado ou grande demais: é erro de quem enviou.
  if (erro.type === 'entity.parse.failed') {
    return res.status(400).json({ sucesso: false, mensagem: 'Dados enviados em formato inválido.' })
  }
  if (erro.type === 'entity.too.large') {
    return res.status(413).json({ sucesso: false, mensagem: 'Os dados enviados são grandes demais.' })
  }
  console.error(erro)
  res.status(500).json({ sucesso: false, mensagem: 'Erro interno do servidor.' })
})

module.exports = app
