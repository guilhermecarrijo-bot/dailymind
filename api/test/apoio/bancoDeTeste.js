// Cria um banco PostgreSQL só para um arquivo de teste e o apaga no final.
// O servidor PostgreSQL é o temporário que o "npm test" (scripts/testar.js) sobe.
const crypto = require('node:crypto')
const { Client } = require('pg')

async function criarBancoDeTeste() {
  const urlAdmin = process.env.DAILYMIND_PG_TESTE_URL
  if (!urlAdmin) {
    throw new Error('Rode os testes com "npm test": ele sobe um PostgreSQL temporário para eles.')
  }
  const nome = `teste_${crypto.randomBytes(6).toString('hex')}`
  const admin = new Client({ connectionString: urlAdmin })
  await admin.connect()
  await admin.query(`CREATE DATABASE ${nome}`)
  await admin.end()

  const url = new URL(urlAdmin)
  url.pathname = `/${nome}`
  return {
    url: url.toString(),
    async remover() {
      const cliente = new Client({ connectionString: urlAdmin })
      await cliente.connect()
      await cliente.query(`DROP DATABASE IF EXISTS ${nome} WITH (FORCE)`)
      await cliente.end()
    }
  }
}

module.exports = { criarBancoDeTeste }
