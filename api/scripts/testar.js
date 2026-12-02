// npm test: sobe um PostgreSQL temporário (apagado no fim), roda "node --test" e para o banco.
// Cada arquivo de teste cria o próprio banco nele (test/apoio/bancoDeTeste.js).
// Nunca usa a DATABASE_URL do .env (o Supabase não é tocado pelos testes).
const fs = require('fs')
const net = require('net')
const os = require('os')
const path = require('path')
const { spawn } = require('child_process')
const { iniciarPostgresLocal, urlDe } = require('./postgresLocal')

const PASTA_API = path.resolve(__dirname, '..')

function portaLivre() {
  return new Promise((resolve, reject) => {
    const servidor = net.createServer().listen(0, '127.0.0.1', () => {
      const { port } = servidor.address()
      servidor.close(() => resolve(port))
    })
    servidor.on('error', reject)
  })
}

async function principal() {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'dailymind-pg-testes-'))
  const porta = await portaLivre()
  const local = await iniciarPostgresLocal({ pasta: path.join(pasta, 'dados'), porta, banco: 'postgres', persistente: false, silencioso: true })

  const env = { ...process.env, DAILYMIND_PG_TESTE_URL: urlDe(porta, 'postgres') }
  delete env.DATABASE_URL
  const codigo = await new Promise((resolve) => {
    const filho = spawn(process.execPath, ['--test', ...(process.argv.length > 2 ? process.argv.slice(2) : ['test/*.test.js'])], { cwd: PASTA_API, env, stdio: 'inherit' })
    filho.on('exit', valor => resolve(valor ?? 1))
  })

  await local.parar()
  fs.rmSync(pasta, { recursive: true, force: true })
  process.exit(codigo)
}

principal().catch(erro => {
  console.error('Não foi possível preparar o PostgreSQL dos testes:', erro.message)
  process.exit(1)
})
