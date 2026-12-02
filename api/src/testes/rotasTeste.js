// Consultas auxiliares da área de testes. Carregado SOMENTE no modo de testes,
// que sempre usa um banco separado (nunca o banco real).
const { Router } = require('express')
const configuracao = require('../config/ambiente')
const banco = require('../repositorio')

if (!configuracao.modoTeste) {
  throw new Error('As rotas da área de testes só podem ser carregadas no modo de testes.')
}

const rotas = Router()

// Quantas contas existem com o e-mail informado (para provar que não há duplicatas).
rotas.get('/contas', (req, res, next) => {
  const email = String(req.query.email || '').trim().toLowerCase()
  banco.todos(`SELECT id, nome, email, role, ativo, data_cadastro, identidade_autista, exibir_cordao, provedor_origem, cadastro_concluido, idade, ocupacao
    FROM usuarios WHERE lower(email) = $1`, [email])
    .then(contas => res.json({ sucesso: true, quantidade: contas.length, contas }))
    .catch(next)
})

// Código de verificação "enviado" por e-mail (no modo de testes nada sai do computador).
rotas.get('/emails', (req, res) => {
  const mensagens = require('../servicos/email').mensagensPara(req.query.para)
  res.json({ sucesso: true, quantidade: mensagens.length, ultima: mensagens[mensagens.length - 1] || null })
})

rotas.get('/ambiente', (_, res) => {
  res.json({
    sucesso: true,
    modoTeste: true,
    adminEmail: configuracao.adminEmail,
    adminSenha: configuracao.adminSenha,
    urlPublica: configuracao.urlPublica
  })
})

module.exports = rotas
