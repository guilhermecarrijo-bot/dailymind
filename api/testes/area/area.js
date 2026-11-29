// Área de testes do DailyMind (somente no modo de testes).
// Cada teste usa o site real dentro do quadro ao lado e confere o resultado
// na interface e no banco de testes. Nada aqui toca o banco real.
(function () {
  const quadro = document.getElementById('quadro-app')
  const lista = document.getElementById('lista-testes')
  const resumo = document.getElementById('resumo')
  const SENHA = 'senha-de-teste-123'
  const PROVEDORES = { google: 'Google', outlook: 'Outlook', facebook: 'Facebook' }
  let ambiente = null

  // Cada execução usa e-mails inéditos, para que os testes possam ser repetidos
  // quantas vezes for preciso (um e-mail repetido seria, corretamente, bloqueado).
  let contador = 0
  const emailNovo = (prefixo, dominio = 'exemplo-teste.com') => `${prefixo}.${Date.now().toString(36)}${(contador += 1)}${Math.random().toString(36).slice(2, 6)}@${dominio}`
  // Contas já criadas nesta página, reaproveitadas pelos testes seguintes.
  const contas = { tradicional: null }

  // ---------- Utilidades ----------
  const esperar = (ms) => new Promise(resolve => setTimeout(resolve, ms))
  const doc = () => quadro.contentDocument
  const win = () => quadro.contentWindow
  const el = (seletor) => doc()?.querySelector(seletor)
  const visivel = (seletor) => {
    const elemento = typeof seletor === 'string' ? el(seletor) : seletor
    return Boolean(elemento && !elemento.closest('.hidden') && elemento.getClientRects().length > 0)
  }
  const textoDe = (seletor) => (el(seletor)?.textContent || '').trim()
  const toastVisivel = () => visivel('#toast') ? textoDe('#toast') : ''
  const telaLogada = () => visivel('#tela-dashboard') || visivel('#tela-admin')
  const appPronto = () => win().t && doc().readyState === 'complete'

  async function aguardar(condicao, descricao, limite = 10000) {
    const inicio = Date.now()
    while (Date.now() - inicio < limite) {
      try { if (await condicao()) return true } catch (erro) { /* página ainda carregando */ }
      await esperar(100)
    }
    throw new Error(`Tempo esgotado esperando: ${descricao}`)
  }

  async function api(metodo, caminho, corpo) {
    const resposta = await fetch(`/api${caminho}`, {
      method: metodo,
      credentials: 'include',
      headers: corpo ? { 'Content-Type': 'application/json' } : {},
      body: corpo ? JSON.stringify(corpo) : undefined
    })
    let dados = {}
    try { dados = await resposta.json() } catch (erro) { dados = {} }
    return { status: resposta.status, ...dados }
  }

  const sessaoAtual = async () => (await api('GET', '/usuarios/sessao')).usuario || null
  const sair = async () => { if (await sessaoAtual()) await api('POST', '/usuarios/logout') }
  const contaNoBanco = async (email) => (await api('GET', `/testes/contas?email=${encodeURIComponent(email)}`))
  const codigoEnviado = async (email) => (await api('GET', `/testes/emails?para=${encodeURIComponent(email)}`)).ultima?.codigo

  function configurarSite(extra = {}) {
    const atual = JSON.parse(localStorage.getItem('dailymind_configuracoes') || '{}')
    localStorage.setItem('dailymind_configuracoes', JSON.stringify({ ...atual, tema: document.getElementById('opcao-tema').value, ...extra }))
  }

  // Carrega o site no quadro e só continua quando ESTE carregamento terminou por completo
  // (a marca única no endereço evita conferir o documento anterior ou um documento
  // ainda no meio do carregamento, antes de aplicar idioma e tema).
  async function carregarQuadro(descricao = 'tela de acesso', condicao = () => visivel('#tela-auth')) {
    const marca = `teste=${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
    quadro.src = `/?${marca}`
    await aguardar(() => win().location.search.includes(marca) && doc().readyState === 'complete' && win().t && condicao(), descricao)
    await esperar(150)
  }

  async function abrirSite() {
    await sair()
    configurarSite()
    await carregarQuadro()
  }

  function preencher(seletor, valor) {
    const campo = el(seletor)
    campo.value = valor
    campo.dispatchEvent(new Event('input', { bubbles: true }))
  }

  function escolherIdentidade(prefixo, valor, exibirSimbolo) {
    const opcao = el(`input[name="${prefixo}-identidade"][value="${valor}"]`)
    opcao.closest('label').click()
    if (valor === 'sim' && exibirSimbolo !== undefined) {
      const chave = el(`#${prefixo}-cordao`)
      if (chave.checked !== exibirSimbolo) chave.closest('label').click()
    }
  }

  const seloVisivel = (id) => visivel(`#${id}`)

  // O símbolo do cabeçalho fica no painel inicial: volta a ele para conferir e retorna ao perfil.
  async function seloNoCabecalhoDoInicio() {
    win().mostrarTela('dashboard')
    await esperar(200)
    const visto = seloVisivel('selo-cordao-cabecalho')
    await abrirPerfil()
    return visto
  }

  // Preenche e envia o formulário de Criar Conta (a conta ainda não é criada).
  async function enviarCadastro(conta, { senha = SENHA, idade = '', ocupacao = '', identidade = 'nao_informar', exibirSimbolo } = {}) {
    win().mostrarCadastro()
    preencher('#cadastro-nome', conta.nome)
    preencher('#cadastro-email', conta.email)
    preencher('#cadastro-senha', senha)
    preencher('#cadastro-idade', idade)
    preencher('#cadastro-ocupacao', ocupacao)
    escolherIdentidade('cadastro', identidade, exibirSimbolo)
    el('#btn-cadastro').click()
  }

  async function digitarCodigo(codigo) {
    preencher('#campo-codigo', codigo)
    el('#btn-confirmar-codigo').click()
  }

  // Cadastro completo pela tela: formulário → código do e-mail → painel.
  async function cadastrarPelaTela(conta, opcoes = {}) {
    await enviarCadastro(conta, opcoes)
    await aguardar(() => visivel('#modal-codigo'), 'tela do código')
    await digitarCodigo(await codigoEnviado(conta.email))
    await aguardarPainel('painel após confirmar o código')
  }

  async function entrarPelaTela(email, senha) {
    win().mostrarLogin()
    preencher('#login-email', email)
    preencher('#login-senha', senha)
    el('#btn-login').click()
  }

  // Clica no botão do provedor e responde no simulador.
  async function fluxoSocial({ provedor, tela = 'login', conta, verificado = true, tipoConta = 'pessoal', compartilharEmail = true, cancelar = false }) {
    const formulario = tela === 'cadastro' ? '#form-cadastro' : '#form-login'
    if (tela === 'cadastro') win().mostrarCadastro()
    else win().mostrarLogin()
    el(`${formulario} [data-provedor="${provedor}"]`).click()
    await aguardar(() => doc()?.readyState === 'complete' && doc().getElementById('sim-email'), `tela do simulador (${PROVEDORES[provedor]})`)
    const d = doc()
    d.getElementById('sim-nome').value = conta.nome
    d.getElementById('sim-email').value = conta.email
    const caixaVerificado = d.querySelector('input[name="verificado"]')
    if (caixaVerificado) caixaVerificado.checked = verificado
    const caixaEmail = d.querySelector('input[name="compartilhar_email"]')
    if (caixaEmail) caixaEmail.checked = compartilharEmail
    const tipo = d.querySelector('select[name="tipo_conta"]')
    if (tipo) tipo.value = tipoConta
    d.getElementById(cancelar ? 'cancelar' : 'continuar').click()
    await aguardar(() => !doc().getElementById('sim-email') && appPronto(), 'retorno ao DailyMind')
    await esperar(700)
  }

  // Explica o que a tela mostra quando o painel não aparece.
  async function aguardarPainel(descricao) {
    try {
      await aguardar(telaLogada, descricao)
    } catch (erro) {
      if (visivel('#modal-email-cadastrado')) throw new Error(`${erro.message} (o site mostrou o aviso de e-mail já registrado)`)
      if (visivel('#tela-conclusao')) throw new Error(`${erro.message} (o site mostrou a tela de conclusão)`)
      if (visivel('#codigo-erro') && textoDe('#codigo-erro')) throw new Error(`${erro.message} (mensagem do código: "${textoDe('#codigo-erro')}")`)
      if (toastVisivel()) throw new Error(`${erro.message} (mensagem do site: "${toastVisivel()}")`)
      throw erro
    }
  }

  // Garante uma conta criada por e-mail e senha (para testes rodados isoladamente).
  async function garantirContaTradicional() {
    if (contas.tradicional && (await contaNoBanco(contas.tradicional.email)).quantidade === 1) return contas.tradicional
    const conta = { nome: 'Lia Tradicional', email: emailNovo('lia') }
    const pedido = await api('POST', '/usuarios/cadastro', { ...conta, senha: SENHA })
    const criada = await api('POST', '/usuarios/cadastro/confirmar', { verificacao: pedido.verificacao, codigo: await codigoEnviado(conta.email) })
    if (!criada.sucesso) throw new Error(`Não foi possível preparar a conta de teste: ${criada.mensagem}`)
    await sair()
    contas.tradicional = conta
    return conta
  }

  // A área administrativa aceita até 60 requisições por minuto por IP (proteção original).
  // Se várias baterias forem rodadas em sequência, espera a janela liberar antes de testar.
  async function aguardarLimiteAdmin(v) {
    await sair()
    await api('POST', '/usuarios/login', { email: ambiente.adminEmail, senha: ambiente.adminSenha })
    const inicio = Date.now()
    while ((await api('GET', '/admin/resumo')).status === 429 && Date.now() - inicio < 75000) {
      await esperar(5000)
    }
    const segundos = Math.round((Date.now() - inicio) / 1000)
    if (segundos >= 5) v(true, `Aguardou ${segundos} s o limite de segurança da área administrativa (60 requisições por minuto)`)
    await sair()
  }

  async function abrirPerfil() {
    win().mostrarTela('perfil')
    await aguardar(() => visivel('#tela-perfil') && el('#perfil-nome').value, 'tela de perfil')
    await esperar(200)
  }

  async function salvarPerfil() {
    el('#btn-salvar-perfil').click()
    await aguardar(() => visivel('#modal-confirmacao-perfil'), 'confirmação de perfil salvo')
    el('#modal-confirmacao-perfil button').click()
    await esperar(200)
  }

  // ---------- Testes ----------
  const grupos = []
  const grupo = (titulo) => { const g = { titulo, testes: [] }; grupos.push(g); return g }

  const tradicional = grupo('Conta tradicional')
  tradicional.testes.push(
    {
      titulo: 'Criar conta com e-mail válido, receber o código e confirmar',
      objetivo: 'A conta só é criada depois do código de 6 dígitos enviado por e-mail.',
      async executar(v) {
        const conta = { nome: 'Lia Tradicional', email: emailNovo('lia') }
        await abrirSite()
        await enviarCadastro(conta, { idade: '29', ocupacao: 'Professora' })
        await aguardar(() => visivel('#modal-codigo'), 'tela do código')
        v(textoDe('#descricao-codigo') === win().t('codigoInstrucao'), `Tela aberta: "${textoDe('#descricao-codigo')}"`)
        v(textoDe('#codigo-email') === conta.email, 'Mostra o e-mail para onde o código foi enviado')
        v(el('#btn-reenviar-codigo').disabled && /\d/.test(textoDe('#btn-reenviar-codigo')), `Botão "Reenviar código" com contagem: "${textoDe('#btn-reenviar-codigo')}"`)
        v((await contaNoBanco(conta.email)).quantidade === 0, 'Conta ainda NÃO existe antes do código')
        const codigo = await codigoEnviado(conta.email)
        v(/^\d{6}$/.test(codigo || ''), 'Código de 6 dígitos enviado para o e-mail')
        await digitarCodigo(codigo)
        await aguardarPainel('painel após o código')
        contas.tradicional = conta
        v(textoDe('#nome-usuario') === conta.nome, 'Código correto: conta criada e login automático')
        const banco = (await contaNoBanco(conta.email)).contas[0]
        v(banco?.provedor_origem === 'email' && banco?.cadastro_concluido === 1, 'Conta registrada como criada por e-mail e senha')
      }
    },
    {
      titulo: 'Tentar criar conta com e-mail já cadastrado',
      objetivo: 'O Mimo avisa que o e-mail já está registrado e a conta existente não muda.',
      async executar(v) {
        const existente = await garantirContaTradicional()
        await abrirSite()
        await enviarCadastro({ nome: 'Outra Pessoa', email: existente.email.toUpperCase() }, { senha: 'outra-senha-456' })
        await aguardar(() => visivel('#modal-email-cadastrado'), 'aviso do Mimo')
        v(/mimo-irritado\.svg$/.test(el('#modal-email-cadastrado img').getAttribute('src')), 'Mimo com expressão de frustração')
        v(textoDe('#titulo-email-cadastrado') === win().t('emailJaRegistrado'), `Mensagem: "${textoDe('#titulo-email-cadastrado')}"`)
        v(!visivel('#modal-codigo') && !(await sessaoAtual()), 'Nenhum código enviado e ninguém conectado')
        const banco = await contaNoBanco(existente.email)
        v(banco.quantidade === 1 && banco.contas[0].nome === existente.nome, 'Conta original intacta, sem duplicata')
      }
    },
    {
      titulo: 'Digitar um código incorreto',
      objetivo: 'Código errado mostra erro e não cria a conta; após 5 erros o código expira.',
      async executar(v) {
        const conta = { nome: 'Rui Código', email: emailNovo('rui') }
        await abrirSite()
        await enviarCadastro(conta)
        await aguardar(() => visivel('#modal-codigo'), 'tela do código')
        const certo = await codigoEnviado(conta.email)
        const errado = String((Number(certo) + 1) % 1000000).padStart(6, '0')
        await digitarCodigo(errado)
        await aguardar(() => textoDe('#codigo-erro'), 'mensagem de erro')
        v(textoDe('#codigo-erro') === win().t('codigoIncorreto'), `Mensagem: "${textoDe('#codigo-erro')}"`)
        v((await contaNoBanco(conta.email)).quantidade === 0 && !telaLogada(), 'Conta não criada')
        for (let i = 0; i < 4; i++) {
          await digitarCodigo(errado)
          await esperar(250)
        }
        v(textoDe('#codigo-erro') === win().t('codigoExpirado'), `Após 5 erros: "${textoDe('#codigo-erro')}"`)
        await digitarCodigo(certo)
        await esperar(400)
        v((await contaNoBanco(conta.email)).quantidade === 0, 'Nem o código certo vale depois de expirado')
      }
    },
    {
      titulo: 'Deixar idade e ocupação em branco',
      objetivo: 'Os campos opcionais vazios não impedem o cadastro.',
      async executar(v) {
        const conta = { nome: 'Ana Sem Opcionais', email: emailNovo('ana') }
        await abrirSite()
        await cadastrarPelaTela(conta)
        v(textoDe('#nome-usuario') === conta.nome, 'Cadastro concluído')
        const banco = (await contaNoBanco(conta.email)).contas[0]
        v(banco && banco.idade === null && banco.ocupacao === null, 'Idade e ocupação ficaram vazias no banco')
      }
    },
    {
      titulo: 'Identificação como pessoa autista mostra o símbolo',
      objetivo: 'Com "Sim", a opção do símbolo vem ativada e o infinito aparece na foto do perfil.',
      async executar(v) {
        const conta = { nome: 'Davi Neurodivergente', email: emailNovo('davi') }
        await abrirSite()
        win().mostrarCadastro()
        v(!visivel('#cadastro-cordao-opcao'), 'Opção do símbolo escondida enquanto não é "Sim"')
        escolherIdentidade('cadastro', 'sim')
        v(visivel('#cadastro-cordao-opcao') && el('#cadastro-cordao').checked, 'Ao escolher "Sim", a opção aparece ativada por padrão')
        v(textoDe('[data-identidade="cadastro"] .dm-identidade-nota') === win().t('declaracaoVoluntaria'), 'Texto da declaração voluntária exibido')
        await cadastrarPelaTela(conta, { identidade: 'sim' })
        v(seloVisivel('selo-cordao-cabecalho'), 'Símbolo na foto do cabeçalho')
        await abrirPerfil()
        v(seloVisivel('selo-cordao-perfil'), 'Símbolo na foto do perfil')
      }
    },
    {
      titulo: 'Desativar a exibição do símbolo',
      objetivo: 'Com "Sim" mas o símbolo desmarcado, ele não aparece no perfil.',
      async executar(v) {
        const conta = { nome: 'Bia Discreta', email: emailNovo('bia') }
        await abrirSite()
        await cadastrarPelaTela(conta, { identidade: 'sim', exibirSimbolo: false })
        const banco = (await contaNoBanco(conta.email)).contas[0]
        v(banco.identidade_autista === 'sim' && banco.exibir_cordao === 0, 'Identificação salva como "Sim", símbolo desativado')
        v(!seloVisivel('selo-cordao-cabecalho'), 'Sem símbolo no cabeçalho')
        await abrirPerfil()
        v(!seloVisivel('selo-cordao-perfil'), 'Sem símbolo no perfil')
      }
    },
    {
      titulo: 'Alterar identificação e símbolo nas configurações do perfil',
      objetivo: 'A escolha pode ser mudada a qualquer momento e fica salva.',
      async executar(v) {
        const conta = await garantirContaTradicional()
        await abrirSite()
        await entrarPelaTela(conta.email, SENHA)
        await aguardarPainel('painel')
        await abrirPerfil()
        escolherIdentidade('perfil', 'sim')
        v(seloVisivel('selo-cordao-perfil'), 'Prévia mostra o símbolo ao marcar "Sim"')
        await salvarPerfil()
        v(await seloNoCabecalhoDoInicio(), 'Depois de salvar, o símbolo aparece no cabeçalho do início')
        el('#perfil-cordao').closest('label').click()
        v(!seloVisivel('selo-cordao-perfil'), 'Desmarcar o símbolo o remove da prévia')
        await salvarPerfil()
        v(!(await seloNoCabecalhoDoInicio()), 'Depois de salvar, sai do cabeçalho do início')
        escolherIdentidade('perfil', 'nao')
        await salvarPerfil()
        await carregarQuadro('painel após recarregar', telaLogada)
        await abrirPerfil()
        const banco = (await contaNoBanco(conta.email)).contas[0]
        v(el('input[name="perfil-identidade"][value="nao"]').checked && banco.identidade_autista === 'nao', 'Mudança para "Não" salva e mantida ao recarregar')
      }
    }
  )

  const social = grupo('Redes sociais')
  for (const [provedor, nome] of Object.entries(PROVEDORES)) {
    social.testes.push({
      titulo: `${nome}: primeiro acesso, tela de conclusão e segundo acesso`,
      objetivo: 'Conclusão com nome editável, idade, ocupação e identificação; no segundo login a tela não aparece mais.',
      async executar(v) {
        const conta = { nome: `Pessoa ${nome}`, email: emailNovo(provedor, `${provedor}-teste.com`) }
        await abrirSite()
        await fluxoSocial({ provedor, tela: 'cadastro', conta })
        await aguardar(() => visivel('#tela-conclusao'), 'tela de conclusão')
        v(!visivel('#tela-dashboard'), 'Primeiro login mostra a tela de conclusão antes do sistema')
        v(el('#conclusao-nome').value === conta.nome, `Nome preenchido com o da rede social ("${el('#conclusao-nome').value}")`)
        v(textoDe('#btn-conclusao') === win().t('salvarContinuar'), `Botão "${textoDe('#btn-conclusao')}"`)
        preencher('#conclusao-nome', `Apelido ${nome}`)
        preencher('#conclusao-idade', '31')
        preencher('#conclusao-ocupacao', 'Designer')
        escolherIdentidade('conclusao', 'sim')
        v(visivel('#conclusao-cordao-opcao') && el('#conclusao-cordao').checked, 'Opção do símbolo ativada por padrão ao escolher "Sim"')
        el('#btn-conclusao').click()
        await aguardarPainel('painel após concluir')
        v(textoDe('#nome-usuario') === `Apelido ${nome}`, 'Nome de usuário alterado e confirmado')
        const banco = (await contaNoBanco(conta.email)).contas[0]
        v(banco.idade === 31 && banco.ocupacao === 'Designer', 'Idade e ocupação salvas')
        v(banco.identidade_autista === 'sim' && banco.exibir_cordao === 1 && seloVisivel('selo-cordao-cabecalho'), 'Identificação salva e símbolo no perfil')
        v(banco.provedor_origem === provedor && banco.cadastro_concluido === 1, `Origem da conta registrada como ${nome}`)
        await abrirSite()
        await fluxoSocial({ provedor, conta: { nome: 'Nome Diferente', email: conta.email } })
        await aguardarPainel('painel no segundo acesso')
        v(!visivel('#tela-conclusao') && textoDe('#nome-usuario') === `Apelido ${nome}`, 'Segundo login vai direto ao painel, sem a tela de conclusão')
        v((await contaNoBanco(conta.email)).quantidade === 1, 'Nenhuma conta duplicada')
      }
    })
  }
  social.testes.push(
    {
      titulo: 'Proteções do login social',
      objetivo: 'E-mail não verificado, desistência no provedor, retorno forjado e Facebook em conta de outra origem.',
      async executar(v) {
        const tradicional = await garantirContaTradicional()
        await abrirSite()
        await fluxoSocial({ provedor: 'outlook', conta: { nome: 'Intruso', email: emailNovo('intruso') }, tipoConta: 'corporativa_nao_verificada' })
        await aguardar(() => toastVisivel(), 'mensagem')
        v(toastVisivel() === win().t('emailNaoConfirmadoSocial') && !telaLogada(), 'Outlook corporativo sem domínio verificado é recusado')
        await abrirSite()
        await fluxoSocial({ provedor: 'facebook', conta: { nome: 'Sem Email', email: emailNovo('semmail') }, compartilharEmail: false })
        await aguardar(() => toastVisivel(), 'mensagem')
        v(toastVisivel() === win().t('emailNaoConfirmadoSocial') && !telaLogada(), 'Facebook sem compartilhar o e-mail é recusado')
        await abrirSite()
        await fluxoSocial({ provedor: 'facebook', conta: { nome: 'Outra', email: tradicional.email } })
        await aguardar(() => visivel('#modal-email-cadastrado'), 'aviso do Mimo')
        v(!(await sessaoAtual()), 'Facebook não entra numa conta criada por e-mail e senha (aviso do Mimo)')
        await abrirSite()
        await fluxoSocial({ provedor: 'google', conta: { nome: 'Desiste', email: emailNovo('desiste') }, cancelar: true })
        await aguardar(() => visivel('#form-login'), 'tela de login')
        v(!toastVisivel() && !(await sessaoAtual()), 'Desistir no provedor volta ao login sem conectar e sem mensagem de erro')
        await sair()
        const forjado = await fetch('/api/auth/google/retorno?code=falso&state=falso', { credentials: 'include' })
        v(new URL(forjado.url).searchParams.get('acesso') === 'erro' && !(await sessaoAtual()), 'Retorno forjado é rejeitado')
      }
    }
  )

  const administrativa = grupo('Área administrativa')
  administrativa.testes.push(
    {
      titulo: 'Ícone da plataforma de origem na lista de usuários',
      objetivo: 'Cada conta aparece com o ícone de onde foi criada; contas por e-mail não têm ícone.',
      async executar(v) {
        const criadas = { email: await garantirContaTradicional() }
        await aguardarLimiteAdmin(v)
        for (const provedor of Object.keys(PROVEDORES)) {
          const conta = { nome: `Icone ${PROVEDORES[provedor]}`, email: emailNovo(`icone-${provedor}`) }
          await abrirSite()
          await fluxoSocial({ provedor, tela: 'cadastro', conta })
          await aguardar(() => visivel('#tela-conclusao'), 'tela de conclusão')
          criadas[provedor] = conta
        }
        await abrirSite()
        await entrarPelaTela(ambiente.adminEmail, ambiente.adminSenha)
        await aguardar(() => visivel('#tela-admin'), 'área administrativa')
        for (const [origem, conta] of Object.entries(criadas)) {
          preencher('#admin-busca-usuarios', conta.email)
          el('#btn-admin-busca').click()
          await aguardar(() => [...doc().querySelectorAll('.admin-usuario-email')].some(e => e.textContent === conta.email), `usuário ${conta.email} na lista`)
          const linha = [...doc().querySelectorAll('#admin-usuarios-tabela tr')].find(tr => tr.textContent.includes(conta.email))
          const icone = linha.querySelector('.admin-origem-icone')
          if (origem === 'email') v(!icone, 'Conta criada por e-mail e senha: sem ícone')
          else v(icone?.dataset.marca === origem && icone.alt === win().tf('contaCriadaCom', { provedor: PROVEDORES[origem] }), `Conta do ${PROVEDORES[origem]}: ícone correto ("${icone?.alt}")`)
        }
      }
    },
    {
      titulo: 'Funções da área administrativa continuam funcionando',
      objetivo: 'Resumo, busca, desativar/ativar e excluir usuário.',
      async executar(v) {
        await aguardarLimiteAdmin(v)
        const alvo = { nome: 'Conta Para Gerenciar', email: emailNovo('gerenciar') }
        const pedido = await api('POST', '/usuarios/cadastro', { ...alvo, senha: SENHA })
        await api('POST', '/usuarios/cadastro/confirmar', { verificacao: pedido.verificacao, codigo: await codigoEnviado(alvo.email) })
        await abrirSite()
        await entrarPelaTela(ambiente.adminEmail, ambiente.adminSenha)
        await aguardar(() => visivel('#tela-admin') && doc().querySelectorAll('#tela-admin .admin-metric-card').length > 0, 'resumo do painel')
        v(doc().querySelectorAll('#tela-admin .admin-metric-card').length >= 4, 'Resumo com os indicadores carregado')
        preencher('#admin-busca-usuarios', alvo.email)
        el('#btn-admin-busca').click()
        await aguardar(() => doc().querySelectorAll('#admin-usuarios-tabela tr').length === 1 && doc().querySelector('#admin-usuarios-tabela .toggle-usuario'), 'resultado da busca')
        v(textoDe('#admin-usuarios-tabela .admin-usuario-email') === alvo.email, 'Busca encontra o usuário')
        doc().querySelector('#admin-usuarios-tabela .toggle-usuario').click()
        await aguardar(async () => (await contaNoBanco(alvo.email)).contas[0]?.ativo === 0, 'desativar')
        v(true, 'Desativar usuário')
        await aguardar(() => doc().querySelector('#admin-usuarios-tabela .toggle-usuario')?.dataset.usuarioAtivo === '1', 'lista atualizada')
        doc().querySelector('#admin-usuarios-tabela .toggle-usuario').click()
        await aguardar(async () => (await contaNoBanco(alvo.email)).contas[0]?.ativo === 1, 'ativar')
        v(true, 'Ativar usuário novamente')
        win().confirm = () => true
        await aguardar(() => doc().querySelector('#admin-usuarios-tabela .toggle-usuario')?.dataset.usuarioAtivo === '0', 'lista atualizada')
        doc().querySelector('#admin-usuarios-tabela .delete-usuario').click()
        await aguardar(async () => (await contaNoBanco(alvo.email)).quantidade === 0, 'excluir')
        v(true, 'Excluir usuário')
      }
    },
    {
      titulo: 'Administrador entrando por diferentes métodos',
      objetivo: 'E-mail e senha, Google e Outlook abrem a área administrativa; o Facebook é bloqueado por segurança.',
      async executar(v) {
        await aguardarLimiteAdmin(v)
        await abrirSite()
        await entrarPelaTela(ambiente.adminEmail, ambiente.adminSenha)
        await aguardar(() => visivel('#tela-admin'), 'área administrativa')
        v((await sessaoAtual())?.role === 'admin' && (await api('GET', '/admin/resumo')).status === 200, 'E-mail e senha (chave de administrador): acesso e permissões corretos')
        for (const provedor of ['google', 'outlook']) {
          await abrirSite()
          await fluxoSocial({ provedor, conta: { nome: 'Admin', email: ambiente.adminEmail } })
          await aguardar(() => visivel('#tela-admin'), 'área administrativa')
          v((await sessaoAtual())?.role === 'admin' && !visivel('#tela-conclusao') && (await api('GET', '/admin/resumo')).status === 200, `${PROVEDORES[provedor]}: acesso e permissões corretos`)
        }
        await abrirSite()
        await fluxoSocial({ provedor: 'facebook', conta: { nome: 'Admin', email: ambiente.adminEmail } })
        await aguardar(() => visivel('#modal-email-cadastrado'), 'aviso do Mimo')
        v(!(await sessaoAtual()), 'Facebook: bloqueado (o Facebook não garante e-mail verificado; proteção da conta administradora)')
        v((await contaNoBanco(ambiente.adminEmail)).quantidade === 1, 'Nenhuma conta duplicada do administrador')
      }
    }
  )

  const idiomas = grupo('Idiomas e responsividade')
  idiomas.testes.push(
    {
      titulo: 'Textos nos três idiomas',
      objetivo: 'Acesso, cadastro, código, aviso do Mimo e conclusão em português, inglês e espanhol, e a escolha fica salva.',
      async executar(v) {
        for (const idioma of ['en', 'es', 'pt-BR']) {
          await abrirSite()
          const seletor = el('#seletor-idioma-acesso')
          seletor.value = idioma
          seletor.dispatchEvent(new Event('change', { bubbles: true }))
          await esperar(250)
          const t = win().t
          const semEmoji = win().semEmoji || (texto => texto)
          const divergentes = []
          win().mostrarCadastro()
          escolherIdentidade('cadastro', 'sim')
          doc().querySelectorAll('#tela-auth [data-i18n], #modal-email-cadastrado [data-i18n], #modal-codigo [data-i18n], #tela-conclusao [data-i18n]').forEach(elemento => {
            const esperado = semEmoji(t(elemento.dataset.i18n))
            if (elemento.textContent.trim() !== esperado) divergentes.push(`${elemento.dataset.i18n}="${elemento.textContent.trim()}"`)
          })
          doc().querySelectorAll('#tela-auth [data-i18n-placeholder], #tela-conclusao [data-i18n-placeholder]').forEach(elemento => {
            if (elemento.placeholder !== t(elemento.dataset.i18nPlaceholder)) divergentes.push(`placeholder ${elemento.dataset.i18nPlaceholder}`)
          })
          const nomeIdioma = { en: 'inglês', es: 'espanhol', 'pt-BR': 'português' }[idioma]
          v(divergentes.length === 0, `Todos os textos em ${nomeIdioma} (ex.: "${textoDe('[data-identidade="cadastro"] legend')}")${divergentes.length ? ' — divergências: ' + divergentes.join('; ') : ''}`)
          await carregarQuadro('site aberto de novo')
          v(el('#seletor-idioma-acesso').value === idioma && doc().documentElement.lang === idioma, `Preferência mantida ao abrir o site de novo (${nomeIdioma})`)
        }
      }
    },
    {
      titulo: 'Layout em celular, tablet e computador',
      objetivo: 'Sem rolagem lateral e sem botões encobertos nas telas de acesso.',
      async executar(v) {
        const larguraOriginal = quadro.style.width
        for (const [nomeTela, largura] of [['celular', 375], ['tablet', 768], ['computador', 1280]]) {
          quadro.style.width = `${largura}px`
          await abrirSite()
          const problemas = []
          for (const tela of ['login', 'cadastro']) {
            if (tela === 'cadastro') { win().mostrarCadastro(); escolherIdentidade('cadastro', 'sim') } else win().mostrarLogin()
            await esperar(150)
            if (doc().documentElement.scrollWidth > win().innerWidth + 1) problemas.push(`${tela}: rolagem lateral`)
            for (const botao of doc().querySelectorAll('#tela-auth button, #tela-auth .dm-identidade-opcao')) {
              if (!visivel(botao)) continue
              botao.scrollIntoView({ block: 'center', behavior: 'instant' })
              const r = botao.getBoundingClientRect()
              const topo = doc().elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
              if (topo && topo !== botao && !botao.contains(topo)) problemas.push(`${tela}: "${botao.textContent.trim().slice(0, 25)}" coberto`)
            }
          }
          v(problemas.length === 0, `${nomeTela} (${largura} px): ${problemas.length ? problemas.join('; ') : 'sem problemas'}`)
        }
        quadro.style.width = larguraOriginal
      }
    }
  )

  const testes = grupos.flatMap(g => g.testes.map(teste => ({ ...teste, grupo: g.titulo })))

  // ---------- Execução e apresentação ----------
  function desenharLista() {
    lista.innerHTML = ''
    let numero = 0
    let grupoAtual = ''
    testes.forEach((teste, indice) => {
      if (teste.grupo !== grupoAtual) {
        grupoAtual = teste.grupo
        const cabecalho = document.createElement('li')
        cabecalho.className = 'area-grupo'
        cabecalho.textContent = grupoAtual
        lista.appendChild(cabecalho)
      }
      numero += 1
      const item = document.createElement('li')
      item.className = 'area-teste'
      item.dataset.estado = 'aguardando'
      item.innerHTML = `<div class="area-teste-topo"><div><h3></h3><p class="area-teste-objetivo"></p></div><span class="area-estado">Aguardando</span></div>
        <ul class="area-verificacoes"></ul>
        <div class="area-teste-acoes"><button type="button" class="dm-btn dm-btn-suave dm-btn-sm">Executar este teste</button></div>`
      item.querySelector('h3').textContent = `${numero}. ${teste.titulo}`
      item.querySelector('.area-teste-objetivo').textContent = teste.objetivo
      item.querySelector('button').addEventListener('click', () => executar([indice]))
      teste.elemento = item
      lista.appendChild(item)
    })
  }

  function marcar(teste, estado, rotulo) {
    teste.elemento.dataset.estado = estado
    teste.elemento.querySelector('.area-estado').textContent = rotulo
  }

  let executando = false
  async function executar(indices) {
    if (executando) return
    executando = true
    document.querySelectorAll('button').forEach(botao => { botao.disabled = true })
    quadro.style.width = `${document.getElementById('opcao-tela').value}px`
    const idiomaAntes = JSON.parse(localStorage.getItem('dailymind_configuracoes') || '{}').idioma
    let aprovados = 0
    for (const indice of indices) {
      const teste = testes[indice]
      const verificacoes = teste.elemento.querySelector('.area-verificacoes')
      verificacoes.innerHTML = ''
      marcar(teste, 'executando', 'Executando…')
      teste.elemento.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
      let falhas = 0
      const v = (condicao, texto) => {
        const linha = document.createElement('li')
        linha.className = condicao ? 'ok' : 'erro'
        linha.textContent = texto
        verificacoes.appendChild(linha)
        if (!condicao) falhas += 1
      }
      try {
        await teste.executar(v)
      } catch (erro) {
        v(false, erro.message)
      }
      if (falhas) marcar(teste, 'falhou', 'Apresentou problema')
      else { marcar(teste, 'passou', 'Passou'); aprovados += 1 }
    }
    configurarSite({ idioma: idiomaAntes || 'pt-BR' })
    await sair()
    resumo.textContent = `${aprovados} de ${indices.length} teste(s) passaram${aprovados === indices.length ? '.' : ` — ${indices.length - aprovados} apresentaram problema.`}`
    resumo.className = `area-resumo ${aprovados === indices.length ? 'ok' : 'falha'}`
    document.querySelectorAll('button').forEach(botao => { botao.disabled = false })
    executando = false
  }

  document.getElementById('btn-executar').addEventListener('click', () => executar(testes.map((_, indice) => indice)))
  document.getElementById('opcao-tela').addEventListener('change', (evento) => { quadro.style.width = `${evento.target.value}px` })

  desenharLista()
  api('GET', '/testes/ambiente').then(dados => {
    ambiente = dados
    document.getElementById('admin-email').textContent = dados.adminEmail
    document.getElementById('admin-senha').textContent = dados.adminSenha
  })
  window.areaDeTestes = { executarTodos: () => executar(testes.map((_, indice) => indice)), testes }
})()
