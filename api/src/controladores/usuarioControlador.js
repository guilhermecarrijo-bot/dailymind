const crypto = require('crypto')
const banco = require('../repositorio')
const validator = require('validator')
const { criarSessao, encerrarSessao } = require('../seguranca/sessoes')
const { hashSenha, verificarSenha } = require('../seguranca/senhas')
const configuracao = require('../config/ambiente')
const pendentes = require('../seguranca/cadastrosPendentes')
const { enviarCodigoVerificacao } = require('../servicos/email')
const { camposExtrasUsuario, normalizarUsuario, lerIdentificacao } = require('../utilitarios/camposUsuario')

const IDIOMAS = ['pt-BR', 'en', 'es']

function camposAcessoUsuario() {
  return `${banco.temColuna('usuarios', 'role') ? 'role' : "'user' AS role"}, ${banco.temColuna('usuarios', 'ativo') ? 'ativo' : '1 AS ativo'}`
}

function aplicarPapelAdmin(usuario) {
  if (usuario && !banco.temColuna('usuarios', 'role')
      && usuario.email?.toLowerCase() === configuracao.adminEmail.toLowerCase()) {
    usuario.role = 'admin'
  }
  return usuario
}

function selecionarUsuario(id) {
  const usuario = banco.prepare(
    `SELECT id, nome, email, idade, ocupacao, bio, foto_perfil, banner_perfil, ${camposAcessoUsuario()}, ${camposExtrasUsuario()} FROM usuarios WHERE id = ?`
  ).get(id)
  return normalizarUsuario(aplicarPapelAdmin(usuario))
}

// Campos opcionais comuns ao cadastro, à tela de conclusão e ao perfil.
function validarIdadeOcupacao({ idade, ocupacao }) {
  if (idade !== undefined && idade !== null && idade !== '' && (!Number.isInteger(idade) || idade < 1 || idade > 150)) {
    return 'A idade deve estar entre 1 e 150 anos.'
  }
  if (ocupacao !== undefined && ocupacao !== null && (typeof ocupacao !== 'string' || ocupacao.trim().length > 100)) {
    return 'A ocupação pode ter no máximo 100 caracteres.'
  }
  return null
}

const nomeValido = (nome) => typeof nome === 'string' && nome.trim().length >= 3 && nome.trim().length <= 100
const emailJaCadastrado = (email) => Boolean(banco.prepare('SELECT id FROM usuarios WHERE email = ?').get(email))

// ==================== CADASTRO COM CÓDIGO POR E-MAIL ====================

// Etapa 1: valida os dados e envia o código. A conta ainda NÃO é criada.
// (Com VERIFICAR_EMAIL_CADASTRO desligado, a conta é criada aqui mesmo, sem código.)
async function cadastrarUsuario(req, res) {
  const { nome, email, senha, idade, ocupacao } = req.body
  const emailNormalizado = typeof email === 'string' ? email.trim().toLowerCase() : ''

  if (!nomeValido(nome)) {
    return res.status(422).json({ sucesso: false, mensagem: 'Nome deve ter entre 3 e 100 caracteres.' })
  }
  if (!validator.isEmail(emailNormalizado)) {
    return res.status(422).json({ sucesso: false, mensagem: 'E-mail inválido.' })
  }
  if (typeof senha !== 'string' || senha.length < 8 || senha.length > 128) {
    return res.status(422).json({ sucesso: false, mensagem: 'A senha deve ter entre 8 e 128 caracteres.' })
  }
  const erroOpcional = validarIdadeOcupacao({ idade, ocupacao })
  if (erroOpcional) return res.status(422).json({ sucesso: false, mensagem: erroOpcional })
  const identificacao = lerIdentificacao(req.body)
  if (identificacao.erro) return res.status(422).json({ sucesso: false, mensagem: identificacao.erro })

  if (emailJaCadastrado(emailNormalizado)) {
    return res.status(409).json({ sucesso: false, mensagem: 'E-mail já cadastrado.' })
  }

  const idioma = IDIOMAS.includes(req.body.idioma) ? req.body.idioma : 'pt-BR'
  const dados = {
    nome: nome.trim(),
    email: emailNormalizado,
    senhaHash: await hashSenha(senha),
    idade: idade || null,
    ocupacao: ocupacao?.trim() || null,
    identidade: identificacao.identidade,
    exibirCordao: identificacao.exibirCordao,
    idioma
  }

  // Verificação por e-mail desligada (até a migração para o PostgreSQL): cria a conta na hora.
  if (!configuracao.recursos.verificacaoEmail) return criarContaPorEmail(dados, res)

  const pendente = pendentes.criarPendente(dados)
  if (!pendente) {
    return res.status(503).json({ sucesso: false, mensagem: 'Não foi possível enviar o código agora. Tente novamente em instantes.' })
  }

  try {
    await enviarCodigoVerificacao({ para: emailNormalizado, codigo: pendente.codigo, idioma })
  } catch (erro) {
    pendentes.descartarPendente(pendente.id)
    console.error('Falha ao enviar o código de verificação:', erro.message)
    return res.status(503).json({ sucesso: false, mensagem: 'Não foi possível enviar o código agora. Tente novamente em instantes.' })
  }

  res.status(202).json({
    sucesso: true,
    pendente: true,
    mensagem: 'Código enviado.',
    verificacao: pendente.id,
    email: emailNormalizado,
    validadeSegundos: pendente.validadeSegundos,
    reenviarEmSegundos: pendente.reenviarEmSegundos
  })
}

