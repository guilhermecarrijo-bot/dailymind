const banco = require('../repositorio')
const { dataLocal } = require('../utilitarios/data')

// Criar tarefa
async function criarTarefa(req, res) {
  const { usuario_id, titulo, descricao, icone } = req.body

  if (!usuario_id || typeof titulo !== 'string' || !titulo.trim() || titulo.trim().length > 200) {
    return res.status(422).json({ sucesso: false, mensagem: 'Usuário e título são obrigatórios.' })
  }
  if (descricao !== undefined && descricao !== null && typeof descricao !== 'string') {
    return res.status(422).json({ sucesso: false, mensagem: 'A descrição deve ser um texto.' })
  }
  if (descricao?.length > 1000) {
    return res.status(422).json({ sucesso: false, mensagem: 'A descrição deve ter no máximo 1000 caracteres.' })
  }
  if (icone !== undefined && (typeof icone !== 'string' || icone.length > 10)) {
    return res.status(422).json({ sucesso: false, mensagem: 'Ícone inválido.' })
  }

  const tarefa = await banco.um(
    'INSERT INTO tarefas (usuario_id, titulo, descricao, icone) VALUES ($1, $2, $3, $4) RETURNING *',
    [usuario_id, titulo.trim(), descricao || null, icone || '✓']
  )

  res.status(201).json({
    sucesso: true,
    mensagem: 'Tarefa criada com sucesso!',
    tarefa
  })
}

// Listar tarefas do usuário
async function listarTarefas(req, res) {
  const usuario_id = req.params.usuario_id
  const { filtro } = req.query // 'todas', 'pendentes', 'concluidas'

  let sql = 'SELECT * FROM tarefas WHERE usuario_id = $1'

  if (filtro === 'pendentes') {
    sql += ' AND concluido = 0'
  } else if (filtro === 'concluidas') {
    sql += ' AND concluido = 1'
  }

  sql += ' ORDER BY data_criacao DESC'

  const tarefas = await banco.todos(sql, [usuario_id])

  res.json({ sucesso: true, dados: tarefas, total: tarefas.length })
}

// Obter tarefa por ID
async function obterTarefa(req, res) {
  const { id } = req.params

  const tarefa = await banco.um('SELECT * FROM tarefas WHERE id = $1', [id])
  if (!tarefa) {
    return res.status(404).json({ sucesso: false, mensagem: 'Tarefa não encontrada.' })
  }

  res.json({ sucesso: true, dados: tarefa })
}

// Marcar tarefa como concluída/pendente (toggle checkbox)
async function alternarTarefa(req, res) {
  const { id } = req.params
  const usuarioId = req.usuario.id

  const tarefa = await banco.um('SELECT * FROM tarefas WHERE id = $1 AND usuario_id = $2', [id, usuarioId])
  if (!tarefa) {
    return res.status(404).json({ sucesso: false, mensagem: 'Tarefa não encontrada.' })
  }

  const novoStatus = tarefa.concluido ? 0 : 1
  const tarefaAtualizada = await banco.um(
    `UPDATE tarefas SET concluido = $1,
       data_conclusao = CASE WHEN $1::integer = 1 THEN ${banco.SQL_AGORA_LOCAL} ELSE NULL END
     WHERE id = $2 AND usuario_id = $3
     RETURNING *`,
    [novoStatus, id, usuarioId]
  )

  res.json({
    sucesso: true,
    mensagem: novoStatus ? 'Tarefa concluída!' : 'Tarefa reaberta!',
    tarefa: tarefaAtualizada
  })
}

// Atualizar tarefa
async function atualizarTarefa(req, res) {
  const { id } = req.params
  const { titulo, descricao, icone } = req.body

  if (titulo !== undefined && (typeof titulo !== 'string' || !titulo.trim() || titulo.trim().length > 200)) {
    return res.status(422).json({ sucesso: false, mensagem: 'O título deve ter entre 1 e 200 caracteres.' })
  }
  if (descricao !== undefined && descricao !== null && typeof descricao !== 'string') {
    return res.status(422).json({ sucesso: false, mensagem: 'A descrição deve ser um texto.' })
  }
  if (descricao?.length > 1000) {
    return res.status(422).json({ sucesso: false, mensagem: 'A descrição deve ter no máximo 1000 caracteres.' })
  }
  if (icone !== undefined && (typeof icone !== 'string' || icone.length > 10)) {
    return res.status(422).json({ sucesso: false, mensagem: 'Ícone inválido.' })
  }

  const tarefa = await banco.um('SELECT * FROM tarefas WHERE id = $1', [id])
  if (!tarefa) {
    return res.status(404).json({ sucesso: false, mensagem: 'Tarefa não encontrada.' })
  }

  await banco.executar(
    'UPDATE tarefas SET titulo = $1, descricao = $2, icone = $3 WHERE id = $4',
    [titulo?.trim() || tarefa.titulo, descricao !== undefined ? descricao : tarefa.descricao, icone || tarefa.icone, id]
  )

  res.json({
    sucesso: true,
    mensagem: 'Tarefa atualizada com sucesso!',
    tarefa: { id, titulo: titulo?.trim() || tarefa.titulo, descricao: descricao !== undefined ? descricao : tarefa.descricao, icone: icone || tarefa.icone }
  })
}

// Remover tarefa
async function removerTarefa(req, res) {
  const { id } = req.params

  const tarefa = await banco.um('SELECT * FROM tarefas WHERE id = $1', [id])
  if (!tarefa) {
    return res.status(404).json({ sucesso: false, mensagem: 'Tarefa não encontrada.' })
  }

  await banco.executar('DELETE FROM tarefas WHERE id = $1', [id])
  res.json({ sucesso: true, mensagem: 'Tarefa removida com sucesso!' })
}

// Contar tarefas pendentes
async function contarPendentes(req, res) {
  const usuario_id = req.params.usuario_id
  const resultado = await banco.um(
    'SELECT COUNT(*) AS total FROM tarefas WHERE usuario_id = $1 AND concluido = 0',
    [usuario_id]
  )

  res.json({ sucesso: true, total: resultado.total })
}

// Obter tarefas de hoje (data_criacao é 'AAAA-MM-DD HH:MM:SS': os 10 primeiros caracteres são o dia)
async function obterTarefasHoje(req, res) {
  const usuario_id = req.params.usuario_id
  const hoje = dataLocal()

  const tarefas = await banco.todos(
    `SELECT * FROM tarefas
     WHERE usuario_id = $1
     AND substr(data_criacao, 1, 10) = $2
     ORDER BY concluido ASC, data_criacao DESC`,
    [usuario_id, hoje]
  )

  res.json({
    sucesso: true,
    dados: tarefas,
    resumo: {
      total: tarefas.length,
      concluidas: tarefas.filter(t => t.concluido === 1).length,
      pendentes: tarefas.filter(t => t.concluido === 0).length
    }
  })
}

module.exports = {
  criarTarefa,
  listarTarefas,
  obterTarefa,
  alternarTarefa,
  atualizarTarefa,
  removerTarefa,
  contarPendentes,
  obterTarefasHoje
}
