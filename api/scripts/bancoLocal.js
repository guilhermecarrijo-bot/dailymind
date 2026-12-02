// Roda a API no computador com um banco PostgreSQL.
// - Se api/.env tiver DATABASE_URL, usa esse banco (cuidado: pode ser o Supabase de produção).
// - Senão, sobe um PostgreSQL local em api/db/postgres-local (nada é instalado no sistema).
//
// Uso: node scripts/bancoLocal.js                 -> prepara o banco e abre o servidor (npm run dev)
//      node scripts/bancoLocal.js executar <arq>   -> prepara o banco e roda um script (ex.: admin:setup)
const path = require('path')
const { spawn } = require('child_process')
const { iniciarPostgresLocal } = require('./postgresLocal')

const PASTA_API = path.resolve(__dirname, '..')
const PASTA_DADOS = path.join(PASTA_API, 'db', 'postgres-local')

function rodar(argumentos, env) {
  return new Promise((resolve) => {
    const filho = spawn(process.execPath, argumentos, { cwd: PASTA_API, env, stdio: 'inherit' })
    filho.on('exit', codigo => resolve(codigo ?? 0))
    return filho
  })
}

async function principal() {
  require('../configurarAmbiente')(PASTA_API)
  require('dotenv').config({ path: path.join(PASTA_API, '.env') })

  let local = null
  if (process.env.DATABASE_URL) {
    console.log('Usando o banco definido em DATABASE_URL (api/.env).')
  } else {
    local = await iniciarPostgresLocal({
      pasta: PASTA_DADOS,
      porta: Number(process.env.PORTA_POSTGRES_LOCAL || 54329),
      banco: 'dailymind'
    })
    process.env.DATABASE_URL = local.url
  }
  const env = { ...process.env }

  let parando = false
  const finalizar = async (codigo) => {
    if (parando) return
    parando = true
    if (local) await local.parar()
    process.exit(codigo)
  }
  // Ctrl+C: o servidor também recebe o sinal; aqui só esperamos e paramos o PostgreSQL.
  process.on('SIGINT', () => {})
  process.on('SIGTERM', () => {})

  const [modo, arquivo, ...resto] = process.argv.slice(2)
  if (modo === 'executar') {
    if (!arquivo) throw new Error('Informe o script: node scripts/bancoLocal.js executar <arquivo>')
    return finalizar(await rodar([arquivo, ...resto], env))
  }

  const codigoBanco = await rodar(['iniciarBanco.js'], env)
  if (codigoBanco !== 0) return finalizar(codigoBanco)
  finalizar(await rodar(['--watch', 'src/server.js'], env))
}

principal().catch(erro => {
  console.error('Não foi possível iniciar o banco local:', erro.message)
  process.exit(1)
})