// Etapa 2: com o código correto, cria a conta e já entra nela.
function confirmarCadastro(req, res) {
  if (!configuracao.recursos.verificacaoEmail) {
    return res.status(410).json({ sucesso: false, mensagem: 'Código expirado. Peça um novo código.' })
  }
  const { verificacao, codigo } = req.body
  const conferencia = pendentes.conferirCodigo(verificacao, String(codigo ?? '').trim())
  if (conferencia.resultado === 'expirado') {
    return res.status(410).json({ sucesso: false, mensagem: 'Código expirado. Peça um novo código.' })
  }
  if (conferencia.resultado === 'incorreto') {
    return res.status(422).json({ sucesso: false, mensagem: 'Código incorreto.', tentativasRestantes: conferencia.tentativasRestantes })
  }

  pendentes.descartarPendente(verificacao)
  return criarContaPorEmail(conferencia.dados, res)
}

// Cria a conta (e já entra nela) com os dados validados no cadastro.
function criarContaPorEmail(dados, res) {
  if (emailJaCadastrado(dados.email)) {
    return res.status(409).json({ sucesso: false, mensagem: 'E-mail já cadastrado.' })
  }

  let usuarioId
  try {
    usuarioId = banco.transacao(() => {
      const resultado = banco.prepare(
        `INSERT INTO usuarios (nome, email, senha, idade, ocupacao, identidade_autista, exibir_cordao, provedor_origem, cadastro_concluido)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'email', 1)`
      ).run(dados.nome, dados.email, dados.senhaHash, dados.idade, dados.ocupacao, dados.identidade, dados.exibirCordao)
      const novoUsuarioId = Number(resultado.lastInsertRowid)
      criarSessao(novoUsuarioId, res)
      return novoUsuarioId
    })()
  } catch (erro) {
    if (erro.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ sucesso: false, mensagem: 'E-mail já cadastrado.' })
    }
    throw erro
  }

  res.status(201).json({ sucesso: true, mensagem: 'Conta criada com sucesso!', usuario: selecionarUsuario(usuarioId) })
}

async function reenviarCodigoCadastro(req, res) {
  if (!configuracao.recursos.verificacaoEmail) {
    return res.status(410).json({ sucesso: false, mensagem: 'Código expirado. Peça um novo código.' })
  }
  const renovacao = pendentes.renovarCodigo(req.body.verificacao)
  if (renovacao.expirado) {
    return res.status(410).json({ sucesso: false, mensagem: 'Código expirado. Peça um novo código.' })
  }
  if (renovacao.aguardar) {
    return res.status(429).json({ sucesso: false, mensagem: 'Aguarde alguns segundos para pedir um novo código.', aguardarSegundos: renovacao.aguardar })
  }
  try {
    await enviarCodigoVerificacao({ para: renovacao.dados.email, codigo: renovacao.codigo, idioma: renovacao.dados.idioma })
  } catch (erro) {
    console.error('Falha ao reenviar o código de verificação:', erro.message)
    return res.status(503).json({ sucesso: false, mensagem: 'Não foi possível enviar o código agora. Tente novamente em instantes.' })
  }
  res.json({ sucesso: true, mensagem: 'Enviamos um novo código.', validadeSegundos: renovacao.validadeSegundos, reenviarEmSegundos: renovacao.reenviarEmSegundos })
}

// ==================== LOGIN ====================

