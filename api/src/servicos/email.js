// Envio de e-mails do DailyMind (código de verificação do cadastro).
// - Com SMTP configurado (SMTP_HOST etc. no .env): envia de verdade.
// - Sem SMTP, fora de produção: mostra o código no terminal do servidor.
// - Sem SMTP, em produção: recusa o envio (o cadastro avisa o erro).
// - Nos testes: guarda as mensagens numa caixa de saída em memória.
const nodemailer = require('nodemailer')
const configuracao = require('../config/ambiente')

const smtp = configuracao.smtp
const guardarEmMemoria = configuracao.modoTeste || configuracao.ambiente === 'test'
// Nos testes nunca há envio real, mesmo que o .env tenha SMTP configurado.
const usarSmtp = Boolean(smtp.host) && !guardarEmMemoria
const caixaDeSaida = []
const LIMITE_CAIXA = 200

let transporte = null
function obterTransporte() {
  if (!transporte) {
    transporte = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.porta,
      secure: smtp.seguro,
      auth: smtp.usuario ? { user: smtp.usuario, pass: smtp.senha } : undefined,
      // Sem resposta do servidor de e-mail, o cadastro avisa o erro em segundos (e não em minutos).
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 20000
    })
  }
  return transporte
}

const TEXTOS = {
  'pt-BR': {
    assunto: (codigo) => `Seu código do DailyMind: ${codigo}`,
    titulo: 'Confirme seu e-mail',
    corpo: 'Use o código abaixo para concluir a criação da sua conta no DailyMind.',
    validade: 'O código vale por 10 minutos. Se você não pediu este cadastro, ignore esta mensagem.'
  },
  en: {
    assunto: (codigo) => `Your DailyMind code: ${codigo}`,
    titulo: 'Confirm your email',
    corpo: 'Use the code below to finish creating your DailyMind account.',
    validade: 'The code is valid for 10 minutes. If you did not request this, you can ignore this message.'
  },
  es: {
    assunto: (codigo) => `Tu código de DailyMind: ${codigo}`,
    titulo: 'Confirma tu correo electrónico',
    corpo: 'Usa el código de abajo para terminar de crear tu cuenta en DailyMind.',
    validade: 'El código es válido durante 10 minutos. Si no lo solicitaste, ignora este mensaje.'
  }
}

function montarMensagem(para, codigo, idioma) {
  const textos = TEXTOS[idioma] || TEXTOS['pt-BR']
  return {
    from: smtp.remetente,
    to: para,
    subject: textos.assunto(codigo),
    text: `${textos.titulo}\n\n${textos.corpo}\n\n${codigo}\n\n${textos.validade}`,
    html: `<div style="font-family:Arial,sans-serif;color:#2B2838;max-width:28rem">
      <h1 style="font-size:20px">${textos.titulo}</h1>
      <p>${textos.corpo}</p>
      <p style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#46539A">${codigo}</p>
      <p style="color:#575266;font-size:13px">${textos.validade}</p></div>`
  }
}

async function enviarCodigoVerificacao({ para, codigo, idioma }) {
  const mensagem = montarMensagem(para, codigo, idioma)
  if (guardarEmMemoria) {
    caixaDeSaida.push({ para: para.toLowerCase(), codigo, assunto: mensagem.subject, enviadoEm: new Date().toISOString() })
    if (caixaDeSaida.length > LIMITE_CAIXA) caixaDeSaida.shift()
  }
  if (usarSmtp) {
    await obterTransporte().sendMail(mensagem)
    return { entregue: true, meio: 'smtp' }
  }
  if (configuracao.ambiente === 'production') {
    throw new Error('SMTP não configurado: defina SMTP_HOST e as demais variáveis de e-mail.')
  }
  if (configuracao.ambiente !== 'test') {
    console.log(`[DailyMind] SMTP não configurado. Código de verificação para ${para}: ${codigo}`)
  }
  return { entregue: true, meio: guardarEmMemoria ? 'memoria' : 'terminal' }
}

// Usado pelos testes automatizados e pela área de testes.
function mensagensPara(email) {
  const alvo = String(email || '').trim().toLowerCase()
  return caixaDeSaida.filter(item => item.para === alvo)
}

module.exports = { enviarCodigoVerificacao, mensagensPara, usarSmtp }
