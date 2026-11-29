const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const fs = require('node:fs')
const http = require('node:http')
const net = require('node:net')
const os = require('node:os')
const path = require('node:path')
const { after, before, test } = require('node:test')

const pastaTemporaria = fs.mkdtempSync(path.join(os.tmpdir(), 'dailymind-identidade-'))
const ADMIN_EMAIL = 'admin.identidade@dailymind-teste.com'
const ADMIN_SENHA = 'senha-admin-de-teste-2026'
let servidor
let base
let banco
let caixa

function portaLivre() {
  return new Promise((resolve) => {
    const provisorio = net.createServer().listen(0, '127.0.0.1', () => {
      const { port } = provisorio.address()
      provisorio.close(() => resolve(port))
    })
  })
}

before(async () => {
  const porta = await portaLivre()
  Object.assign(process.env, {
    NODE_ENV: 'test',
    DAILYMIND_MODO_TESTE: '1',
    LOGIN_SOCIAL_ATIVO: '1',
    VERIFICAR_EMAIL_CADASTRO: '1',
    PORT: String(porta),
    URL_PUBLICA: `http://127.0.0.1:${porta}`,
    CHAVE_SESSAO: crypto.randomBytes(48).toString('base64'),
    DAILYMIND_DB_PATH: path.join(pastaTemporaria, 'test.sqlite'),
    ADMIN_EMAIL,
    ADMIN_PASSWORD: ADMIN_SENHA
  })
  const app = require('../src/app')
  await require('../iniciarBanco')
  banco = require('../src/config/conexaoBanco')
  caixa = require('../src/servicos/email')
  servidor = http.createServer(app)
  await new Promise(resolve => servidor.listen(porta, '127.0.0.1', resolve))
  base = `http://127.0.0.1:${porta}`
})

after(async () => {
  await new Promise(resolve => servidor.close(resolve))
  banco.close()
  fs.rmSync(pastaTemporaria, { recursive: true, force: true })
})

