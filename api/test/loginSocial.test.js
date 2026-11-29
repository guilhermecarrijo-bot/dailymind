const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const fs = require('node:fs')
const http = require('node:http')
const net = require('node:net')
const os = require('node:os')
const path = require('node:path')
const { after, before, test } = require('node:test')

const pastaTemporaria = fs.mkdtempSync(path.join(os.tmpdir(), 'dailymind-social-'))
const ADMIN_EMAIL = 'admin.social@dailymind-teste.com'
let servidor
let base
let banco

// O simulador troca o código por token chamando a própria API, então a porta
// precisa ser conhecida antes de carregar a configuração.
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
    ADMIN_PASSWORD: 'senha-admin-de-teste-2026'
  })
  const app = require('../src/app')
  await require('../iniciarBanco')
  banco = require('../src/config/conexaoBanco')
  servidor = http.createServer(app)
  await new Promise(resolve => servidor.listen(porta, '127.0.0.1', resolve))
  base = `http://127.0.0.1:${porta}`
})

after(async () => {
  await new Promise(resolve => servidor.close(resolve))
  banco.close()
  fs.rmSync(pastaTemporaria, { recursive: true, force: true })
})

const cookieDe = (resposta, nome) => (resposta.headers.getSetCookie() || [])
  .map(linha => linha.split(';')[0]).find(par => par.startsWith(`${nome}=`) && par.length > nome.length + 1)

// Percorre o fluxo como um navegador: iniciar → simulador → retorno.
async function loginSocial(provedor, { modo = 'login', email, nome = 'Pessoa Teste', verificado = true, tipoConta = 'pessoal' }) {
  const inicio = await fetch(`${base}/api/auth/${provedor}/iniciar?modo=${modo}`, { redirect: 'manual' })
  const cookieFluxo = cookieDe(inicio, 'dailymind_oauth')
  const autorizar = new URL(inicio.headers.get('location'))
  const aprovar = new URL(autorizar.pathname.replace(/autorizar$/, 'aprovar'), base)
  autorizar.searchParams.forEach((valor, chave) => aprovar.searchParams.set(chave, valor))
  aprovar.searchParams.set('nome', nome)
  aprovar.searchParams.set('email', email)
  if (verificado) aprovar.searchParams.set('verificado', '1')
  aprovar.searchParams.set('tipo_conta', tipoConta)
  const aprovacao = await fetch(aprovar, { redirect: 'manual' })
  const retorno = await fetch(aprovacao.headers.get('location'), { redirect: 'manual', headers: { Cookie: cookieFluxo } })
  const destino = new URL(retorno.headers.get('location'), base)
  return { acesso: destino.searchParams.get('acesso'), motivo: destino.searchParams.get('motivo'), sessao: cookieDe(retorno, 'dailymind_session') }
}

async function usuarioDaSessao(sessao) {
  const resposta = await fetch(`${base}/api/usuarios/sessao`, { headers: { Cookie: sessao } })
  return (await resposta.json()).usuario
}

const contas = (email) => banco.prepare('SELECT id, nome, role FROM usuarios WHERE email = ?').all(email)

test('Google: primeiro acesso cria a conta e o segundo entra sem duplicar', async () => {
  const primeiro = await loginSocial('google', { email: 'nova@gmail-teste.com', nome: 'Nova Pessoa' })
  assert.equal(primeiro.acesso, 'ok')
  assert.equal((await usuarioDaSessao(primeiro.sessao)).nome, 'Nova Pessoa')
  const segundo = await loginSocial('google', { email: 'NOVA@gmail-teste.com', nome: 'Outro Nome' })
  assert.equal(segundo.acesso, 'ok')
  assert.equal(contas('nova@gmail-teste.com').length, 1)
  assert.equal(contas('nova@gmail-teste.com')[0].nome, 'Nova Pessoa')
})

test('criar conta pelo Google com e-mail existente é bloqueado sem alterar a conta', async () => {
  const pedido = await fetch(`${base}/api/usuarios/cadastro`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nome: 'Dona da Conta', email: 'dona@exemplo-teste.com', senha: 'senha-segura-123' })
  })
  assert.equal(pedido.status, 202)
  const { codigo } = require('../src/servicos/email').mensagensPara('dona@exemplo-teste.com').at(-1)
  const cadastro = await fetch(`${base}/api/usuarios/cadastro/confirmar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ verificacao: (await pedido.json()).verificacao, codigo })
  })
  assert.equal(cadastro.status, 201)
  const tentativa = await loginSocial('google', { modo: 'cadastro', email: 'dona@exemplo-teste.com', nome: 'Intrusa' })
  assert.deepEqual([tentativa.acesso, tentativa.motivo, tentativa.sessao], ['erro', 'emailCadastrado', undefined])
  assert.equal(contas('dona@exemplo-teste.com')[0].nome, 'Dona da Conta')
  const duplicado = await fetch(`${base}/api/usuarios/cadastro`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nome: 'Outra', email: 'DONA@exemplo-teste.com', senha: 'outra-senha-456' })
  })
  assert.equal(duplicado.status, 409)
  assert.equal(contas('dona@exemplo-teste.com').length, 1)
})

test('Outlook: aceita contas pessoais e recusa e-mail corporativo sem verificação', async () => {
  const pessoal = await loginSocial('outlook', { email: 'rita@outlook-teste.com' })
  assert.equal(pessoal.acesso, 'ok')
  const naoVerificado = await loginSocial('outlook', { email: ADMIN_EMAIL, tipoConta: 'corporativa_nao_verificada' })
  assert.deepEqual([naoVerificado.motivo, naoVerificado.sessao], ['emailInvalido', undefined])
  const googleSemVerificacao = await loginSocial('google', { email: ADMIN_EMAIL, verificado: false })
  assert.deepEqual([googleSemVerificacao.motivo, googleSemVerificacao.sessao], ['emailInvalido', undefined])
})

test('administrador entra pelo Google ou Outlook mantendo a permissão', async () => {
  for (const provedor of ['google', 'outlook']) {
    const resultado = await loginSocial(provedor, { email: ADMIN_EMAIL })
    assert.equal(resultado.acesso, 'ok')
    assert.equal((await usuarioDaSessao(resultado.sessao)).role, 'admin')
    const painel = await fetch(`${base}/api/admin/resumo`, { headers: { Cookie: resultado.sessao } })
    assert.equal(painel.status, 200)
  }
  assert.equal(contas(ADMIN_EMAIL).length, 1)
})

test('retorno sem o state correto é rejeitado', async () => {
  const retorno = await fetch(`${base}/api/auth/google/retorno?code=falso&state=falso`, { redirect: 'manual' })
  assert.equal(new URL(retorno.headers.get('location'), base).searchParams.get('acesso'), 'erro')
  assert.equal(cookieDe(retorno, 'dailymind_session'), undefined)
})
