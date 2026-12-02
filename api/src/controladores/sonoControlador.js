const banco = require('../repositorio')
const { dataLocal } = require('../utilitarios/data')

async function registrarSono(req, res) {
  const usuarioId = req.body.usuario_id || req.body.id_usuario
  const horasSono = req.body.horas_sono ?? req.body.horas_dormidas
  const qualidade = req.body.qualidade ?? 5

  if (!usuarioId || horasSono === undefined) {
    return res.status(422).json({ sucesso: false, mensagem: 'Usuário e horas de sono são obrigatórios.' })
  }

  if (typeof horasSono !== 'number' || !Number.isFinite(horasSono) || horasSono < 0 || horasSono > 24) {
    return res.status(422).json({ sucesso: false, mensagem: 'Horas de sono devem ser entre 0 e 24.' })
  }

  if (typeof qualidade !== 'number' || !Number.isInteger(qualidade) || qualidade < 1 || qualidade > 5) {
    return res.status(422).json({ sucesso: false, mensagem: 'Qualidade deve ser entre 1 e 5.' })
  }

  const hoje = dataLocal()
  const existente = await banco.um(
    'SELECT id FROM sono WHERE usuario_id = $1 AND data_registro = $2',
    [usuarioId, hoje]
  )

  if (existente) {
    await banco.executar('UPDATE sono SET horas_sono = $1, qualidade = $2 WHERE id = $3', [horasSono, qualidade, existente.id])
    return res.json({ sucesso: true, mensagem: 'Sono atualizado!' })
  }

  const inserido = await banco.um(
    'INSERT INTO sono (usuario_id, horas_sono, qualidade, data_registro) VALUES ($1, $2, $3, $4) RETURNING id',
    [usuarioId, horasSono, qualidade, hoje]
  )

  res.status(201).json({ sucesso: true, mensagem: 'Sono registrado!', id_sono: inserido.id })
}

async function listarSono(req, res) {
  const usuarioId = req.params.usuario_id || req.params.id_usuario
  const registros = await banco.todos(
    'SELECT * FROM sono WHERE usuario_id = $1 ORDER BY data_registro DESC LIMIT 30',
    [usuarioId]
  )

  res.json({ sucesso: true, dados: registros })
}

async function editarSono(req, res) {
  const usuarioId = req.body.usuario_id || req.body.id_usuario
  const horasSono = req.body.horas_sono ?? req.body.horas_dormidas
  const qualidade = req.body.qualidade ?? 5

  if (!usuarioId || horasSono === undefined) {
    return res.status(422).json({ sucesso: false, mensagem: 'Usuário e horas de sono são obrigatórios.' })
  }

  if (typeof horasSono !== 'number' || !Number.isFinite(horasSono) || horasSono < 0 || horasSono > 24) {
    return res.status(422).json({ sucesso: false, mensagem: 'Horas de sono devem ser entre 0 e 24.' })
  }

  if (typeof qualidade !== 'number' || !Number.isInteger(qualidade) || qualidade < 1 || qualidade > 5) {
    return res.status(422).json({ sucesso: false, mensagem: 'Qualidade deve ser entre 1 e 5.' })
  }

  const resultado = await banco.executar(
    'UPDATE sono SET horas_sono = $1, qualidade = $2 WHERE id = $3 AND usuario_id = $4',
    [horasSono, qualidade, req.params.id, usuarioId]
  )

  if (!resultado.rowCount) {
    return res.status(404).json({ sucesso: false, mensagem: 'Registro de sono não encontrado.' })
  }

  const registro = await banco.um('SELECT * FROM sono WHERE id = $1', [req.params.id])
  res.json({ sucesso: true, mensagem: 'Sono atualizado!', sono: registro })
}

async function removerSono(req, res) {
  const usuarioId = req.body.usuario_id || req.body.id_usuario || req.query.usuario_id || req.query.id_usuario
  const resultado = await banco.executar('DELETE FROM sono WHERE id = $1 AND usuario_id = $2', [req.params.id, usuarioId])
  if (!resultado.rowCount) {
    return res.status(404).json({ sucesso: false, mensagem: 'Registro de sono não encontrado.' })
  }
  res.json({ sucesso: true, mensagem: 'Sono removido!' })
}

async function obterSonoHoje(req, res) {
  const usuarioId = req.params.usuario_id || req.params.id_usuario
  const hoje = dataLocal()

  const registro = await banco.um(
    'SELECT * FROM sono WHERE usuario_id = $1 AND data_registro = $2',
    [usuarioId, hoje]
  )

  res.json({ sucesso: true, dado: registro || null })
}

module.exports = { registrarSono, listarSono, obterSonoHoje, editarSono, removerSono }
