// Prepara o banco do DailyMind (PostgreSQL): cria/atualiza as tabelas, insere as
// sugestões padrão e garante a conta administradora. Idempotente: roda a cada início.
// Uso direto: node iniciarBanco.js (o "prestart" e o "npm run dev" já fazem isso).
const fs = require('fs')
const path = require('path')

const CAMINHO_ESQUEMA = path.join(__dirname, 'src/config/esquemaPostgres.sql')
const FUSO_DO_ARQUIVO = "'America/Sao_Paulo'"

const SUGESTOES_PADRAO = [
  ['feliz', 'Continue assim!', 'Que bom que está bem! Aproveite o dia para fazer algo que gosta.', '😊'],
  ['feliz', 'Compartilhe sua alegria', 'Ligue para um amigo ou familiar e espalhe essa energia boa!', '📞'],
  ['triste', 'Tomar um chá quente', 'Um chá quente pode ajudar a relaxar e confortar. Tente camomila ou cidreira.', '🍵'],
  ['triste', 'Ouvir música relaxante', 'Coloque uma playlist suave e deixe a música acalmar sua mente.', '🎵'],
  ['ansioso', 'Meditar por 5 minutos', 'Feche os olhos, respire fundo e foque na sua respiração por 5 minutos.', '🧘'],
  ['ansioso', 'Praticar respiração 4-7-8', 'Inspire por 4 segundos, segure por 7, expire por 8. Repita 3 vezes.', '🌬️'],
  ['cansado', 'Fazer uma pausa', 'Respire ar puro por alguns minutos. Uma pequena caminhada pode ajudar.', '🚶'],
  ['cansado', 'Alongar o corpo', 'Faça alguns alongamentos simples para relaxar os músculos.', '🤸'],
  ['irritado', 'Escrever seus sentimentos', 'Anote o que está sentindo. Escrever ajuda a organizar os pensamentos.', '📝'],
  ['irritado', 'Tomar um banho relaxante', 'Um banho morno pode ajudar a acalmar a mente e o corpo.', '🚿'],
  ['neutro', 'Planejar o resto do dia', 'Aproveite para organizar suas próximas atividades.', '📋'],
  ['neutro', 'Beber água', 'Manter-se hidratado é essencial para o bom funcionamento do corpo.', '💧'],
  // Variedade acrescentada depois (também entra em bancos já existentes, sem duplicar).
  ['feliz', 'Guardar um momento bom', 'Anote uma coisa simples que fez seu dia melhor para lembrar depois.', '🌱'],
  ['feliz', 'Fazer algo que dá prazer', 'Reserve alguns minutos para uma atividade que você gosta.', '🎨'],
  ['triste', 'Mandar uma mensagem simples', 'Escreva para alguém de confiança apenas dizendo como você está.', '💬'],
  ['triste', 'Escolher um cuidado possível', 'Escolha uma coisa pequena e gentil para fazer por você agora.', '🫖'],
  ['ansioso', 'Reduzir os estímulos por alguns minutos', 'Se puder, escolha um lugar mais silencioso ou com uma luz mais confortável.', '🎧'],
  ['ansioso', 'Escolher um ponto de conforto', 'Ajuste uma coisa ao seu redor que possa deixar este momento mais suportável.', '🪟'],
  ['ansioso', 'Usar um apoio sensorial conhecido', 'Se você já sabe que algo ajuda, experimente esse recurso no seu ritmo.', '🧸'],
  ['ansioso', 'Dividir o próximo passo', 'Escolha apenas uma ação pequena para fazer agora. O restante pode esperar.', '🪜'],
  ['cansado', 'Escolher uma tarefa essencial', 'Defina só uma prioridade possível e deixe o restante para depois.', '✅'],
  ['cansado', 'Descansar sem culpa', 'Faça uma pausa real, mesmo que sejam apenas alguns minutos.', '🛋️'],
  ['irritado', 'Afastar-se do estímulo', 'Se puder, mude de ambiente por alguns minutos antes de decidir o que fazer.', '🚪'],
  ['irritado', 'Escrever o que precisa mudar', 'Coloque no papel o que incomodou e escolha apenas o próximo passo.', '✍️'],
  ['neutro', 'Escolher uma prioridade pequena', 'Selecione uma tarefa curta para dar direção ao restante do dia.', '🧭'],
  ['neutro', 'Observar como seu corpo está', 'Perceba sua respiração, tensão e energia sem precisar mudar nada agora.', '👀']
]

