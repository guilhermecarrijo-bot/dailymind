const { Router } = require('express')
const {
  cadastrarUsuario,
  confirmarCadastro,
  reenviarCodigoCadastro,
  loginUsuario,
  consultarPerfil,
  atualizarPerfil,
  consultarSessao,
  logoutUsuario,
  concluirCadastroSocial
} = require('../controladores/usuarioControlador')
const configuracao = require('../config/ambiente')
const { exigirAutenticacao, verificarSessao } = require('../seguranca/sessoes')
const autorizarAcesso = require('../seguranca/autorizarAcesso')
const { registrarHumor, listarHumor, obterHumorHoje, editarHumor, removerHumor } = require('../controladores/humorControlador')
const { registrarSono, listarSono, obterSonoHoje, editarSono, removerSono } = require('../controladores/sonoControlador')
const { registrarEnergia, listarEnergia, obterEnergiaHoje, editarEnergia, removerEnergia } = require('../controladores/energiaControlador')
const { criarLembrete, listarLembretes, atualizarLembrete, alternarLembrete, removerLembrete, contarPendentes } = require('../controladores/lembreteControlador')
const { obterSugestoes, listarTodasSugestoes } = require('../controladores/sugestaoControlador')
const {
  criarTarefa,
  listarTarefas,
  obterTarefa,
  alternarTarefa,
  atualizarTarefa,
  removerTarefa,
  contarPendentes: contarTarefasPendentes,
  obterTarefasHoje
} = require('../controladores/tarefaControlador')
const {
  criarMeta,
  listarMetas,
  obterMeta,
  atualizarMeta,
  atualizarProgresso,
  concluirMeta,
  removerMeta,
  obterMetasAtivas,
  obterEstatisticas
} = require('../controladores/metaControlador')

const rotas = Router()
const lidarComErroAssincrono = controlador => (req, res, next) => {
  Promise.resolve(controlador(req, res, next)).catch(next)
}

// Limite por IP para pedidos de código por e-mail (evita uso do site para envio em massa).
const pedidosDeCodigo = new Map()
function limitarPedidosDeCodigo(req, res, next) {
  const limite = configuracao.modoTeste || configuracao.ambiente === 'test' ? 1000 : 20
  const chave = req.ip || 'local'
  const agora = Date.now()
  const recentes = (pedidosDeCodigo.get(chave) || []).filter(tempo => agora - tempo < 10 * 60_000)
  if (recentes.length >= limite) {
    return res.status(429).json({ sucesso: false, mensagem: 'Muitas tentativas em pouco tempo. Tente novamente mais tarde.' })
  }
  recentes.push(agora)
  pedidosDeCodigo.set(chave, recentes)
  return next()
}

// Usuários
// Criar conta: 1) envia o código por e-mail; 2) confirma o código e cria a conta.
rotas.post('/usuarios/cadastro', limitarPedidosDeCodigo, lidarComErroAssincrono(cadastrarUsuario))
rotas.post('/usuarios/cadastro/confirmar', lidarComErroAssincrono(confirmarCadastro))
rotas.post('/usuarios/cadastro/reenviar', limitarPedidosDeCodigo, lidarComErroAssincrono(reenviarCodigoCadastro))
rotas.post('/usuarios/login', lidarComErroAssincrono(loginUsuario))
// Login e cadastro só aceitam POST. Quem abre esses endereços no navegador volta ao app.
rotas.get(['/usuarios/login', '/usuarios/cadastro'], (_, res) => res.redirect('/'))
rotas.get('/sugestoes', listarTodasSugestoes)
rotas.get('/usuarios/sessao', verificarSessao, consultarSessao)

rotas.use(exigirAutenticacao, autorizarAcesso)

rotas.post('/usuarios/logout', logoutUsuario)
rotas.get('/usuarios/:id', consultarPerfil)
rotas.put('/usuarios/perfil', atualizarPerfil)
rotas.post('/usuarios/concluir-cadastro', concluirCadastroSocial)

// Humor
rotas.post('/humor', registrarHumor)
rotas.get('/humor/:usuario_id', listarHumor)
rotas.get('/humor/:usuario_id/hoje', obterHumorHoje)
rotas.put('/humor/:id', editarHumor)
rotas.delete('/humor/:id', removerHumor)

// Sono
rotas.post('/sono', registrarSono)
rotas.get('/sono/:usuario_id', listarSono)
rotas.get('/sono/:usuario_id/hoje', obterSonoHoje)
rotas.put('/sono/:id', editarSono)
rotas.delete('/sono/:id', removerSono)

// Energia
rotas.post('/energia', registrarEnergia)
rotas.get('/energia/:usuario_id', listarEnergia)
rotas.get('/energia/:usuario_id/hoje', obterEnergiaHoje)
rotas.put('/energia/:id', editarEnergia)
rotas.delete('/energia/:id', removerEnergia)

// Lembretes
rotas.post('/lembretes', criarLembrete)
rotas.get('/lembretes/:usuario_id', listarLembretes)
rotas.put('/lembretes/:id', atualizarLembrete)
rotas.put('/lembretes/:id/toggle', alternarLembrete)
rotas.delete('/lembretes/:id', removerLembrete)
rotas.get('/lembretes/:usuario_id/pendentes', contarPendentes)

// Tarefas (Checklist)
rotas.post('/tarefas', criarTarefa)
rotas.get('/tarefas/:usuario_id', listarTarefas)
rotas.get('/tarefas/:usuario_id/hoje', obterTarefasHoje)
rotas.get('/tarefas/:usuario_id/pendentes', contarTarefasPendentes)
rotas.get('/tarefas/item/:id', obterTarefa)
rotas.put('/tarefas/:id/toggle', alternarTarefa)
rotas.put('/tarefas/:id', atualizarTarefa)
rotas.delete('/tarefas/:id', removerTarefa)

// Metas (Objetivos com período definido)
rotas.post('/metas', criarMeta)
rotas.get('/metas/:usuario_id', listarMetas)
rotas.get('/metas/:usuario_id/ativas', obterMetasAtivas)
rotas.get('/metas/:usuario_id/estatisticas', obterEstatisticas)
rotas.get('/metas/item/:id', obterMeta)
rotas.put('/metas/:id', atualizarMeta)
rotas.put('/metas/:id/progresso', atualizarProgresso)
rotas.put('/metas/:id/concluir', concluirMeta)
rotas.delete('/metas/:id', removerMeta)

// Sugestões
rotas.get('/sugestoes/:usuario_id', obterSugestoes)

module.exports = rotas
