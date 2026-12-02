const app = require('./app')
const configuracao = require('./config/ambiente')
const banco = require('./repositorio')

// Uma promessa rejeitada sem tratamento é registrada (sem derrubar o servidor em silêncio).
process.on('unhandledRejection', motivo => {
	console.error('Erro assíncrono não tratado:', motivo instanceof Error ? motivo.message : motivo)
})

const servidor = app.listen(configuracao.porta, '0.0.0.0', () => {
	console.log(`Servidor rodando na porta ${configuracao.porta}`)
})

servidor.on('error', erro => {
	if (erro.code === 'EADDRINUSE') {
		console.error(`A porta ${configuracao.porta} já está em uso. O DailyMind pode já estar aberto em outra janela.`)
		console.error(`Acesse http://localhost:${configuracao.porta} ou feche a outra instância antes de iniciar novamente.`)
		process.exit(1)
	}

	console.error('Não foi possível iniciar o servidor:', erro.message)
	process.exit(1)
})

// Encerramento (ex.: novo deploy no Render): para de aceitar conexões e fecha o banco.
let encerrando = false
function encerrar(sinal) {
	if (encerrando) return
	encerrando = true
	console.log(`Encerrando o servidor (${sinal})...`)
	servidor.close(() => {
		banco.encerrar().catch(() => {}).finally(() => process.exit(0))
	})
	setTimeout(() => process.exit(0), 10_000).unref()
}
process.on('SIGTERM', () => encerrar('SIGTERM'))
process.on('SIGINT', () => encerrar('SIGINT'))
