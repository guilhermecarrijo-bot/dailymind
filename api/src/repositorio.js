// Acesso ao banco (PostgreSQL). Todas as consultas são parametrizadas ($1, $2, ...).
const pool = require('./config/conexaoBanco')
const configuracao = require('./config/ambiente')

const tabelas = Object.freeze({
  usuarios: {
    id: 'id',
    usuarioId: false,
    colunas: ['id', 'nome', 'email', 'senha', 'idade', 'ocupacao', 'data_cadastro', 'bio', 'foto_perfil', 'banner_perfil', 'role', 'ativo', 'identidade_autista', 'exibir_cordao', 'provedor_origem', 'cadastro_concluido']
  },
  sessoes: {
    id: 'id',
    usuarioId: true,
    colunas: ['id', 'usuario_id', 'token_hash', 'expira_em', 'criada_em']
  },
  humor: {
    id: 'id',
    usuarioId: true,
    colunas: ['id', 'usuario_id', 'emoji', 'data_registro']
  },
  sono: {
    id: 'id',
    usuarioId: true,
    colunas: ['id', 'usuario_id', 'horas_sono', 'qualidade', 'data_registro']
  },
  energia: {
    id: 'id',
    usuarioId: true,
    colunas: ['id', 'usuario_id', 'nivel_energia', 'data_registro']
  },
  lembretes: {
    id: 'id',
    usuarioId: true,
    colunas: ['id', 'usuario_id', 'titulo', 'icone', 'horario', 'objeto_deixado', 'hora_deixado', 'concluido', 'data_criacao']
  },
  sugestoes: {
    id: 'id',
    usuarioId: false,
    colunas: ['id', 'humor_tipo', 'titulo', 'descricao', 'icone']
  },
  tarefas: {
    id: 'id',
    usuarioId: true,
    colunas: ['id', 'usuario_id', 'titulo', 'descricao', 'icone', 'concluido', 'data_criacao', 'data_conclusao']
  },
  metas: {
    id: 'id',
    usuarioId: true,
    colunas: ['id', 'usuario_id', 'titulo', 'descricao', 'icone', 'data_inicio', 'data_fim', 'progresso', 'progresso_manual', 'status', 'data_criacao']
  }
})

// Data e hora atuais no fuso do DailyMind, no mesmo formato de texto usado nas tabelas.
const fusoSql = configuracao.fusoHorario.replace(/'/g, "''")
const SQL_AGORA_LOCAL = `to_char(now() AT TIME ZONE '${fusoSql}', 'YYYY-MM-DD HH24:MI:SS')`

// Erros de valor (ex.: um id "abc" na URL comparado com uma coluna numérica).
// No SQLite essas consultas simplesmente não encontravam nada; mantemos esse comportamento
// para leituras, alterações e exclusões fora de transação.
const ERROS_DE_VALOR = new Set(['22P02', '22003'])

function criarExecutor(alvo, { estrito = false } = {}) {
  async function consultar(sql, parametros = []) {
    try {
      return await alvo.query(sql, parametros)
    } catch (erro) {
      if (!estrito && ERROS_DE_VALOR.has(erro.code) && !/^\s*INSERT\b/i.test(sql)) {
        return { rows: [], rowCount: 0 }
      }
      throw erro
    }
  }
  return {
    consultar,
    // Primeira linha (ou undefined).
    um: async (sql, parametros) => (await consultar(sql, parametros)).rows[0],
    // Todas as linhas.
    todos: async (sql, parametros) => (await consultar(sql, parametros)).rows,
    // INSERT/UPDATE/DELETE: devolve quantas linhas foram afetadas (e as linhas do RETURNING).
    executar: async (sql, parametros) => {
      const resultado = await consultar(sql, parametros)
      return { rowCount: resultado.rowCount, rows: resultado.rows }
    }
  }
}

const banco = criarExecutor(pool)

// Executa várias consultas numa transação. O trabalho recebe um executor
// (com consultar/um/todos/executar) ligado à mesma conexão.
async function transacao(trabalho) {
  const cliente = await pool.connect()
  try {
    await cliente.query('BEGIN')
    const resultado = await trabalho(criarExecutor(cliente, { estrito: true }))
    await cliente.query('COMMIT')
    return resultado
  } catch (erro) {
    await cliente.query('ROLLBACK').catch(() => {})
    throw erro
  } finally {
    cliente.release()
  }
}

// ---------- CRUD genérico (com escopo por usuário) ----------
function definicao(tabela) {
  const config = tabelas[tabela]
  if (!config) throw new Error(`Tabela não permitida: ${tabela}`)
  return config
}

function colunasValidas(tabela, dados, incluirId = false) {
  const config = definicao(tabela)
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) {
    throw new TypeError('Os dados devem ser um objeto.')
  }

  const entradas = Object.entries(dados).filter(([coluna]) => incluirId || coluna !== config.id)
  const desconhecidas = entradas.filter(([coluna]) => !config.colunas.includes(coluna))
  if (desconhecidas.length) throw new Error(`Coluna não permitida: ${desconhecidas[0][0]}`)
  if (!entradas.length) throw new Error('Informe ao menos uma coluna.')
  return entradas
}

