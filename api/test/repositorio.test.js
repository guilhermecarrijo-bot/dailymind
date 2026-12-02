const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const { after, before, test } = require('node:test')
const { criarBancoDeTeste } = require('./apoio/bancoDeTeste')

let bancoDeTeste, repositorio

before(async () => {
  bancoDeTeste = await criarBancoDeTeste()
  Object.assign(process.env, {
    NODE_ENV: 'test',
    CHAVE_SESSAO: crypto.randomBytes(48).toString('base64'),
    DATABASE_URL: bancoDeTeste.url
  })
  await require('../iniciarBanco').iniciarBanco()
  repositorio = require('../src/repositorio')
})

after(async () => {
  await repositorio.encerrar()
  await bancoDeTeste.remover()
})

test('oferece CRUD parametrizado para as nove tabelas existentes', async () => {
  const usuario = await repositorio.criar('usuarios', {
    nome: 'Pessoa de Teste',
    email: 'repositorio@example.com',
    senha: 'scrypt$teste'
  })
  const usuarioId = usuario.id
  assert.equal(typeof usuarioId, 'number')
  const data = '2026-11-23'
  const registros = [
    ['sessoes', { id: 'sessao-teste', usuario_id: usuarioId, token_hash: 'a'.repeat(64), expira_em: '2026-11-30T00:00:00.000Z' }, { expira_em: '2026-12-01T00:00:00.000Z' }],
    ['humor', { usuario_id: usuarioId, emoji: '😊', data_registro: data }, { emoji: '😐' }],
    ['sono', { usuario_id: usuarioId, horas_sono: 8, qualidade: 4, data_registro: data }, { horas_sono: 7.5 }],
    ['energia', { usuario_id: usuarioId, nivel_energia: 7, data_registro: data }, { nivel_energia: 6 }],
    ['lembretes', { usuario_id: usuarioId, titulo: 'Lembrete de teste', horario: '08:30' }, { concluido: 1 }],
    ['sugestoes', { humor_tipo: 'neutro', titulo: 'Sugestão de teste', descricao: 'Descrição' }, { titulo: 'Sugestão atualizada' }],
    ['tarefas', { usuario_id: usuarioId, titulo: 'Tarefa de teste' }, { concluido: 1 }],
    ['metas', { usuario_id: usuarioId, titulo: 'Meta de teste', data_inicio: data, data_fim: '2026-12-23' }, { progresso: 25 }]
  ]

  for (const [tabela, dados, alteracoes] of registros) {
    const inserido = await repositorio.criar(tabela, dados)
    const id = inserido.id
    const opcoes = repositorio.tabelas[tabela].usuarioId ? { usuarioId } : {}

    assert.ok(await repositorio.lerPorId(tabela, id, opcoes), tabela)
    assert.equal((await repositorio.listar(tabela, opcoes)).some(item => item.id === id), true, tabela)
    assert.equal(await repositorio.atualizar(tabela, id, alteracoes, opcoes), 1, tabela)
    assert.equal((await repositorio.lerPorId(tabela, id, opcoes))[Object.keys(alteracoes)[0]], Object.values(alteracoes)[0], tabela)
    assert.equal(await repositorio.excluir(tabela, id, opcoes), 1, tabela)
    assert.equal(await repositorio.lerPorId(tabela, id, opcoes), undefined, tabela)
  }

  assert.equal(await repositorio.atualizar('usuarios', usuarioId, { nome: 'Nome Atualizado' }), 1)
  assert.equal((await repositorio.lerPorId('usuarios', usuarioId)).nome, 'Nome Atualizado')
  assert.equal(await repositorio.excluir('usuarios', usuarioId), 1)
  // Chave estrangeira: não existe registro de humor para um usuário inexistente.
  await assert.rejects(() => repositorio.criar('humor', { usuario_id: 999999, emoji: 'feliz' }), { code: '23503' })
})

test('não permite consulta ou alteração sem escopo do usuário', async () => {
  await assert.rejects(() => repositorio.listar('tarefas'), /usuário é obrigatório/i)
  await assert.rejects(() => repositorio.lerPorId('metas', 1), /usuário é obrigatório/i)
  await assert.rejects(() => repositorio.criar('usuarios', { nome: 'x', email: 'x@example.com', senha: 'x', desconhecida: true }), /coluna não permitida/i)
})

test('id inválido na URL não encontra nada (como no SQLite), em vez de dar erro', async () => {
  assert.equal(await repositorio.um('SELECT id FROM tarefas WHERE id = $1', ['abc']), undefined)
  assert.equal((await repositorio.executar('DELETE FROM tarefas WHERE id = $1', ['99999999999'])).rowCount, 0)
})

test('esquema do Supabase (db/supabase_schema.sql) está igual ao usado pela API', () => {
  const fs = require('node:fs')
  const { conteudoEsperado, DESTINO } = require('../scripts/exportarEsquema')
  assert.equal(fs.readFileSync(DESTINO, 'utf8').replace(/\r\n/g, '\n'), conteudoEsperado(), 'rode "npm run esquema:exportar"')
})
