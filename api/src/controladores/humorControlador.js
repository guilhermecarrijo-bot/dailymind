const banco = require('../repositorio')
const { dataLocal } = require('../utilitarios/data')
const HUMORES_VALIDOS = ['😊', '😔', '😰', '😫', '😤', '😐', 'feliz', 'triste', 'ansioso', 'cansado', 'irritado', 'neutro']

async function registrarHumor(req, res) {
  const usuarioId = req.body.usuario_id || req.body.id_usuario
  const emoji = req.body.emoji || req.body.humor

  if (!usuarioId || !emoji) {
    return res.status(422).json({ sucesso: false, mensagem: 'Usuário e humor são obrigatórios.' })
  }
  if (!HUMORES_VALIDOS.includes(emoji)) {
    return res.status(422).json({ sucesso: false, mensagem: 'Humor inválido.' })
  }

  const hoje = dataLocal()
  const existente = await banco.um(
    'SELECT id FROM humor WHERE usuario_id = $1 AND data_registro = $2',
    [usuarioId, hoje]
  )

  if (existente) {
    await banco.executar('UPDATE humor SET emoji = $1 WHERE id = $2', [emoji, existente.id])
    return res.json({ sucesso: true, mensagem: 'Humor atualizado!' })
  }

  const inserido = await banco.um(
    'INSERT INTO humor (usuario_id, emoji, data_registro) VALUES ($1, $2, $3) RETURNING id',
    [usuarioId, emoji, hoje]
  )

  res.status(201).json({ sucesso: true, mensagem: 'Humor registrado!', id_humor: inserido.id })
}

async function listarHumor(req, res) {
  const usuarioId = req.params.usuario_id || req.params.id_usuario
  const registros = await banco.todos(
    'SELECT * FROM humor WHERE usuario_id = $1 ORDER BY data_registro DESC LIMIT 30',
    [usuarioId]
  )

  res.json({ sucesso: true, dados: registros })
}

async function editarHumor(req, res) {
  const usuarioId = req.body.usuario_id || req.body.id_usuario
  const emoji = req.body.emoji || req.body.humor

  if (!usuarioId || !emoji) {
    return res.status(422).json({ sucesso: false, mensagem: 'Usuário e humor são obrigatórios.' })
  }
  if (!HUMORES_VALIDOS.includes(emoji)) {
    return res.status(422).json({ sucesso: false, mensagem: 'Humor inválido.' })
  }

  const resultado = await banco.executar(
    'UPDATE humor SET emoji = $1 WHERE id = $2 AND usuario_id = $3',
    [emoji, req.params.id, usuarioId]
  )
  if (!resultado.rowCount) {
    return res.status(404).json({ sucesso: false, mensagem: 'Registro de humor não encontrado.' })
  }

  const registro = await banco.um('SELECT * FROM humor WHERE id = $1', [req.params.id])
  res.json({ sucesso: true, mensagem: 'Humor atualizado!', humor: registro })
}

async function removerHumor(req, res) {
  const usuarioId = req.body.usuario_id || req.query.usuario_id || req.body.id_usuario || req.query.id_usuario
  const resultado = await banco.executar('DELETE FROM humor WHERE id = $1 AND usuario_id = $2', [req.params.id, usuarioId])
  if (!resultado.rowCount) {
    return res.status(404).json({ sucesso: false, mensagem: 'Registro de humor não encontrado.' })
  }
  res.json({ sucesso: true, mensagem: 'Humor removido!' })
}

async function obterHumorHoje(req, res) {
  const usuarioId = req.params.usuario_id || req.params.id_usuario
  const hoje = dataLocal()

  const registro = await banco.um(
    'SELECT * FROM humor WHERE usuario_id = $1 AND data_registro = $2',
    [usuarioId, hoje]
  )

  res.json({ sucesso: true, dado: registro || null })
}

module.exports = { registrarHumor, listarHumor, obterHumorHoje, editarHumor, removerHumor }