async function requisitar(caminho, metodo = 'GET', corpo = null, cookie = '') {
  const resposta = await fetch(`${base}/api${caminho}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: corpo ? JSON.stringify(corpo) : undefined
  })
  return { status: resposta.status, corpo: await resposta.json(), cookie: (resposta.headers.get('set-cookie') || '').split(';')[0] }
}

const conta = (email) => banco.prepare('SELECT * FROM usuarios WHERE email = ?').get(email)
const ultimoCodigo = (email) => caixa.mensagensPara(email).at(-1)?.codigo
const outroCodigo = (codigo) => String((Number(codigo) + 1) % 1_000_000).padStart(6, '0')

const cookieDe = (resposta, nome) => (resposta.headers.getSetCookie() || [])
  .map(linha => linha.split(';')[0]).find(par => par.startsWith(`${nome}=`) && par.length > nome.length + 1)

// Percorre o fluxo social como um navegador.
async function loginSocial(provedor, { modo = 'login', email, nome = 'Pessoa Teste', opcoes = {} }) {
  const inicio = await fetch(`${base}/api/auth/${provedor}/iniciar?modo=${modo}`, { redirect: 'manual' })
  const cookieFluxo = cookieDe(inicio, 'dailymind_oauth')
  const autorizar = new URL(inicio.headers.get('location'))
  const aprovar = new URL(autorizar.pathname.replace(/autorizar$/, 'aprovar'), base)
  autorizar.searchParams.forEach((valor, chave) => aprovar.searchParams.set(chave, valor))
  Object.entries({ nome, email, verificado: '1', compartilhar_email: '1', tipo_conta: 'pessoal', ...opcoes })
    .forEach(([chave, valor]) => valor !== null && aprovar.searchParams.set(chave, valor))
  const aprovacao = await fetch(aprovar, { redirect: 'manual' })
  const retorno = await fetch(aprovacao.headers.get('location'), { redirect: 'manual', headers: { Cookie: cookieFluxo } })
  const destino = new URL(retorno.headers.get('location'), base)
  return { acesso: destino.searchParams.get('acesso'), motivo: destino.searchParams.get('motivo'), sessao: cookieDe(retorno, 'dailymind_session') }
}

test('cadastro por e-mail só cria a conta depois do código correto', async () => {
  const email = 'codigo@exemplo-teste.com'
  const pedido = await requisitar('/usuarios/cadastro', 'POST', { nome: 'Pessoa Código', email, senha: 'senha-segura-123', identidade_autista: 'sim' })
  assert.equal(pedido.status, 202)
  assert.equal(pedido.corpo.pendente, true)
  assert.equal(pedido.cookie, '')
  assert.equal(conta(email), undefined, 'a conta não pode existir antes do código')
  const codigo = ultimoCodigo(email)
  assert.match(codigo, /^\d{6}$/)
  assert.doesNotMatch(JSON.stringify(pedido.corpo), new RegExp(codigo), 'o código nunca volta na resposta')

  const errado = await requisitar('/usuarios/cadastro/confirmar', 'POST', { verificacao: pedido.corpo.verificacao, codigo: outroCodigo(codigo) })
  assert.equal(errado.status, 422)
  assert.equal(errado.corpo.mensagem, 'Código incorreto.')
  assert.equal(conta(email), undefined)

  const certo = await requisitar('/usuarios/cadastro/confirmar', 'POST', { verificacao: pedido.corpo.verificacao, codigo })
  assert.equal(certo.status, 201)
  assert.match(certo.cookie, /^dailymind_session=/)
  assert.deepEqual(
    [certo.corpo.usuario.identidade_autista, certo.corpo.usuario.exibir_cordao, certo.corpo.usuario.provedor_origem, certo.corpo.usuario.cadastro_concluido, certo.corpo.usuario.idade, certo.corpo.usuario.ocupacao],
    ['sim', 1, 'email', 1, null, null]
  )
  const reuso = await requisitar('/usuarios/cadastro/confirmar', 'POST', { verificacao: pedido.corpo.verificacao, codigo })
  assert.equal(reuso.status, 410, 'o código vale uma única vez')

  const duplicado = await requisitar('/usuarios/cadastro', 'POST', { nome: 'Outra', email: email.toUpperCase(), senha: 'outra-senha-456' })
  assert.equal(duplicado.status, 409)
})

test('código errado 5 vezes expira; reenvio respeita o intervalo', async () => {
  const email = 'tentativas@exemplo-teste.com'
  const pedido = await requisitar('/usuarios/cadastro', 'POST', { nome: 'Pessoa Tentativas', email, senha: 'senha-segura-123' })
  const codigo = ultimoCodigo(email)
  const reenvioCedo = await requisitar('/usuarios/cadastro/reenviar', 'POST', { verificacao: pedido.corpo.verificacao })
  assert.equal(reenvioCedo.status, 429)
  for (let i = 1; i <= 4; i++) {
    assert.equal((await requisitar('/usuarios/cadastro/confirmar', 'POST', { verificacao: pedido.corpo.verificacao, codigo: '12345' })).status, 422)
  }
  const quinta = await requisitar('/usuarios/cadastro/confirmar', 'POST', { verificacao: pedido.corpo.verificacao, codigo: outroCodigo(codigo) })
  assert.equal(quinta.status, 410)
  assert.equal((await requisitar('/usuarios/cadastro/confirmar', 'POST', { verificacao: pedido.corpo.verificacao, codigo })).status, 410)
  assert.equal(conta(email), undefined)
})

test('identificação: símbolo só para quem se identifica como autista, e pode ser alterado no perfil', async () => {
  const invalido = await requisitar('/usuarios/cadastro', 'POST', { nome: 'Pessoa X', email: 'x@exemplo-teste.com', senha: 'senha-segura-123', identidade_autista: 'talvez' })
  assert.equal(invalido.status, 422)

  const email = 'perfil@exemplo-teste.com'
  const pedido = await requisitar('/usuarios/cadastro', 'POST', { nome: 'Pessoa Perfil', email, senha: 'senha-segura-123', identidade_autista: 'nao', exibir_cordao: true, idade: 30, ocupacao: 'Designer' })
  const criado = await requisitar('/usuarios/cadastro/confirmar', 'POST', { verificacao: pedido.corpo.verificacao, codigo: ultimoCodigo(email) })
  assert.deepEqual([criado.corpo.usuario.identidade_autista, criado.corpo.usuario.exibir_cordao], ['nao', 0])

  const perfilBase = { nome: 'Pessoa Perfil', idade: 30, ocupacao: 'Designer' }
  const virouSim = await requisitar('/usuarios/perfil', 'PUT', { ...perfilBase, identidade_autista: 'sim', exibir_cordao: true }, criado.cookie)
  assert.deepEqual([virouSim.corpo.usuario.identidade_autista, virouSim.corpo.usuario.exibir_cordao], ['sim', 1])
  const ocultou = await requisitar('/usuarios/perfil', 'PUT', { ...perfilBase, identidade_autista: 'sim', exibir_cordao: false }, criado.cookie)
  assert.equal(ocultou.corpo.usuario.exibir_cordao, 0)
  const semCampo = await requisitar('/usuarios/perfil', 'PUT', { ...perfilBase, bio: 'Oi' }, criado.cookie)
  assert.deepEqual([semCampo.corpo.usuario.identidade_autista, semCampo.corpo.usuario.exibir_cordao], ['sim', 0], 'sem enviar, a escolha é mantida')
  const sessao = await requisitar('/usuarios/sessao', 'GET', null, criado.cookie)
  assert.equal(sessao.corpo.usuario.identidade_autista, 'sim')
})

test('primeiro acesso por rede social pede a conclusão do cadastro uma única vez', async () => {
  for (const provedor of ['google', 'outlook', 'facebook']) {
    const email = `primeiro.${provedor}@exemplo-teste.com`
    const primeiro = await loginSocial(provedor, { email, nome: `Nome ${provedor}` })
    assert.equal(primeiro.acesso, 'ok', provedor)
    const antes = await requisitar('/usuarios/sessao', 'GET', null, primeiro.sessao)
    assert.deepEqual([antes.corpo.usuario.cadastro_concluido, antes.corpo.usuario.provedor_origem, antes.corpo.usuario.nome], [0, provedor, `Nome ${provedor}`], provedor)

    const concluido = await requisitar('/usuarios/concluir-cadastro', 'POST', { nome: `Apelido ${provedor}`, idade: 25, ocupacao: 'Estudante', identidade_autista: 'sim' }, primeiro.sessao)
    assert.equal(concluido.status, 200, provedor)
    assert.deepEqual([concluido.corpo.usuario.cadastro_concluido, concluido.corpo.usuario.nome, concluido.corpo.usuario.exibir_cordao], [1, `Apelido ${provedor}`, 1], provedor)

    const segundo = await loginSocial(provedor, { email, nome: 'Outro Nome' })
    const depois = await requisitar('/usuarios/sessao', 'GET', null, segundo.sessao)
    assert.deepEqual([depois.corpo.usuario.cadastro_concluido, depois.corpo.usuario.nome], [1, `Apelido ${provedor}`], provedor)
    assert.equal(banco.prepare('SELECT COUNT(*) AS n FROM usuarios WHERE email = ?').get(email).n, 1, provedor)
  }
})

test('Facebook sem e-mail é recusado; a Apple não é mais oferecida', async () => {
  const provedores = (await requisitar('/auth/provedores', 'GET')).corpo.provedores
  assert.deepEqual(Object.keys(provedores).sort(), ['facebook', 'google', 'outlook'])
  const apple = await fetch(`${base}/api/auth/apple/iniciar?modo=login`, { redirect: 'manual' })
  assert.ok(apple.status >= 400 && !apple.headers.get('location'), 'a rota da Apple não existe mais')
  const semEmail = await loginSocial('facebook', { email: 'sem.email@exemplo-teste.com', opcoes: { compartilhar_email: null } })
  assert.deepEqual([semEmail.acesso, semEmail.motivo], ['erro', 'emailInvalido'])
})

test('Facebook não entra em contas criadas por outros métodos (inclusive a do administrador)', async () => {
  const contraAdmin = await loginSocial('facebook', { email: ADMIN_EMAIL })
  assert.deepEqual([contraAdmin.acesso, contraAdmin.motivo, contraAdmin.sessao], ['erro', 'emailCadastrado', undefined])
  const contraGoogle = await loginSocial('facebook', { email: 'primeiro.google@exemplo-teste.com' })
  assert.equal(contraGoogle.motivo, 'emailCadastrado')
  for (const provedor of ['google', 'outlook']) {
    const admin = await loginSocial(provedor, { email: ADMIN_EMAIL })
    assert.equal(admin.acesso, 'ok', provedor)
    const sessao = (await requisitar('/usuarios/sessao', 'GET', null, admin.sessao)).corpo.usuario
    assert.deepEqual([sessao.role, sessao.cadastro_concluido], ['admin', 1], provedor)
  }
})

test('lista da área administrativa informa a plataforma de origem', async () => {
  const admin = await requisitar('/usuarios/login', 'POST', { email: ADMIN_EMAIL, senha: ADMIN_SENHA })
  const lista = await requisitar('/admin/usuarios?limit=50', 'GET', null, admin.cookie)
  assert.equal(lista.status, 200)
  const origem = Object.fromEntries(lista.corpo.dados.map(usuario => [usuario.email, usuario.provedor_origem]))
  assert.equal(origem['codigo@exemplo-teste.com'], 'email')
  for (const provedor of ['google', 'outlook', 'facebook']) {
    assert.equal(origem[`primeiro.${provedor}@exemplo-teste.com`], provedor)
  }
})
