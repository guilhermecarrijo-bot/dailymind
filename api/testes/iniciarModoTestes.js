// Inicia o DailyMind em MODO DE TESTES:
// - PostgreSQL local e temporário, com um banco recriado do zero a cada início;
// - simulador local das redes sociais (nenhuma conta real é usada);
// - área de testes em http://127.0.0.1:<porta>/testes
// O banco real (DATABASE_URL / Supabase) nunca é usado neste modo.
const crypto = require('crypto')
const fs = require('fs')
const net = require('net')
const os = require('os')
const path = require('path')
const { iniciarPostgresLocal, apagarBanco, garantirBanco } = require('../scripts/postgresLocal')

const porta = Number(process.env.PORTA_TESTES || 3001)
const portaBanco = Number(process.env.PORTA_POSTGRES_TESTES || 54330)

function portaOcupada(numero) {
  return new Promise((resolve) => {
    const teste = net.createServer()
      .once('error', () => resolve(true))
      .once('listening', () => teste.close(() => resolve(false)))
      .listen(numero, '0.0.0.0')
  })
}

async function principal() {
  if (await portaOcupada(porta)) {
    console.error(`A porta ${porta} já está em uso: o modo de testes parece já estar aberto (http://127.0.0.1:${porta}/testes).`)
    console.error('Feche a outra janela do modo de testes e tente novamente.')
    process.exit(1)
  }

  const pasta = path.join(os.tmpdir(), 'dailymind-pg-area-de-testes')
  const local = await iniciarPostgresLocal({ pasta, porta: portaBanco, banco: 'postgres', persistente: false })
  // Banco da área de testes sempre vazio no início.
  await apagarBanco(portaBanco, 'dailymind_testes')
  await garantirBanco(portaBanco, 'dailymind_testes')

  Object.assign(process.env, {
    NODE_ENV: 'development',
    DAILYMIND_MODO_TESTE: '1',
    // A área de testes continua exercitando os recursos guardados (desligados no site real
    // até serem religados): login social e código por e-mail.
    LOGIN_SOCIAL_ATIVO: '1',
    VERIFICAR_EMAIL_CADASTRO: '1',
    PORT: String(porta),
    DATABASE_URL: local.url.replace(/\/postgres$/, '/dailymind_testes'),
    // 127.0.0.1 (e não localhost) mantém os cookies dos testes separados do site real.
    URL_PUBLICA: `http://127.0.0.1:${porta}`,
    CHAVE_SESSAO: crypto.randomBytes(48).toString('base64'),
    // Conta administradora exclusiva do banco de testes.
    ADMIN_EMAIL: 'admin.teste@dailymind-teste.com',
    ADMIN_PASSWORD: 'senha-admin-de-teste-2026'
  })

  await require('../iniciarBanco').iniciarBanco()
  require('../src/server')

  // Ao fechar (Ctrl+C), o PostgreSQL temporário também para e é apagado.
  const parar = () => {
    local.parar().finally(() => {
      try { fs.rmSync(pasta, { recursive: true, force: true }) } catch (_) {}
      process.exit(0)
    })
  }
  process.removeAllListeners('SIGINT')
  process.removeAllListeners('SIGTERM')
  process.on('SIGINT', parar)
  process.on('SIGTERM', parar)

  console.log('')
  console.log('=== DailyMind em MODO DE TESTES (banco separado, dados reais intocados) ===')
  console.log(`Área de testes: http://127.0.0.1:${porta}/testes`)
  console.log(`Site em modo de testes: http://127.0.0.1:${porta}/`)
  console.log('Para encerrar, pressione Ctrl+C.')
}

principal().catch(erro => {
  console.error('Não foi possível iniciar o modo de testes:', erro.message)
  process.exit(1)
})
