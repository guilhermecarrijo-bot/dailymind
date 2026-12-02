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

async function iniciarBanco() {
  const configuracao = require('./src/config/ambiente')
  const banco = require('./src/repositorio')

  await banco.transacao(async (tx) => {
    // Evita que dois processos preparem o banco ao mesmo tempo.
    await tx.consultar('SELECT pg_advisory_xact_lock(4207131)')
    await tx.consultar(esquemaSql(configuracao.fusoHorario))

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
