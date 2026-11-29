const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const fs = require('node:fs')
const http = require('node:http')
const os = require('node:os')
const path = require('node:path')
const { after, test } = require('node:test')

const pastaTemporaria = fs.mkdtempSync(path.join(os.tmpdir(), 'dailymind-auth-'))
process.env.NODE_ENV = 'test'
process.env.CHAVE_SESSAO = crypto.randomBytes(48).toString('base64')
process.env.DAILYMIND_DB_PATH = path.join(pastaTemporaria, 'test.sqlite')

const app = require('../src/app')
const inicializacaoBanco = require('../iniciarBanco')
const banco = require('../src/config/conexaoBanco')
const servidor = http.createServer(app)
const servidorPronto = new Promise(resolve => servidor.listen(0, '127.0.0.1', resolve))

after(async () => {
  await new Promise(resolve => servidor.close(resolve))
  banco.close()
  fs.rmSync(pastaTemporaria, { recursive: true, force: true })
})

test('protege sessões e dados pessoais por usuário', async () => {
  await inicializacaoBanco
  await servidorPronto
  const api = `http://127.0.0.1:${servidor.address().port}/api`

  async function requisitar(caminho, metodo = 'GET', corpo, cookie) {
    const resposta = await fetch(`${api}${caminho}`, {
      method: metodo,
      headers: {
        ...(corpo ? { 'Content-Type': 'application/json' } : {}),
        ...(cookie ? { Cookie: cookie } : {})
      },
      ...(corpo ? { body: JSON.stringify(corpo) } : {})
    })
    return {
      status: resposta.status,
      corpo: await resposta.json(),
      cookie: resposta.headers.get('set-cookie')
    }
  }

  async function cadastrar(nome, email) {
    // Com a verificação por e-mail desligada (padrão até a migração), a conta é criada na hora.
    const resposta = await requisitar('/usuarios/cadastro', 'POST', {
      nome,
      email,
      senha: 'senha-segura-123'
    })
    assert.equal(resposta.status, 201)
    assert.equal(require('../src/servicos/email').mensagensPara(email).length, 0, 'nenhum código é enviado')
    assert.match(resposta.cookie, /HttpOnly/)
    assert.doesNotMatch(JSON.stringify(resposta.corpo), new RegExp(process.env.CHAVE_SESSAO))
    return {
      usuario: resposta.corpo.usuario,
      cookie: resposta.cookie.split(';')[0]
    }
  }

  const emailA = `a-${crypto.randomUUID()}@example.com`
  const emailB = `b-${crypto.randomUUID()}@example.com`
  const usuarioA = await cadastrar('Pessoa Um', emailA)
  const usuarioB = await cadastrar('Pessoa Dois', emailB)

  const emailDuplicado = await requisitar('/usuarios/cadastro', 'POST', {
    nome: 'Pessoa Duplicada',
    email: emailA,
    senha: 'senha-segura-123'
  })
  assert.equal(emailDuplicado.status, 409)

  const senhaIncorreta = await requisitar('/usuarios/login', 'POST', {
    email: emailA,
    senha: 'senha-incorreta'
  })
  assert.equal(senhaIncorreta.status, 401)

  const idadeInvalida = await requisitar('/usuarios/cadastro', 'POST', {
    nome: 'Pessoa Teste',
    email: `idade-${crypto.randomUUID()}@example.com`,
    senha: 'senha-segura-123',
    idade: -1
  })
  assert.equal(idadeInvalida.status, 422)

  const ocupacaoInvalida = await requisitar('/usuarios/cadastro', 'POST', {
    nome: 'Pessoa Teste',
    email: `ocupacao-${crypto.randomUUID()}@example.com`,
    senha: 'senha-segura-123',
    ocupacao: 'x'.repeat(101)
  })
  assert.equal(ocupacaoInvalida.status, 422)

  assert.equal((await requisitar('/health')).status, 200)
  assert.equal((await requisitar(`/usuarios/${usuarioA.usuario.id}`)).status, 401)
  assert.equal((await requisitar(`/usuarios/${usuarioA.usuario.id}`, 'GET', null, usuarioA.cookie)).status, 200)
  assert.equal((await requisitar(`/usuarios/${usuarioB.usuario.id}`, 'GET', null, usuarioA.cookie)).status, 403)
  assert.equal((await requisitar('/humor', 'POST', {
    usuario_id: usuarioB.usuario.id,
    emoji: 'feliz'
  }, usuarioA.cookie)).status, 403)
  assert.equal((await requisitar('/humor', 'POST', {
    usuario_id: usuarioA.usuario.id,
    emoji: 'feliz'
  }, usuarioA.cookie)).status, 201)

  banco.prepare('UPDATE usuarios SET senha = ? WHERE id = ?').run(
    crypto.createHash('sha256').update('senha-segura-123').digest('hex'),
    usuarioB.usuario.id
  )

  const login = await requisitar('/usuarios/login', 'POST', {
    email: emailB,
    senha: 'senha-segura-123'
  })
  assert.equal(login.status, 200)
  const cookieLogin = login.cookie.split(';')[0]
  for (const rota of ['login', 'cadastro']) {
    const resposta = await fetch(`${api}/usuarios/${rota}`, { redirect: 'manual', headers: { Cookie: cookieLogin } })
    assert.equal(resposta.status, 302)
    assert.equal(resposta.headers.get('location'), '/')
  }
  assert.equal((await requisitar('/usuarios/sessao', 'GET', null, cookieLogin)).status, 200)
  assert.match(banco.prepare('SELECT senha FROM usuarios WHERE id = ?').get(usuarioB.usuario.id).senha, /^scrypt\$/)

  const humorB = await requisitar('/humor', 'POST', { usuario_id: usuarioB.usuario.id, emoji: '😔' }, cookieLogin)
  const sonoB = await requisitar('/sono', 'POST', { usuario_id: usuarioB.usuario.id, horas_sono: 5, qualidade: 3 }, cookieLogin)
  const energiaB = await requisitar('/energia', 'POST', { usuario_id: usuarioB.usuario.id, nivel_energia: 2 }, cookieLogin)
  assert.equal(humorB.status, 201)
  assert.equal(sonoB.status, 201)
  assert.equal(energiaB.status, 201)
  assert.equal((await requisitar('/sono', 'POST', { usuario_id: usuarioB.usuario.id, horas_sono: 25 }, cookieLogin)).status, 422)
  assert.equal((await requisitar('/energia', 'POST', { usuario_id: usuarioB.usuario.id, nivel_energia: 0 }, cookieLogin)).status, 422)
  assert.equal((await requisitar('/humor', 'POST', { usuario_id: usuarioB.usuario.id, emoji: 'inválido' }, cookieLogin)).status, 422)
  assert.equal((await requisitar(`/humor/${usuarioB.usuario.id}`, 'GET', null, usuarioA.cookie)).status, 403)

  const lembrete = await requisitar('/lembretes', 'POST', {
    usuario_id: usuarioB.usuario.id,
    titulo: 'Lembrete persistente',
    hora_deixado: '08:30'
  }, cookieLogin)
  assert.equal(lembrete.status, 201)
  const lembreteEditado = await requisitar(`/lembretes/${lembrete.corpo.lembrete.id}`, 'PUT', {
    titulo: 'Lembrete editado'
  }, cookieLogin)
  assert.equal(lembreteEditado.status, 200)
  assert.equal(lembreteEditado.corpo.lembrete.titulo, 'Lembrete editado')
  assert.equal((await requisitar(`/lembretes/${lembrete.corpo.lembrete.id}`, 'PUT', { titulo: 'Acesso alheio' }, usuarioA.cookie)).status, 403)
  assert.equal((await requisitar(`/lembretes/${lembrete.corpo.lembrete.id}/toggle`, 'PUT', {}, cookieLogin)).status, 200)
  assert.equal(banco.prepare('SELECT concluido FROM lembretes WHERE id = ? AND usuario_id = ?').get(lembrete.corpo.lembrete.id, usuarioB.usuario.id).concluido, 1)

  assert.equal((await requisitar('/usuarios/logout', 'POST', {}, usuarioA.cookie)).status, 200)
  assert.deepEqual((await requisitar('/usuarios/sessao', 'GET', null, usuarioA.cookie)).corpo, { sucesso: false, usuario: null })

  const meta = await requisitar('/metas', 'POST', {
    usuario_id: usuarioB.usuario.id,
    titulo: 'Meta de teste',
    data_inicio: '2000-01-01',
    data_fim: '2999-12-31'
  }, cookieLogin)
  assert.equal(meta.status, 201)
  const metaComDescricaoLonga = await requisitar('/metas', 'POST', {
    usuario_id: usuarioB.usuario.id,
    titulo: 'Meta com descrição longa',
    descricao: 'x'.repeat(1001),
    data_inicio: '2000-01-01',
    data_fim: '2999-12-31'
  }, cookieLogin)
  assert.equal(metaComDescricaoLonga.status, 422)

  const dataImpossivel = await requisitar('/metas', 'POST', {
    usuario_id: usuarioB.usuario.id,
    titulo: 'Data impossível',
    data_inicio: '2025-02-30',
    data_fim: '2025-03-03'
  }, cookieLogin)
  assert.equal(dataImpossivel.status, 422)

  banco.prepare('UPDATE metas SET status = ? WHERE id = ?').run('não_iniciada', meta.corpo.meta.id)
  const metasAtivas = await requisitar(`/metas/${usuarioB.usuario.id}/ativas`, 'GET', null, cookieLogin)
  assert.equal(metasAtivas.corpo.dados.some(item => item.id === meta.corpo.meta.id), true)
  assert.equal(metasAtivas.corpo.dados.find(item => item.id === meta.corpo.meta.id).status, 'em_andamento')

  const atualizarProgresso = await requisitar(`/metas/${meta.corpo.meta.id}/progresso`, 'PUT', { progresso: 37 }, cookieLogin)
  assert.equal(atualizarProgresso.status, 200)
  const progressoFracionado = await requisitar(`/metas/${meta.corpo.meta.id}/progresso`, 'PUT', { progresso: 37.5 }, cookieLogin)
  assert.equal(progressoFracionado.status, 422)
  const metasListadas = await requisitar(`/metas/${usuarioB.usuario.id}?status=em_andamento`, 'GET', null, cookieLogin)
  assert.equal(metasListadas.corpo.dados.find(item => item.id === meta.corpo.meta.id).progresso, 37)
  const metaPorId = await requisitar(`/metas/item/${meta.corpo.meta.id}`, 'GET', null, cookieLogin)
  assert.equal(metaPorId.status, 200)
  assert.equal(metaPorId.corpo.dados.progresso, 37)
  const estatisticasMeta = await requisitar(`/metas/${usuarioB.usuario.id}/estatisticas`, 'GET', null, cookieLogin)
  assert.equal(estatisticasMeta.corpo.estatisticas.progresso_medio, 37)
  const periodoInvalido = await requisitar(`/metas/${meta.corpo.meta.id}`, 'PUT', {
    data_fim: '1999-12-31'
  }, cookieLogin)
  assert.equal(periodoInvalido.status, 422)
  const metaAtualizadaComDescricaoLonga = await requisitar(`/metas/${meta.corpo.meta.id}`, 'PUT', {
    descricao: 'x'.repeat(1001)
  }, cookieLogin)
  assert.equal(metaAtualizadaComDescricaoLonga.status, 422)
  const periodoAtualizado = await requisitar(`/metas/${meta.corpo.meta.id}`, 'PUT', {
    data_inicio: '2998-01-01',
    data_fim: '2999-12-31'
  }, cookieLogin)
  assert.equal(periodoAtualizado.status, 200)
  const metaComProgressoAutomatico = await requisitar(`/metas/item/${meta.corpo.meta.id}`, 'GET', null, cookieLogin)
  assert.equal(metaComProgressoAutomatico.corpo.dados.progresso, 0)

  const tarefa = await requisitar('/tarefas', 'POST', {
    usuario_id: usuarioB.usuario.id,
    titulo: 'Tarefa de teste'
  }, cookieLogin)
  assert.equal(tarefa.status, 201)
  const tarefaComDescricaoLonga = await requisitar('/tarefas', 'POST', {
    usuario_id: usuarioB.usuario.id,
    titulo: 'Tarefa com descrição longa',
    descricao: 'x'.repeat(1001)
  }, cookieLogin)
  assert.equal(tarefaComDescricaoLonga.status, 422)
  const tarefaAtualizadaComDescricaoLonga = await requisitar(`/tarefas/${tarefa.corpo.tarefa.id}`, 'PUT', {
    descricao: 'x'.repeat(1001)
  }, cookieLogin)
  assert.equal(tarefaAtualizadaComDescricaoLonga.status, 422)
  const tarefaEmBranco = await requisitar('/tarefas', 'POST', {
    usuario_id: usuarioB.usuario.id,
    titulo: '   '
  }, cookieLogin)
  assert.equal(tarefaEmBranco.status, 422)
  const descricaoInvalida = await requisitar('/tarefas', 'POST', {
    usuario_id: usuarioB.usuario.id,
    titulo: 'Tarefa válida',
    descricao: { texto: 'não é string' }
  }, cookieLogin)
  assert.equal(descricaoInvalida.status, 422)

  const lembreteEmBranco = await requisitar('/lembretes', 'POST', {
    usuario_id: usuarioB.usuario.id,
    titulo: '   '
  }, cookieLogin)
  assert.equal(lembreteEmBranco.status, 422)
  const tarefaPorId = await requisitar(`/tarefas/item/${tarefa.corpo.tarefa.id}`, 'GET', null, cookieLogin)
  assert.equal(tarefaPorId.status, 200)
  assert.equal(tarefaPorId.corpo.dados.titulo, 'Tarefa de teste')

  const loginA = await requisitar('/usuarios/login', 'POST', {
    email: emailA,
    senha: 'senha-segura-123'
  })
  assert.equal(loginA.status, 200)
  const tarefaDeOutroUsuario = await requisitar(`/tarefas/item/${tarefa.corpo.tarefa.id}`, 'GET', null, loginA.cookie.split(';')[0])
  assert.equal(tarefaDeOutroUsuario.status, 403)

  const sugestoesContextuais = await requisitar(`/sugestoes/${usuarioB.usuario.id}`, 'GET', null, cookieLogin)
  assert.equal(sugestoesContextuais.status, 200)
  assert.deepEqual(new Set(sugestoesContextuais.corpo.dados.map(item => item.humor_tipo)), new Set(['triste', 'cansado', 'neutro']))
  assert.equal((await requisitar(`/sugestoes/${usuarioB.usuario.id}`, 'GET', null, loginA.cookie.split(';')[0])).status, 403)

  assert.equal((await requisitar(`/tarefas/${tarefa.corpo.tarefa.id}/toggle`, 'PUT', {}, cookieLogin)).status, 200)
  assert.equal((await requisitar(`/tarefas/${tarefa.corpo.tarefa.id}`, 'DELETE', {}, cookieLogin)).status, 200)
  assert.equal((await requisitar(`/lembretes/${lembrete.corpo.lembrete.id}`, 'DELETE', {}, cookieLogin)).status, 200)

  const metaConcluida = await requisitar(`/metas/${meta.corpo.meta.id}/concluir`, 'PUT', {}, cookieLogin)
  assert.equal(metaConcluida.status, 200)
  assert.equal(metaConcluida.corpo.meta.status, 'concluida')
  assert.equal(metaConcluida.corpo.meta.progresso, 100)

  banco.prepare('UPDATE sessoes SET expira_em = ? WHERE id = ?').run(
    new Date(Date.now() - 1000).toISOString(),
    login.cookie.split(';')[0].split('=')[1].split('.')[0]
  )
  assert.deepEqual((await requisitar('/usuarios/sessao', 'GET', null, cookieLogin)).corpo, { sucesso: false, usuario: null })
  assert.equal(banco.prepare('SELECT COUNT(*) AS total FROM sessoes WHERE id = ?').get(
    login.cookie.split(';')[0].split('=')[1].split('.')[0]
  ).total, 1)
})
test('até a migração: login social e código por e-mail ficam desligados por padrão', async () => {
  await inicializacaoBanco
  await servidorPronto
  const base = `http://127.0.0.1:${servidor.address().port}`
  const provedores = await (await fetch(`${base}/api/auth/provedores`)).json()
  assert.equal(provedores.ativo, false)
  assert.ok(Object.values(provedores.provedores).every(ativo => ativo === false), 'nenhuma rede social é oferecida')
  for (const provedor of ['google', 'outlook', 'facebook']) {
    const inicio = await fetch(`${base}/api/auth/${provedor}/iniciar?modo=login`, { redirect: 'manual' })
    assert.match(inicio.headers.get('location'), /^\/\?acesso=erro&motivo=indisponivel/, provedor)
  }
  const confirmar = await fetch(`${base}/api/usuarios/cadastro/confirmar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ verificacao: 'qualquer', codigo: '123456' })
  })
  assert.equal(confirmar.status, 410)
})
