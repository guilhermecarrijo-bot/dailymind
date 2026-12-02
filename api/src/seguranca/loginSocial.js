// Login social: Google, Outlook (Microsoft) e Facebook.
// Fluxo "authorization code" com state (e PKCE/nonce quando o provedor oferece).
// Nenhuma tabela nova: os dados temporários do fluxo ficam num cookie assinado de
// curta duração, e a conta é criada/reconhecida na tabela de usuários existente.
const crypto = require('crypto')
const express = require('express')
const configuracao = require('../config/ambiente')
const { acessarComContaSocial } = require('../controladores/usuarioControlador')
const { criarLimite } = require('./limiteDeTentativas')

const COOKIE_FLUXO = 'dailymind_oauth'
const CAMINHO_COOKIE = '/api/auth'
const VALIDADE_FLUXO_MS = 10 * 60 * 1000
const TOLERANCIA_RELOGIO_S = 120
const VERSAO_FACEBOOK = 'v19.0'
// Tenant fixo das contas pessoais da Microsoft (Outlook.com, Hotmail, Live).
const TENANT_CONTAS_PESSOAIS = '9188040d-6c67-4c5b-b112-36a304b66dad'

const chaveFluxo = crypto.createHmac('sha256', configuracao.chaveSessao).update('dailymind-oauth-fluxo').digest()

const aleatorio = (bytes = 32) => crypto.randomBytes(bytes).toString('base64url')
const urlRetorno = (provedor) => `${configuracao.urlPublica}/api/auth/${provedor}/retorno`
const verdadeiro = (valor) => valor === true || valor === 'true'

// ---------- Regras de e-mail de cada provedor ----------
function emailVerificadoGoogle(claims) {
  return { email: typeof claims.email === 'string' ? claims.email : '', verificado: verdadeiro(claims.email_verified) }
}

// Na Microsoft, o e-mail só é confiável em contas pessoais ou quando o domínio
// é de propriedade verificada do tenant (claim opcional xms_edov). Sem isso,
// qualquer pessoa poderia criar uma conta corporativa com o e-mail de outra.
function emailVerificadoMicrosoft(claims) {
  const contaPessoal = claims.tid === TENANT_CONTAS_PESSOAIS
  const dominioVerificado = [true, 1, '1', 'true'].includes(claims.xms_edov)
  const email = typeof claims.email === 'string' && claims.email
    ? claims.email
    : (contaPessoal && typeof claims.preferred_username === 'string' ? claims.preferred_username : '')
  return { email, verificado: Boolean(email) && (contaPessoal || dominioVerificado) }
}

function definirProvedores() {
  const { google, outlook, facebook } = configuracao.loginSocial
  const tenant = encodeURIComponent(outlook.tenant)
  const reais = {
    google: {
      nome: 'Google',
      tipo: 'oidc',
      clientId: google.clientId,
      configurado: Boolean(google.clientId && google.clientSecret),
      segredo: () => google.clientSecret,
      urlAutorizacao: 'https://accounts.google.com/o/oauth2/v2/auth',
      urlToken: 'https://oauth2.googleapis.com/token',
      escopo: 'openid email profile',
      parametrosExtras: { prompt: 'select_account' },
      usaPkce: true,
      emissorValido: (claims) => ['https://accounts.google.com', 'accounts.google.com'].includes(claims.iss),
      lerEmail: emailVerificadoGoogle
    },
    outlook: {
      nome: 'Outlook',
      tipo: 'oidc',
      clientId: outlook.clientId,
      configurado: Boolean(outlook.clientId && outlook.clientSecret),
      segredo: () => outlook.clientSecret,
      urlAutorizacao: `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/authorize`,
      urlToken: `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`,
      escopo: 'openid email profile',
      parametrosExtras: { prompt: 'select_account', response_mode: 'query' },
      usaPkce: true,
      emissorValido: (claims) => typeof claims.tid === 'string' && claims.iss === `https://login.microsoftonline.com/${claims.tid}/v2.0`,
      lerEmail: emailVerificadoMicrosoft
    },
    facebook: {
      nome: 'Facebook',
      tipo: 'facebook',
      clientId: facebook.clientId,
      configurado: Boolean(facebook.clientId && facebook.clientSecret),
      segredo: () => facebook.clientSecret,
      urlAutorizacao: `https://www.facebook.com/${VERSAO_FACEBOOK}/dialog/oauth`,
      urlToken: `https://graph.facebook.com/${VERSAO_FACEBOOK}/oauth/access_token`,
      urlPerfil: `https://graph.facebook.com/${VERSAO_FACEBOOK}/me`,
      escopo: 'email,public_profile',
      parametrosExtras: {},
      usaPkce: false,
      // O Facebook não garante que o e-mail foi confirmado: ele pode criar contas
      // novas, mas só entra em contas que ele mesmo criou (nunca na de outra origem).
      podeVincular: (conta) => conta.provedor_origem === 'facebook'
    }
  }

  if (!configuracao.modoTeste) return reais

  // Modo de testes: mesmas regras de validação, mas os endereços apontam para
  // o simulador local (nenhuma conta real é usada).
  const { CREDENCIAIS_SIMULADOR } = require('../testes/simuladorProvedores')
  const interno = `http://127.0.0.1:${configuracao.porta}/api/auth/simulador`
  const publico = `${configuracao.urlPublica}/api/auth/simulador`
  const simulado = (provedor) => ({
    ...reais[provedor],
    clientId: CREDENCIAIS_SIMULADOR[provedor].clientId,
    configurado: true,
    segredo: () => CREDENCIAIS_SIMULADOR[provedor].clientSecret,
    urlAutorizacao: `${publico}/${provedor}/autorizar`,
    urlToken: `${interno}/${provedor}/token`,
    ...(provedor === 'facebook' ? { urlPerfil: `${interno}/facebook/me` } : {})
  })
  return Object.fromEntries(Object.keys(reais).map(provedor => [provedor, simulado(provedor)]))
}

