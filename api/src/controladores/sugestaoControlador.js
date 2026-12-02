const banco = require('../repositorio')
const { dataLocal } = require('../utilitarios/data')

async function obterSugestoes(req, res) {
  const usuario_id = Number(req.usuario.id)

  if (!usuario_id) {
    return res.status(422).json({ sucesso: false, mensagem: 'Usuário obrigatório.' })
  }

  const humor = await banco.um(
    'SELECT emoji FROM humor WHERE usuario_id = $1 ORDER BY data_registro DESC LIMIT 1',
    [usuario_id]
  )
  const mapaHumor = {
    '😊': 'feliz',
    feliz: 'feliz',
    '😔': 'triste',
    triste: 'triste',
    '😰': 'ansioso',
    ansioso: 'ansioso',
    '😫': 'cansado',
    cansado: 'cansado',
    '😤': 'irritado',
    irritado: 'irritado',
    '😐': 'neutro',
    neutro: 'neutro'
  }

  const tipos = []
  if (humor?.emoji) tipos.push(mapaHumor[humor.emoji] || 'neutro')

  const sono = await banco.um(
    'SELECT horas_sono FROM sono WHERE usuario_id = $1 ORDER BY data_registro DESC LIMIT 1',
    [usuario_id]
  )
  const energia = await banco.um(
    'SELECT nivel_energia FROM energia WHERE usuario_id = $1 ORDER BY data_registro DESC LIMIT 1',
    [usuario_id]
  )
  const tarefasPendentes = (await banco.um(
    'SELECT COUNT(*) AS total FROM tarefas WHERE usuario_id = $1 AND concluido = 0',
    [usuario_id]
  )).total
  const hoje = dataLocal()
  const metasAtivas = (await banco.um(
    'SELECT COUNT(*) AS total FROM metas WHERE usuario_id = $1 AND data_inicio <= $2 AND data_fim >= $2',
    [usuario_id, hoje]
  )).total

  if (sono && sono.horas_sono < 6) tipos.push('cansado')
  if (energia && energia.nivel_energia <= 3) tipos.push('cansado')
  if (energia && energia.nivel_energia >= 8) tipos.push('feliz')
  if (tarefasPendentes > 0 || metasAtivas > 0) tipos.push('neutro')
  if (!tipos.length) tipos.push('neutro')

  const sugestoes = []
  for (const tipo of [...new Set(tipos)].slice(0, 3)) {
    const sugestao = await banco.um(
      'SELECT * FROM sugestoes WHERE humor_tipo = $1 ORDER BY random() LIMIT 1',
      [tipo]
    )
    if (sugestao) sugestoes.push(sugestao)
  }

  return res.json({ sucesso: true, dados: sugestoes })
}

async function listarTodasSugestoes(req, res) {
  const sugestoes = await banco.todos('SELECT * FROM sugestoes ORDER BY id ASC')
  return res.json({ sucesso: true, dados: sugestoes })
}

module.exports = { obterSugestoes, listarTodasSugestoes }