// Texto do esquema com o fuso configurado (o arquivo usa America/Sao_Paulo).
function esquemaSql(fusoHorario) {
  const sql = fs.readFileSync(CAMINHO_ESQUEMA, 'utf8')
  return sql.split(FUSO_DO_ARQUIVO).join(`'${String(fusoHorario).replace(/'/g, "''")}'`)
}

const TABELAS = ['usuarios', 'humor', 'sono', 'energia', 'lembretes', 'sugestoes', 'tarefas', 'metas', 'sessoes', 'acessos']
const ESQUEMA_DE_CONFERENCIA = 'dailymind_conferencia_esquema'

// Tipos diferentes que funcionam do mesmo jeito para o DailyMind (não precisam de ajuste).
const FAMILIAS_DE_TIPO = [
  ['smallint', 'integer', 'bigint', 'real', 'double precision', 'numeric'],
  ['text', 'character varying', 'character']
]
const mesmaFamilia = (a, b) => a === b || FAMILIAS_DE_TIPO.some(familia => familia.includes(a) && familia.includes(b))

// Formato de texto de cada coluna de data/hora (é o que o código e o front esperam).
const FORMATO_DAS_DATAS = {
  data_registro: 'YYYY-MM-DD',
  data_inicio: 'YYYY-MM-DD',
  data_fim: 'YYYY-MM-DD',
  horario: 'HH24:MI',
  hora_deixado: 'HH24:MI'
}
const COLUNAS_EM_UTC = {
  expira_em: 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"',
  criada_em: 'YYYY-MM-DD HH24:MI:SS'
}
const TIPOS_DE_DATA = ['date', 'timestamp without time zone', 'timestamp with time zone']

const identificador = nome => `"${String(nome).replace(/"/g, '""')}"`
const textoSql = valor => `'${String(valor).replace(/'/g, "''")}'`

async function lerColunas(tx, esquema) {
  const linhas = await tx.todos(
    `SELECT table_name, column_name, data_type, is_nullable, column_default, is_identity
     FROM information_schema.columns
     WHERE table_schema = $1 AND table_name = ANY($2::text[])`,
    [esquema, TABELAS]
  )
  const colunas = new Map()
  for (const linha of linhas) colunas.set(`${linha.table_name}.${linha.column_name}`, linha)
  return colunas
}

// "CREATE TABLE IF NOT EXISTS" não mexe em tabelas que já existiam. Se alguma foi criada
// antes por fora (por exemplo, à mão no Supabase) com colunas diferentes, partes do app
// quebram com "Erro interno do servidor". Esta conferência cria o esquema esperado num
// esquema temporário (desfeito em seguida), compara as colunas e devolve as diferenças.
async function conferirEsquema(tx, sql) {
  await tx.consultar('SAVEPOINT conferencia_esquema')
  let esperadas
  try {
    await tx.consultar(`CREATE SCHEMA ${ESQUEMA_DE_CONFERENCIA}`)
    await tx.consultar(`SET LOCAL search_path TO ${ESQUEMA_DE_CONFERENCIA}`)
    await tx.consultar(sql)
    esperadas = await lerColunas(tx, ESQUEMA_DE_CONFERENCIA)
  } catch (erro) {
    console.warn('Aviso: não foi possível conferir as colunas das tabelas:', erro.message)
    return []
  } finally {
    await tx.consultar('ROLLBACK TO SAVEPOINT conferencia_esquema')
  }

  const reais = await lerColunas(tx, (await tx.um('SELECT current_schema() AS esquema')).esquema)
  // Tabelas que ainda não existem não entram: o esquema as cria do jeito certo.
  const tabelasReais = new Set([...reais.values()].map(coluna => coluna.table_name))
  const diferencas = []
  for (const [nome, esperada] of esperadas) {
    if (!tabelasReais.has(esperada.table_name)) continue
    const real = reais.get(nome)
    if (!real) diferencas.push({ nome, tipo: 'falta', esperada })
    else if (!mesmaFamilia(real.data_type, esperada.data_type)) diferencas.push({ nome, tipo: 'tipo', esperada, real })
  }
  for (const [nome, real] of reais) {
    // Coluna a mais obrigatória e sem valor padrão impede o DailyMind de gravar.
    if (!esperadas.has(nome) && real.is_nullable === 'NO' && real.column_default === null && real.is_identity !== 'YES') {
      diferencas.push({ nome, tipo: 'obrigatoria', real })
    }
  }
  const ordem = diferenca => TABELAS.indexOf(diferenca.nome.split('.')[0])
  return diferencas.sort((a, b) => ordem(a) - ordem(b))
}