// Com LOGIN_SOCIAL_ATIVO desligado (padrão, até configurar as chaves), nenhuma rede
// social é oferecida, mesmo que as chaves estejam no .env.
const loginSocialAtivo = configuracao.recursos.loginSocial
const provedores = Object.fromEntries(Object.entries(definirProvedores())
  .map(([id, config]) => [id, { ...config, configurado: loginSocialAtivo && config.configurado }]))

// ---------- Cookie assinado com os dados temporários do fluxo ----------
function assinar(valor) {
  return crypto.createHmac('sha256', chaveFluxo).update(valor).digest('base64url')
}

function gravarFluxo(res, dados) {
  const conteudo = Buffer.from(JSON.stringify(dados)).toString('base64url')
  res.cookie(COOKIE_FLUXO, `${conteudo}.${assinar(conteudo)}`, {
    httpOnly: true,
    secure: configuracao.ambiente === 'production',
    sameSite: 'lax',
    path: CAMINHO_COOKIE,
    maxAge: VALIDADE_FLUXO_MS
  })
}

function lerFluxo(req, res) {
  res.clearCookie(COOKIE_FLUXO, { path: CAMINHO_COOKIE })
  const bruto = (req.headers.cookie || '').split(';').map(parte => parte.trim())
    .find(parte => parte.startsWith(`${COOKIE_FLUXO}=`))
  if (!bruto) return null
  const [conteudo, assinatura] = bruto.slice(COOKIE_FLUXO.length + 1).split('.')
  if (!conteudo || !assinatura) return null
  const esperada = Buffer.from(assinar(conteudo))
  const recebida = Buffer.from(assinatura)
  if (esperada.length !== recebida.length || !crypto.timingSafeEqual(esperada, recebida)) return null
  try {
    const dados = JSON.parse(Buffer.from(conteudo, 'base64url').toString('utf8'))
    return dados.expira > Date.now() ? dados : null
  } catch (erro) {
    return null
  }
}

function iguaisSeguro(a, b) {
  const x = Buffer.from(String(a || ''))
  const y = Buffer.from(String(b || ''))
  return x.length > 0 && x.length === y.length && crypto.timingSafeEqual(x, y)
}

function lerClaimsIdToken(idToken) {
  const partes = String(idToken || '').split('.')
  if (partes.length !== 3) return null
  try {
    return JSON.parse(Buffer.from(partes[1], 'base64url').toString('utf8'))
  } catch (erro) {
    return null
  }
}

function voltarAoApp(res, parametros) {
  res.redirect(303, `/?${new URLSearchParams(parametros).toString()}`)
}

const voltarComErro = (res, motivo, modo) => voltarAoApp(res, { acesso: 'erro', motivo, modo })

// ---------- Etapas do fluxo ----------
function iniciarLogin(req, res) {
  const provedor = req.params.provedor
  const config = provedores[provedor]
  const modo = req.query.modo === 'cadastro' ? 'cadastro' : 'login'
  if (!config) return voltarComErro(res, 'falha', modo)
  if (!config.configurado) return voltarAoApp(res, { acesso: 'erro', motivo: 'indisponivel', modo, provedor })

  const state = aleatorio()
  const nonce = config.tipo === 'oidc' ? aleatorio() : undefined
  const verificador = config.usaPkce ? aleatorio(48) : undefined
  gravarFluxo(res, { provedor, state, nonce, verificador, modo, expira: Date.now() + VALIDADE_FLUXO_MS })

  const parametros = new URLSearchParams({
    client_id: config.clientId,
    response_type: 'code',
    redirect_uri: urlRetorno(provedor),
    scope: config.escopo,
    state,
    ...(nonce ? { nonce } : {}),
    ...(verificador ? { code_challenge: crypto.createHash('sha256').update(verificador).digest('base64url'), code_challenge_method: 'S256' } : {}),
    ...config.parametrosExtras
  })
  res.redirect(`${config.urlAutorizacao}?${parametros.toString()}`)
}

async function pedirJson(url, opcoes = {}) {
  const resposta = await fetch(url, { ...opcoes, headers: { Accept: 'application/json', ...(opcoes.headers || {}) }, signal: AbortSignal.timeout(10000) })
  if (!resposta.ok) throw new Error(`Resposta ${resposta.status} de ${new URL(url).host}.`)
  return resposta.json()
}

