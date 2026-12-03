const banco = require('../repositorio')
const { dataLocal } = require('../utilitarios/data')

const FORMATO_DATA = /^\d{4}-\d{2}-\d{2}$/
const DIA_MS = 24 * 60 * 60 * 1000
const MAXIMO_DIAS_PERIODO = 366
// Tabelas com registros de cada pessoa (nomes fixos, nunca vindos da requisição).
const TABELAS_DA_PESSOA = ['humor', 'sono', 'energia', 'lembretes', 'tarefas', 'metas', 'sessoes', 'acessos']

// O painel analisa apenas as contas comuns; a conta administradora fica de fora.
const USUARIOS_COMUNS = "SELECT id FROM usuarios WHERE COALESCE(role, 'user') <> 'admin'"

// Registros antigos podem ter o humor salvo por nome; todos viram emoji.
const HUMOR_NORMALIZADO = `CASE emoji
  WHEN 'feliz' THEN '😊' WHEN 'triste' THEN '😔' WHEN 'ansioso' THEN '😰'
  WHEN 'cansado' THEN '😫' WHEN 'irritado' THEN '😤' WHEN 'neutro' THEN '😐'
  ELSE emoji END`

function somarDias(data, dias) {
  return new Date(Date.parse(`${data}T00:00:00Z`) + dias * DIA_MS).toISOString().slice(0, 10)
}

function dataValida(texto) {
  return FORMATO_DATA.test(texto) && new Date(`${texto}T00:00:00Z`).toISOString().slice(0, 10) === texto
}

function lerPeriodo(query) {
  const fim = String(query.fim || dataLocal()).trim()
  const inicio = String(query.inicio || somarDias(fim, -29)).trim()
  if (!dataValida(inicio) || !dataValida(fim)) return null

  const dias = Math.round((Date.parse(`${fim}T00:00:00Z`) - Date.parse(`${inicio}T00:00:00Z`)) / DIA_MS) + 1
  if (dias < 1 || dias > MAXIMO_DIAS_PERIODO) return null
  return { inicio, fim, dias }
}

function periodoInvalido(res) {
  return res.status(422).json({ sucesso: false, mensagem: 'Período inválido.' })
}

async function contar(sql, parametros = []) {
  return Number((await banco.um(sql, parametros)).total || 0)
}

async function media(sql, parametros = []) {
  const valor = (await banco.um(sql, parametros)).media
  return valor === null || valor === undefined ? null : Math.round(Number(valor) * 10) / 10
}

