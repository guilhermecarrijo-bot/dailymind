// Simulador local de Google, Outlook e Facebook, usado SOMENTE no modo de testes.
// Imita as etapas reais de cada provedor (tela de consentimento, código de uso único,
// PKCE, id_token, Graph API do Facebook) para que o fluxo
// completo do DailyMind seja exercitado sem contas reais e sem sair do computador.
const crypto = require('crypto')
const express = require('express')
const configuracao = require('../config/ambiente')

if (!configuracao.modoTeste) {
  throw new Error('O simulador de login social só pode ser carregado no modo de testes.')
}

const TENANT_CONTAS_PESSOAIS = '9188040d-6c67-4c5b-b112-36a304b66dad'
const TENANT_CORPORATIVO_TESTE = '00000000-0000-4000-8000-00000000c0de'
const NOMES = { google: 'Google', outlook: 'Outlook', facebook: 'Facebook' }
const segredoAleatorio = () => crypto.randomBytes(24).toString('hex')

const CREDENCIAIS_SIMULADOR = Object.freeze({
  google: Object.freeze({ clientId: 'dailymind-teste-google', clientSecret: segredoAleatorio() }),
  outlook: Object.freeze({ clientId: 'dailymind-teste-outlook', clientSecret: segredoAleatorio() }),
  facebook: Object.freeze({ clientId: 'dailymind-teste-facebook', clientSecret: segredoAleatorio() })
})

const codigosEmitidos = new Map()
const tokensFacebook = new Map()
const VALIDADE_CODIGO_MS = 2 * 60 * 1000
const USA_PKCE = { google: true, outlook: true, facebook: false }

