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
const { criarLimite } = require('../seguranca/limiteDeTentativas')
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

// Limites de tentativas (só na memória do servidor). Nos testes automatizados e no
// modo de testes os limites são folgados, pois as baterias repetem os fluxos várias vezes.
const folgado = configuracao.modoTeste || configuracao.ambiente === 'test'
const muitasTentativas = (_, res) => res.status(429).json({ sucesso: false, mensagem: 'Muitas tentativas em pouco tempo. Tente novamente mais tarde.' })
const emailDoPedido = (req) => String(req.body?.email || '').trim().toLowerCase()

// Pedidos de código por e-mail: evita o uso do site para envio em massa.
const limitarPedidosDeCodigo = criarLimite({ janelaMs: 10 * 60_000, maximo: folgado ? 1000 : 20, aoExceder: muitasTentativas })
// Login: impede adivinhar senhas (por conta e por IP), inclusive a do administrador.
const limitarLoginPorConta = criarLimite({ janelaMs: 15 * 60_000, maximo: folgado ? 1000 : 10, chave: (req) => `${req.ip || 'local'}|${emailDoPedido(req)}`, aoExceder: muitasTentativas })
const limitarLoginPorIp = criarLimite({ janelaMs: 15 * 60_000, maximo: folgado ? 5000 : 100, aoExceder: muitasTentativas })
// Confirmação do código: cada cadastro já aceita só 5 tentativas; este limite é por IP.
const limitarConfirmacoes = criarLimite({ janelaMs: 10 * 60_000, maximo: folgado ? 1000 : 60, aoExceder: muitasTentativas })

// Usuários
// Criar conta: 1) envia o código por e-mail; 2) confirma o código e cria a conta.
rotas.post('/usuarios/cadastro', limitarPedidosDeCodigo, lidarComErroAssincrono(cadastrarUsuario))
rotas.post('/usuarios/cadastro/confirmar', limitarConfirmacoes, lidarComErroAssincrono(confirmarCadastro))
rotas.post('/usuarios/cadastro/reenviar', limitarPedidosDeCodigo, lidarComErroAssincrono(reenviarCodigoCadastro))
rotas.post('/usuarios/login', limitarLoginPorIp, limitarLoginPorConta, lidarComErroAssincrono(loginUsuario))
// Login e cadastro só aceitam POST. Quem abre esses endereços no navegador volta ao app.
rotas.get(['/usuarios/login', '/usuarios/cadastro'], (_, res) => res.redirect('/'))
rotas.get('/sugestoes', lidarComErroAssincrono(listarTodasSugestoes))
rotas.get('/usuarios/sessao', verificarSessao, lidarComErroAssincrono(consultarSessao))

rotas.use(exigirAutenticacao, autorizarAcesso)

rotas.post('/usuarios/logout', lidarComErroAssincrono(logoutUsuario))
rotas.get('/usuarios/:id', lidarComErroAssincrono(consultarPerfil))
rotas.put('/usuarios/perfil', lidarComErroAssincrono(atualizarPerfil))
rotas.post('/usuarios/concluir-cadastro', lidarComErroAssincrono(concluirCadastroSocial))

// Humor
rotas.post('/humor', lidarComErroAssincrono(registrarHumor))
rotas.get('/humor/:usuario_id', lidarComErroAssincrono(listarHumor))
rotas.get('/humor/:usuario_id/hoje', lidarComErroAssincrono(obterHumorHoje))
rotas.put('/humor/:id', lidarComErroAssincrono(editarHumor))
rotas.delete('/humor/:id', lidarComErroAssincrono(removerHumor))

// Sono
rotas.post('/sono', lidarComErroAssincrono(registrarSono))
rotas.get('/sono/:usuario_id', lidarComErroAssincrono(listarSono))
rotas.get('/sono/:usuario_id/hoje', lidarComErroAssincrono(obterSonoHoje))
rotas.put('/sono/:id', lidarComErroAssincrono(editarSono))
rotas.delete('/sono/:id', lidarComErroAssincrono(removerSono))

// Energia
rotas.post('/energia', lidarComErroAssincrono(registrarEnergia))
rotas.get('/energia/:usuario_id', lidarComErroAssincrono(listarEnergia))
rotas.get('/energia/:usuario_id/hoje', lidarComErroAssincrono(obterEnergiaHoje))
rotas.put('/energia/:id', lidarComErroAssincrono(editarEnergia))
rotas.delete('/energia/:id', lidarComErroAssincrono(removerEnergia))

// Lembretes
rotas.post('/lembretes', lidarComErroAssincrono(criarLembrete))
rotas.get('/lembretes/:usuario_id', lidarComErroAssincrono(listarLembretes))
rotas.put('/lembretes/:id', lidarComErroAssincrono(atualizarLembrete))
rotas.put('/lembretes/:id/toggle', lidarComErroAssincrono(alternarLembrete))
rotas.delete('/lembretes/:id', lidarComErroAssincrono(removerLembrete))
rotas.get('/lembretes/:usuario_id/pendentes', lidarComErroAssincrono(contarPendentes))

// Tarefas (Checklist)
rotas.post('/tarefas', lidarComErroAssincrono(criarTarefa))
rotas.get('/tarefas/:usuario_id', lidarComErroAssincrono(listarTarefas))
rotas.get('/tarefas/:usuario_id/hoje', lidarComErroAssincrono(obterTarefasHoje))
rotas.get('/tarefas/:usuario_id/pendentes', lidarComErroAssincrono(contarTarefasPendentes))
rotas.get('/tarefas/item/:id', lidarComErroAssincrono(obterTarefa))
rotas.put('/tarefas/:id/toggle', lidarComErroAssincrono(alternarTarefa))
rotas.put('/tarefas/:id', lidarComErroAssincrono(atualizarTarefa))
rotas.delete('/tarefas/:id', lidarComErroAssincrono(removerTarefa))

// Metas (Objetivos com período definido)
rotas.post('/metas', lidarComErroAssincrono(criarMeta))
rotas.get('/metas/:usuario_id', lidarComErroAssincrono(listarMetas))
rotas.get('/metas/:usuario_id/ativas', lidarComErroAssincrono(obterMetasAtivas))
rotas.get('/metas/:usuario_id/estatisticas', lidarComErroAssincrono(obterEstatisticas))
rotas.get('/metas/item/:id', lidarComErroAssincrono(obterMeta))
rotas.put('/metas/:id', lidarComErroAssincrono(atualizarMeta))
rotas.put('/metas/:id/progresso', lidarComErroAssincrono(atualizarProgresso))
rotas.put('/metas/:id/concluir', lidarComErroAssincrono(concluirMeta))
rotas.delete('/metas/:id', lidarComErroAssincrono(removerMeta))

// Sugestões
rotas.get('/sugestoes/:usuario_id', lidarComErroAssincrono(obterSugestoes))

module.exports = rotas