function descrever(diferenca) {
  if (diferenca.tipo === 'falta') return `${diferenca.nome}: a coluna não existe`
  if (diferenca.tipo === 'tipo') return `${diferenca.nome}: é "${diferenca.real.data_type}", deveria ser "${diferenca.esperada.data_type}"`
  return `${diferenca.nome}: coluna obrigatória que o DailyMind não conhece`
}

// Expressão que converte o valor antigo para o tipo esperado, sem perder os dados.
function conversao(coluna, real, esperada, fusoHorario) {
  const c = identificador(coluna)
  if (esperada.data_type === 'integer' && real.data_type === 'boolean') {
    return `CASE WHEN ${c} IS NULL THEN NULL WHEN ${c} THEN 1 ELSE 0 END`
  }
  if (esperada.data_type === 'text' && TIPOS_DE_DATA.includes(real.data_type)) {
    const emUtc = COLUNAS_EM_UTC[coluna]
    const formato = emUtc || FORMATO_DAS_DATAS[coluna] || 'YYYY-MM-DD HH24:MI:SS'
    const valor = real.data_type === 'timestamp with time zone'
      ? `(${c} AT TIME ZONE ${textoSql(emUtc ? 'UTC' : fusoHorario)})`
      : c
    return `to_char(${valor}, ${textoSql(formato)})`
  }
  // Hora sem data (tipo TIME): o app guarda 'HH:MM'.
  if (esperada.data_type === 'text' && real.data_type.startsWith('time ')) return `substr(${c}::text, 1, 5)`
  if (esperada.data_type === 'text') return `${c}::text`
  return `${c}::${esperada.data_type}`
}

// Ajusta as colunas diferentes mantendo os dados: converte o tipo, cria as que faltam e
// deixa de exigir colunas desconhecidas. Cada ajuste é independente: se um falhar, só ele
// fica de fora (e continua aparecendo no aviso).
async function repararColunas(tx, diferencas, fusoHorario) {
  const ajustadas = []
  for (const diferenca of diferencas) {
    const [tabela, coluna] = diferenca.nome.split('.')
    const t = identificador(tabela)
    const c = identificador(coluna)
    const comandos = []
    if (diferenca.tipo === 'falta') {
      if (diferenca.esperada.is_identity === 'YES') continue
      const padrao = diferenca.esperada.column_default
      comandos.push(`ALTER TABLE ${t} ADD COLUMN IF NOT EXISTS ${c} ${diferenca.esperada.data_type}${padrao ? ` DEFAULT ${padrao}` : ''}`)
    } else if (diferenca.tipo === 'tipo') {
      if (diferenca.esperada.is_identity === 'YES' || diferenca.real.is_identity === 'YES') continue
      const padrao = diferenca.esperada.column_default
      comandos.push(`ALTER TABLE ${t} ALTER COLUMN ${c} DROP DEFAULT`)
      comandos.push(`ALTER TABLE ${t} ALTER COLUMN ${c} TYPE ${diferenca.esperada.data_type} USING ${conversao(coluna, diferenca.real, diferenca.esperada, fusoHorario)}`)
      if (padrao) comandos.push(`ALTER TABLE ${t} ALTER COLUMN ${c} SET DEFAULT ${padrao}`)
    } else {
      comandos.push(`ALTER TABLE ${t} ALTER COLUMN ${c} DROP NOT NULL`)
    }

    await tx.consultar('SAVEPOINT reparar_coluna')
    try {
      for (const comando of comandos) await tx.consultar(comando)
      await tx.consultar('RELEASE SAVEPOINT reparar_coluna')
      ajustadas.push(diferenca)
    } catch (erro) {
      await tx.consultar('ROLLBACK TO SAVEPOINT reparar_coluna')
      console.warn(`Aviso: não foi possível ajustar ${diferenca.nome}: ${erro.message}`)
    }
  }
  return ajustadas
}