async function resumo(req, res) {
  const periodo = lerPeriodo(req.query)
  if (!periodo) return periodoInvalido(res)
  const { inicio, fim } = periodo
  // As datas são texto 'AAAA-MM-DD...': os 10 primeiros caracteres são o dia.
  // O "::text" mantém o painel funcionando mesmo se a coluna for do tipo data no banco
  // (por exemplo, tabela criada antes à mão no Supabase); com TEXT não muda nada.
  const noPeriodo = coluna => `substr(${coluna}::text, 1, 10) BETWEEN $1 AND $2`
  const deUsuarioComum = `usuario_id IN (${USUARIOS_COMUNS})`
  const datas = [inicio, fim]

  const totais = {
    usuarios: await contar(`SELECT COUNT(*) AS total FROM (${USUARIOS_COMUNS}) AS comuns`),
    usuarios_inativos: await contar(`SELECT COUNT(*) AS total FROM usuarios WHERE COALESCE(role, 'user') <> 'admin' AND ativo::integer = 0`),
    usuarios_novos: await contar(`SELECT COUNT(*) AS total FROM usuarios WHERE COALESCE(role, 'user') <> 'admin' AND ${noPeriodo('data_cadastro')}`, datas),
    usuarios_ativos: await contar(`SELECT COUNT(DISTINCT usuario_id) AS total FROM acessos WHERE ${deUsuarioComum} AND ${noPeriodo('data_hora')}`, datas),
    acessos: await contar(`SELECT COUNT(*) AS total FROM acessos WHERE ${deUsuarioComum} AND ${noPeriodo('data_hora')}`, datas),
    registros_humor: await contar(`SELECT COUNT(*) AS total FROM humor WHERE ${deUsuarioComum} AND ${noPeriodo('data_registro')}`, datas),
    registros_sono: await contar(`SELECT COUNT(*) AS total FROM sono WHERE ${deUsuarioComum} AND ${noPeriodo('data_registro')}`, datas),
    registros_energia: await contar(`SELECT COUNT(*) AS total FROM energia WHERE ${deUsuarioComum} AND ${noPeriodo('data_registro')}`, datas),
    media_sono: await media(`SELECT AVG(horas_sono) AS media FROM sono WHERE ${deUsuarioComum} AND ${noPeriodo('data_registro')}`, datas),
    media_energia: await media(`SELECT AVG(nivel_energia) AS media FROM energia WHERE ${deUsuarioComum} AND ${noPeriodo('data_registro')}`, datas)
  }

  const distribuicaoHumor = await banco.todos(
    `SELECT ${HUMOR_NORMALIZADO} AS emoji, COUNT(*) AS total, COUNT(DISTINCT usuario_id) AS usuarios
     FROM humor WHERE ${deUsuarioComum} AND ${noPeriodo('data_registro')}
     GROUP BY 1 ORDER BY total DESC, emoji`,
    datas
  )

  const maisUsada = distribuicaoHumor[0]
  const emocaoMaisUsada = maisUsada
    ? { ...maisUsada, percentual: Math.round((maisUsada.total / totais.registros_humor) * 100) }
    : null

  // Cadastros nos 12 meses que terminam no mês final do período.
  const mesFinal = fim.slice(0, 7)
  const meses = Array.from({ length: 12 }, (_, indice) => {
    const data = new Date(`${mesFinal}-01T00:00:00Z`)
    data.setUTCMonth(data.getUTCMonth() - (11 - indice))
    return data.toISOString().slice(0, 7)
  })
  const cadastrosPorMes = new Map((await banco.todos(
    `SELECT substr(data_cadastro::text, 1, 7) AS mes, COUNT(*) AS total
     FROM usuarios
     WHERE COALESCE(role, 'user') <> 'admin' AND substr(data_cadastro::text, 1, 7) BETWEEN $1 AND $2
     GROUP BY 1`,
    [meses[0], mesFinal]
  )).map(linha => [linha.mes, linha.total]))

  const acessosPorDia = new Map((await banco.todos(
    `SELECT substr(data_hora::text, 1, 10) AS dia, COUNT(*) AS acessos, COUNT(DISTINCT usuario_id) AS usuarios
     FROM acessos WHERE ${deUsuarioComum} AND ${noPeriodo('data_hora')} GROUP BY 1`,
    datas
  )).map(linha => [linha.dia, linha]))
  const registrosPorDia = new Map()
  for (const tabela of ['humor', 'sono', 'energia']) {
    for (const linha of await banco.todos(
      `SELECT substr(data_registro::text, 1, 10) AS dia, COUNT(*) AS total FROM ${tabela}
       WHERE ${deUsuarioComum} AND ${noPeriodo('data_registro')} GROUP BY 1`,
      datas
    )) {
      registrosPorDia.set(linha.dia, (registrosPorDia.get(linha.dia) || 0) + linha.total)
    }
  }
  const atividadeDiaria = Array.from({ length: periodo.dias }, (_, indice) => {
    const dia = somarDias(inicio, indice)
    return {
      dia,
      acessos: acessosPorDia.get(dia)?.acessos || 0,
      usuarios_ativos: acessosPorDia.get(dia)?.usuarios || 0,
      registros: registrosPorDia.get(dia) || 0
    }
  })

  return res.json({
    sucesso: true,
    dados: {
      periodo: { inicio, fim },
      totais,
      emocao_mais_usada: emocaoMaisUsada,
      distribuicao_humor: distribuicaoHumor,
      usuarios_por_mes: meses.map(mes => ({ mes, total: cadastrosPorMes.get(mes) || 0 })),
      atividade_diaria: atividadeDiaria
    }
  })
}

function numeroPositivo(valor, padrao) {
  const numero = Number(valor)
  return Number.isInteger(numero) && numero > 0 ? numero : padrao
}

