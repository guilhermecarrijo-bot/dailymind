const banco = require('../repositorio')
const configuracao = require('../config/ambiente')
const { hashSenhaSync, senhaConfereSync } = require('./senhas')

const TAMANHO_MINIMO_SENHA = 12

// Garante que exista exatamente uma conta administradora, definida por
// ADMIN_EMAIL e ADMIN_PASSWORD. Roda a cada inicialização do banco, então
// funciona também em servidores sem acesso ao terminal (ex.: Render).
async function garantirAdministrador({ email = configuracao.adminEmail, senha = configuracao.adminSenha } = {}) {
  const emailNormalizado = String(email || '').trim().toLowerCase()

  if (!emailNormalizado || !senha) {
    console.warn('ADMIN_EMAIL ou ADMIN_PASSWORD não definidos: a conta administradora não foi configurada.')
    return { configurado: false }
  }
  if (String(senha).length < TAMANHO_MINIMO_SENHA) {
    console.warn(`ADMIN_PASSWORD deve ter pelo menos ${TAMANHO_MINIMO_SENHA} caracteres: a conta administradora não foi configurada.`)
    return { configurado: false }
  }

  const resultado = await banco.transacao(async (tx) => {
    const existente = await tx.um('SELECT id, senha FROM usuarios WHERE lower(email) = $1', [emailNormalizado])
    let id
    let senhaAlterada = false

    if (existente) {
      id = existente.id
      senhaAlterada = !senhaConfereSync(senha, existente.senha)
      // "ativo" vai como parâmetro: funciona com a coluna INTEGER e também BOOLEAN.
      await tx.executar("UPDATE usuarios SET role = 'admin', ativo = $2 WHERE id = $1", [id, 1])
      if (senhaAlterada) {
        await tx.executar('UPDATE usuarios SET senha = $1 WHERE id = $2', [hashSenhaSync(senha), id])
        // Sessões abertas com a senha antiga deixam de valer.
        await tx.executar('DELETE FROM sessoes WHERE usuario_id = $1', [id])
      }
    } else {
      const criado = await tx.um(
        "INSERT INTO usuarios (nome, email, senha, ocupacao, role, ativo) VALUES ($1, $2, $3, $4, 'admin', $5) RETURNING id",
        ['Administrador DailyMind', emailNormalizado, hashSenhaSync(senha), 'Administrador', 1]
      )
      id = criado.id
    }

    // Apenas a conta configurada mantém acesso administrativo.
    const rebaixadas = (await tx.todos("SELECT id FROM usuarios WHERE role = 'admin' AND id <> $1", [id]))
      .map(conta => conta.id)
    for (const idRebaixado of rebaixadas) {
      await tx.executar("UPDATE usuarios SET role = 'user' WHERE id = $1", [idRebaixado])
      await tx.executar('DELETE FROM sessoes WHERE usuario_id = $1', [idRebaixado])
    }

    return { configurado: true, id, criado: !existente, senhaAlterada, rebaixadas: rebaixadas.length }
  })

  console.log(`Conta administradora pronta: ${emailNormalizado}.`)
  return resultado
}

module.exports = { garantirAdministrador, TAMANHO_MINIMO_SENHA }
