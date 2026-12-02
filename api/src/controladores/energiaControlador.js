const banco = require('../repositorio')
const { dataLocal } = require('../utilitarios/data')

async function registrarEnergia(req, res) {
  const usuarioId = req.body.usuario_id || req.body.id_usuario
  const nivel = req.body.nivel_energia ?? req.body.nivel

  if (!usuarioId || nivel === undefined) {
    return res.status(422).json({ sucesso: false, mensagem: 'Usuário e nível de energia são obrigatórios.' })
  }

  if (typeof nivel !== 'number' || !Number.isInteger(nivel) || nivel < 1 || nivel > 10) {
    return res.status(422).json({ sucesso: false, mensagem: 'Nível de energia deve ser entre 1 e 10.' })
  }

  const hoje = dataLocal()
  const existente = await banco.um(
    'SELECT id FROM energia WHERE usuario_id = $1 AND data_registro = $2',
    [usuarioId, hoje]
  )

  if (existente) {
    await banco.executar('UPDATE energia SET nivel_energia = $1 WHERE id = $2', [nivel, existente.id])
    return res.json({ sucesso: true, mensagem: 'Energia atualizada!' })
  }

  const inserido = await banco.um(
    'INSERT INTO energia (usuario_id, nivel_energia, data_registro) VALUES ($1, $2, $3) RETURNING id',
    [usuarioId, nivel, hoje]
  )

  res.status(201).json({ sucesso: true, mensagem: 'Energia registrada!', id_energia: inserido.id })
}

async function listarEnergia(req, res) {
  const usuarioId = req.params.usuario_id || req.params.id_usuario
  const registros = await banco.todos(
    'SELECT * FROM energia WHERE usuario_id = $1 ORDER BY data_registro DESC LIMIT 30',
    [usuarioId]
  )

  res.json({ sucesso: true, dados: registros })
}

async function editarEnergia(req, res) {
  const usuarioId = req.body.usuario_id || req.body.id_usuario
  const nivel = req.body.nivel_energia ?? req.body.nivel

  if (!usuarioId || nivel === undefined) {
    return res.status(422).json({ sucesso: false, mensagem: 'Usuário e nível de energia são obrigatórios.' })
  }

  if (typeof nivel !== 'number' || !Number.isInteger(nivel) || nivel < 1 || nivel > 10) {
    return res.status(422).json({ sucesso: false, mensagem: 'Nível de energia deve ser entre 1 e 10.' })
  }

  const resultado = await banco.executar(
    'UPDATE energia SET nivel_energia = $1 WHERE id = $2 AND usuario_id = $3',
    [nivel, req.params.id, usuarioId]
  )
  if (!resultado.rowCount) {
    return res.status(404).json({ sucesso: false, mensagem: 'Registro de energia não encontrado.' })
  }

  const registro = await banco.um('SELECT * FROM energia WHERE id = $1', [req.params.id])
  res.json({ sucesso: true, mensagem: 'Energia atualizada!', energia: registro })
}

async function removerEnergia(req, res) {
  const usuarioId = req.body.usuario_id || req.body.id_usuario || req.query.usuario_id || req.query.id_usuario
  const resultado = await banco.executar('DELETE FROM energia WHERE id = $1 AND usuario_id = $2', [req.params.id, usuarioId])
  if (!resultado.rowCount) {
    return res.status(404).json({ sucesso: false, mensagem: 'Registro de energia não encontrado.' })
  }
  res.json({ sucesso: true, mensagem: 'Energia removida!' })
}

async function obterEnergiaHoje(req, res) {
  const usuarioId = req.params.usuario_id || req.params.id_usuario
  const hoje = dataLocal()

  const registro = await banco.um(
    'SELECT * FROM energia WHERE usuario_id = $1 AND data_registro = $2',
    [usuarioId, hoje]
  )

  res.json({ sucesso: true, dado: registro || null })
}

module.exports = { registrarEnergia, listarEnergia, obterEnergiaHoje, editarEnergia, removerEnergia }
