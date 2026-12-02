// PostgreSQL local para desenvolvimento e testes (pacote embedded-postgres).
// Não é usado em produção: no Render, a API usa a DATABASE_URL do Supabase.
const fs = require('fs')
const path = require('path')
const { Client } = require('pg')

const USUARIO = 'postgres'
// Senha só deste PostgreSQL local, que aceita conexões apenas deste computador.
const SENHA = 'dailymind-local'

const urlDe = (porta, banco) => `postgresql://${USUARIO}:${SENHA}@127.0.0.1:${porta}/${banco}`

async function conectaEm(url) {
  const cliente = new Client({ connectionString: url, connectionTimeoutMillis: 1500 })
  try {
    await cliente.connect()
    await cliente.end()
    return true
  } catch (_) {
    await cliente.end().catch(() => {})
    return false
  }
}

async function garantirBanco(porta, nome) {
  if (!/^[a-z_][a-z0-9_]*$/.test(nome)) throw new Error(`Nome de banco inválido: ${nome}`)
  const cliente = new Client({ connectionString: urlDe(porta, 'postgres') })
  await cliente.connect()
  try {
    const existe = await cliente.query('SELECT 1 FROM pg_database WHERE datname = $1', [nome])
    if (!existe.rowCount) await cliente.query(`CREATE DATABASE ${nome}`)
  } finally {
    await cliente.end()
  }
}

async function apagarBanco(porta, nome) {
  if (!/^[a-z_][a-z0-9_]*$/.test(nome)) throw new Error(`Nome de banco inválido: ${nome}`)
  const cliente = new Client({ connectionString: urlDe(porta, 'postgres') })
  await cliente.connect()
  try {
    await cliente.query(`DROP DATABASE IF EXISTS ${nome} WITH (FORCE)`)
  } finally {
    await cliente.end()
  }
}

// Sobe (ou reaproveita, se já estiver no ar) um PostgreSQL local na pasta e porta indicadas.
// persistente=false apaga a pasta ao parar (testes).
async function iniciarPostgresLocal({ pasta, porta, banco = 'dailymind', persistente = true, silencioso = false }) {
  const avisar = mensagem => { if (!silencioso) console.log(mensagem) }

  // Já está no ar (ex.: outra janela, ou sobrou de uma execução interrompida): reaproveita.
  if (await conectaEm(urlDe(porta, 'postgres'))) {
    await garantirBanco(porta, banco)
    avisar(`PostgreSQL local já estava no ar (porta ${porta}).`)
    return { url: urlDe(porta, banco), porta, parar: async () => {} }
  }

  // Banco temporário que sobrou de uma execução interrompida: começa do zero.
  if (!persistente) fs.rmSync(pasta, { recursive: true, force: true })

  const { default: EmbeddedPostgres } = await import('embedded-postgres')
  const servidor = new EmbeddedPostgres({
    databaseDir: pasta,
    user: USUARIO,
    password: SENHA,
    port: porta,
    persistent: persistente,
    onLog: () => {},
    onError: () => {}
  })

  if (!fs.existsSync(path.join(pasta, 'PG_VERSION'))) {
    avisar('Preparando o PostgreSQL local pela primeira vez (leva alguns segundos)...')
    fs.mkdirSync(path.dirname(pasta), { recursive: true })
    await servidor.initialise()
  }
  await servidor.start()
  await garantirBanco(porta, banco)
  avisar(`PostgreSQL local no ar (porta ${porta}).`)

  let parado = false
  return {
    url: urlDe(porta, banco),
    porta,
    parar: async () => {
      if (parado) return
      parado = true
      await servidor.stop().catch(() => {})
    }
  }
}

module.exports = { iniciarPostgresLocal, garantirBanco, apagarBanco, urlDe }