async function loginUsuario(req, res) {
  const { email, senha } = req.body
  const emailNormalizado = typeof email === 'string' ? email.trim().toLowerCase() : ''

  if (!emailNormalizado || typeof senha !== 'string') {
    return res.status(422).json({ sucesso: false, mensagem: 'E-mail e senha são obrigatórios.' })
  }

  const conta = banco.prepare(`SELECT id, senha, email, ${camposAcessoUsuario()} FROM usuarios WHERE email = ?`).get(emailNormalizado)
  const resultadoSenha = conta ? await verificarSenha(senha, conta.senha) : { valida: false, legado: false }

  if (!conta || !resultadoSenha.valida) {
    return res.status(401).json({ sucesso: false, mensagem: 'E-mail ou senha incorretos.' })
  }

  if (Number(conta.ativo) === 0) {
    return res.status(403).json({ sucesso: false, mensagem: 'Esta conta está desativada.' })
  }

  const senhaAtualizada = resultadoSenha.legado ? await hashSenha(senha) : null
  banco.transacao(() => {
    if (resultadoSenha.legado) {
      banco.prepare('UPDATE usuarios SET senha = ? WHERE id = ?').run(senhaAtualizada, conta.id)
    }
    criarSessao(conta.id, res)
  })()
  res.json({ sucesso: true, mensagem: 'Login realizado com sucesso!', usuario: selecionarUsuario(conta.id) })
}

// ==================== REDES SOCIAIS ====================