// OpenID Connect (Google, Microsoft): troca o código pelo id_token.
// O id_token vem direto do provedor por conexão autenticada (com o segredo do
// aplicativo), por isso suas informações podem ser usadas sem nova assinatura.
async function identidadeOidc(config, provedor, codigo, fluxo) {
  const tokens = await pedirJson(config.urlToken, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code: codigo,
      redirect_uri: urlRetorno(provedor),
      client_id: config.clientId,
      client_secret: config.segredo(),
      ...(fluxo.verificador ? { code_verifier: fluxo.verificador } : {})
    })
  })
  const claims = lerClaimsIdToken(tokens.id_token)
  const audiencias = Array.isArray(claims?.aud) ? claims.aud : [claims?.aud]
  const agora = Math.floor(Date.now() / 1000)
  if (!claims || !config.emissorValido(claims) || !audiencias.includes(config.clientId)
      || !(Number(claims.exp) > agora - TOLERANCIA_RELOGIO_S) || !iguaisSeguro(claims.nonce, fluxo.nonce)) {
    return null
  }
  const { email, verificado } = config.lerEmail(claims)
  const nome = claims.name || [claims.given_name, claims.family_name].filter(Boolean).join(' ')
  return { email, verificado, nome }
}

// Facebook: troca o código por um token de acesso e lê o perfil na Graph API.
async function identidadeFacebook(config, provedor, codigo) {
  const token = await pedirJson(`${config.urlToken}?${new URLSearchParams({
    client_id: config.clientId,
    client_secret: config.segredo(),
    redirect_uri: urlRetorno(provedor),
    code: codigo
  })}`)
  if (typeof token.access_token !== 'string') return null
  const prova = crypto.createHmac('sha256', config.segredo()).update(token.access_token).digest('hex')
  const perfil = await pedirJson(`${config.urlPerfil}?${new URLSearchParams({
    fields: 'id,name,email',
    access_token: token.access_token,
    appsecret_proof: prova
  })}`)
  return { email: typeof perfil.email === 'string' ? perfil.email : '', verificado: Boolean(perfil.email), nome: perfil.name }
}

async function concluirLogin(req, res) {
  const provedor = req.params.provedor
  const config = provedores[provedor]
  const dadosRetorno = req.query
  const fluxo = lerFluxo(req, res)
  const modo = fluxo?.modo === 'cadastro' ? 'cadastro' : 'login'

  if (!config?.configurado || !fluxo || fluxo.provedor !== provedor || !iguaisSeguro(dadosRetorno.state, fluxo.state)) {
    return voltarComErro(res, 'falha', modo)
  }
  if (dadosRetorno.error) {
    const cancelado = dadosRetorno.error === 'access_denied'
    return voltarComErro(res, cancelado ? 'cancelado' : 'falha', modo)
  }
  if (typeof dadosRetorno.code !== 'string' || !dadosRetorno.code) {
    return voltarComErro(res, 'falha', modo)
  }

  try {
    const identidade = config.tipo === 'facebook'
      ? await identidadeFacebook(config, provedor, dadosRetorno.code)
      : await identidadeOidc(config, provedor, dadosRetorno.code, fluxo)
    if (!identidade) return voltarComErro(res, 'falha', modo)
    if (!identidade.email || !identidade.verificado) return voltarComErro(res, 'emailInvalido', modo)

    const resultado = await acessarComContaSocial({ email: identidade.email, nome: identidade.nome || '', modo, provedor, podeVincular: config.podeVincular }, res)
    if (!resultado.sucesso) return voltarComErro(res, resultado.motivo, modo)
    return voltarAoApp(res, { acesso: 'ok', provedor })
  } catch (erro) {
    console.error(`Falha no login com ${config.nome}:`, erro.message)
    return voltarComErro(res, 'falha', modo)
  }
}

// Limite por IP, no mesmo estilo da área administrativa (60 por minuto).
// No modo de testes o limite é folgado, pois a bateria de testes repete o fluxo várias vezes.
const limitarTentativas = criarLimite({
  janelaMs: 60_000,
  maximo: configuracao.modoTeste ? 1000 : 60,
  aoExceder: (_, res) => voltarComErro(res, 'falha', 'login')
})

const rotas = express.Router()
const assincrono = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)
const PROVEDOR = ':provedor(google|outlook|facebook)'

if (configuracao.modoTeste) {
  rotas.use('/simulador', require('../testes/simuladorProvedores').rotas)
}

rotas.get('/provedores', (_, res) => {
  res.json({
    sucesso: true,
    ativo: loginSocialAtivo,
    modoTeste: configuracao.modoTeste,
    provedores: Object.fromEntries(Object.entries(provedores).map(([id, config]) => [id, config.configurado]))
  })
})
rotas.get(`/${PROVEDOR}/iniciar`, limitarTentativas, iniciarLogin)
rotas.get(`/${PROVEDOR}/retorno`, limitarTentativas, assincrono(concluirLogin))

module.exports = { rotas, TENANT_CONTAS_PESSOAIS, emailVerificadoGoogle, emailVerificadoMicrosoft }