async function iniciarBanco() {
  const configuracao = require('./src/config/ambiente')
  const banco = require('./src/repositorio')

  await banco.transacao(async (tx) => {
    // Evita que dois processos preparem o banco ao mesmo tempo.
    await tx.consultar('SELECT pg_advisory_xact_lock(4207131)')
    const sql = esquemaSql(configuracao.fusoHorario)
    // Se o esquema falhar (por exemplo, índice numa coluna que a tabela antiga não tem),
    // as colunas são conferidas e ajustadas, e o esquema é aplicado de novo.
    let erroNoEsquema = null
    await tx.consultar('SAVEPOINT aplicar_esquema')
    try {
      await tx.consultar(sql)
    } catch (erro) {
      erroNoEsquema = erro
      await tx.consultar('ROLLBACK TO SAVEPOINT aplicar_esquema')
    }

    const diferencas = await conferirEsquema(tx, sql)
    if (diferencas.length) {
      const ajustadas = await repararColunas(tx, diferencas, configuracao.fusoHorario)
      if (ajustadas.length) {
        console.log([
          'Algumas tabelas já existiam no banco com colunas diferentes; elas foram ajustadas (os dados foram mantidos):',
          ...ajustadas.map(diferenca => `  - ${descrever(diferenca)}`)
        ].join('\n'))
      }
      if (erroNoEsquema) {
        await tx.consultar('SAVEPOINT aplicar_esquema')
        try {
          await tx.consultar(sql)
          erroNoEsquema = null
        } catch (erro) {
          erroNoEsquema = erro
          await tx.consultar('ROLLBACK TO SAVEPOINT aplicar_esquema')
        }
      }

      const restantes = ajustadas.length ? await conferirEsquema(tx, sql) : diferencas
      if (restantes.length) {
        console.error([
          'ATENÇÃO: algumas colunas continuam diferentes das que o DailyMind usa e não puderam ser ajustadas.',
          'Por isso, partes do app podem mostrar "Erro interno do servidor".',
          ...restantes.map(diferenca => `  - ${descrever(diferenca)}`),
          'Para corrigir: apague essas tabelas no Supabase (SQL Editor: DROP TABLE nome_da_tabela CASCADE;)',
          'e reinicie o serviço no Render; o DailyMind cria as tabelas de novo, já certas.'
        ].join('\n'))
      }
    }
    if (erroNoEsquema) throw erroNoEsquema

    let inseridas = 0
    for (const [humor, titulo, descricao, icone] of SUGESTOES_PADRAO) {
      const resultado = await tx.executar(
        `INSERT INTO sugestoes (humor_tipo, titulo, descricao, icone)
         SELECT $1, $2, $3, $4
         WHERE NOT EXISTS (SELECT 1 FROM sugestoes WHERE titulo = $2)`,
        [humor, titulo, descricao, icone]
      )
      inseridas += resultado.rowCount
    }
    if (inseridas) console.log(`Sugestões de autocuidado inseridas: ${inseridas}.`)
  })

  await require('./src/seguranca/administrador').garantirAdministrador()
  console.log('Banco de dados do DailyMind inicializado com sucesso.')
}

module.exports = { iniciarBanco, esquemaSql, CAMINHO_ESQUEMA }

if (require.main === module) {
  iniciarBanco()
    .then(() => require('./src/repositorio').encerrar())
    .catch(async (erro) => {
      // Falha visível no deploy (sem mostrar a connection string).
      console.error('Não foi possível preparar o banco de dados:', erro.message)
      try { await require('./src/repositorio').encerrar() } catch (_) {}
      process.exit(1)
    })
}
