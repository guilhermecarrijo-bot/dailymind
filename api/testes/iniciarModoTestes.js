// Inicia o DailyMind em MODO DE TESTES:
// - banco de dados separado (db/dailymind-testes.db), recriado do zero a cada início;
// - simulador local de Google e Outlook (nenhuma conta real é usada);
// - área de testes em http://127.0.0.1:<porta>/testes
// O banco real (db/dailymind.db) nunca é aberto neste modo.
const crypto = require('crypto')
const fs = require('fs')
const path = require('path')

const porta = Number(process.env.PORTA_TESTES || 3001)
const caminhoBancoTestes = path.resolve(__dirname, '../db/dailymind-testes.db')

Object.assign(process.env, {
  NODE_ENV: 'development',
  DAILYMIND_MODO_TESTE: '1',
  // A área de testes continua exercitando os recursos guardados (desligados no site real
  // até a migração para o PostgreSQL): login social e código por e-mail.
  LOGIN_SOCIAL_ATIVO: '1',
  VERIFICAR_EMAIL_CADASTRO: '1',
  PORT: String(porta),
  DAILYMIND_DB_PATH: caminhoBancoTestes,
  // 127.0.0.1 (e não localhost) mantém os cookies dos testes separados do site real.
  URL_PUBLICA: `http://127.0.0.1:${porta}`,
  CHAVE_SESSAO: crypto.randomBytes(48).toString('base64'),
  // Conta administradora exclusiva do banco de testes.
  ADMIN_EMAIL: 'admin.teste@dailymind-teste.com',
  ADMIN_PASSWORD: 'senha-admin-de-teste-2026'
})

try {
  for (const sufixo of ['', '-wal', '-shm']) {
    fs.rmSync(`${caminhoBancoTestes}${sufixo}`, { force: true })
  }
} catch (erro) {
  if (['EPERM', 'EBUSY'].includes(erro.code)) {
    console.error(`O banco de testes está em uso: o modo de testes parece já estar aberto (http://127.0.0.1:${porta}/testes).`)
    console.error('Feche a outra janela do modo de testes e tente novamente.')
    process.exit(1)
  }
  throw erro
}

require('../iniciarBanco')
require('../src/server')

console.log('')
console.log('=== DailyMind em MODO DE TESTES (banco separado, dados reais intocados) ===')
console.log(`Área de testes: http://127.0.0.1:${porta}/testes`)
console.log(`Site em modo de testes: http://127.0.0.1:${porta}/`)
console.log('Para encerrar, pressione Ctrl+C.')