const escapar = (valor) => String(valor ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const retornoEsperado = (provedor) => `${configuracao.urlPublica}/api/auth/${provedor}/retorno`

function validarPedido(provedor, consulta) {
  const credenciais = CREDENCIAIS_SIMULADOR[provedor]
  const pkceOk = !USA_PKCE[provedor] || (consulta.code_challenge_method === 'S256'
    && typeof consulta.code_challenge === 'string' && consulta.code_challenge.length >= 43)
  return Boolean(credenciais && consulta.client_id === credenciais.clientId
    && consulta.redirect_uri === retornoEsperado(provedor)
    && pkceOk && typeof consulta.state === 'string' && consulta.state)
}

function opcoesDoProvedor(provedor) {
  if (provedor === 'google') return '<label class="linha"><input type="checkbox" name="verificado" value="1" checked> E-mail verificado pelo Google</label>'
  if (provedor === 'facebook') return '<label class="linha"><input type="checkbox" name="compartilhar_email" value="1" checked> Compartilhar meu e-mail com o DailyMind</label>'
  return `<label>Tipo de conta Microsoft
      <select name="tipo_conta">
        <option value="pessoal">Pessoal (Outlook.com / Hotmail)</option>
        <option value="corporativa_verificada">Corporativa com domínio verificado</option>
        <option value="corporativa_nao_verificada">Corporativa sem verificação de domínio</option>
      </select></label>`
}

function paginaConsentimento(provedor, consulta) {
  const ocultos = ['client_id', 'redirect_uri', 'state', 'nonce', 'code_challenge', 'code_challenge_method', 'response_mode']
    .filter(campo => consulta[campo] !== undefined)
    .map(campo => `<input type="hidden" name="${campo}" value="${escapar(consulta[campo])}">`).join('')
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Simulador ${NOMES[provedor]} — modo de testes</title>
<style>
  body{font-family:system-ui,sans-serif;background:#F7F6FB;color:#2B2838;display:grid;place-items:center;min-height:100vh;margin:0;padding:1rem}
  main{background:#fff;border:1px solid #E6E1EC;border-radius:1.25rem;padding:1.75rem;max-width:24rem;width:100%;box-sizing:border-box;box-shadow:0 10px 26px rgba(58,52,90,.08)}
  .aviso{background:#FBEEF1;color:#A13D57;border-radius:.75rem;padding:.5rem .75rem;font-size:.85rem;font-weight:700}
  h1{font-size:1.25rem;margin:1rem 0 .25rem} p{color:#575266;font-size:.9rem;margin:0 0 1rem}
  label{display:block;font-size:.85rem;font-weight:700;margin-top:.75rem} label.linha{display:flex;gap:.5rem;align-items:center}
  input[type=text],input[type=email],select{display:block;width:100%;box-sizing:border-box;margin-top:.3rem;padding:.6rem .75rem;border:1.5px solid #CEC7D9;border-radius:.75rem;font:inherit}
  .acoes{display:flex;gap:.5rem;margin-top:1.25rem} button{flex:1;border:0;border-radius:999px;padding:.7rem 1rem;font:inherit;font-weight:800;cursor:pointer}
  #continuar{background:#5866A8;color:#fff} #cancelar{background:#ECE8F2;color:#2B2838}
</style></head><body><main>
<div class="aviso">Modo de testes — simulador local, nenhuma conta real é usada.</div>
<h1>Entrar com ${NOMES[provedor]} (simulado)</h1>
<p>Escolha a conta que o provedor vai devolver ao DailyMind.</p>
<form method="get" action="aprovar">${ocultos}
  <label>Nome<input type="text" name="nome" id="sim-nome" value="Pessoa de Teste"></label>
  <label>E-mail<input type="email" name="email" id="sim-email" required value=""></label>
  ${opcoesDoProvedor(provedor)}
  <div class="acoes"><button type="submit" id="continuar">Continuar</button><button type="submit" id="cancelar" name="cancelar" value="1" formnovalidate>Cancelar</button></div>
</form></main></body></html>`
}

function assinarHs256(conteudo, segredo) {
  const cabecalho = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')
  const corpo = Buffer.from(JSON.stringify(conteudo)).toString('base64url')
  return `${cabecalho}.${corpo}.${crypto.createHmac('sha256', segredo).update(`${cabecalho}.${corpo}`).digest('base64url')}`
}

function montarIdToken(provedor, dados, consulta) {
  const agora = Math.floor(Date.now() / 1000)
  const comum = { aud: consulta.client_id, sub: crypto.createHash('sha256').update(dados.email).digest('hex').slice(0, 24), nonce: consulta.nonce, iat: agora, exp: agora + 3600 }
  if (provedor === 'google') {
    return { ...comum, iss: 'https://accounts.google.com', name: dados.nome, email: dados.email, email_verified: dados.verificado }
  }
  const pessoal = dados.tipoConta === 'pessoal'
  const tid = pessoal ? TENANT_CONTAS_PESSOAIS : TENANT_CORPORATIVO_TESTE
  const claims = { ...comum, iss: `https://login.microsoftonline.com/${tid}/v2.0`, tid, name: dados.nome, preferred_username: dados.email, ...(pessoal ? {} : { email: dados.email }) }
  if (dados.tipoConta === 'corporativa_verificada') claims.xms_edov = true
  return claims
}

const rotas = express.Router()
const PROVEDOR = ':provedor(google|outlook|facebook)'

rotas.get(`/${PROVEDOR}/autorizar`, (req, res) => {
  if (!validarPedido(req.params.provedor, req.query)) {
    return res.status(400).type('text/plain').send('Pedido de autorização inválido.')
  }
  res.type('html').send(paginaConsentimento(req.params.provedor, req.query))
})

rotas.get(`/${PROVEDOR}/aprovar`, (req, res) => {
  const { provedor } = req.params
  if (!validarPedido(provedor, req.query)) {
    return res.status(400).type('text/plain').send('Pedido de autorização inválido.')
  }
  const campos = { state: req.query.state }
  if (req.query.cancelar) {
    campos.error = 'access_denied'
  } else {
    const dados = {
      nome: String(req.query.nome || ''),
      email: String(req.query.email || '').trim(),
      verificado: req.query.verificado === '1',
      compartilharEmail: req.query.compartilhar_email === '1',
      tipoConta: ['pessoal', 'corporativa_verificada', 'corporativa_nao_verificada'].includes(req.query.tipo_conta) ? req.query.tipo_conta : 'pessoal'
    }
    const codigo = crypto.randomBytes(24).toString('base64url')
    codigosEmitidos.set(codigo, { provedor, consulta: { ...req.query }, dados, expira: Date.now() + VALIDADE_CODIGO_MS })
    campos.code = codigo
  }

  const destino = new URL(req.query.redirect_uri)
  Object.entries(campos).forEach(([nome, valor]) => destino.searchParams.set(nome, valor))
  res.redirect(destino.toString())
})

function resgatarCodigo(provedor, codigo, redirectUri) {
  const pedido = codigosEmitidos.get(codigo)
  codigosEmitidos.delete(codigo)
  if (!pedido || pedido.provedor !== provedor || pedido.expira <= Date.now() || redirectUri !== pedido.consulta.redirect_uri) return null
  return pedido
}

// Google e Outlook: troca do código pelo id_token.
rotas.post('/:provedor(google|outlook)/token', express.urlencoded({ extended: false }), (req, res) => {
  const { provedor } = req.params
  const credenciais = CREDENCIAIS_SIMULADOR[provedor]
  const segredoOk = req.body.client_secret === credenciais.clientSecret
  const pedido = req.body.grant_type === 'authorization_code' && req.body.client_id === credenciais.clientId && segredoOk
    ? resgatarCodigo(provedor, req.body.code, req.body.redirect_uri)
    : null
  const pkceOk = pedido && (!USA_PKCE[provedor]
    || crypto.createHash('sha256').update(String(req.body.code_verifier || '')).digest('base64url') === pedido.consulta.code_challenge)
  if (!pedido || !pkceOk) return res.status(400).json({ error: 'invalid_grant' })
  res.json({
    token_type: 'Bearer',
    expires_in: 3600,
    access_token: crypto.randomBytes(24).toString('base64url'),
    id_token: assinarHs256(montarIdToken(provedor, pedido.dados, pedido.consulta), credenciais.clientSecret)
  })
})

// Facebook: troca do código por um token de acesso (GET, como na Graph API).
rotas.get('/facebook/token', (req, res) => {
  const credenciais = CREDENCIAIS_SIMULADOR.facebook
  const pedido = req.query.client_id === credenciais.clientId && req.query.client_secret === credenciais.clientSecret
    ? resgatarCodigo('facebook', req.query.code, req.query.redirect_uri)
    : null
  if (!pedido) return res.status(400).json({ error: { message: 'Código inválido.', type: 'OAuthException' } })
  const token = crypto.randomBytes(24).toString('base64url')
  tokensFacebook.set(token, pedido.dados)
  res.json({ access_token: token, token_type: 'bearer', expires_in: 3600 })
})

// Facebook: perfil da pessoa, exigindo appsecret_proof como a Graph API real.
rotas.get('/facebook/me', (req, res) => {
  const dados = tokensFacebook.get(req.query.access_token)
  const prova = crypto.createHmac('sha256', CREDENCIAIS_SIMULADOR.facebook.clientSecret).update(String(req.query.access_token || '')).digest('hex')
  if (!dados || req.query.appsecret_proof !== prova) return res.status(400).json({ error: { message: 'Token inválido.', type: 'OAuthException' } })
  const perfil = { id: crypto.createHash('sha256').update(dados.email).digest('hex').slice(0, 16), name: dados.nome }
  if (dados.compartilharEmail) perfil.email = dados.email
  res.json(perfil)
})

module.exports = { rotas, CREDENCIAIS_SIMULADOR }
