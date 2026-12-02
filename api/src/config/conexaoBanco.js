// Conexão com o PostgreSQL (Supabase em produção, PostgreSQL local no desenvolvimento).
const { Pool, types } = require('pg')
const configuracao = require('./ambiente')

// COUNT/SUM (bigint) e AVG/ROUND (numeric) chegam como texto no "pg".
// Os valores do DailyMind cabem com folga num número do JavaScript, então
// convertemos aqui uma vez, em vez de espalhar Number(...) pelo código.
types.setTypeParser(types.builtins.INT8, valor => Number(valor))
types.setTypeParser(types.builtins.NUMERIC, valor => Number(valor))

const pool = new Pool({
  connectionString: configuracao.databaseUrl,
  // O Supabase exige SSL; o PostgreSQL local do desenvolvimento não usa.
  ssl: configuracao.bancoLocal ? false : { rejectUnauthorized: false },
  max: 5,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000
})

// Uma conexão ociosa que cai (ex.: reinício do pooler) não pode derrubar o servidor.
pool.on('error', erro => {
  console.error('Conexão com o banco de dados interrompida:', erro.message)
})

module.exports = pool
