// Limite de tentativas por janela de tempo, guardado só na memória do servidor.
// Os registros antigos são apagados de tempos em tempos, para a memória não crescer
// com cada IP que já passou pelo site.
function criarLimite({ janelaMs, maximo, chave = (req) => req.ip || 'local', aoExceder }) {
  const registros = new Map()
  let ultimaLimpeza = Date.now()

  function limparAntigos(agora) {
    if (agora - ultimaLimpeza < janelaMs) return
    ultimaLimpeza = agora
    for (const [id, tempos] of registros) {
      if (!tempos.length || agora - tempos[tempos.length - 1] >= janelaMs) registros.delete(id)
    }
  }

  return function limitar(req, res, next) {
    const agora = Date.now()
    limparAntigos(agora)
    const id = chave(req)
    const recentes = (registros.get(id) || []).filter(tempo => agora - tempo < janelaMs)
    if (recentes.length >= maximo) {
      registros.set(id, recentes)
      return aoExceder(req, res)
    }
    recentes.push(agora)
    registros.set(id, recentes)
    return next()
  }
}

module.exports = { criarLimite }
