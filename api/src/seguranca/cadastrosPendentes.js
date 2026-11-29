// Cadastros aguardando a confirmação do código enviado por e-mail.
// Ficam só na memória do servidor (nenhuma tabela nova): a conta só é criada
// depois do código correto. Se o servidor reiniciar, basta pedir um novo código.
const crypto = require('crypto')
const configuracao = require('../config/ambiente')

const VALIDADE_MS = 10 * 60 * 1000
const INTERVALO_REENVIO_MS = 30 * 1000
const MAX_TENTATIVAS = 5
const MAX_REENVIOS = 5
const MAX_PENDENTES = 5000

const pendentes = new Map()
const chave = crypto.createHmac('sha256', configuracao.chaveSessao).update('dailymind-codigo-cadastro').digest()

const resumirCodigo = (id, codigo) => crypto.createHmac('sha256', chave).update(`${id}:${codigo}`).digest()
const gerarCodigo = () => String(crypto.randomInt(0, 1_000_000)).padStart(6, '0')

function limparExpirados() {
  const agora = Date.now()
  for (const [id, item] of pendentes) {
    if (item.expira <= agora) pendentes.delete(id)
  }
}

// Cria (ou substitui, para o mesmo e-mail) um cadastro pendente. Devolve o código em texto
// apenas para ser enviado por e-mail; no servidor fica guardado somente o seu resumo.
function criarPendente(dados) {
  limparExpirados()
  for (const [id, item] of pendentes) {
    if (item.dados.email === dados.email) pendentes.delete(id)
  }
  if (pendentes.size >= MAX_PENDENTES) return null
  const id = crypto.randomBytes(18).toString('base64url')
  const codigo = gerarCodigo()
  const agora = Date.now()
  pendentes.set(id, { dados, resumo: resumirCodigo(id, codigo), expira: agora + VALIDADE_MS, enviadoEm: agora, tentativas: 0, reenvios: 0 })
  return { id, codigo, validadeSegundos: VALIDADE_MS / 1000, reenviarEmSegundos: INTERVALO_REENVIO_MS / 1000 }
}

function obterPendente(id) {
  limparExpirados()
  return typeof id === 'string' ? pendentes.get(id) || null : null
}

// Resultado: 'ok' | 'incorreto' | 'expirado'
function conferirCodigo(id, codigo) {
  const item = obterPendente(id)
  if (!item) return { resultado: 'expirado' }
  if (!/^\d{6}$/.test(String(codigo || ''))) {
    item.tentativas += 1
  } else if (crypto.timingSafeEqual(item.resumo, resumirCodigo(id, String(codigo)))) {
    return { resultado: 'ok', dados: item.dados }
  } else {
    item.tentativas += 1
  }
  if (item.tentativas >= MAX_TENTATIVAS) {
    pendentes.delete(id)
    return { resultado: 'expirado' }
  }
  return { resultado: 'incorreto', tentativasRestantes: MAX_TENTATIVAS - item.tentativas }
}

// Resultado: { codigo } | { aguardar: segundos } | { expirado: true }
function renovarCodigo(id) {
  const item = obterPendente(id)
  if (!item || item.reenvios >= MAX_REENVIOS) {
    if (item) pendentes.delete(id)
    return { expirado: true }
  }
  const espera = item.enviadoEm + INTERVALO_REENVIO_MS - Date.now()
  if (espera > 0) return { aguardar: Math.ceil(espera / 1000) }
  const codigo = gerarCodigo()
  const agora = Date.now()
  Object.assign(item, { resumo: resumirCodigo(id, codigo), expira: agora + VALIDADE_MS, enviadoEm: agora, tentativas: 0, reenvios: item.reenvios + 1 })
  return { codigo, dados: item.dados, validadeSegundos: VALIDADE_MS / 1000, reenviarEmSegundos: INTERVALO_REENVIO_MS / 1000 }
}

const descartarPendente = (id) => pendentes.delete(id)

module.exports = { criarPendente, obterPendente, conferirCodigo, renovarCodigo, descartarPendente }
