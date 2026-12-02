const banco = require('../repositorio')
const { dataLocal } = require('../utilitarios/data')

function dataIsoValida(data) {
  if (typeof data !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(data)) return false
  const dataConvertida = new Date(`${data}T00:00:00Z`)
  return !Number.isNaN(dataConvertida.getTime()) && dataConvertida.toISOString().slice(0, 10) === data
}

// Calcular status da meta baseado nas datas
function calcularStatus(data_inicio, data_fim) {
  const hoje = dataLocal()

  if (hoje < data_inicio) {
    return 'não_iniciada'
  } else if (hoje <= data_fim) {
    return 'em_andamento'
  } else {
    return 'concluida'
  }
}

// Calcular dias restantes
function calcularDiasRestantes(data_inicio, data_fim) {
  const hoje = Date.parse(`${dataLocal()}T00:00:00Z`)
  const fim = Date.parse(`${data_fim}T00:00:00Z`)
  return Math.max(0, Math.ceil((fim - hoje) / (1000 * 60 * 60 * 24)))
}

// Calcular progresso automático baseado no período transcorrido
function calcularProgressoAutomatico(data_inicio, data_fim) {
  const hoje = Date.parse(`${dataLocal()}T00:00:00Z`)
  const inicio = Date.parse(`${data_inicio}T00:00:00Z`)
  const fim = Date.parse(`${data_fim}T00:00:00Z`)

  if (hoje < inicio) {
    return 0
  } else if (hoje >= fim) {
    return 100
  } else {
    const totalMs = fim - inicio
    const decorridos = hoje - inicio
    return Math.round((decorridos / totalMs) * 100)
  }
}

function representarMeta(meta) {
  return {
    ...meta,
    status: meta.status === 'concluida' ? 'concluida' : calcularStatus(meta.data_inicio, meta.data_fim),
    progresso: meta.progresso_manual
      ? meta.progresso
      : calcularProgressoAutomatico(meta.data_inicio, meta.data_fim),
    dias_restantes: calcularDiasRestantes(meta.data_inicio, meta.data_fim)
  }
}