// Nome vindo da rede social ajustado às mesmas regras do cadastro (3 a 100 caracteres).
function nomeParaContaSocial(nome, email) {
  const limpo = String(nome || '').replace(/[\u0000-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim().slice(0, 100)
  if (limpo.length >= 3) return limpo
  const parteLocal = email.split('@')[0].slice(0, 100)
  return parteLocal.length >= 3 ? parteLocal : email.slice(0, 100)
}

// Entrada por Google, Outlook ou Facebook. A conta é reconhecida pelo e-mail
// já verificado pela rede social: se existir, entra nela (mantendo papel de
// administrador e status); se for o primeiro acesso, cria o registro com a origem
// da conta e marca o cadastro como pendente de conclusão.
// Uma conta existente nunca é alterada ou apagada por este fluxo.
// "podeVincular" decide se esta rede social pode entrar numa conta já existente
// (ex.: o Facebook não garante e-mail verificado, então só entra nas contas que ele criou).
async function acessarComContaSocial({ email, nome, modo, provedor, podeVincular = () => true }, res) {
  const emailNormalizado = String(email || '').trim().toLowerCase()
  if (!validator.isEmail(emailNormalizado)) {
    return { sucesso: false, motivo: 'emailInvalido' }
  }

  const entrarNaConta = (conta) => {
    if (modo === 'cadastro' || !podeVincular(normalizarUsuario({ ...conta }))) return { sucesso: false, motivo: 'emailCadastrado' }
    if (Number(conta.ativo) === 0) return { sucesso: false, motivo: 'contaDesativada' }
    banco.transacao(() => criarSessao(conta.id, res))()
    return { sucesso: true, criado: false, usuario: selecionarUsuario(conta.id) }
  }

  const consultarConta = () => banco.prepare(`SELECT id, ${camposAcessoUsuario()}, ${camposExtrasUsuario()} FROM usuarios WHERE email = ?`).get(emailNormalizado)
  const existente = consultarConta()
  if (existente) return entrarNaConta(existente)

  // Contas criadas por rede social recebem uma senha aleatória que ninguém conhece:
  // o acesso continua sendo feito pela rede social.
  const senhaHash = await hashSenha(crypto.randomBytes(32).toString('base64url'))
  try {
    const usuarioId = banco.transacao(() => {
      const resultado = banco.prepare(
        `INSERT INTO usuarios (nome, email, senha, provedor_origem, cadastro_concluido, identidade_autista, exibir_cordao)
         VALUES (?, ?, ?, ?, 0, NULL, 0)`
      ).run(nomeParaContaSocial(nome, emailNormalizado), emailNormalizado, senhaHash, provedor)
      const novoId = Number(resultado.lastInsertRowid)
      criarSessao(novoId, res)
      return novoId
    })()
    return { sucesso: true, criado: true, usuario: selecionarUsuario(usuarioId) }
  } catch (erro) {
    // Outra requisição criou a mesma conta ao mesmo tempo: usa a conta existente.
    if (erro.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      const conta = consultarConta()
      if (conta) return entrarNaConta(conta)
    }
    throw erro
  }
}

// Tela de conclusão do primeiro acesso por rede social.
function concluirCadastroSocial(req, res) {
  const { nome, idade, ocupacao } = req.body
  if (!nomeValido(nome)) {
    return res.status(422).json({ sucesso: false, mensagem: 'O nome deve ter entre 3 e 100 caracteres.' })
  }
  const erroOpcional = validarIdadeOcupacao({ idade, ocupacao })
  if (erroOpcional) return res.status(422).json({ sucesso: false, mensagem: erroOpcional })
  const identificacao = lerIdentificacao(req.body)
  if (identificacao.erro) return res.status(422).json({ sucesso: false, mensagem: identificacao.erro })

  banco.prepare(
    `UPDATE usuarios SET nome = ?, idade = ?, ocupacao = ?, identidade_autista = ?, exibir_cordao = ?, cadastro_concluido = 1
     WHERE id = ?`
  ).run(nome.trim(), idade || null, ocupacao?.trim() || null, identificacao.identidade, identificacao.exibirCordao, req.usuario.id)

  res.json({ sucesso: true, mensagem: 'Perfil atualizado!', usuario: selecionarUsuario(req.usuario.id) })
}

// ==================== SESSÃO E PERFIL ====================

function consultarSessao(req, res) {
  res.json({ sucesso: true, usuario: req.usuario })
}

function logoutUsuario(req, res) {
  encerrarSessao(req, res)
  res.json({ sucesso: true, mensagem: 'Sessão encerrada.' })
}

function consultarPerfil(req, res) {
  const usuarioId = req.params.id_usuario || req.params.id
  const usuario = selecionarUsuario(usuarioId)

  if (!usuario) {
    return res.status(404).json({ sucesso: false, mensagem: 'Usuário não encontrado.' })
  }

  res.json({ sucesso: true, usuario })
}

function atualizarPerfil(req, res) {
  const idUsuario = req.body.id_usuario || req.body.id
  const { nome, idade, ocupacao, bio, foto_perfil, banner_perfil } = req.body

  if (!idUsuario) {
    return res.status(422).json({ sucesso: false, mensagem: 'ID do usuário é obrigatório.' })
  }

  if (!nomeValido(nome)) {
    return res.status(422).json({ sucesso: false, mensagem: 'O nome deve ter entre 3 e 100 caracteres.' })
  }

  if (idade !== null && idade !== undefined && (!Number.isInteger(idade) || idade < 1 || idade > 150)) {
    return res.status(422).json({ sucesso: false, mensagem: 'A idade deve estar entre 1 e 150 anos.' })
  }

  if (ocupacao !== null && ocupacao !== undefined && (typeof ocupacao !== 'string' || ocupacao.trim().length > 100)) {
    return res.status(422).json({ sucesso: false, mensagem: 'A ocupação pode ter no máximo 100 caracteres.' })
  }

  if (bio !== null && bio !== undefined && (typeof bio !== 'string' || bio.trim().length > 280)) {
    return res.status(422).json({ sucesso: false, mensagem: 'A biografia pode ter no máximo 280 caracteres.' })
  }

  // Identificação: se não for enviada, a escolha atual é mantida.
  const identificacao = lerIdentificacao(req.body, { manterSeAusente: true })
  if (identificacao.erro) return res.status(422).json({ sucesso: false, mensagem: identificacao.erro })

  const existente = banco.prepare('SELECT id FROM usuarios WHERE id = ?').get(idUsuario)
  if (!existente) {
    return res.status(404).json({ sucesso: false, mensagem: 'Usuário não encontrado.' })
  }

  banco.transacao(() => {
    banco.prepare(
      `UPDATE usuarios SET
        nome = COALESCE(?, nome),
        idade = ?,
        ocupacao = ?,
        bio = ?,
        foto_perfil = ?,
        banner_perfil = ?
      WHERE id = ?`
    ).run(
      nome || null,
      idade || null,
      ocupacao || null,
      bio || null,
      foto_perfil || null,
      banner_perfil || null,
      idUsuario
    )
    if (identificacao.identidade !== undefined) {
      banco.prepare('UPDATE usuarios SET identidade_autista = ?, exibir_cordao = ? WHERE id = ?')
        .run(identificacao.identidade, identificacao.exibirCordao, idUsuario)
    }
  })()

  res.json({ sucesso: true, mensagem: 'Perfil atualizado!', usuario: selecionarUsuario(idUsuario) })
}

module.exports = {
  cadastrarUsuario,
  confirmarCadastro,
  reenviarCodigoCadastro,
  loginUsuario,
  consultarPerfil,
  atualizarPerfil,
  consultarSessao,
  logoutUsuario,
  acessarComContaSocial,
  concluirCadastroSocial
}