async function listarUsuarios(req, res) {
  const limite = Math.min(numeroPositivo(req.query.limit, 10), 50)
  const pesquisa = String(req.query.search || '').trim().slice(0, 100)

  const condicoes = ["COALESCE(u.role, 'user') <> 'admin'"]
  const parametros = []
  if (pesquisa) {
    const termo = `%${pesquisa.replace(/[\\%_]/g, caractere => `\\${caractere}`)}%`
    // ILIKE: sem diferenciar maiúsculas de minúsculas, como o LIKE do SQLite.
    parametros.push(termo)
    condicoes.push("(u.nome ILIKE $1 ESCAPE '\\' OR u.email ILIKE $1 ESCAPE '\\')")
  }
  const filtro = `WHERE ${condicoes.join(' AND ')}`

  const total = await contar(`SELECT COUNT(*) AS total FROM usuarios u ${filtro}`, parametros)
  const totalPaginas = Math.max(1, Math.ceil(total / limite))
  const pagina = Math.min(numeroPositivo(req.query.page, 1), totalPaginas)

  // A ordenação usa colunas calculadas, por isso a consulta fica dentro de outra.
  const marcadorLimite = '$' + (parametros.length + 1)
  const marcadorDeslocamento = '$' + (parametros.length + 2)
  const usuarios = await banco.todos(
    `SELECT * FROM (
       SELECT u.id, u.nome, u.email, COALESCE(u.ativo::integer, 1) AS ativo, u.data_cadastro::text AS data_cadastro,
         COALESCE(u.provedor_origem, 'email') AS provedor_origem,
         (SELECT MAX(data_hora::text) FROM acessos WHERE usuario_id = u.id) AS ultimo_acesso,
         (SELECT COUNT(*) FROM acessos WHERE usuario_id = u.id) AS total_acessos,
         (SELECT COUNT(*) FROM humor WHERE usuario_id = u.id)
           + (SELECT COUNT(*) FROM sono WHERE usuario_id = u.id)
           + (SELECT COUNT(*) FROM energia WHERE usuario_id = u.id) AS total_registros,
         (SELECT ${HUMOR_NORMALIZADO} FROM humor WHERE usuario_id = u.id
           GROUP BY 1 ORDER BY COUNT(*) DESC, MAX(data_registro::text) DESC LIMIT 1) AS emocao_mais_usada
       FROM usuarios u ${filtro}
     ) AS lista
     ORDER BY COALESCE(ultimo_acesso, data_cadastro) DESC, id DESC
     LIMIT ${marcadorLimite} OFFSET ${marcadorDeslocamento}`,
    [...parametros, limite, (pagina - 1) * limite]
  )

  return res.json({
    sucesso: true,
    dados: usuarios.map(usuario => ({ ...usuario, ativo: Number(usuario.ativo) })),
    pagina,
    limite,
    total,
    totalPaginas
  })
}

async function buscarUsuarioGerenciavel(req, res) {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ sucesso: false, mensagem: 'ID de usuário inválido.' })
    return null
  }

  const usuario = await banco.um("SELECT id, COALESCE(role, 'user') AS role FROM usuarios WHERE id = $1", [id])
  if (!usuario) {
    res.status(404).json({ sucesso: false, mensagem: 'Usuário não encontrado.' })
    return null
  }
  if (usuario.role === 'admin' || usuario.id === req.usuario.id) {
    res.status(403).json({ sucesso: false, mensagem: 'A conta administradora não pode ser alterada pelo painel.' })
    return null
  }
  return usuario
}

async function atualizarStatusUsuario(req, res) {
  if (typeof req.body?.ativo !== 'boolean') {
    return res.status(422).json({ sucesso: false, mensagem: 'Informe ao menos um campo válido para atualizar o status.' })
  }
  const usuario = await buscarUsuarioGerenciavel(req, res)
  if (!usuario) return undefined

  await banco.transacao(async (tx) => {
    await tx.executar('UPDATE usuarios SET ativo = $1 WHERE id = $2', [req.body.ativo ? 1 : 0, usuario.id])
    // Uma conta desativada sai imediatamente de todos os dispositivos.
    if (!req.body.ativo) await tx.executar('DELETE FROM sessoes WHERE usuario_id = $1', [usuario.id])
  })
  return res.json({ sucesso: true, mensagem: 'Status do usuário atualizado.' })
}

async function excluirUsuario(req, res) {
  const usuario = await buscarUsuarioGerenciavel(req, res)
  if (!usuario) return undefined

  // Apaga os registros da pessoa antes da conta: assim a exclusão funciona mesmo se o
  // banco tiver tabelas antigas cujas chaves estrangeiras não apagam em cascata.
  await banco.transacao(async (tx) => {
    for (const tabela of TABELAS_DA_PESSOA) {
      await tx.executar(`DELETE FROM ${tabela} WHERE usuario_id = $1`, [usuario.id])
    }
    await tx.executar('DELETE FROM usuarios WHERE id = $1', [usuario.id])
  })
  return res.json({ sucesso: true, mensagem: 'Usuário removido com sucesso.' })
}

module.exports = {
  resumo,
  listarUsuarios,
  atualizarStatusUsuario,
  excluirUsuario
}
