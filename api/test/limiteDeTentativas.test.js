const test = require('node:test')
const assert = require('node:assert/strict')
const { criarLimite } = require('../src/seguranca/limiteDeTentativas')

function simular(limitar, req) {
  let resultado = 'bloqueado'
  limitar(req, {}, () => { resultado = 'liberado' })
  return resultado
}

test('limite de tentativas bloqueia ao passar do máximo, por chave, e libera depois da janela', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 })
  const limitar = criarLimite({
    janelaMs: 60_000,
    maximo: 3,
    chave: (req) => `${req.ip}|${req.body.email}`,
    aoExceder: () => {}
  })
  const pedido = (email, ip = '10.0.0.1') => simular(limitar, { ip, body: { email } })

  assert.deepEqual([pedido('a@x.com'), pedido('a@x.com'), pedido('a@x.com')], ['liberado', 'liberado', 'liberado'])
  assert.equal(pedido('a@x.com'), 'bloqueado', 'a 4ª tentativa na mesma janela é bloqueada')
  assert.equal(pedido('b@x.com'), 'liberado', 'outra conta não é afetada')
  assert.equal(pedido('a@x.com', '10.0.0.2'), 'liberado', 'outro IP não é afetado')

  t.mock.timers.setTime(1_000_000 + 60_001)
  assert.equal(pedido('a@x.com'), 'liberado', 'depois da janela volta a liberar')
})