// Gera os marcadores $1, $2, ... na ordem em que os valores são adicionados.
function marcadores() {
  const valores = []
  const marcar = valor => {
    valores.push(valor)
    return `$${valores.length}`
  }
  return { marcar, valores }
}

function escopoUsuario(config, usuarioId, marcar) {
  if (!config.usuarioId) return ''
  if (usuarioId === undefined || usuarioId === null || usuarioId === '') {
    throw new Error('O usuário é obrigatório para acessar esta tabela.')
  }
  return ` AND usuario_id = ${marcar(usuarioId)}`
}

async function criar(tabela, dados) {
  const entradas = colunasValidas(tabela, dados, true)
  const { marcar, valores } = marcadores()
  const nomes = entradas.map(([coluna]) => coluna)
  const lugares = entradas.map(([, valor]) => marcar(valor))
  return banco.um(
    `INSERT INTO ${tabela} (${nomes.join(', ')}) VALUES (${lugares.join(', ')}) RETURNING *`,
    valores
  )
}

async function lerPorId(tabela, id, opcoes = {}) {
  const config = definicao(tabela)
  const { marcar, valores } = marcadores()
  const filtroId = `${config.id} = ${marcar(id)}`
  const escopo = escopoUsuario(config, opcoes.usuarioId, marcar)
  return banco.um(`SELECT * FROM ${tabela} WHERE ${filtroId}${escopo}`, valores)
}

async function listar(tabela, opcoes = {}) {
  const config = definicao(tabela)
  const { marcar, valores } = marcadores()
  const escopo = escopoUsuario(config, opcoes.usuarioId, marcar)
  return banco.todos(`SELECT * FROM ${tabela} WHERE 1 = 1${escopo}`, valores)
}

async function atualizar(tabela, id, dados, opcoes = {}) {
  const config = definicao(tabela)
  const entradas = colunasValidas(tabela, dados)
  const { marcar, valores } = marcadores()
  const atribuicoes = entradas.map(([coluna, valor]) => `${coluna} = ${marcar(valor)}`)
  const filtroId = `${config.id} = ${marcar(id)}`
  const escopo = escopoUsuario(config, opcoes.usuarioId, marcar)
  const resultado = await banco.executar(
    `UPDATE ${tabela} SET ${atribuicoes.join(', ')} WHERE ${filtroId}${escopo}`,
    valores
  )
  return resultado.rowCount
}

async function excluir(tabela, id, opcoes = {}) {
  const config = definicao(tabela)
  const { marcar, valores } = marcadores()
  const filtroId = `${config.id} = ${marcar(id)}`
  const escopo = escopoUsuario(config, opcoes.usuarioId, marcar)
  const resultado = await banco.executar(`DELETE FROM ${tabela} WHERE ${filtroId}${escopo}`, valores)
  return resultado.rowCount
}

module.exports = {
  ...banco,
  transacao,
  criar,
  lerPorId,
  listar,
  atualizar,
  excluir,
  tabelas,
  SQL_AGORA_LOCAL,
  encerrar: () => pool.end()
}
