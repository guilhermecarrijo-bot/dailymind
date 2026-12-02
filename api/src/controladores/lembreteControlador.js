const banco = require('../repositorio')

// Criar lembrete
async function criarLembrete(req, res) {
  const { usuario_id, titulo, icone, horario, objeto_deixado, hora_deixado } = req.body

  if (!usuario_id || typeof titulo !== 'string' || !titulo.trim() || titulo.trim().length > 150) {
    return res.status(422).json({ sucesso: false, mensagem: 'O título deve ter entre 1 e 150 caracteres.' })
  }
  if (icone !== undefined && (typeof icone !== 'string' || icone.length > 10)) {
    return res.status(422).json({ sucesso: false, mensagem: 'Ícone inválido.' })
  }
  for (const [campo, valor] of Object.entries({ horario, objeto_deixado, hora_deixado })) {
    if (valor !== undefined && valor !== null && typeof valor !== 'string') {
      return res.status(422).json({ sucesso: false, mensagem: `${campo} deve ser um texto.` })
    }
  }

  const lembrete = await banco.um(
    `INSERT INTO lembretes (usuario_id, titulo, icone, horario, objeto_deixado, hora_deixado)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [usuario_id, titulo.trim(), icone || '📌', horario || null, objeto_deixado || null, hora_deixado || null]
  )

  res.status(201).json({
    sucesso: true,
    mensagem: 'Lembrete criado!',
    lembrete
  })
}

// Listar lembretes do usuário (sem horário primeiro, como no SQLite)
async function listarLembretes(req, res) {
  const usuario_id = req.params.usuario_id
  const lembretes = await banco.todos(
    'SELECT * FROM lembretes WHERE usuario_id = $1 ORDER BY horario ASC NULLS FIRST',
    [usuario_id]
  )

  res.json({ sucesso: true, dados: lembretes })
}

async function atualizarLembrete(req, res) {
  const { id } = req.params
  const { titulo, icone, horario, objeto_deixado, hora_deixado } = req.body
  const usuarioId = req.usuario.id

  if (titulo !== undefined && (typeof titulo !== 'string' || !titulo.trim() || titulo.trim().length > 150)) {
    return res.status(422).json({ sucesso: false, mensagem: 'O título deve ter entre 1 e 150 caracteres.' })
  }
  if (icone !== undefined && (typeof icone !== 'string' || icone.length > 10)) {
    return res.status(422).json({ sucesso: false, mensagem: 'Ícone inválido.' })
  }
  for (const [campo, valor] of Object.entries({ horario, objeto_deixado, hora_deixado })) {
    if (valor !== undefined && valor !== null && typeof valor !== 'string') {
      return res.status(422).json({ sucesso: false, mensagem: `${campo} deve ser um texto.` })
    }
  }

  const campos = { titulo, icone, horario, objeto_deixado, hora_deixado }
  const alteracoes = Object.fromEntries(Object.entries(campos).filter(([, valor]) => valor !== undefined))
  if (!Object.keys(alteracoes).length) {
    return res.status(422).json({ sucesso: false, mensagem: 'Informe ao menos um campo para atualizar.' })
  }
  if (alteracoes.titulo !== undefined) alteracoes.titulo = alteracoes.titulo.trim()

  // As colunas vêm da lista fixa acima (nunca do usuário); os valores vão como parâmetros.
  const colunas = Object.keys(alteracoes)
  const atribuicoes = colunas.map((campo, indice) => `${campo} = $${indice + 1}`)
  const resultado = await banco.executar(
    `UPDATE lembretes SET ${atribuicoes.join(', ')}
     WHERE id = $${colunas.length + 1} AND usuario_id = $${colunas.length + 2}`,
    [...Object.values(alteracoes), id, usuarioId]
  )

  if (!resultado.rowCount) {
    return res.status(404).json({ sucesso: false, mensagem: 'Lembrete não encontrado.' })
  }

  const lembrete = await banco.um('SELECT * FROM lembretes WHERE id = $1 AND usuario_id = $2', [id, usuarioId])
  res.json({ sucesso: true, mensagem: 'Lembrete atualizado!', lembrete })
}

// Marcar lembrete como concluído/pendente
async function alternarLembrete(req, res) {
  const { id } = req.params
  const usuarioId = req.usuario.id

  const lembrete = await banco.um('SELECT * FROM lembretes WHERE id = $1 AND usuario_id = $2', [id, usuarioId])
  if (!lembrete) {
    return res.status(404).json({ sucesso: false, mensagem: 'Lembrete não encontrado.' })
  }

  const novoStatus = lembrete.concluido ? 0 : 1
  await banco.executar('UPDATE lembretes SET concluido = $1 WHERE id = $2 AND usuario_id = $3', [novoStatus, id, usuarioId])

  res.json({ sucesso: true, mensagem: novoStatus ? 'Lembrete concluído!' : 'Lembrete reaberto!' })
}

// Remover lembrete
async function removerLembrete(req, res) {
  const { id } = req.params
  const usuarioId = req.usuario.id

  const lembrete = await banco.um('SELECT * FROM lembretes WHERE id = $1 AND usuario_id = $2', [id, usuarioId])
  if (!lembrete) {
    return res.status(404).json({ sucesso: false, mensagem: 'Lembrete não encontrado.' })
  }

  await banco.executar('DELETE FROM lembretes WHERE id = $1 AND usuario_id = $2', [id, usuarioId])
  res.json({ sucesso: true, mensagem: 'Lembrete removido!' })
}

// Contar lembretes pendentes
async function contarPendentes(req, res) {
  const usuario_id = req.params.usuario_id
  const resultado = await banco.um(
    'SELECT COUNT(*) AS total FROM lembretes WHERE usuario_id = $1 AND concluido = 0',
    [usuario_id]
  )

  res.json({ sucesso: true, total: resultado.total })
}

module.exports = { criarLembrete, listarLembretes, atualizarLembrete, alternarLembrete, removerLembrete, contarPendentes }
