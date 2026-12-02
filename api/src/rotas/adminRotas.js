const { Router } = require('express')
const { exigirAutenticacao } = require('../seguranca/sessoes')
const {
  resumo,
  listarUsuarios,
  atualizarStatusUsuario,
  excluirUsuario
} = require('../controladores/adminControlador')

const rotas = Router()
// Express 4 não captura erros de funções assíncronas: eles vão para o tratador de erros.
const assincrono = controlador => (req, res, next) => Promise.resolve(controlador(req, res, next)).catch(next)
const limitesPorIp = new Map()

function aplicarRateLimit(req, res, next) {
  const chave = req.ip || 'local'
  const agora = Date.now()
  const entradas = limitesPorIp.get(chave) || []
  const recentes = entradas.filter((tempo) => agora - tempo < 60_000)

  if (recentes.length >= 60) {
    return res.status(429).json({ sucesso: false, mensagem: 'Muitas tentativas em pouco tempo. Tente novamente mais tarde.' })
  }

  recentes.push(agora)
  limitesPorIp.set(chave, recentes)
  return next()
}

function requerAdmin(req, res, next) {
  if (!req.usuario || req.usuario.role !== 'admin') {
    return res.status(403).json({ sucesso: false, mensagem: 'Acesso restrito ao painel administrativo.' })
  }

  return next()
}

rotas.use(exigirAutenticacao)
rotas.use(aplicarRateLimit)
rotas.use(requerAdmin)

rotas.get('/resumo', assincrono(resumo))
rotas.get('/usuarios', assincrono(listarUsuarios))
rotas.put('/usuarios/:id/status', assincrono(atualizarStatusUsuario))
rotas.delete('/usuarios/:id', assincrono(excluirUsuario))

module.exports = rotas