// Criar meta
async function criarMeta(req, res) {
  const { usuario_id, titulo, descricao, icone, data_inicio, data_fim } = req.body

  if (!usuario_id || typeof titulo !== 'string' || !titulo.trim() || titulo.trim().length > 200 || !data_inicio || !data_fim) {
    return res.status(422).json({
      sucesso: false,
      mensagem: 'Usuário, título, data de início e data de fim são obrigatórios.'
    })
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

  // Validar se data_fim é posterior a data_inicio
  if (!dataIsoValida(data_inicio) || !dataIsoValida(data_fim) || data_fim <= data_inicio) {
    return res.status(422).json({
      sucesso: false,
      mensagem: 'A data de término deve ser posterior à data de início.'
    })
  }

  const status = calcularStatus(data_inicio, data_fim)
  const progresso = calcularProgressoAutomatico(data_inicio, data_fim)

  const meta = await banco.um(
    `INSERT INTO metas (usuario_id, titulo, descricao, icone, data_inicio, data_fim, status, progresso)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
    [usuario_id, titulo.trim(), descricao?.trim() || null, icone || '🎯', data_inicio, data_fim, status, progresso]
  )

  res.status(201).json({
    sucesso: true,
    mensagem: 'Meta criada com sucesso!',
    meta: representarMeta(meta)
  })
}

// Listar metas do usuário
async function listarMetas(req, res) {
  const usuario_id = req.params.usuario_id
  const { status: filtroStatus } = req.query // 'não_iniciada', 'em_andamento', 'concluida', 'todas'

  const metas = (await banco.todos('SELECT * FROM metas WHERE usuario_id = $1 ORDER BY data_fim ASC', [usuario_id]))
    .map(representarMeta)
  const metasFiltradas = filtroStatus && filtroStatus !== 'todas'
    ? metas.filter(meta => meta.status === filtroStatus)
    : metas

  res.json({ sucesso: true, dados: metasFiltradas, total: metasFiltradas.length })
}

// Obter meta por ID
async function obterMeta(req, res) {
  const { id } = req.params

  const meta = await banco.um('SELECT * FROM metas WHERE id = $1', [id])
  if (!meta) {
    return res.status(404).json({ sucesso: false, mensagem: 'Meta não encontrada.' })
  }

  res.json({ sucesso: true, dados: representarMeta(meta) })
}

// Atualizar meta
async function atualizarMeta(req, res) {
  const { id } = req.params
  const { titulo, descricao, icone, data_inicio, data_fim } = req.body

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

  const meta = await banco.um('SELECT * FROM metas WHERE id = $1', [id])
  if (!meta) {
    return res.status(404).json({ sucesso: false, mensagem: 'Meta não encontrada.' })
  }

  const novaDataInicio = data_inicio || meta.data_inicio
  const novaDataFim = data_fim || meta.data_fim
  if (!dataIsoValida(novaDataInicio) || !dataIsoValida(novaDataFim) || novaDataFim <= novaDataInicio) {
    return res.status(422).json({
      sucesso: false,
      mensagem: 'A data de término deve ser posterior à data de início.'
    })
  }

  const periodoAlterado = novaDataInicio !== meta.data_inicio || novaDataFim !== meta.data_fim
  const progressoManual = periodoAlterado ? 0 : meta.progresso_manual
  const novoStatus = calcularStatus(novaDataInicio, novaDataFim)
  const novoProgresso = progressoManual
    ? meta.progresso
    : calcularProgressoAutomatico(novaDataInicio, novaDataFim)

  await banco.executar(
    'UPDATE metas SET titulo = $1, descricao = $2, icone = $3, data_inicio = $4, data_fim = $5, status = $6, progresso = $7, progresso_manual = $8 WHERE id = $9',
    [
      titulo?.trim() || meta.titulo,
      descricao !== undefined ? descricao?.trim() || null : meta.descricao,
      icone || meta.icone,
      novaDataInicio,
      novaDataFim,
      novoStatus,
      novoProgresso,
      progressoManual,
      id
    ]
  )

  res.json({
    sucesso: true,
    mensagem: 'Meta atualizada com sucesso!',
    meta: {
      id,
      titulo: titulo?.trim() || meta.titulo,
      descricao: descricao !== undefined ? descricao?.trim() || null : meta.descricao,
      icone: icone || meta.icone,
      data_inicio: novaDataInicio,
      data_fim: novaDataFim,
      status: novoStatus,
      progresso: novoProgresso,
      dias_restantes: calcularDiasRestantes(novaDataInicio, novaDataFim)
    }
  })
}

// Atualizar progresso manualmente (opcional)
async function atualizarProgresso(req, res) {
  const { id } = req.params
  const { progresso } = req.body

  if (progresso === undefined || !Number.isInteger(progresso) || progresso < 0 || progresso > 100) {
    return res.status(422).json({
      sucesso: false,
      mensagem: 'Progresso deve ser um número entre 0 e 100.'
    })
  }

  const meta = await banco.um('SELECT * FROM metas WHERE id = $1', [id])
  if (!meta) {
    return res.status(404).json({ sucesso: false, mensagem: 'Meta não encontrada.' })
  }

  await banco.executar('UPDATE metas SET progresso = $1, progresso_manual = 1 WHERE id = $2', [progresso, id])

  res.json({
    sucesso: true,
    mensagem: 'Progresso atualizado com sucesso!',
    meta: { id, progresso }
  })
}

async function concluirMeta(req, res) {
  const { id } = req.params
  const usuarioId = req.usuario.id
  const meta = await banco.um(
    "UPDATE metas SET status = 'concluida', progresso = 100, progresso_manual = 1 WHERE id = $1 AND usuario_id = $2 RETURNING *",
    [id, usuarioId]
  )

  if (!meta) {
    return res.status(404).json({ sucesso: false, mensagem: 'Meta não encontrada.' })
  }

  res.json({ sucesso: true, mensagem: 'Meta concluída!', meta: representarMeta(meta) })
}

// Remover meta
async function removerMeta(req, res) {
  const { id } = req.params

  const meta = await banco.um('SELECT * FROM metas WHERE id = $1', [id])
  if (!meta) {
    return res.status(404).json({ sucesso: false, mensagem: 'Meta não encontrada.' })
  }

  await banco.executar('DELETE FROM metas WHERE id = $1', [id])
  res.json({ sucesso: true, mensagem: 'Meta removida com sucesso!' })
}

// Obter metas ativas (em andamento)
async function obterMetasAtivas(req, res) {
  const usuario_id = req.params.usuario_id

  const metasAtualizadas = (await banco.todos(
    'SELECT * FROM metas WHERE usuario_id = $1 ORDER BY data_fim ASC',
    [usuario_id]
  )).map(representarMeta)
  const metasAtivas = metasAtualizadas.filter(meta => meta.status === 'em_andamento')

  res.json({
    sucesso: true,
    dados: metasAtivas,
    total: metasAtivas.length
  })
}

// Obter estatísticas de metas
async function obterEstatisticas(req, res) {
  const usuario_id = req.params.usuario_id

  const metas = await banco.todos('SELECT * FROM metas WHERE usuario_id = $1', [usuario_id])

  const atualizada = metas.map(representarMeta)

  const total = atualizada.length
  const naoIniciada = atualizada.filter(m => m.status === 'não_iniciada').length
  const emAndamento = atualizada.filter(m => m.status === 'em_andamento').length
  const concluida = atualizada.filter(m => m.status === 'concluida').length
  const progressoMedio = total > 0 ? Math.round(atualizada.reduce((acc, m) => acc + m.progresso, 0) / total) : 0

  res.json({
    sucesso: true,
    estatisticas: {
      total,
      não_iniciada: naoIniciada,
      em_andamento: emAndamento,
      concluida,
      progresso_medio: progressoMedio
    }
  })
}

module.exports = {
  criarMeta,
  listarMetas,
  obterMeta,
  atualizarMeta,
  atualizarProgresso,
  concluirMeta,
  removerMeta,
  obterMetasAtivas,
  obterEstatisticas
}
