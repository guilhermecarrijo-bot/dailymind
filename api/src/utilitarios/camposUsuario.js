// Campos de perfil acrescentados à tabela de usuários (identificação, símbolo,
// plataforma de origem e conclusão do cadastro) e as regras de validação comuns.
const banco = require('../repositorio')

const PADROES = Object.freeze({
  identidade_autista: 'NULL',
  exibir_cordao: '0',
  provedor_origem: "'email'",
  cadastro_concluido: '1'
})

const IDENTIDADES = Object.freeze(['sim', 'nao', 'nao_informar'])
const PROVEDORES = Object.freeze(['email', 'google', 'outlook', 'facebook'])

// Trecho de SELECT que funciona mesmo num banco ainda não migrado.
function camposExtrasUsuario(prefixo = '') {
  return Object.entries(PADROES)
    .map(([coluna, padrao]) => banco.temColuna('usuarios', coluna) ? `${prefixo}${coluna}` : `${padrao} AS ${coluna}`)
    .join(', ')
}

function normalizarUsuario(usuario) {
  if (!usuario) return usuario
  usuario.identidade_autista = IDENTIDADES.includes(usuario.identidade_autista) ? usuario.identidade_autista : null
  usuario.exibir_cordao = usuario.identidade_autista === 'sim' && Number(usuario.exibir_cordao) === 1 ? 1 : 0
  usuario.provedor_origem = PROVEDORES.includes(usuario.provedor_origem) ? usuario.provedor_origem : 'email'
  usuario.cadastro_concluido = Number(usuario.cadastro_concluido ?? 1) === 0 ? 0 : 1
  return usuario
}

const ehBooleano = (valor) => [true, false, 1, 0, '1', '0', 'true', 'false'].includes(valor)
const comoBooleano = (valor) => [true, 1, '1', 'true'].includes(valor)

// Lê identidade_autista/exibir_cordao do corpo da requisição.
// O símbolo só pode ser exibido por quem se identifica como pessoa autista,
// e vem ativado por padrão nesse caso.
// Com { manterSeAusente: true } (edição do perfil), não enviar o campo mantém a escolha atual.
function lerIdentificacao(corpo, { manterSeAusente = false } = {}) {
  const ausente = corpo.identidade_autista === undefined || corpo.identidade_autista === null || corpo.identidade_autista === ''
  const identidade = ausente ? (manterSeAusente ? undefined : 'nao_informar') : corpo.identidade_autista
  if (identidade !== undefined && !IDENTIDADES.includes(identidade)) {
    return { erro: 'Identificação inválida.' }
  }
  if (corpo.exibir_cordao !== undefined && corpo.exibir_cordao !== null && !ehBooleano(corpo.exibir_cordao)) {
    return { erro: 'Identificação inválida.' }
  }
  if (identidade === undefined) return { identidade: undefined, exibirCordao: undefined }
  const exibirCordao = identidade === 'sim'
    ? (corpo.exibir_cordao === undefined || corpo.exibir_cordao === null ? 1 : (comoBooleano(corpo.exibir_cordao) ? 1 : 0))
    : 0
  return { identidade, exibirCordao }
}

module.exports = { camposExtrasUsuario, normalizarUsuario, lerIdentificacao, IDENTIDADES, PROVEDORES }
