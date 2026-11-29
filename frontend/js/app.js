// URL base da API: usa o mesmo computador pela rede local no celular
const URL_API = window.location.port === '8000'
  ? `${window.location.protocol}//${window.location.hostname}:3000/api`
  : '/api'

// Estado do aplicativo
let usuarioAtual = null
let iconeSelecionado = '📌'
let notificacoesAbertas = false
let registroSonoEditando = null
let registroEnergiaEditando = null
let historicoSono = []
let historicoEnergia = []
let imagensPerfilCarregando = 0
let intervaloSugestoes = null
let sugestoesCarregando = false
let proximaSugestaoEm = 120
let sessaoPerfil = 0
let perfilAlteradoLocalmente = false
let fotosPerfilPendentes = { foto_perfil: null, banner_perfil: null }
let filtroTarefas = 'todas'
let configuracoes = {
  tema: 'claro',
  idioma: 'pt-BR',
  fonteMaior: false,
  altoContraste: false,
  reduzirMovimento: false
}

const traducoes = {
  'pt-BR': {
    navInicio: 'Início', navGraficos: 'Gráficos', navLembretes: 'Lembretes', navPerfil: 'Perfil', navConfiguracoes: 'Configurações', voltar: 'Voltar',
    preferencias: 'Preferências', configuracoesTitulo: 'Configurações', configuracoesDescricao: 'Personalize o DailyMind do seu jeito. As escolhas ficam salvas neste dispositivo.',
    aparencia: 'Aparência', aparenciaDescricao: 'Escolha como o DailyMind aparece para você.', tema: 'Tema', temaClaro: 'Claro', temaEscuro: 'Escuro',
    idiomaTitulo: 'Idioma', idiomaDescricao: 'Altere os textos principais da interface.', idioma: 'Idioma',
    acessibilidadeTitulo: 'Acessibilidade', acessibilidadeDescricao: 'Ajustes para deixar a experiência mais confortável.', fonteMaior: 'Fonte maior', fonteMaiorDescricao: 'Aumenta o tamanho dos textos.',
    altoContraste: 'Alto contraste', altoContrasteDescricao: 'Reforça a leitura de textos e bordas.', reduzirMovimento: 'Reduzir movimento', reduzirMovimentoDescricao: 'Diminui transições e animações.', salvoConfiguracoes: 'Preferências salvas.',
    tagline: 'Cuide da sua mente, um dia de cada vez', bomDia: 'Bom dia,', atualizar: 'Atualizar →', entrar: 'Entrar', criarConta: 'Criar Conta', email: 'E-mail', senha: 'Senha', nomeCompleto: 'Nome completo', idadeOpcional: 'Idade (opcional)', ocupacaoOpcional: 'Ocupação (opcional)', criarMinhaConta: 'Criar minha conta', naoTemConta: 'Não tem conta?', jaTemConta: 'Já tem conta?',
    comoVoceEsta: 'Como você está hoje?', humorHoje: 'Humor de hoje', sono: 'Sono', energia: 'Energia', editar: 'Editar', registrar: 'Toque para registrar', lembretesHoje: 'Lembretes de hoje', novo: '+ Novo', sugestoes: '💡 Sugestões para você', sugestoesDescricao: 'Ideias pequenas para cuidar de você no seu ritmo.', atualizarAgora: 'Atualizar agora', atualizarSugestoes: 'Atualizar sugestões', atualizando: 'Atualizando...', proximaEm: 'Próxima em', graficosTitulo: '📊 Seus Gráficos', humor30: 'Humor nos últimos 30 dias', sono30: 'Sono nos últimos 30 dias', energia30: 'Energia nos últimos 30 dias', todosLembretes: '⏰ Todos os Lembretes', nenhumLembrete: 'Nenhum lembrete criado',
    erroGraficos: 'Não foi possível carregar os gráficos agora.',
    meuPerfil: '👤 Meu Perfil', perfilDescricao: 'Suas informações ficam salvas na sua conta.', salvarAlteracoes: 'Salvar alterações', sair: 'Sair da conta', biografia: 'Biografia', ate280: 'Até 280 caracteres', fechar: 'Fechar', confirmar: 'Confirmar', cancelar: 'Cancelar', qualidadePercebida: 'Qualidade percebida', nivelEnergia: 'Nível de energia', horasSono: 'Horas de sono', novoLembrete: 'Novo Lembrete', titulo: 'Título', objetoDeixado: 'Objeto deixado (opcional)', horarioDeixado: 'Que horas deixou? (opcional)', icone: 'Ícone', criarLembrete: 'Criar lembrete',
    nenhumaNotificacao: 'Nenhuma notificação pendente.', notificacoes: 'Notificações', voltarDashboard: 'Voltar', objeto: 'Objeto', horario: 'Horário', lembretePendente: 'Lembrete pendente', tudoEmDia: 'Tudo em dia. Nenhuma notificação pendente.', removerLembrete: 'Remover este lembrete?',
    ritmoDescanso: 'Ritmo de descanso', historicoSono: 'Histórico de sono', ajustarRegistro: 'Ajuste qualquer registro quando precisar.', disposicaoDiaria: 'Disposição diária', historicoEnergia: 'Histórico de energia', verEvolucao: 'Veja a evolução e altere o que foi anotado.', qualidade: 'Qualidade', nenhumSono: 'Nenhum registro de sono ainda.', nenhumaEnergia: 'Nenhum registro de energia ainda.', paraVoce: 'Para você', carregarSugestoes: 'Registre seu humor para ver sugestões', erroSugestoes: 'Não foi possível carregar sugestões agora.', unidadeHoras: ' horas', anos: 'anos', bemVindo: 'Bem-vindo', contaCriada: 'Conta criada com sucesso!', humorAtualizado: 'Humor atualizado', erroHumor: 'Não foi possível registrar seu humor.', sonoAtualizado: 'Registro de sono atualizado!', sonoRegistrado: 'Sono registrado!', energiaAtualizada: 'Registro de energia atualizado!', energiaRegistrada: 'Energia registrada!', lembreteCriado: 'Lembrete criado!', lembreteRemovido: 'Lembrete removido', salvando: 'Salvando...',
    carregando: 'Carregando registros...', semLembretes: 'Nenhum lembrete ainda', naoFoiPossivel: 'Não foi possível carregar as notificações.', erroSessao: 'Sua sessão expirou. Entre novamente para editar o perfil.', salvoAgora: 'Salvo agora', prontoSalvar: 'Pronto para salvar', imagemGrande: 'Cada imagem deve ter no máximo 900 KB.', aguardeImagem: 'Aguarde a imagem terminar de carregar.', naoSalvo: 'Não salvo', semRegistros: 'Nenhum registro de sono ainda.', registradoHoje: 'Registrado hoje', aindaNaoRegistrado: 'Ainda não registrado', sincronizado: 'Sincronizado', alterarBanner: 'Alterar banner', alterarFoto: 'Alterar foto', humorCheckin: 'Um check-in rápido para se escutar.', humorMuda: 'Seu registro pode mudar ao longo do dia.'
  },
  en: {
    navInicio: 'Home', navGraficos: 'Charts', navLembretes: 'Reminders', navPerfil: 'Profile', navConfiguracoes: 'Settings', voltar: 'Back',
    preferencias: 'Preferences', configuracoesTitulo: 'Settings', configuracoesDescricao: 'Personalize DailyMind your way. These choices are saved on this device.',
    aparencia: 'Appearance', aparenciaDescricao: 'Choose how DailyMind looks for you.', tema: 'Theme', temaClaro: 'Light', temaEscuro: 'Dark',
    idiomaTitulo: 'Language', idiomaDescricao: 'Change the main interface language.', idioma: 'Language',
    acessibilidadeTitulo: 'Accessibility', acessibilidadeDescricao: 'Adjust the experience for more comfort.', fonteMaior: 'Larger text', fonteMaiorDescricao: 'Increase text size.',
    altoContraste: 'High contrast', altoContrasteDescricao: 'Strengthen text and border contrast.', reduzirMovimento: 'Reduce motion', reduzirMovimentoDescricao: 'Reduce transitions and animations.', salvoConfiguracoes: 'Preferences saved.',
    tagline: 'Care for your mind, one day at a time', bomDia: 'Good morning,', atualizar: 'Update →', entrar: 'Sign in', criarConta: 'Create account', email: 'Email', senha: 'Password', nomeCompleto: 'Full name', idadeOpcional: 'Age (optional)', ocupacaoOpcional: 'Occupation (optional)', criarMinhaConta: 'Create my account', naoTemConta: 'Do not have an account?', jaTemConta: 'Already have an account?',
    comoVoceEsta: 'How are you feeling today?', humorHoje: 'Today\'s mood', sono: 'Sleep', energia: 'Energy', editar: 'Edit', registrar: 'Tap to record', lembretesHoje: 'Today\'s reminders', novo: '+ New', sugestoes: '💡 Suggestions for you', sugestoesDescricao: 'Small ideas to care for yourself at your own pace.', atualizarAgora: 'Refresh now', atualizarSugestoes: 'Refresh suggestions', atualizando: 'Refreshing...', proximaEm: 'Next in', graficosTitulo: '📊 Your charts', humor30: 'Mood in the last 30 days', sono30: 'Sleep in the last 30 days', energia30: 'Energy in the last 30 days', todosLembretes: '⏰ All reminders', nenhumLembrete: 'No reminders created',
    erroGraficos: 'Charts could not be loaded right now.',
    meuPerfil: '👤 My profile', perfilDescricao: 'Your information is saved to your account.', salvarAlteracoes: 'Save changes', sair: 'Sign out', biografia: 'Bio', ate280: 'Up to 280 characters', fechar: 'Close', confirmar: 'Confirm', cancelar: 'Cancel', qualidadePercebida: 'Perceived quality', nivelEnergia: 'Energy level', horasSono: 'Sleep hours', novoLembrete: 'New reminder', titulo: 'Title', objetoDeixado: 'Object left (optional)', horarioDeixado: 'What time did you leave it? (optional)', icone: 'Icon', criarLembrete: 'Create reminder',
    nenhumaNotificacao: 'No pending notifications.', notificacoes: 'Notifications', voltarDashboard: 'Back', objeto: 'Object', horario: 'Time', lembretePendente: 'Pending reminder', tudoEmDia: 'All clear. No pending notifications.', removerLembrete: 'Remove this reminder?',
    ritmoDescanso: 'Rest rhythm', historicoSono: 'Sleep history', ajustarRegistro: 'Adjust any record whenever you need.', disposicaoDiaria: 'Daily energy', historicoEnergia: 'Energy history', verEvolucao: 'See your progress and update past entries.', qualidade: 'Quality', nenhumSono: 'No sleep records yet.', nenhumaEnergia: 'No energy records yet.', paraVoce: 'For you', carregarSugestoes: 'Record your mood to see suggestions', erroSugestoes: 'Suggestions could not be loaded.', unidadeHoras: ' hours', anos: 'years', bemVindo: 'Welcome', contaCriada: 'Account created successfully!', humorAtualizado: 'Mood updated', erroHumor: 'Your mood could not be saved.', sonoAtualizado: 'Sleep record updated!', sonoRegistrado: 'Sleep recorded!', energiaAtualizada: 'Energy record updated!', energiaRegistrada: 'Energy recorded!', lembreteCriado: 'Reminder created!', lembreteRemovido: 'Reminder removed', salvando: 'Saving...', carregando: 'Loading records...', semLembretes: 'No reminders yet', naoFoiPossivel: 'Notifications could not be loaded.', erroSessao: 'Your session expired. Sign in again to edit your profile.', salvoAgora: 'Saved now', prontoSalvar: 'Ready to save', imagemGrande: 'Each image must be at most 900 KB.', aguardeImagem: 'Wait for the image to finish loading.', naoSalvo: 'Not saved', semRegistros: 'No sleep records yet.', registradoHoje: 'Recorded today', aindaNaoRegistrado: 'Not recorded yet', sincronizado: 'Synced', alterarBanner: 'Change banner', alterarFoto: 'Change photo', humorCheckin: 'A quick check-in to listen to yourself.', humorMuda: 'Your record can change throughout the day.'
  },
  es: {
    navInicio: 'Inicio', navGraficos: 'Gráficos', navLembretes: 'Recordatorios', navPerfil: 'Perfil', navConfiguracoes: 'Configuración', voltar: 'Volver',
    preferencias: 'Preferencias', configuracoesTitulo: 'Configuración', configuracoesDescricao: 'Personaliza DailyMind. Estas opciones se guardan en este dispositivo.',
    aparencia: 'Apariencia', aparenciaDescricao: 'Elige cómo se muestra DailyMind.', tema: 'Tema', temaClaro: 'Claro', temaEscuro: 'Oscuro',
    idiomaTitulo: 'Idioma', idiomaDescricao: 'Cambia el idioma principal de la interfaz.', idioma: 'Idioma',
    acessibilidadeTitulo: 'Accesibilidad', acessibilidadeDescricao: 'Ajustes para una experiencia más cómoda.', fonteMaior: 'Texto más grande', fonteMaiorDescricao: 'Aumenta el tamaño del texto.',
    altoContraste: 'Alto contraste', altoContrasteDescricao: 'Refuerza el contraste de textos y bordes.', reduzirMovimento: 'Reducir movimiento', reduzirMovimentoDescricao: 'Reduce transiciones y animaciones.', salvoConfiguracoes: 'Preferencias guardadas.',
    tagline: 'Cuida tu mente, un día a la vez', bomDia: 'Buenos días,', atualizar: 'Actualizar →', entrar: 'Entrar', criarConta: 'Crear cuenta', email: 'Correo electrónico', senha: 'Contraseña', nomeCompleto: 'Nombre completo', idadeOpcional: 'Edad (opcional)', ocupacaoOpcional: 'Ocupación (opcional)', criarMinhaConta: 'Crear mi cuenta', naoTemConta: '¿No tienes una cuenta?', jaTemConta: '¿Ya tienes una cuenta?',
    comoVoceEsta: '¿Cómo te sientes hoy?', humorHoje: 'Estado de ánimo de hoy', sono: 'Sueño', energia: 'Energía', editar: 'Editar', registrar: 'Toca para registrar', lembretesHoje: 'Recordatorios de hoy', novo: '+ Nuevo', sugestoes: '💡 Sugerencias para ti', sugestoesDescricao: 'Ideas pequeñas para cuidarte a tu ritmo.', atualizarAgora: 'Actualizar ahora', atualizarSugestoes: 'Actualizar sugerencias', atualizando: 'Actualizando...', proximaEm: 'Siguiente en', graficosTitulo: '📊 Tus gráficos', humor30: 'Ánimo en los últimos 30 días', sono30: 'Sueño en los últimos 30 días', energia30: 'Energía en los últimos 30 días', todosLembretes: '⏰ Todos los recordatorios', nenhumLembrete: 'No hay recordatorios creados',
    erroGraficos: 'No se pudieron cargar los gráficos ahora.',
    meuPerfil: '👤 Mi perfil', perfilDescricao: 'Tu información se guarda en tu cuenta.', salvarAlteracoes: 'Guardar cambios', sair: 'Cerrar sesión', biografia: 'Biografía', ate280: 'Hasta 280 caracteres', fechar: 'Cerrar', confirmar: 'Confirmar', cancelar: 'Cancelar', qualidadePercebida: 'Calidad percibida', nivelEnergia: 'Nivel de energía', horasSono: 'Horas de sueño', novoLembrete: 'Nuevo recordatorio', titulo: 'Título', objetoDeixado: 'Objeto dejado (opcional)', horarioDeixado: '¿A qué hora lo dejaste? (opcional)', icone: 'Icono', criarLembrete: 'Crear recordatorio',
    nenhumaNotificacao: 'No hay notificaciones pendientes.', notificacoes: 'Notificaciones', voltarDashboard: 'Volver', objeto: 'Objeto', horario: 'Horario', lembretePendente: 'Recordatorio pendiente', tudoEmDia: 'Todo al día. No hay notificaciones pendientes.', removerLembrete: '¿Eliminar este recordatorio?',
    ritmoDescanso: 'Ritmo de descanso', historicoSono: 'Historial de sueño', ajustarRegistro: 'Ajusta cualquier registro cuando lo necesites.', disposicaoDiaria: 'Disposición diaria', historicoEnergia: 'Historial de energía', verEvolucao: 'Mira tu evolución y actualiza tus registros.', qualidade: 'Calidad', nenhumSono: 'Aún no hay registros de sueño.', nenhumaEnergia: 'Aún no hay registros de energía.', paraVoce: 'Para ti', carregarSugestoes: 'Registra tu ánimo para ver sugerencias', erroSugestoes: 'No se pudieron cargar las sugerencias.', unidadeHoras: ' horas', anos: 'años', bemVindo: 'Bienvenido', contaCriada: '¡Cuenta creada!', humorAtualizado: 'Ánimo actualizado', erroHumor: 'No se pudo guardar tu ánimo.', sonoAtualizado: '¡Registro de sueño actualizado!', sonoRegistrado: '¡Sueño registrado!', energiaAtualizada: '¡Registro de energia actualizado!', energiaRegistrada: '¡Energía registrada!', lembreteCriado: '¡Recordatorio creado!', lembreteRemovido: 'Recordatorio eliminado', salvando: 'Guardando...', carregando: 'Cargando registros...', semLembretes: 'Aún no hay recordatorios', naoFoiPossivel: 'No se pudieron cargar las notificaciones.', erroSessao: 'Tu sesión expiró. Entra de nuevo para editar tu perfil.', salvoAgora: 'Guardado ahora', prontoSalvar: 'Listo para guardar', imagemGrande: 'Cada imagen debe pesar como máximo 900 KB.', aguardeImagem: 'Espera a que la imagen termine de cargar.', naoSalvo: 'No guardado', semRegistros: 'Aún no hay registros de sueño.', registradoHoje: 'Registrado hoy', aindaNaoRegistrado: 'Aún no registrado', sincronizado: 'Sincronizado', alterarBanner: 'Cambiar banner', alterarFoto: 'Cambiar foto', humorCheckin: 'Un check-in rápido para escucharte.', humorMuda: 'Tu registro puede cambiar durante el día.'
  }
}

const traducoesComplementares = {
  'pt-BR': {
    documentTitulo: 'DailyMind - Cuide da sua mente', heroTitulo: 'Seu espaço leve para perceber o que você precisa.', heroDescricao: 'Acompanhe humor, sono, energia e lembretes com uma rotina mais gentil, clara e útil para o seu dia.',
    humor: 'Humor', humorFeatureDescricao: 'Registre como você está em poucos segundos.', sonoFeatureDescricao: 'Veja seu descanso e o impacto no seu ritmo.', energiaFeatureDescricao: 'Monitore o nível de disposição ao longo do dia.',
    recupereRitmo: 'Recupere seu ritmo', combustivelHoje: 'Seu combustível de hoje', perfilPadrao: 'Seu perfil, do seu jeito', nomeObrigatorio: 'Informe o nome para salvar o perfil.', campoMuitoLongo: 'Um ou mais campos ultrapassam o limite de caracteres.', erroImagem: 'Não foi possível concluir esta ação.',
    saudacao: 'Olá,', roleUsuario: 'Usuário', metricRegistrosNumero: '+1.200', carregandoImagem: 'Carregando imagem...', sonoResumo: 'de sono', energiaResumo: 'de energia',
    metricRegistros: 'registros', metricDias: '7 dias', metricAcompanhamento: 'de acompanhamento', metricAcolhimento: 'focado em acolhimento',
    idadePlaceholder: 'Idade', ocupacaoPlaceholder: 'Ex: Estudante', abrirNotificacoes: 'Abrir notificações', fecharNotificacoes: 'Fechar notificações',
    painelAdmin: 'Painel Admin', painel: 'Painel', areaAdministrativa: 'Área administrativa', distribuicaoHumor: 'Distribuição de humor', cadastrosPorMes: 'Cadastros por mês',
    relatorios: 'Relatórios', relatoriosDescricao: 'Engajamento e uso em um intervalo de datas.', filtrar: 'Filtrar', exportarCsv: 'Exportar CSV',
    buscarPlaceholder: 'Buscar por nome ou e-mail', buscar: 'Buscar', colunaNome: 'Nome', colunaEmail: 'E-mail', colunaPerfil: 'Perfil', colunaStatus: 'Status', colunaAcoes: 'Ações',
    nome: 'Nome', bannerPerfil: 'Banner do perfil', biografiaPlaceholder: 'Conte um pouco sobre você...', perfilSalvo: 'Perfil salvo', perfilSalvoDescricao: 'Suas alterações foram confirmadas e já estão na sua conta.', entendi: 'Entendi',
    checkinEmocional: 'Check-in emocional', semRespostaCerta: 'Não existe resposta certa. Escolha o que mais combina com agora.', sonoDescricaoModal: 'Conte como foi sua noite, sem cobrança.', energiaDescricaoModal: 'Registre sua disposição real para o dia.',
    noLimite: 'No limite', cheioEnergia: 'Cheio de energia', lembreteTituloPlaceholder: 'Ex: Beber água', lembreteObjetoPlaceholder: 'Ex: Chaves, celular',
    humorPergunta: 'Como você está?', humorEscolha: 'Escolha uma opção para registrar seu momento.', usuarioPadrao: 'Usuário', manifestDescricao: 'Registro diário de humor, sono, energia, lembretes e autocuidado.',
    cadastrosAtivos: 'cadastros ativos', registros30Dias: 'registros em 30 dias', mediaSono: 'Média de sono', ultimos30Dias: 'últimos 30 dias', mediaGeral: 'média geral',
    usuarios: 'Usuários', usuariosNovos: 'Usuários novos', registrosHumor: 'Registros de humor', engajamento: 'Engajamento', atividadeRecente: 'Atividade recente', semRegistrosIntervalo: 'Nenhum registro no intervalo informado.',
    erroCarregarUsuarios: 'Não foi possível carregar os usuários.', adminRole: 'Admin', ativo: 'Ativo', inativo: 'Inativo', desativar: 'Desativar', ativar: 'Ativar', excluir: 'Excluir',
    statusAtualizado: 'Status atualizado.', erroAtualizarStatus: 'Não foi possível atualizar o status.', confirmarExclusaoUsuario: 'Deseja realmente excluir este usuário?', usuarioRemovido: 'Usuário removido.', erroExcluirUsuario: 'Não foi possível excluir o usuário.',
    csvIndicador: 'indicador', csvValor: 'valor', csvUsuariosNovos: 'usuarios_novos', csvRegistrosHumor: 'registros_humor', csvEngajamentoTotal: 'engajamento_total', csvNomeArquivo: 'relatorio_dailymind.csv',
    semHumorGrafico: 'Nenhum registro de humor salvo ainda.', semSonoGrafico: 'Nenhum registro de sono salvo ainda.', semEnergiaGrafico: 'Nenhum registro de energia salvo ainda.',
    erroSalvarPerfil: 'Não foi possível salvar o perfil.', acaoFalhou: 'Não foi possível concluir a ação', conexaoFalhou: 'Não foi possível conectar ao DailyMind.',
    offlinePendente: 'Registro salvo neste dispositivo. Enviaremos quando houver conexão.',
    nomeTamanho: 'Nome deve ter entre 3 e 100 caracteres.', nomeTamanhoArtigo: 'O nome deve ter entre 3 e 100 caracteres.', emailInvalido: 'E-mail inválido.', senhaTamanho: 'A senha deve ter entre 8 e 128 caracteres.',
    idadeIntervalo: 'A idade deve estar entre 1 e 150 anos.', ocupacaoTamanho: 'A ocupação pode ter no máximo 100 caracteres.', bioTamanho: 'A biografia pode ter no máximo 280 caracteres.', emailCadastrado: 'E-mail já cadastrado.',
    emailSenhaObrigatorios: 'E-mail e senha são obrigatórios.', credenciaisInvalidas: 'E-mail ou senha incorretos.', contaDesativada: 'Esta conta está desativada.', loginSucesso: 'Login realizado com sucesso!', sessaoEncerrada: 'Sessão encerrada.',
    usuarioNaoEncontrado: 'Usuário não encontrado.', idUsuarioObrigatorio: 'ID do usuário é obrigatório.', perfilAtualizado: 'Perfil atualizado!', autenticacaoNecessaria: 'Autenticação necessária.', sessaoInvalida: 'Sessão inválida ou expirada.',
    acessoNegado: 'Você não tem acesso a estes dados.', idUsuarioInvalido: 'ID de usuário inválido.', schemaStatus: 'O schema atual não permite alterar perfil ou status de contas.', naoPodeDesativarPropriaConta: 'Você não pode desativar sua própria conta de administrador.',
    semCampoValidoStatus: 'Informe ao menos um campo válido para atualizar o status.', statusUsuarioAtualizado: 'Status do usuário atualizado.', naoPodeExcluirPropriaConta: 'Você não pode excluir sua própria conta.', usuarioRemovidoSucesso: 'Usuário removido com sucesso.',
    humorObrigatorio: 'Usuário e humor são obrigatórios.', humorInvalido: 'Humor inválido.', humorRegistrado: 'Humor registrado!', registroHumorNaoEncontrado: 'Registro de humor não encontrado.', humorRemovido: 'Humor removido!',
    sonoObrigatorio: 'Usuário e horas de sono são obrigatórios.', horasSonoIntervalo: 'Horas de sono devem ser entre 0 e 24.', qualidadeIntervalo: 'Qualidade deve ser entre 1 e 5.', registroSonoNaoEncontrado: 'Registro de sono não encontrado.', sonoRemovido: 'Sono removido!',
    energiaObrigatorio: 'Usuário e nível de energia são obrigatórios.', nivelEnergiaIntervalo: 'Nível de energia deve ser entre 1 e 10.', registroEnergiaNaoEncontrado: 'Registro de energia não encontrado.', energiaRemovida: 'Energia removida!',
    tituloLembreteTamanho: 'O título deve ter entre 1 e 150 caracteres.', iconeInvalido: 'Ícone inválido.', descricaoTipoTexto: 'A descrição deve ser um texto.', descricaoTamanho: 'A descrição deve ter no máximo 1000 caracteres.',
    informeCampoAtualizar: 'Informe ao menos um campo para atualizar.', lembreteNaoEncontrado: 'Lembrete não encontrado.', lembreteAtualizado: 'Lembrete atualizado!', lembreteConcluido: 'Lembrete concluído!', lembreteReaberto: 'Lembrete reaberto!', usuarioObrigatorio: 'Usuário obrigatório.',
    tituloTamanho200: 'O título deve ter entre 1 e 200 caracteres.', usuarioTituloDatasObrigatorios: 'Usuário, título, data de início e data de fim são obrigatórios.', dataTerminoPosterior: 'A data de término deve ser posterior à data de início.',
    metaCriada: 'Meta criada com sucesso!', metaNaoEncontrada: 'Meta não encontrada.', metaAtualizada: 'Meta atualizada com sucesso!', progressoIntervalo: 'Progresso deve ser um número entre 0 e 100.', progressoAtualizado: 'Progresso atualizado com sucesso!',
    metaConcluida: 'Meta concluída!', metaRemovida: 'Meta removida com sucesso!', tarefaObrigatorio: 'Usuário e título são obrigatórios.', tarefaCriada: 'Tarefa criada com sucesso!', tarefaNaoEncontrada: 'Tarefa não encontrada.',
    tarefaConcluida: 'Tarefa concluída!', tarefaReaberta: 'Tarefa reaberta!', tarefaAtualizada: 'Tarefa atualizada com sucesso!', tarefaRemovida: 'Tarefa removida com sucesso!'
  },
  en: {
    documentTitulo: 'DailyMind - Care for your mind', heroTitulo: 'A gentle space to notice what you need.', heroDescricao: 'Track mood, sleep, energy and reminders with a gentler, clearer routine that helps your day.',
    humor: 'Mood', humorFeatureDescricao: 'Record how you feel in seconds.', sonoFeatureDescricao: 'See your rest and how it affects your rhythm.', energiaFeatureDescricao: 'Track your energy levels throughout the day.',
    recupereRitmo: 'Get back into your rhythm', combustivelHoje: 'Today’s fuel', perfilPadrao: 'Your profile, your way', nomeObrigatorio: 'Enter a name to save the profile.', campoMuitoLongo: 'One or more fields exceed the character limit.', erroImagem: 'This action could not be completed.',
    saudacao: 'Hello,', roleUsuario: 'User', metricRegistrosNumero: '+1,200', carregandoImagem: 'Loading image...', sonoResumo: 'of sleep', energiaResumo: 'of energy',
    metricRegistros: 'records', metricDias: '7 days', metricAcompanhamento: 'of tracking', metricAcolhimento: 'focused on care',
    idadePlaceholder: 'Age', ocupacaoPlaceholder: 'E.g.: Student', abrirNotificacoes: 'Open notifications', fecharNotificacoes: 'Close notifications',
    painelAdmin: 'Admin panel', painel: 'Panel', areaAdministrativa: 'Administrative area', distribuicaoHumor: 'Mood distribution', cadastrosPorMes: 'Sign-ups by month',
    relatorios: 'Reports', relatoriosDescricao: 'Engagement and usage over a date range.', filtrar: 'Filter', exportarCsv: 'Export CSV',
    buscarPlaceholder: 'Search by name or email', buscar: 'Search', colunaNome: 'Name', colunaEmail: 'Email', colunaPerfil: 'Profile', colunaStatus: 'Status', colunaAcoes: 'Actions',
    nome: 'Name', bannerPerfil: 'Profile banner', biografiaPlaceholder: 'Tell us a little about yourself...', perfilSalvo: 'Profile saved', perfilSalvoDescricao: 'Your changes were confirmed and are now in your account.', entendi: 'Got it',
    checkinEmocional: 'Emotional check-in', semRespostaCerta: 'There is no right answer. Choose what feels most like now.', sonoDescricaoModal: 'Tell us how your night went, without pressure.', energiaDescricaoModal: 'Record how energetic you really feel today.',
    noLimite: 'Running low', cheioEnergia: 'Full of energy', lembreteTituloPlaceholder: 'E.g.: Drink water', lembreteObjetoPlaceholder: 'E.g.: Keys, phone',
    humorPergunta: 'How are you?', humorEscolha: 'Choose an option to record this moment.', usuarioPadrao: 'User', manifestDescricao: 'Daily log of mood, sleep, energy, reminders and self-care.',
    cadastrosAtivos: 'active accounts', registros30Dias: 'records in 30 days', mediaSono: 'Average sleep', ultimos30Dias: 'last 30 days', mediaGeral: 'overall average',
    usuarios: 'Users', usuariosNovos: 'New users', registrosHumor: 'Mood records', engajamento: 'Engagement', atividadeRecente: 'Recent activity', semRegistrosIntervalo: 'No records in the selected period.',
    erroCarregarUsuarios: 'Users could not be loaded.', adminRole: 'Admin', ativo: 'Active', inativo: 'Inactive', desativar: 'Deactivate', ativar: 'Activate', excluir: 'Delete',
    statusAtualizado: 'Status updated.', erroAtualizarStatus: 'The status could not be updated.', confirmarExclusaoUsuario: 'Do you really want to delete this user?', usuarioRemovido: 'User removed.', erroExcluirUsuario: 'The user could not be deleted.',
    csvIndicador: 'metric', csvValor: 'value', csvUsuariosNovos: 'new_users', csvRegistrosHumor: 'mood_records', csvEngajamentoTotal: 'engagement_total', csvNomeArquivo: 'dailymind_report.csv',
    semHumorGrafico: 'No mood records saved yet.', semSonoGrafico: 'No sleep records saved yet.', semEnergiaGrafico: 'No energy records saved yet.',
    erroSalvarPerfil: 'The profile could not be saved.', acaoFalhou: 'The action could not be completed', conexaoFalhou: 'Could not connect to DailyMind.',
    offlinePendente: 'Saved on this device. We will send it when you are back online.',
    nomeTamanho: 'Name must be between 3 and 100 characters.', nomeTamanhoArtigo: 'Name must be between 3 and 100 characters.', emailInvalido: 'Invalid email.', senhaTamanho: 'Password must be between 8 and 128 characters.',
    idadeIntervalo: 'Age must be between 1 and 150.', ocupacaoTamanho: 'Occupation can have at most 100 characters.', bioTamanho: 'Bio can have at most 280 characters.', emailCadastrado: 'Email already registered.',
    emailSenhaObrigatorios: 'Email and password are required.', credenciaisInvalidas: 'Incorrect email or password.', contaDesativada: 'This account is deactivated.', loginSucesso: 'Signed in successfully!', sessaoEncerrada: 'Session closed.',
    usuarioNaoEncontrado: 'User not found.', idUsuarioObrigatorio: 'User ID is required.', perfilAtualizado: 'Profile updated!', autenticacaoNecessaria: 'Authentication required.', sessaoInvalida: 'Session invalid or expired.',
    acessoNegado: 'You do not have access to this data.', idUsuarioInvalido: 'Invalid user ID.', schemaStatus: 'The current schema does not allow changing account profiles or statuses.', naoPodeDesativarPropriaConta: 'You cannot deactivate your own admin account.',
    semCampoValidoStatus: 'Provide at least one valid field to update the status.', statusUsuarioAtualizado: 'User status updated.', naoPodeExcluirPropriaConta: 'You cannot delete your own account.', usuarioRemovidoSucesso: 'User removed successfully.',
    humorObrigatorio: 'User and mood are required.', humorInvalido: 'Invalid mood.', humorRegistrado: 'Mood recorded!', registroHumorNaoEncontrado: 'Mood record not found.', humorRemovido: 'Mood removed!',
    sonoObrigatorio: 'User and sleep hours are required.', horasSonoIntervalo: 'Sleep hours must be between 0 and 24.', qualidadeIntervalo: 'Quality must be between 1 and 5.', registroSonoNaoEncontrado: 'Sleep record not found.', sonoRemovido: 'Sleep record removed!',
    energiaObrigatorio: 'User and energy level are required.', nivelEnergiaIntervalo: 'Energy level must be between 1 and 10.', registroEnergiaNaoEncontrado: 'Energy record not found.', energiaRemovida: 'Energy record removed!',
    tituloLembreteTamanho: 'Title must be between 1 and 150 characters.', iconeInvalido: 'Invalid icon.', descricaoTipoTexto: 'Description must be text.', descricaoTamanho: 'Description can have at most 1000 characters.',
    informeCampoAtualizar: 'Provide at least one field to update.', lembreteNaoEncontrado: 'Reminder not found.', lembreteAtualizado: 'Reminder updated!', lembreteConcluido: 'Reminder completed!', lembreteReaberto: 'Reminder reopened!', usuarioObrigatorio: 'User is required.',
    tituloTamanho200: 'Title must be between 1 and 200 characters.', usuarioTituloDatasObrigatorios: 'User, title, start date and end date are required.', dataTerminoPosterior: 'The end date must be after the start date.',
    metaCriada: 'Goal created successfully!', metaNaoEncontrada: 'Goal not found.', metaAtualizada: 'Goal updated successfully!', progressoIntervalo: 'Progress must be a number between 0 and 100.', progressoAtualizado: 'Progress updated successfully!',
    metaConcluida: 'Goal completed!', metaRemovida: 'Goal removed successfully!', tarefaObrigatorio: 'User and title are required.', tarefaCriada: 'Task created successfully!', tarefaNaoEncontrada: 'Task not found.',
    tarefaConcluida: 'Task completed!', tarefaReaberta: 'Task reopened!', tarefaAtualizada: 'Task updated successfully!', tarefaRemovida: 'Task removed successfully!'
  },
  es: {
    documentTitulo: 'DailyMind - Cuida tu mente', heroTitulo: 'Un espacio ligero para descubrir lo que necesitas.', heroDescricao: 'Registra tu ánimo, sueño, energía y recordatorios con una rutina más amable, clara y útil para tu día.',
    humor: 'Ánimo', humorFeatureDescricao: 'Registra cómo te sientes en segundos.', sonoFeatureDescricao: 'Observa tu descanso y su impacto en tu ritmo.', energiaFeatureDescricao: 'Controla tu nivel de energía durante el día.',
    recupereRitmo: 'Recupera tu ritmo', combustivelHoje: 'Tu energía de hoy', perfilPadrao: 'Tu perfil, a tu manera', nomeObrigatorio: 'Introduce un nombre para guardar el perfil.', campoMuitoLongo: 'Uno o más campos superan el límite de caracteres.', erroImagem: 'No se pudo completar esta acción.',
    saudacao: 'Hola,', roleUsuario: 'Usuario', metricRegistrosNumero: '+1.200', carregandoImagem: 'Cargando imagen...', sonoResumo: 'de sueño', energiaResumo: 'de energía',
    metricRegistros: 'registros', metricDias: '7 días', metricAcompanhamento: 'de seguimiento', metricAcolhimento: 'centrado en el cuidado',
    idadePlaceholder: 'Edad', ocupacaoPlaceholder: 'Ej.: Estudiante', abrirNotificacoes: 'Abrir notificaciones', fecharNotificacoes: 'Cerrar notificaciones',
    painelAdmin: 'Panel de administración', painel: 'Panel', areaAdministrativa: 'Área administrativa', distribuicaoHumor: 'Distribución del ánimo', cadastrosPorMes: 'Registros por mes',
    relatorios: 'Informes', relatoriosDescricao: 'Compromiso y uso en un rango de fechas.', filtrar: 'Filtrar', exportarCsv: 'Exportar CSV',
    buscarPlaceholder: 'Buscar por nombre o correo electrónico', buscar: 'Buscar', colunaNome: 'Nombre', colunaEmail: 'Correo electrónico', colunaPerfil: 'Perfil', colunaStatus: 'Estado', colunaAcoes: 'Acciones',
    nome: 'Nombre', bannerPerfil: 'Banner del perfil', biografiaPlaceholder: 'Cuéntanos algo sobre ti...', perfilSalvo: 'Perfil guardado', perfilSalvoDescricao: 'Tus cambios se confirmaron y ya están en tu cuenta.', entendi: 'Entendido',
    checkinEmocional: 'Registro emocional', semRespostaCerta: 'No hay una respuesta correcta. Elige lo que encaje mejor ahora.', sonoDescricaoModal: 'Cuéntanos cómo fue tu noche, sin presión.', energiaDescricaoModal: 'Registra cómo de energía te sientes hoy.',
    noLimite: 'Al límite', cheioEnergia: 'Con energía', lembreteTituloPlaceholder: 'Ej.: Beber agua', lembreteObjetoPlaceholder: 'Ej.: Llaves, teléfono',
    humorPergunta: '¿Cómo estás?', humorEscolha: 'Elige una opción para registrar tu momento.', usuarioPadrao: 'Usuario', manifestDescricao: 'Registro diario de ánimo, sueño, energía, recordatorios y autocuidado.',
    cadastrosAtivos: 'cuentas activas', registros30Dias: 'registros en 30 días', mediaSono: 'Promedio de sueño', ultimos30Dias: 'últimos 30 días', mediaGeral: 'promedio general',
    usuarios: 'Usuarios', usuariosNovos: 'Usuarios nuevos', registrosHumor: 'Registros de ánimo', engajamento: 'Compromiso', atividadeRecente: 'Actividad reciente', semRegistrosIntervalo: 'No hay registros en el período indicado.',
    erroCarregarUsuarios: 'No se pudieron cargar los usuarios.', adminRole: 'Administrador', ativo: 'Activo', inativo: 'Inactivo', desativar: 'Desactivar', ativar: 'Activar', excluir: 'Eliminar',
    statusAtualizado: 'Estado actualizado.', erroAtualizarStatus: 'No se pudo actualizar el estado.', confirmarExclusaoUsuario: '¿Seguro que quieres eliminar este usuario?', usuarioRemovido: 'Usuario eliminado.', erroExcluirUsuario: 'No se pudo eliminar el usuario.',
    csvIndicador: 'indicador', csvValor: 'valor', csvUsuariosNovos: 'usuarios_nuevos', csvRegistrosHumor: 'registros_animo', csvEngajamentoTotal: 'compromiso_total', csvNomeArquivo: 'informe_dailymind.csv',
    semHumorGrafico: 'Aún no hay registros de ánimo.', semSonoGrafico: 'Aún no hay registros de sueño.', semEnergiaGrafico: 'Aún no hay registros de energía.',
    erroSalvarPerfil: 'No se pudo guardar el perfil.', acaoFalhou: 'No se pudo completar la acción', conexaoFalhou: 'No se pudo conectar con DailyMind.',
    offlinePendente: 'Guardado en este dispositivo. Lo enviaremos cuando haya conexión.',
    nomeTamanho: 'El nombre debe tener entre 3 y 100 caracteres.', nomeTamanhoArtigo: 'El nombre debe tener entre 3 y 100 caracteres.', emailInvalido: 'Correo electrónico no válido.', senhaTamanho: 'La contraseña debe tener entre 8 y 128 caracteres.',
    idadeIntervalo: 'La edad debe estar entre 1 y 150 años.', ocupacaoTamanho: 'La ocupación puede tener como máximo 100 caracteres.', bioTamanho: 'La biografía puede tener como máximo 280 caracteres.', emailCadastrado: 'El correo electrónico ya está registrado.',
    emailSenhaObrigatorios: 'El correo electrónico y la contraseña son obligatorios.', credenciaisInvalidas: 'Correo electrónico o contraseña incorrectos.', contaDesativada: 'Esta cuenta está desactivada.', loginSucesso: '¡Sesión iniciada correctamente!', sessaoEncerrada: 'Sesión cerrada.',
    usuarioNaoEncontrado: 'Usuario no encontrado.', idUsuarioObrigatorio: 'El ID del usuario es obligatorio.', perfilAtualizado: '¡Perfil actualizado!', autenticacaoNecessaria: 'Se requiere autenticación.', sessaoInvalida: 'Sesión no válida o caducada.',
    acessoNegado: 'No tienes acceso a estos datos.', idUsuarioInvalido: 'ID de usuario no válido.', schemaStatus: 'El esquema actual no permite cambiar perfiles ni estados de cuentas.', naoPodeDesativarPropriaConta: 'No puedes desactivar tu propia cuenta de administrador.',
    semCampoValidoStatus: 'Indica al menos un campo válido para actualizar el estado.', statusUsuarioAtualizado: 'Estado del usuario actualizado.', naoPodeExcluirPropriaConta: 'No puedes eliminar tu propia cuenta.', usuarioRemovidoSucesso: 'Usuario eliminado correctamente.',
    humorObrigatorio: 'El usuario y el ánimo son obligatorios.', humorInvalido: 'Ánimo no válido.', humorRegistrado: '¡Ánimo registrado!', registroHumorNaoEncontrado: 'No se encontró el registro de ánimo.', humorRemovido: '¡Ánimo eliminado!',
    sonoObrigatorio: 'El usuario y las horas de sueño son obligatorios.', horasSonoIntervalo: 'Las horas de sueño deben estar entre 0 y 24.', qualidadeIntervalo: 'La calidad debe estar entre 1 y 5.', registroSonoNaoEncontrado: 'No se encontró el registro de sueño.', sonoRemovido: '¡Registro de sueño eliminado!',
    energiaObrigatorio: 'El usuario y el nivel de energía son obligatorios.', nivelEnergiaIntervalo: 'El nivel de energía debe estar entre 1 y 10.', registroEnergiaNaoEncontrado: 'No se encontró el registro de energía.', energiaRemovida: '¡Registro de energía eliminado!',
    tituloLembreteTamanho: 'El título debe tener entre 1 y 150 caracteres.', iconeInvalido: 'Icono no válido.', descricaoTipoTexto: 'La descripción debe ser un texto.', descricaoTamanho: 'La descripción puede tener como máximo 1000 caracteres.',
    informeCampoAtualizar: 'Indica al menos un campo para actualizar.', lembreteNaoEncontrado: 'No se encontró el recordatorio.', lembreteAtualizado: '¡Recordatorio actualizado!', lembreteConcluido: '¡Recordatorio completado!', lembreteReaberto: '¡Recordatorio reabierto!', usuarioObrigatorio: 'El usuario es obligatorio.',
    tituloTamanho200: 'El título debe tener entre 1 y 200 caracteres.', usuarioTituloDatasObrigatorios: 'El usuario, el título, la fecha de inicio y la fecha de fin son obligatorios.', dataTerminoPosterior: 'La fecha de fin debe ser posterior a la fecha de inicio.',
    metaCriada: '¡Meta creada correctamente!', metaNaoEncontrada: 'No se encontró la meta.', metaAtualizada: '¡Meta actualizada correctamente!', progressoIntervalo: 'El progreso debe ser un número entre 0 y 100.', progressoAtualizado: '¡Progreso actualizado correctamente!',
    metaConcluida: '¡Meta completada!', metaRemovida: '¡Meta eliminada correctamente!', tarefaObrigatorio: 'El usuario y el título son obligatorios.', tarefaCriada: '¡Tarea creada correctamente!', tarefaNaoEncontrada: 'No se encontró la tarea.',
    tarefaConcluida: '¡Tarea completada!', tarefaReaberta: '¡Tarea reabierta!', tarefaAtualizada: '¡Tarea actualizada correctamente!', tarefaRemovida: '¡Tarea eliminada correctamente!'
  }
}

// Textos da área administrativa.
const traducoesAdmin = {
  'pt-BR': {
    adminSubtitulo: 'Acompanhe quem usa o DailyMind e como as pessoas estão se sentindo.',
    dataInicial: 'Data inicial',
    dataFinal: 'Data final',
    usuariosCadastrados: 'Usuários cadastrados',
    novosNoPeriodo: '{n} novos no período',
    usuariosAtivos: 'Usuários ativos',
    acessosNoPeriodo: '{n} acessos no período',
    emocaoMaisUsada: 'Emoção mais usada',
    percentualRegistrosHumor: '{n}% dos registros de humor',
    semHumorPeriodo: 'Nenhum registro de humor no período.',
    noPeriodo: 'no período',
    energiaMedia: 'Energia média',
    semDadosPeriodo: 'sem dados no período',
    registrosContagem: '{n} registros',
    pessoasContagem: '{n} pessoas',
    atividadeDiaria: 'Atividade diária',
    atividadeDescricao: 'Acessos, pessoas ativas e registros feitos por dia.',
    serieAcessos: 'Acessos',
    semAtividadePeriodo: 'Nenhuma atividade no período.',
    colunaUsuario: 'Usuário',
    colunaCadastro: 'Cadastro',
    colunaUltimoAcesso: 'Último acesso',
    colunaAcessos: 'Acessos',
    colunaRegistros: 'Registros',
    colunaEmocao: 'Emoção mais usada',
    nuncaAcessou: 'Ainda não entrou',
    nenhumUsuarioEncontrado: 'Nenhum usuário encontrado.',
    usuariosEncontrados: '{n} usuários',
    paginaDe: 'Página {pagina} de {total}',
    anterior: 'Anterior',
    proxima: 'Próxima',
    confirmarExclusaoUsuarioNome: 'Excluir a conta de {nome}? Todos os registros dessa pessoa serão apagados.',
    erroCarregarPainel: 'Não foi possível carregar o painel.',
    periodoInvalido: 'Período inválido.',
    contaAdminProtegida: 'A conta administradora não pode ser alterada pelo painel.',
    acessoRestritoAdmin: 'Acesso restrito ao painel administrativo.',
    csvDia: 'Dia',
    csvIndicador: 'Indicador',
    csvValor: 'Valor',
    csvNomeArquivo: 'relatorio_dailymind.csv'
  },
  en: {
    adminSubtitulo: 'See who uses DailyMind and how people are feeling.',
    dataInicial: 'Start date',
    dataFinal: 'End date',
    usuariosCadastrados: 'Registered users',
    novosNoPeriodo: '{n} new in this period',
    usuariosAtivos: 'Active users',
    acessosNoPeriodo: '{n} sign-ins in this period',
    emocaoMaisUsada: 'Most used emotion',
    percentualRegistrosHumor: '{n}% of mood records',
    semHumorPeriodo: 'No mood records in this period.',
    noPeriodo: 'in this period',
    energiaMedia: 'Average energy',
    semDadosPeriodo: 'no data in this period',
    registrosContagem: '{n} records',
    pessoasContagem: '{n} people',
    atividadeDiaria: 'Daily activity',
    atividadeDescricao: 'Sign-ins, active people and records per day.',
    serieAcessos: 'Sign-ins',
    semAtividadePeriodo: 'No activity in this period.',
    colunaUsuario: 'User',
    colunaCadastro: 'Signed up',
    colunaUltimoAcesso: 'Last sign-in',
    colunaAcessos: 'Sign-ins',
    colunaRegistros: 'Records',
    colunaEmocao: 'Most used emotion',
    nuncaAcessou: 'Never signed in',
    nenhumUsuarioEncontrado: 'No users found.',
    usuariosEncontrados: '{n} users',
    paginaDe: 'Page {pagina} of {total}',
    anterior: 'Previous',
    proxima: 'Next',
    confirmarExclusaoUsuarioNome: 'Delete the account of {nome}? All of their records will be erased.',
    erroCarregarPainel: 'The panel could not be loaded.',
    periodoInvalido: 'Invalid period.',
    contaAdminProtegida: 'The administrator account cannot be changed from the panel.',
    acessoRestritoAdmin: 'Access restricted to the admin panel.',
    csvDia: 'Day',
    csvIndicador: 'Indicator',
    csvValor: 'Value',
    csvNomeArquivo: 'dailymind_report.csv'
  },
  es: {
    adminSubtitulo: 'Sigue quién usa DailyMind y cómo se sienten las personas.',
    dataInicial: 'Fecha inicial',
    dataFinal: 'Fecha final',
    usuariosCadastrados: 'Usuarios registrados',
    novosNoPeriodo: '{n} nuevos en el período',
    usuariosAtivos: 'Usuarios activos',
    acessosNoPeriodo: '{n} accesos en el período',
    emocaoMaisUsada: 'Emoción más usada',
    percentualRegistrosHumor: '{n}% de los registros de ánimo',
    semHumorPeriodo: 'No hay registros de ánimo en el período.',
    noPeriodo: 'en el período',
    energiaMedia: 'Energía media',
    semDadosPeriodo: 'sin datos en el período',
    registrosContagem: '{n} registros',
    pessoasContagem: '{n} personas',
    atividadeDiaria: 'Actividad diaria',
    atividadeDescricao: 'Accesos, personas activas y registros por día.',
    serieAcessos: 'Accesos',
    semAtividadePeriodo: 'No hay actividad en el período.',
    colunaUsuario: 'Usuario',
    colunaCadastro: 'Registro',
    colunaUltimoAcesso: 'Último acceso',
    colunaAcessos: 'Accesos',
    colunaRegistros: 'Registros',
    colunaEmocao: 'Emoción más usada',
    nuncaAcessou: 'Aún no ha entrado',
    nenhumUsuarioEncontrado: 'No se encontraron usuarios.',
    usuariosEncontrados: '{n} usuarios',
    paginaDe: 'Página {pagina} de {total}',
    anterior: 'Anterior',
    proxima: 'Siguiente',
    confirmarExclusaoUsuarioNome: '¿Eliminar la cuenta de {nome}? Se borrarán todos sus registros.',
    erroCarregarPainel: 'No se pudo cargar el panel.',
    periodoInvalido: 'Período no válido.',
    contaAdminProtegida: 'La cuenta de administrador no se puede cambiar desde el panel.',
    acessoRestritoAdmin: 'Acceso restringido al panel de administración.',
    csvDia: 'Día',
    csvIndicador: 'Indicador',
    csvValor: 'Valor',
    csvNomeArquivo: 'informe_dailymind.csv'
  }
}

Object.keys(traducoesComplementares).forEach(idioma => {
  Object.assign(traducoes[idioma], traducoesComplementares[idioma], traducoesAdmin[idioma])
})

// Textos da tela de ajuste da foto de perfil e do banner.
const traducoesAjusteImagem = {
  'pt-BR': {
    ajustarFotoTitulo: 'Ajustar foto de perfil',
    ajustarBannerTitulo: 'Ajustar banner',
    ajustarImagemDescricao: 'Arraste para posicionar e use o zoom para enquadrar.',
    areaAjusteImagem: 'Pré-visualização do recorte. Arraste ou use as setas do teclado para mover a imagem.',
    areaVisivel: 'Área visível',
    areaCortada: 'Área cortada',
    zoom: 'Zoom',
    aproximar: 'Aproximar',
    afastar: 'Afastar',
    girar: 'Girar'
  },
  en: {
    ajustarFotoTitulo: 'Adjust profile photo',
    ajustarBannerTitulo: 'Adjust banner',
    ajustarImagemDescricao: 'Drag to reposition and use zoom to frame it.',
    areaAjusteImagem: 'Crop preview. Drag or use the arrow keys to move the image.',
    areaVisivel: 'Visible area',
    areaCortada: 'Cropped area',
    zoom: 'Zoom',
    aproximar: 'Zoom in',
    afastar: 'Zoom out',
    girar: 'Rotate'
  },
  es: {
    ajustarFotoTitulo: 'Ajustar foto de perfil',
    ajustarBannerTitulo: 'Ajustar banner',
    ajustarImagemDescricao: 'Arrastra para posicionar y usa el zoom para encuadrar.',
    areaAjusteImagem: 'Vista previa del recorte. Arrastra o usa las flechas del teclado para mover la imagen.',
    areaVisivel: 'Área visible',
    areaCortada: 'Área recortada',
    zoom: 'Zoom',
    aproximar: 'Acercar',
    afastar: 'Alejar',
    girar: 'Girar'
  }
}

Object.keys(traducoesAjusteImagem).forEach(idioma => {
  Object.assign(traducoes[idioma], traducoesAjusteImagem[idioma])
})

// Textos do acesso: redes sociais, código por e-mail, identificação e conclusão do cadastro.
const traducoesAcessoIdentidade = {
  'pt-BR': {
    ouContinueCom: 'ou continue com',
    identificacaoTitulo: 'Identificação',
    identidadePergunta: 'Você se identifica como pessoa autista?',
    identidadeSim: 'Sim',
    identidadeNao: 'Não',
    identidadeNaoInformar: 'Prefiro não informar',
    exibirCordao: 'Exibir o símbolo do cordão do autismo na minha foto de perfil',
    declaracaoVoluntaria: 'Esta é uma declaração pessoal e voluntária. Pedimos que seja usada com honestidade.',
    simboloAutismo: 'Símbolo do infinito da neurodiversidade',
    codigoTitulo: 'Confirme seu e-mail',
    codigoInstrucao: 'Digite o código que enviamos para seu e-mail',
    codigoRotulo: 'Código de 6 dígitos',
    reenviarCodigo: 'Reenviar código',
    reenviarEm: 'Reenviar em {n} s',
    codigoIncorreto: 'Código incorreto. Confira e tente novamente.',
    codigoExpirado: 'Este código expirou. Peça um novo código.',
    codigoReenviado: 'Enviamos um novo código.',
    codigoAguarde: 'Aguarde alguns segundos para pedir um novo código.',
    codigoFalhaEnvio: 'Não foi possível enviar o código agora. Tente novamente em instantes.',
    emailJaRegistrado: 'Este e-mail já está registrado',
    concluirTitulo: 'Falta pouco!',
    concluirDescricao: 'Confira seus dados para terminar de criar sua conta.',
    nomeUsuario: 'Nome de usuário',
    salvarContinuar: 'Salvar e continuar',
    contaCriadaCom: 'Conta criada com {provedor}',
    identidadeInvalida: 'Identificação inválida.',
    muitasTentativas: 'Muitas tentativas em pouco tempo. Tente novamente mais tarde.',
    provedorIndisponivel: 'O acesso com {provedor} ainda não foi ativado neste servidor. Use e-mail e senha por enquanto.',
    emailNaoConfirmadoSocial: 'Essa conta não informou um e-mail confirmado. Use outra conta ou entre com e-mail e senha.'
  },
  en: {
    ouContinueCom: 'or continue with',
    identificacaoTitulo: 'Identity',
    identidadePergunta: 'Do you identify as an autistic person?',
    identidadeSim: 'Yes',
    identidadeNao: 'No',
    identidadeNaoInformar: 'Prefer not to say',
    exibirCordao: 'Show the autism lanyard symbol on my profile photo',
    declaracaoVoluntaria: 'This is a personal and voluntary statement. We ask that it be used honestly.',
    simboloAutismo: 'Neurodiversity infinity symbol',
    codigoTitulo: 'Confirm your email',
    codigoInstrucao: 'Enter the code we sent to your email',
    codigoRotulo: '6-digit code',
    reenviarCodigo: 'Resend code',
    reenviarEm: 'Resend in {n} s',
    codigoIncorreto: 'Incorrect code. Check it and try again.',
    codigoExpirado: 'This code has expired. Request a new one.',
    codigoReenviado: 'We sent you a new code.',
    codigoAguarde: 'Wait a few seconds before requesting a new code.',
    codigoFalhaEnvio: 'The code could not be sent right now. Please try again shortly.',
    emailJaRegistrado: 'This email is already registered',
    concluirTitulo: 'Almost there!',
    concluirDescricao: 'Check your details to finish creating your account.',
    nomeUsuario: 'Username',
    salvarContinuar: 'Save and continue',
    contaCriadaCom: 'Account created with {provedor}',
    identidadeInvalida: 'Invalid identity option.',
    muitasTentativas: 'Too many attempts in a short time. Please try again later.',
    provedorIndisponivel: 'Sign-in with {provedor} has not been enabled on this server yet. Please use email and password for now.',
    emailNaoConfirmadoSocial: 'This account did not share a confirmed email. Try another account or sign in with email and password.'
  },
  es: {
    ouContinueCom: 'o continúa con',
    identificacaoTitulo: 'Identificación',
    identidadePergunta: '¿Te identificas como persona autista?',
    identidadeSim: 'Sí',
    identidadeNao: 'No',
    identidadeNaoInformar: 'Prefiero no decirlo',
    exibirCordao: 'Mostrar el símbolo del cordón del autismo en mi foto de perfil',
    declaracaoVoluntaria: 'Esta es una declaración personal y voluntaria. Te pedimos que la uses con honestidad.',
    simboloAutismo: 'Símbolo del infinito de la neurodiversidad',
    codigoTitulo: 'Confirma tu correo electrónico',
    codigoInstrucao: 'Escribe el código que enviamos a tu correo electrónico',
    codigoRotulo: 'Código de 6 dígitos',
    reenviarCodigo: 'Reenviar código',
    reenviarEm: 'Reenviar en {n} s',
    codigoIncorreto: 'Código incorrecto. Revísalo e inténtalo de nuevo.',
    codigoExpirado: 'Este código ha caducado. Pide uno nuevo.',
    codigoReenviado: 'Te enviamos un código nuevo.',
    codigoAguarde: 'Espera unos segundos antes de pedir un código nuevo.',
    codigoFalhaEnvio: 'No se pudo enviar el código ahora. Inténtalo de nuevo en unos instantes.',
    emailJaRegistrado: 'Este correo electrónico ya está registrado',
    concluirTitulo: '¡Ya casi!',
    concluirDescricao: 'Revisa tus datos para terminar de crear tu cuenta.',
    nomeUsuario: 'Nombre de usuario',
    salvarContinuar: 'Guardar y continuar',
    contaCriadaCom: 'Cuenta creada con {provedor}',
    identidadeInvalida: 'Identificación no válida.',
    muitasTentativas: 'Demasiados intentos en poco tiempo. Inténtalo de nuevo más tarde.',
    provedorIndisponivel: 'El acceso con {provedor} aún no se ha activado en este servidor. Por ahora, usa correo y contraseña.',
    emailNaoConfirmadoSocial: 'Esta cuenta no compartió un correo confirmado. Usa otra cuenta o accede con correo y contraseña.'
  }
}

Object.keys(traducoesAcessoIdentidade).forEach(idioma => {
  Object.assign(traducoes[idioma], traducoesAcessoIdentidade[idioma])
})

const traducoesHumor = {
  'pt-BR': {
    '😊': { nome: 'Feliz', descricao: 'Tem algo bom brilhando por aí. Aproveite no seu ritmo.' }, '😔': { nome: 'Triste', descricao: 'Tudo bem desacelerar e acolher o que você está sentindo.' }, '😰': { nome: 'Ansioso', descricao: 'Vamos por partes. Um respiro pequeno também é progresso.' }, '😫': { nome: 'Cansado', descricao: 'Seu corpo está pedindo cuidado. Faça o próximo passo possível.' }, '😤': { nome: 'Irritado', descricao: 'Você pode dar espaço para esse sentimento sem se cobrar.' }, '😐': { nome: 'Neutro', descricao: 'Um momento estável também merece ser percebido.' }
  },
  en: {
    '😊': { nome: 'Happy', descricao: 'Something good is shining through. Enjoy it at your pace.' }, '😔': { nome: 'Sad', descricao: 'It is okay to slow down and welcome what you feel.' }, '😰': { nome: 'Anxious', descricao: 'One step at a time. A small breath is progress too.' }, '😫': { nome: 'Tired', descricao: 'Your body is asking for care. Take the next possible step.' }, '😤': { nome: 'Irritated', descricao: 'You can make room for this feeling without judging yourself.' }, '😐': { nome: 'Neutral', descricao: 'A steady moment is worth noticing too.' }
  },
  es: {
    '😊': { nome: 'Feliz', descricao: 'Hay algo bueno brillando. Disfrútalo a tu ritmo.' }, '😔': { nome: 'Triste', descricao: 'Está bien bajar el ritmo y acoger lo que sientes.' }, '😰': { nome: 'Ansioso', descricao: 'Un paso a la vez. Un pequeño respiro también es progreso.' }, '😫': { nome: 'Cansado', descricao: 'Tu cuerpo pide cuidado. Da el siguiente paso posible.' }, '😤': { nome: 'Irritado', descricao: 'Puedes dar espacio a este sentimiento sin juzgarte.' }, '😐': { nome: 'Neutro', descricao: 'Un momento estable también merece ser observado.' }
  }
}

const traducoesSugestoes = {
  'Continue assim!': {
    en: ['Keep going!', 'It is great that you are feeling well. Enjoy your day at your own pace.'],
    es: ['¡Sigue así!', 'Qué bueno que te sientas bien. Disfruta el día a tu ritmo.']
  },
  'Compartilhe sua alegria': {
    en: ['Share your joy', 'Call a friend or family member and share this good energy.'],
    es: ['Comparte tu alegría', 'Llama a una persona querida y comparte esa buena energía.']
  },
  'Tomar um chá quente': {
    en: ['Have a warm tea', 'Chamomile or lemon balm tea can bring comfort right now.'],
    es: ['Toma un té caliente', 'Un té de manzanilla puede darte un poco de calma y consuelo.']
  },
  'Ouvir música relaxante': {
    en: ['Listen to relaxing music', 'Choose a gentle playlist and let the music slow things down.'],
    es: ['Escucha música relajante', 'Elige una lista tranquila y deja que la música te ayude a bajar el ritmo.']
  },
  'Meditar por cinco minutos': {
    en: ['Meditate for five minutes', 'Close your eyes, breathe deeply and notice your breathing.'],
    es: ['Medita durante cinco minutos', 'Cierra los ojos, respira profundo y observa tu respiración.']
  },
  'Meditar por 5 minutos': {
    en: ['Meditate for five minutes', 'Close your eyes, breathe deeply and focus on your breathing for five minutes.'],
    es: ['Medita durante cinco minutos', 'Cierra los ojos, respira profundo y céntrate en tu respiración durante cinco minutos.']
  },
  'Praticar respiração 4-7-8': {
    en: ['Try 4-7-8 breathing', 'Inhale for 4 seconds, hold for 7 and exhale for 8.'],
    es: ['Practica la respiración 4-7-8', 'Inhala 4 segundos, mantén 7 y exhale 8.']
  },
  'Fazer uma pausa': {
    en: ['Take a break', 'Get some fresh air or take a short walk.'],
    es: ['Haz una pausa', 'Respira aire fresco o da un paseo corto.']
  },
  'Alongar o corpo': {
    en: ['Stretch your body', 'Try a few simple stretches to relax your muscles.'],
    es: ['Estira el cuerpo', 'Haz algunos estiramientos sencillos para relajar los músculos.']
  },
  'Escrever seus sentimentos': {
    en: ['Write about your feelings', 'Writing can help you organize your thoughts.'],
    es: ['Escribe lo que sientes', 'Escribir puede ayudarte a ordenar tus pensamientos.']
  },
  'Tomar um banho relaxante': {
    en: ['Take a relaxing shower', 'A warm shower can help calm your mind and body.'],
    es: ['Date una ducha relajante', 'Una ducha tibia puede ayudar a calmar tu mente y tu cuerpo.']
  },
  'Planejar o restante do dia': {
    en: ['Plan the rest of your day', 'Organize your next activities into small, possible steps.'],
    es: ['Planifica el resto del día', 'Organiza tus próximas actividades en pasos pequeños y posibles.']
  },
  'Planejar o resto do dia': {
    en: ['Plan the rest of your day', 'Organize your next activities into small, possible steps.'],
    es: ['Planifica el resto del día', 'Organiza tus próximas actividades en pasos pequeños y posibles.']
  },
  'Beber água': {
    en: ['Drink water', 'Staying hydrated supports your body throughout the day.'],
    es: ['Bebe agua', 'Mantenerte hidratado ayuda al funcionamiento de tu cuerpo.']
  },
  'Guardar um momento bom': {
    en: ['Save a good moment', 'Write down one simple thing that made your day better.'],
    es: ['Guarda un buen momento', 'Anota algo sencillo que haya mejorado tu día.']
  },
  'Fazer algo que dá prazer': {
    en: ['Do something enjoyable', 'Set aside a few minutes for an activity you like.'],
    es: ['Haz algo que disfrutes', 'Reserva unos minutos para una actividad que te guste.']
  },
  'Mandar uma mensagem simples': {
    en: ['Send a simple message', 'Write to someone you trust and say how you are feeling.'],
    es: ['Envía un mensaje sencillo', 'Escribe a alguien de confianza y cuéntale cómo te sientes.']
  },
  'Escolher um cuidado possível': {
    en: ['Choose one possible kindness', 'Pick one small, gentle thing you can do for yourself now.'],
    es: ['Elige un cuidado posible', 'Escoge algo pequeño y amable que puedas hacer por ti ahora.']
  },
  'Reduzir os estímulos por alguns minutos': {
    en: ['Reduce stimuli for a few minutes', 'If you can, choose a quieter place or more comfortable lighting.'],
    es: ['Reduce los estímulos unos minutos', 'Si puedes, elige un lugar más silencioso o una luz más cómoda.']
  },
  'Escolher um ponto de conforto': {
    en: ['Choose a comfort point', 'Adjust one thing around you to make this moment more manageable.'],
    es: ['Elige un punto de confort', 'Ajusta algo a tu alrededor para que este momento sea más llevadero.']
  },
  'Usar um apoio sensorial conhecido': {
    en: ['Use a familiar sensory support', 'If you know something helps, try that resource at your own pace.'],
    es: ['Usa un apoyo sensorial conocido', 'Si sabes que algo ayuda, prueba ese recurso a tu ritmo.']
  },
  'Dividir o próximo passo': {
    en: ['Break down the next step', 'Choose one small action for now. The rest can wait.'],
    es: ['Divide el siguiente paso', 'Elige una acción pequeña para ahora. Lo demás puede esperar.']
  },
  'Escolher uma tarefa essencial': {
    en: ['Choose one essential task', 'Set one possible priority and leave the rest for later.'],
    es: ['Elige una tarea esencial', 'Define una prioridad posible y deja lo demás para después.']
  },
  'Descansar sem culpa': {
    en: ['Rest without guilt', 'Take a real break, even if it is only for a few minutes.'],
    es: ['Descansa sin culpa', 'Haz una pausa real, aunque solo sean unos minutos.']
  },
  'Afastar-se do estímulo': {
    en: ['Step away from the stimulus', 'If you can, change rooms for a few minutes before deciding what to do.'],
    es: ['Aléjate del estímulo', 'Si puedes, cambia de ambiente unos minutos antes de decidir qué hacer.']
  },
  'Escrever o que precisa mudar': {
    en: ['Write what needs to change', 'Put down what bothered you and choose only the next step.'],
    es: ['Escribe lo que debe cambiar', 'Anota lo que te molestó y elige solo el siguiente paso.']
  },
  'Escolher uma prioridade pequena': {
    en: ['Choose a small priority', 'Pick a short task to give the rest of your day some direction.'],
    es: ['Elige una prioridad pequeña', 'Escoge una tarea breve para orientar el resto del día.']
  },
  'Observar como seu corpo está': {
    en: ['Notice how your body feels', 'Observe your breathing, tension and energy without needing to change anything.'],
    es: ['Observa cómo está tu cuerpo', 'Nota tu respiración, tensión y energía sin tener que cambiar nada.']
  }
}

const mensagensApi = {
  'Nome deve ter entre 3 e 100 caracteres.': 'nomeTamanho',
  'O nome deve ter entre 3 e 100 caracteres.': 'nomeTamanhoArtigo',
  'E-mail inválido.': 'emailInvalido',
  'A senha deve ter entre 8 e 128 caracteres.': 'senhaTamanho',
  'A idade deve estar entre 1 e 150 anos.': 'idadeIntervalo',
  'A ocupação pode ter no máximo 100 caracteres.': 'ocupacaoTamanho',
  'A biografia pode ter no máximo 280 caracteres.': 'bioTamanho',
  'E-mail já cadastrado.': 'emailCadastrado',
  'E-mail e senha são obrigatórios.': 'emailSenhaObrigatorios',
  'E-mail ou senha incorretos.': 'credenciaisInvalidas',
  'Esta conta está desativada.': 'contaDesativada',
  'Esta conta foi desativada.': 'contaDesativada',
  'Conta criada com sucesso!': 'contaCriada',
  'Login realizado com sucesso!': 'loginSucesso',
  'Sessão encerrada.': 'sessaoEncerrada',
  'Usuário não encontrado.': 'usuarioNaoEncontrado',
  'ID do usuário é obrigatório.': 'idUsuarioObrigatorio',
  'Perfil atualizado!': 'perfilAtualizado',
  'Autenticação necessária.': 'autenticacaoNecessaria',
  'Sessão inválida ou expirada.': 'sessaoInvalida',
  'Você não tem acesso a estes dados.': 'acessoNegado',
  'Período inválido.': 'periodoInvalido',
  'A conta administradora não pode ser alterada pelo painel.': 'contaAdminProtegida',
  'Acesso restrito ao painel administrativo.': 'acessoRestritoAdmin',
  'ID de usuário inválido.': 'idUsuarioInvalido',
  'O schema atual não permite alterar perfil ou status de contas.': 'schemaStatus',
  'Você não pode desativar sua própria conta de administrador.': 'naoPodeDesativarPropriaConta',
  'Informe ao menos um campo válido para atualizar o status.': 'semCampoValidoStatus',
  'Status do usuário atualizado.': 'statusUsuarioAtualizado',
  'Você não pode excluir sua própria conta.': 'naoPodeExcluirPropriaConta',
  'Usuário removido com sucesso.': 'usuarioRemovidoSucesso',
  'Usuário e humor são obrigatórios.': 'humorObrigatorio',
  'Humor inválido.': 'humorInvalido',
  'Humor atualizado!': 'humorAtualizado',
  'Humor registrado!': 'humorRegistrado',
  'Registro de humor não encontrado.': 'registroHumorNaoEncontrado',
  'Humor removido!': 'humorRemovido',
  'Usuário e horas de sono são obrigatórios.': 'sonoObrigatorio',
  'Horas de sono devem ser entre 0 e 24.': 'horasSonoIntervalo',
  'Qualidade deve ser entre 1 e 5.': 'qualidadeIntervalo',
  'Sono atualizado!': 'sonoAtualizado',
  'Sono registrado!': 'sonoRegistrado',
  'Registro de sono não encontrado.': 'registroSonoNaoEncontrado',
  'Sono removido!': 'sonoRemovido',
  'Usuário e nível de energia são obrigatórios.': 'energiaObrigatorio',
  'Nível de energia deve ser entre 1 e 10.': 'nivelEnergiaIntervalo',
  'Energia atualizada!': 'energiaAtualizada',
  'Energia registrada!': 'energiaRegistrada',
  'Registro de energia não encontrado.': 'registroEnergiaNaoEncontrado',
  'Energia removida!': 'energiaRemovida',
  'O título deve ter entre 1 e 150 caracteres.': 'tituloLembreteTamanho',
  'Ícone inválido.': 'iconeInvalido',
  'A descrição deve ser um texto.': 'descricaoTipoTexto',
  'A descrição deve ter no máximo 1000 caracteres.': 'descricaoTamanho',
  'Informe ao menos um campo para atualizar.': 'informeCampoAtualizar',
  'Lembrete não encontrado.': 'lembreteNaoEncontrado',
  'Lembrete criado!': 'lembreteCriado',
  'Lembrete atualizado!': 'lembreteAtualizado',
  'Lembrete concluído!': 'lembreteConcluido',
  'Lembrete reaberto!': 'lembreteReaberto',
  'Lembrete removido!': 'lembreteRemovido',
  'Usuário obrigatório.': 'usuarioObrigatorio',
  'O título deve ter entre 1 e 200 caracteres.': 'tituloTamanho200',
  'Usuário e título são obrigatórios.': 'tarefaObrigatorio',
  'Usuário, título, data de início e data de fim são obrigatórios.': 'usuarioTituloDatasObrigatorios',
  'A data de término deve ser posterior à data de início.': 'dataTerminoPosterior',
  'Meta criada com sucesso!': 'metaCriada',
  'Meta não encontrada.': 'metaNaoEncontrada',
  'Meta atualizada com sucesso!': 'metaAtualizada',
  'Progresso deve ser um número entre 0 e 100.': 'progressoIntervalo',
  'Progresso atualizado com sucesso!': 'progressoAtualizado',
  'Meta concluída!': 'metaConcluida',
  'Meta removida com sucesso!': 'metaRemovida',
  'Tarefa criada com sucesso!': 'tarefaCriada',
  'Tarefa não encontrada.': 'tarefaNaoEncontrada',
  'Tarefa concluída!': 'tarefaConcluida',
  'Tarefa reaberta!': 'tarefaReaberta',
  'Tarefa reaberida!': 'tarefaReaberta',
  'Tarefa atualizada com sucesso!': 'tarefaAtualizada',
  'Tarefa removida com sucesso!': 'tarefaRemovida',
  'Código incorreto.': 'codigoIncorreto',
  'Código expirado. Peça um novo código.': 'codigoExpirado',
  'Enviamos um novo código.': 'codigoReenviado',
  'Aguarde alguns segundos para pedir um novo código.': 'codigoAguarde',
  'Não foi possível enviar o código agora. Tente novamente em instantes.': 'codigoFalhaEnvio',
  'Identificação inválida.': 'identidadeInvalida',
  'Muitas tentativas em pouco tempo. Tente novamente mais tarde.': 'muitasTentativas',
  'Registro salvo neste dispositivo. Enviaremos quando houver conexão.': 'offlinePendente',
  'Saved on this device. We will send it when you are back online.': 'offlinePendente',
  'Guardado en este dispositivo. Lo enviaremos cuando haya conexión.': 'offlinePendente'
}

function traduzirMensagemApi(mensagem, falha = false) {
  if (!mensagem) return mensagem
  const chave = mensagensApi[mensagem]
  if (chave) return t(chave)
  return falha && configuracoes.idioma !== 'pt-BR' ? t('acaoFalhou') : mensagem
}

function t(chave, fallback = chave) {
  const idioma = traducoes[configuracoes.idioma] || traducoes['pt-BR']
  return idioma[chave] || traducoes['pt-BR'][chave] || fallback
}

function traduzirSugestao(sugestao) {
  const traducao = traducoesSugestoes[sugestao.titulo]?.[configuracoes.idioma]
  return traducao ? { titulo: traducao[0], descricao: traducao[1] } : { titulo: sugestao.titulo, descricao: sugestao.descricao }
}

// ==================== UTILITÁRIOS ====================

// Um aviso novo substitui o anterior; o tempo do anterior não pode escondê-lo antes da hora.
let temporizadorToast = null
function exibirToast(mensagem, tipo = 'sucesso', duracaoMs = 3000) {
  const toast = document.getElementById('toast')
  toast.textContent = mensagem
  toast.className = `dm-toast ${tipo === 'sucesso' ? 'dm-toast-sucesso' : 'dm-toast-erro'}`
  toast.classList.remove('hidden')
  clearTimeout(temporizadorToast)
  temporizadorToast = setTimeout(() => toast.classList.add('hidden'), duracaoMs)
}

function escaparHtml(valor) {
  return String(valor ?? '').replace(/[&<>"']/g, caractere => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[caractere])
}

async function api(metodo, endpoint, dados = null) {
  const opcoes = {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include'
  }
  if (dados) opcoes.body = JSON.stringify(dados)
  try {
    const resposta = await fetch(`${URL_API}${endpoint}`, opcoes)
    const texto = await resposta.text()
    let resultado = {}
    try {
      resultado = texto ? JSON.parse(texto) : {}
    } catch (erro) {
      resultado = {}
    }
    if (!resposta.ok) {
      if (resposta.status === 401 && usuarioAtual && !['/usuarios/login', '/usuarios/cadastro', '/usuarios/sessao', '/usuarios/logout'].includes(endpoint)) {
        limparSessaoLocal()
        exibirToast(t('erroSessao'), 'erro')
      }
      return { sucesso: false, status: resposta.status, mensagem: traduzirMensagemApi(resultado.mensagem, true) || `${t('acaoFalhou')} (${resposta.status}).` }
    }
    return resultado.mensagem
      ? { ...resultado, mensagem: traduzirMensagemApi(resultado.mensagem, resultado.sucesso === false) }
      : resultado
  } catch (erro) {
    return { sucesso: false, mensagem: t('conexaoFalhou') }
  }
}

// ==================== AUTENTICAÇÃO ====================

function mostrarLogin() {
  document.getElementById('form-login').classList.remove('hidden')
  document.getElementById('form-cadastro').classList.add('hidden')
}

function mostrarCadastro() {
  document.getElementById('form-login').classList.add('hidden')
  document.getElementById('form-cadastro').classList.remove('hidden')
}

// Login
document.getElementById('form-login').querySelector('form').addEventListener('submit', async (e) => {
  e.preventDefault()
  const email = document.getElementById('login-email').value.trim()
  const senha = document.getElementById('login-senha').value

  const resultado = await api('POST', '/usuarios/login', { email, senha })

  if (resultado.sucesso) {
    sessaoPerfil += 1
    usuarioAtual = resultado.usuario
    exibirToast(`${t('bemVindo')}, ${usuarioAtual.nome}!`)
    entrarApp()
  } else {
    exibirToast(resultado.mensagem, 'erro')
  }
})

// Cadastro
document.getElementById('form-cadastro').querySelector('form').addEventListener('submit', async (e) => {
  e.preventDefault()
  const nome = document.getElementById('cadastro-nome').value.trim()
  const email = document.getElementById('cadastro-email').value.trim()
  const senha = document.getElementById('cadastro-senha').value
  const idade = document.getElementById('cadastro-idade').value
  const ocupacao = document.getElementById('cadastro-ocupacao').value.trim()

  const dados = { nome, email, senha, ...lerIdentificacaoForm('cadastro'), idioma: configuracoes.idioma }
  if (idade) dados.idade = parseInt(idade)
  if (ocupacao) dados.ocupacao = ocupacao

  const botao = document.getElementById('btn-cadastro')
  botao.disabled = true
  const resultado = await api('POST', '/usuarios/cadastro', dados)
  botao.disabled = false

  if (resultado.sucesso && resultado.pendente) {
    // A conta só é criada depois do código enviado por e-mail.
    cadastroPendente = { dados, verificacao: resultado.verificacao }
    abrirModalCodigo(resultado)
  } else if (resultado.sucesso && resultado.usuario) {
    // Verificação por e-mail desligada no servidor: a conta já foi criada e a sessão aberta.
    entrarComContaCriada(resultado.usuario)
  } else if (resultado.status === 409) {
    // O servidor confirmou que o e-mail já existe: nada foi criado nem alterado.
    mostrarAvisoEmailCadastrado(email)
  } else {
    exibirToast(resultado.mensagem, 'erro')
  }
})

// ==================== CÓDIGO DE VERIFICAÇÃO POR E-MAIL ====================

let cadastroPendente = null
let temporizadorReenvio = null

function mostrarErroCodigo(chave) {
  document.getElementById('codigo-erro').textContent = chave ? t(chave) : ''
  document.getElementById('campo-codigo').setAttribute('aria-invalid', chave ? 'true' : 'false')
}

function pararContagemReenvio() {
  if (temporizadorReenvio) clearInterval(temporizadorReenvio)
  temporizadorReenvio = null
}

// O botão "Reenviar código" fica disponível depois de alguns segundos.
function iniciarContagemReenvio(segundos = 30) {
  pararContagemReenvio()
  const botao = document.getElementById('btn-reenviar-codigo')
  let restante = Math.max(0, Math.ceil(Number(segundos) || 0))
  const desenhar = () => {
    botao.disabled = restante > 0
    botao.textContent = restante > 0 ? tf('reenviarEm', { n: restante }) : t('reenviarCodigo')
  }
  desenhar()
  if (!restante) return
  temporizadorReenvio = setInterval(() => {
    restante -= 1
    desenhar()
    if (restante <= 0) pararContagemReenvio()
  }, 1000)
}

// Conta criada (com ou sem código): limpa o cadastro e entra no app.
function entrarComContaCriada(usuario) {
  fecharModalCodigo()
  cadastroPendente = null
  document.getElementById('form-cadastro').querySelector('form').reset()
  preencherIdentificacao('cadastro', null)
  sessaoPerfil += 1
  usuarioAtual = usuario
  exibirToast(t('contaCriada'))
  entrarApp()
}

function abrirModalCodigo(resposta) {
  document.getElementById('codigo-email').textContent = resposta.email || cadastroPendente?.dados.email || ''
  document.getElementById('campo-codigo').value = ''
  mostrarErroCodigo('')
  iniciarContagemReenvio(resposta.reenviarEmSegundos)
  document.getElementById('modal-codigo').classList.remove('hidden')
}

function fecharModalCodigo() {
  pararContagemReenvio()
  document.getElementById('modal-codigo').classList.add('hidden')
}

document.getElementById('campo-codigo').addEventListener('input', (evento) => {
  const somenteDigitos = evento.target.value.replace(/\D/g, '').slice(0, 6)
  if (evento.target.value !== somenteDigitos) evento.target.value = somenteDigitos
  if (document.getElementById('codigo-erro').textContent) mostrarErroCodigo('')
})

document.getElementById('form-codigo').addEventListener('submit', async (evento) => {
  evento.preventDefault()
  if (!cadastroPendente) return
  const campo = document.getElementById('campo-codigo')
  const codigo = campo.value.trim()
  if (!/^\d{6}$/.test(codigo)) {
    mostrarErroCodigo('codigoIncorreto')
    campo.focus()
    return
  }
  const botao = document.getElementById('btn-confirmar-codigo')
  botao.disabled = true
  const resultado = await api('POST', '/usuarios/cadastro/confirmar', { verificacao: cadastroPendente.verificacao, codigo })
  botao.disabled = false

  if (resultado.sucesso) {
    entrarComContaCriada(resultado.usuario)
  } else if (resultado.status === 409) {
    fecharModalCodigo()
    mostrarAvisoEmailCadastrado(cadastroPendente.dados.email)
  } else {
    mostrarErroCodigo(resultado.status === 410 ? 'codigoExpirado' : 'codigoIncorreto')
    campo.select()
  }
})

document.getElementById('btn-reenviar-codigo').addEventListener('click', async () => {
  if (!cadastroPendente) return
  const botao = document.getElementById('btn-reenviar-codigo')
  botao.disabled = true
  let resultado = await api('POST', '/usuarios/cadastro/reenviar', { verificacao: cadastroPendente.verificacao })
  if (resultado.status === 410) {
    // O código anterior expirou: começa um novo envio com os mesmos dados.
    resultado = await api('POST', '/usuarios/cadastro', cadastroPendente.dados)
    if (resultado.sucesso && resultado.verificacao) cadastroPendente.verificacao = resultado.verificacao
  }
  if (resultado.sucesso && resultado.usuario) {
    // A verificação por e-mail foi desligada no servidor enquanto a janela estava aberta:
    // a conta já foi criada com os mesmos dados.
    entrarComContaCriada(resultado.usuario)
  } else if (resultado.sucesso) {
    document.getElementById('campo-codigo').value = ''
    mostrarErroCodigo('')
    exibirToast(t('codigoReenviado'))
    iniciarContagemReenvio(resultado.reenviarEmSegundos)
  } else if (resultado.status === 409) {
    fecharModalCodigo()
    mostrarAvisoEmailCadastrado(cadastroPendente.dados.email)
  } else if (resultado.status === 429 && resultado.aguardarSegundos) {
    iniciarContagemReenvio(resultado.aguardarSegundos)
  } else {
    exibirToast(resultado.mensagem || t('codigoFalhaEnvio'), 'erro')
    iniciarContagemReenvio(0)
  }
})

// ==================== IDENTIFICAÇÃO (PESSOA AUTISTA) ====================
// Mesmo componente no cadastro, na conclusão do cadastro social e no perfil.

const PREFIXOS_IDENTIFICACAO = ['cadastro', 'conclusao', 'perfil']

function lerIdentificacaoForm(prefixo) {
  const escolhida = document.querySelector(`input[name="${prefixo}-identidade"]:checked`)?.value || 'nao_informar'
  return {
    identidade_autista: escolhida,
    exibir_cordao: escolhida === 'sim' && document.getElementById(`${prefixo}-cordao`).checked
  }
}

function atualizarOpcaoCordao(prefixo) {
  const ehSim = lerIdentificacaoForm(prefixo).identidade_autista === 'sim'
  document.getElementById(`${prefixo}-cordao-opcao`).classList.toggle('hidden', !ehSim)
}

function preencherIdentificacao(prefixo, usuario) {
  const valor = ['sim', 'nao', 'nao_informar'].includes(usuario?.identidade_autista) ? usuario.identidade_autista : 'nao_informar'
  document.querySelectorAll(`input[name="${prefixo}-identidade"]`).forEach(opcao => { opcao.checked = opcao.value === valor })
  document.getElementById(`${prefixo}-cordao`).checked = valor === 'sim' ? Number(usuario?.exibir_cordao) === 1 : true
  atualizarOpcaoCordao(prefixo)
}

const exibeCordao = (dados) => dados?.identidade_autista === 'sim' && [true, 1].includes(dados?.exibir_cordao)

PREFIXOS_IDENTIFICACAO.forEach(prefixo => {
  document.querySelectorAll(`input[name="${prefixo}-identidade"]`).forEach(opcao => {
    opcao.addEventListener('change', () => {
      // Ao escolher "Sim", o símbolo vem ativado (e pode ser desmarcado).
      if (opcao.value === 'sim' && opcao.checked) document.getElementById(`${prefixo}-cordao`).checked = true
      atualizarOpcaoCordao(prefixo)
      if (prefixo === 'perfil') marcarPerfilAlterado()
    })
  })
  if (prefixo === 'perfil') document.getElementById('perfil-cordao').addEventListener('change', marcarPerfilAlterado)
})

// ==================== CONCLUSÃO DO CADASTRO (REDES SOCIAIS) ====================

function mostrarConclusaoCadastro() {
  ;['tela-auth', 'tela-dashboard', 'tela-graficos', 'tela-lembretes', 'tela-perfil', 'tela-configuracoes', 'tela-admin'].forEach(id => {
    document.getElementById(id)?.classList.add('hidden')
  })
  document.getElementById('conclusao-nome').value = usuarioAtual.nome || ''
  document.getElementById('conclusao-idade').value = usuarioAtual.idade || ''
  document.getElementById('conclusao-ocupacao').value = usuarioAtual.ocupacao || ''
  preencherIdentificacao('conclusao', usuarioAtual)
  document.getElementById('tela-conclusao').classList.remove('hidden')
  window.scrollTo(0, 0)
}

document.getElementById('form-conclusao').addEventListener('submit', async (evento) => {
  evento.preventDefault()
  const nome = document.getElementById('conclusao-nome').value.trim()
  const idade = document.getElementById('conclusao-idade').value
  const ocupacao = document.getElementById('conclusao-ocupacao').value.trim()
  if (nome.length < 3) {
    exibirToast(t('nomeTamanhoArtigo'), 'erro')
    return
  }
  const botao = document.getElementById('btn-conclusao')
  botao.disabled = true
  const resultado = await api('POST', '/usuarios/concluir-cadastro', {
    nome,
    idade: idade ? parseInt(idade) : null,
    ocupacao: ocupacao || null,
    ...lerIdentificacaoForm('conclusao')
  })
  botao.disabled = false
  if (resultado.sucesso) {
    usuarioAtual = resultado.usuario
    document.getElementById('tela-conclusao').classList.add('hidden')
    entrarApp()
  } else {
    exibirToast(resultado.mensagem || t('erroSalvarPerfil'), 'erro')
  }
})

// ==================== E-MAIL JÁ CADASTRADO ====================

let emailJaCadastrado = ''

function mostrarAvisoEmailCadastrado(email = '') {
  emailJaCadastrado = email
  mostrarCadastro()
  document.getElementById('modal-email-cadastrado').classList.remove('hidden')
}

// "Entrar": leva ao login com o e-mail preenchido.
function irParaLoginComEmailCadastrado() {
  fecharModal('modal-email-cadastrado')
  mostrarLogin()
  if (emailJaCadastrado) document.getElementById('login-email').value = emailJaCadastrado
  setTimeout(() => document.getElementById(emailJaCadastrado ? 'login-senha' : 'login-email').focus(), 60)
}

// "Fechar": continua no cadastro, com o e-mail selecionado para trocar por outro.
function fecharAvisoEmailCadastrado() {
  fecharModal('modal-email-cadastrado')
  setTimeout(() => {
    const campo = document.getElementById('cadastro-email')
    campo.focus()
    campo.select()
  }, 60)
}

// ==================== LOGIN SOCIAL (GOOGLE, OUTLOOK E FACEBOOK) ====================

// O servidor conduz o fluxo do provedor e volta ao app com ?acesso=ok|erro.
// Quais provedores têm credenciais no servidor (null enquanto não se sabe).
// Os botões de redes sociais só aparecem se o login social estiver ligado no servidor
// (LOGIN_SOCIAL_ATIVO; desligado até a migração para o PostgreSQL).
let provedoresAtivos = null
fetch(`${URL_API}/auth/provedores`, { credentials: 'include' })
  .then(resposta => resposta.ok ? resposta.json() : null)
  .then(dados => {
    if (dados?.provedores) provedoresAtivos = dados.provedores
    document.querySelectorAll('[data-login-social]').forEach(secao => secao.classList.toggle('hidden', dados?.ativo !== true))
  })
  .catch(() => {})

function avisarProvedorIndisponivel(provedor) {
  exibirToast(tf('provedorIndisponivel', { provedor: NOMES_PROVEDORES[provedor] || provedor }), 'erro', 6000)
}

function entrarComProvedor(provedor, modo = 'login') {
  if (!['google', 'outlook', 'facebook'].includes(provedor)) return
  if (provedoresAtivos && provedoresAtivos[provedor] === false) return avisarProvedorIndisponivel(provedor)
  document.querySelectorAll('.dm-btn-social').forEach(botao => { botao.disabled = true })
  const parametros = new URLSearchParams({ modo: modo === 'cadastro' ? 'cadastro' : 'login' })
  window.location.assign(`${URL_API}/auth/${provedor}/iniciar?${parametros.toString()}`)
}

// Lê (e retira da barra de endereço) o resultado do retorno da rede social.
function lerRetornoLoginSocial() {
  try {
    const url = new URL(window.location.href)
    const acesso = url.searchParams.get('acesso')
    if (!acesso) return null
    const retorno = {
      acesso,
      motivo: url.searchParams.get('motivo') || '',
      modo: url.searchParams.get('modo') === 'cadastro' ? 'cadastro' : 'login',
      provedor: url.searchParams.get('provedor') || ''
    }
    ;['acesso', 'motivo', 'modo', 'provedor'].forEach(parametro => url.searchParams.delete(parametro))
    window.history.replaceState({}, '', url)
    return retorno
  } catch (erro) {
    return null
  }
}

function tratarRetornoLoginSocial(retorno) {
  if (!retorno) return
  if (retorno.acesso === 'ok' && usuarioAtual) {
    exibirToast(`${t('bemVindo')}, ${usuarioAtual.nome}!`)
    return
  }
  if (retorno.modo === 'cadastro') mostrarCadastro()
  else mostrarLogin()
  // A própria pessoa cancelou na tela da rede social: não é um erro.
  if (retorno.motivo === 'cancelado') return
  const mensagens = { contaDesativada: 'contaDesativada', emailInvalido: 'emailNaoConfirmadoSocial' }
  if (retorno.motivo === 'emailCadastrado') {
    mostrarAvisoEmailCadastrado()
  } else if (retorno.motivo === 'indisponivel' && NOMES_PROVEDORES[retorno.provedor]) {
    avisarProvedorIndisponivel(retorno.provedor)
  } else {
    exibirToast(t(mensagens[retorno.motivo] || 'acaoFalhou'), 'erro', retorno.motivo === 'emailInvalido' ? 6000 : 3000)
  }
}

// Volta a habilitar os botões se a página for restaurada do histórico (botão Voltar).
window.addEventListener('pageshow', () => {
  document.querySelectorAll('.dm-btn-social').forEach(botao => { botao.disabled = false })
})

function limparSessaoLocal() {
  sessaoPerfil += 1
  usuarioAtual = null
  perfilAlteradoLocalmente = false
  imagensPerfilCarregando = 0
  limparImagensPerfil()
  pararAtualizacaoSugestoes()
  fecharNotificacoes()
  const navAdmin = document.getElementById('nav-admin')
  if (navAdmin) navAdmin.classList.add('hidden')
  ;['tela-dashboard', 'tela-graficos', 'tela-lembretes', 'tela-perfil', 'tela-configuracoes', 'tela-admin', 'tela-conclusao'].forEach((id) => {
    const elemento = document.getElementById(id)
    if (elemento) elemento.classList.add('hidden')
  })
  fecharModalCodigo()
  cadastroPendente = null
  preencherIdentificacao('perfil', null)
  document.getElementById('selo-cordao-cabecalho').classList.add('hidden')
  document.getElementById('tela-auth').classList.remove('hidden')
  document.getElementById('form-login').querySelector('form').reset()
  mostrarLogin()
}

async function fazerLogout() {
  await api('POST', '/usuarios/logout')
  limparSessaoLocal()
}

function atualizarInterfaceAdmin() {
  const navAdmin = document.getElementById('nav-admin')
  if (!navAdmin) return
  navAdmin.classList.toggle('hidden', !(usuarioAtual && usuarioAtual.role === 'admin'))
}

// Primeira letra do nome, sem quebrar caracteres acentuados ou compostos.
function inicialDoNome(nome) {
  const primeiro = Array.from(String(nome || '').trim())[0] || ''
  return primeiro.toLocaleUpperCase(configuracoes.idioma)
}

// Cabeçalho: mostra a foto salva ou, só quando não há foto, a inicial do nome.
function atualizarIdentidadeCabecalho() {
  if (!usuarioAtual) return
  document.getElementById('nome-usuario').textContent = usuarioAtual.nome
  const botaoPerfil = document.getElementById('btn-perfil')
  const inicial = document.getElementById('inicial-usuario')
  const foto = usuarioAtual.foto_perfil
  botaoPerfil.classList.toggle('has-image', Boolean(foto))
  botaoPerfil.style.backgroundImage = foto ? `url("${foto}")` : ''
  inicial.textContent = foto ? '' : inicialDoNome(usuarioAtual.nome)
  inicial.hidden = Boolean(foto)
  // Símbolo do infinito da neurodiversidade, só se a pessoa escolheu exibi-lo (dado já salvo).
  document.getElementById('selo-cordao-cabecalho').classList.toggle('hidden', !exibeCordao(usuarioAtual))
}

function entrarApp() {
  document.getElementById('tela-auth').classList.add('hidden')
  // Primeiro acesso por rede social: conclui o cadastro antes de liberar o sistema.
  if (Number(usuarioAtual.cadastro_concluido) === 0) {
    mostrarConclusaoCadastro()
    return
  }
  document.getElementById('tela-conclusao').classList.add('hidden')
  document.getElementById('tela-dashboard').classList.remove('hidden')
  atualizarIdentidadeCabecalho()
  atualizarInterfaceAdmin()
  atualizarPreviaPerfil()
  iniciarAtualizacaoSugestoes()
  carregarPerfil()
  carregarDados()
  if (usuarioAtual.role === 'admin') {
    adminState.inicio = ''
    adminState.fim = ''
    adminState.pesquisa = ''
    adminState.pagina = 1
    document.getElementById('admin-busca-usuarios').value = ''
    mostrarTela('admin')
  }
}

// ==================== NAVEGAÇÃO ====================

function mostrarTela(tela) {
  const telas = ['dashboard', 'graficos', 'lembretes', 'perfil', 'configuracoes', 'admin']
  telas.forEach((nome) => {
    const elemento = document.getElementById(`tela-${nome}`)
    if (elemento) elemento.classList.add('hidden')
  })

  const alvo = document.getElementById(`tela-${tela}`)
  if (alvo) alvo.classList.remove('hidden')

  if (tela === 'graficos') carregarGraficos()
  if (tela === 'lembretes') carregarTodosLembretes()
  if (tela === 'perfil') carregarPerfil()
  if (tela === 'configuracoes') carregarConfiguracoesTela()
  if (tela === 'admin') carregarPainelAdmin()
}

function mostrarPerfil() {
  mostrarTela('perfil')
}

const adminState = {
  pagina: 1,
  limite: 10,
  pesquisa: '',
  inicio: '',
  fim: '',
  resumo: null,
  requisicaoResumo: 0,
  requisicaoUsuarios: 0
}

// Cores da paleta DailyMind para cada humor (distintas entre si e legíveis nos dois temas)
const CORES_HUMOR = { '😊': '#849E16', '😔': '#6675B5', '😰': '#D27186', '😫': '#E0A487', '😤': '#A13D57', '😐': '#B9A3B2' }

// Cores de apoio dos gráficos conforme o tema ativo
function coresGraficos() {
  const escuro = configuracoes.tema === 'escuro'
  return {
    texto: escuro ? '#CBC8D8' : '#575266',
    grade: escuro ? 'rgba(174, 170, 190, 0.16)' : 'rgba(87, 82, 102, 0.12)',
    superficie: escuro ? '#1B1E29' : '#FFFFFF',
    tooltipFundo: escuro ? '#232736' : '#FFFFFF',
    tooltipBorda: escuro ? '#474D64' : '#E6E1EC',
    tooltipTexto: escuro ? '#EEEDF5' : '#2B2838',
    rosa: escuro ? '#E595A7' : '#D27186',
    azul: escuro ? '#9FB4E8' : '#6675B5',
    azulClaro: escuro ? '#B9CDF1' : '#B9CDF1',
    verde: escuro ? '#CAD384' : '#849E16',
    pessego: escuro ? '#EBC6B4' : '#D99A7E'
  }
}

function tooltipGraficos(cores) {
  return {
    backgroundColor: cores.tooltipFundo,
    titleColor: cores.tooltipTexto,
    bodyColor: cores.tooltipTexto,
    borderColor: cores.tooltipBorda,
    borderWidth: 1,
    padding: 10,
    cornerRadius: 12,
    titleFont: { weight: '800' },
    bodyFont: { weight: '600' }
  }
}

function formatarNumero(valor) {
  return Number(valor || 0).toLocaleString(configuracoes.idioma)
}

function formatarMes(mes) {
  const texto = String(mes || '')
  if (!/^\d{4}-\d{2}$/.test(texto)) return texto
  return new Date(`${texto}-01T12:00:00`).toLocaleDateString(configuracoes.idioma, { month: 'short', year: '2-digit' })
}

// Substitui {chave} pelos valores informados em um texto traduzido.
function tf(chave, valores) {
  return t(chave).replace(/\{(\w+)\}/g, (_, nome) => (valores[nome] ?? ''))
}

function nomeHumor(emoji) {
  return traducoesHumor[configuracoes.idioma]?.[emoji]?.nome || traducoesHumor['pt-BR'][emoji]?.nome || emoji
}

function lerDataHoraBanco(texto) {
  const valor = String(texto || '')
  if (!/^\d{4}-\d{2}-\d{2}/.test(valor)) return null
  const data = new Date(valor.length > 10 ? valor.replace(' ', 'T') : `${valor}T12:00:00`)
  return Number.isNaN(data.getTime()) ? null : data
}

function formatarDataAdmin(texto, comHora = false) {
  const data = lerDataHoraBanco(texto)
  if (!data) return '—'
  return data.toLocaleString(configuracoes.idioma, comHora
    ? { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }
    : { day: '2-digit', month: 'short', year: 'numeric' })
}

async function carregarPainelAdmin() {
  if (!usuarioAtual || usuarioAtual.role !== 'admin') {
    mostrarTela('dashboard')
    return
  }
  await Promise.all([carregarResumoAdmin(), carregarUsuariosAdmin()])
}

async function carregarResumoAdmin() {
  const requisicao = ++adminState.requisicaoResumo
  const parametros = new URLSearchParams()
  if (adminState.inicio) parametros.set('inicio', adminState.inicio)
  if (adminState.fim) parametros.set('fim', adminState.fim)
  const resultado = await api('GET', `/admin/resumo?${parametros}`)
  if (requisicao !== adminState.requisicaoResumo) return

  if (!resultado.sucesso || !resultado.dados) {
    exibirToast(resultado.mensagem || t('erroCarregarPainel'), 'erro')
    return
  }

  adminState.resumo = resultado.dados
  adminState.inicio = resultado.dados.periodo.inicio
  adminState.fim = resultado.dados.periodo.fim
  document.getElementById('admin-data-inicio').value = adminState.inicio
  document.getElementById('admin-data-fim').value = adminState.fim
  renderizarMetricasAdmin(resultado.dados)
  renderizarGraficosAdmin(resultado.dados)
}

function cartaoMetricaAdmin(rotulo, valor, detalhe) {
  return `
    <div class="admin-metric-card">
      <span class="label">${escaparHtml(rotulo)}</span>
      <span class="valor">${valor}</span>
      <span class="subvalor">${escaparHtml(detalhe)}</span>
    </div>`
}

function renderizarMetricasAdmin(dados) {
  const container = document.getElementById('admin-metricas')
  const totais = dados.totais
  const emocao = dados.emocao_mais_usada
  const valorEmocao = emocao
    ? `<span class="flex items-center gap-2">${imagemHumorAdmin(emocao.emoji, 'admin-humor-ico admin-humor-ico-grande')}<span class="text-xl">${escaparHtml(nomeHumor(emocao.emoji))}</span></span>`
    : '—'

  container.innerHTML = [
    cartaoMetricaAdmin(t('usuariosCadastrados'), formatarNumero(totais.usuarios), tf('novosNoPeriodo', { n: formatarNumero(totais.usuarios_novos) })),
    cartaoMetricaAdmin(t('usuariosAtivos'), formatarNumero(totais.usuarios_ativos), tf('acessosNoPeriodo', { n: formatarNumero(totais.acessos) })),
    cartaoMetricaAdmin(t('emocaoMaisUsada'), valorEmocao, emocao ? tf('percentualRegistrosHumor', { n: emocao.percentual }) : t('semHumorPeriodo')),
    cartaoMetricaAdmin(t('registrosHumor'), formatarNumero(totais.registros_humor), t('noPeriodo')),
    cartaoMetricaAdmin(t('mediaSono'), totais.media_sono === null ? '—' : `${Number(totais.media_sono).toLocaleString(configuracoes.idioma)}h`, totais.media_sono === null ? t('semDadosPeriodo') : tf('registrosContagem', { n: formatarNumero(totais.registros_sono) })),
    cartaoMetricaAdmin(t('energiaMedia'), totais.media_energia === null ? '—' : `${Number(totais.media_energia).toLocaleString(configuracoes.idioma)}/10`, totais.media_energia === null ? t('semDadosPeriodo') : tf('registrosContagem', { n: formatarNumero(totais.registros_energia) }))
  ].join('')
}

function desenharGraficoAdmin(nomeGlobal, idCanvas, vazio, mensagemVazio, configuracao) {
  if (window[nomeGlobal]) {
    window[nomeGlobal].destroy()
    window[nomeGlobal] = null
  }
  if (vazio) {
    resetarCanvasVazio(idCanvas, mensagemVazio)
    return
  }
  limparEstadoGraficoVazio(idCanvas)
  window[nomeGlobal] = new Chart(document.getElementById(idCanvas), configuracao)
}

function renderizarGraficosAdmin(dados) {
  if (!dados || typeof Chart === 'undefined') return

  const cores = coresGraficos()
  const animacao = (configuracoes.reduzirMovimento || window.matchMedia('(prefers-reduced-motion: reduce)').matches) ? false : { duration: 600, easing: 'easeOutCubic' }
  const legenda = { position: 'bottom', labels: { color: cores.texto, usePointStyle: true, pointStyle: 'circle', padding: 16, font: { weight: '700' } } }
  const humor = dados.distribuicao_humor || []
  desenharGraficoAdmin('graficoAdminHumor', 'grafico-admin-humor', humor.length === 0, t('semHumorPeriodo'), {
    type: 'doughnut',
    data: {
      labels: humor.map(item => nomeHumor(item.emoji)),
      datasets: [{
        data: humor.map(item => item.total),
        backgroundColor: humor.map(item => CORES_HUMOR[item.emoji] || '#D3C0CC'),
        borderColor: cores.superficie,
        borderWidth: 3,
        hoverOffset: 6
      }]
    },
    options: {
      responsive: true,
      animation: animacao,
      maintainAspectRatio: false,
      cutout: '62%',
      plugins: {
        legend: legenda,
        tooltip: {
          ...tooltipGraficos(cores),
          callbacks: {
            label: contexto => {
              const item = humor[contexto.dataIndex]
              return ` ${tf('registrosContagem', { n: formatarNumero(item.total) })} · ${tf('pessoasContagem', { n: formatarNumero(item.usuarios) })}`
            }
          }
        }
      }
    }
  })

  const meses = dados.usuarios_por_mes || []
  desenharGraficoAdmin('graficoAdminUsuarios', 'grafico-admin-usuarios', false, '', {
    type: 'bar',
    data: {
      labels: meses.map(item => formatarMes(item.mes)),
      datasets: [{ label: t('usuariosNovos'), data: meses.map(item => item.total), borderRadius: 10, borderSkipped: false, backgroundColor: cores.azul, hoverBackgroundColor: cores.azulClaro, maxBarThickness: 48 }]
    },
    options: {
      responsive: true,
      animation: animacao,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: tooltipGraficos(cores) },
      scales: {
        x: { grid: { display: false }, border: { display: false }, ticks: { color: cores.texto, font: { weight: '700' } } },
        y: { beginAtZero: true, grid: { color: cores.grade }, border: { display: false }, ticks: { precision: 0, color: cores.texto, font: { weight: '700' } } }
      }
    }
  })

  const atividade = dados.atividade_diaria || []
  const semAtividade = atividade.every(item => !item.acessos && !item.registros)
  const serie = (rotulo, campo, cor) => ({
    label: rotulo,
    data: atividade.map(item => item[campo]),
    borderColor: cor,
    backgroundColor: cor,
    borderWidth: 2.5,
    tension: 0.35,
    cubicInterpolationMode: 'monotone',
    pointRadius: atividade.length > 45 ? 0 : 3,
    pointHoverRadius: 5
  })
  desenharGraficoAdmin('graficoAdminAtividade', 'grafico-admin-atividade', semAtividade, t('semAtividadePeriodo'), {
    type: 'line',
    data: {
      labels: atividade.map(item => formatarData(item.dia)),
      datasets: [
        serie(t('serieAcessos'), 'acessos', cores.azul),
        serie(t('usuariosAtivos'), 'usuarios_ativos', cores.verde),
        serie(t('colunaRegistros'), 'registros', cores.rosa)
      ]
    },
    options: {
      responsive: true,
      animation: animacao,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: { legend: legenda, tooltip: tooltipGraficos(cores) },
      scales: {
        x: { grid: { display: false }, border: { display: false }, ticks: { color: cores.texto, font: { weight: '700' } } },
        y: { beginAtZero: true, grid: { color: cores.grade }, border: { display: false }, ticks: { precision: 0, color: cores.texto, font: { weight: '700' } } }
      }
    }
  })
}

// Ícone discreto da plataforma usada para criar a conta (contas por e-mail e senha não têm ícone).
const NOMES_PROVEDORES = { google: 'Google', outlook: 'Outlook', facebook: 'Facebook' }
function iconeOrigemConta(provedor) {
  if (!NOMES_PROVEDORES[provedor]) return ''
  const rotulo = escaparHtml(tf('contaCriadaCom', { provedor: NOMES_PROVEDORES[provedor] }))
  return `<img src="img/icones/${provedor}.svg" alt="${rotulo}" title="${rotulo}" class="admin-origem-icone" data-marca="${provedor}" width="16" height="16">`
}

async function carregarUsuariosAdmin() {
  const requisicao = ++adminState.requisicaoUsuarios
  const parametros = new URLSearchParams({ page: adminState.pagina, limit: adminState.limite, search: adminState.pesquisa })
  const resultado = await api('GET', `/admin/usuarios?${parametros}`)
  if (requisicao !== adminState.requisicaoUsuarios) return

  const tabela = document.getElementById('admin-usuarios-tabela')
  const paginacao = document.getElementById('admin-paginacao')
  const total = document.getElementById('admin-usuarios-total')

  if (!resultado.sucesso || !Array.isArray(resultado.dados)) {
    tabela.innerHTML = `<tr><td colspan="8" class="admin-tabela-vazia">${t('erroCarregarUsuarios')}</td></tr>`
    paginacao.innerHTML = ''
    total.textContent = ''
    return
  }

  adminState.pagina = resultado.pagina
  total.textContent = tf('usuariosEncontrados', { n: formatarNumero(resultado.total) })

  tabela.innerHTML = resultado.dados.length === 0
    ? `<tr><td colspan="8" class="admin-tabela-vazia">${t('nenhumUsuarioEncontrado')}</td></tr>`
    : resultado.dados.map(usuario => `
    <tr>
      <td>
        <div class="admin-usuario-nome">${escaparHtml(usuario.nome)}${iconeOrigemConta(usuario.provedor_origem)}</div>
        <div class="admin-usuario-email">${escaparHtml(usuario.email)}</div>
      </td>
      <td class="whitespace-nowrap">${formatarDataAdmin(usuario.data_cadastro)}</td>
      <td class="whitespace-nowrap">${usuario.ultimo_acesso ? formatarDataAdmin(usuario.ultimo_acesso, true) : t('nuncaAcessou')}</td>
      <td class="text-right">${formatarNumero(usuario.total_acessos)}</td>
      <td class="text-right">${formatarNumero(usuario.total_registros)}</td>
      <td class="whitespace-nowrap">${usuario.emocao_mais_usada ? `<span class="admin-humor">${imagemHumorAdmin(usuario.emocao_mais_usada)}${escaparHtml(nomeHumor(usuario.emocao_mais_usada))}</span>` : '—'}</td>
      <td><span class="admin-status ${usuario.ativo ? 'admin-status-ativo' : 'admin-status-inativo'}">${usuario.ativo ? t('ativo') : t('inativo')}</span></td>
      <td>
        <div class="flex gap-2">
          <button type="button" data-usuario-id="${usuario.id}" data-usuario-ativo="${usuario.ativo ? 0 : 1}" class="toggle-usuario admin-acao admin-acao-status">${usuario.ativo ? t('desativar') : t('ativar')}</button>
          <button type="button" data-usuario-id="${usuario.id}" data-usuario-nome="${escaparHtml(usuario.nome)}" class="delete-usuario admin-acao admin-acao-excluir">${t('excluir')}</button>
        </div>
      </td>
    </tr>`).join('')

  const botaoPagina = (rotulo, destino, ativo) => `<button type="button" data-pagina="${destino}" ${ativo ? '' : 'disabled'} class="admin-pagina-btn">${rotulo}</button>`
  paginacao.innerHTML = resultado.totalPaginas > 1 ? `
    ${botaoPagina(t('anterior'), resultado.pagina - 1, resultado.pagina > 1)}
    <span>${tf('paginaDe', { pagina: resultado.pagina, total: resultado.totalPaginas })}</span>
    ${botaoPagina(t('proxima'), resultado.pagina + 1, resultado.pagina < resultado.totalPaginas)}` : ''

  paginacao.querySelectorAll('button[data-pagina]').forEach(botao => {
    botao.addEventListener('click', () => {
      adminState.pagina = Number(botao.dataset.pagina)
      carregarUsuariosAdmin()
    })
  })

  tabela.querySelectorAll('.toggle-usuario').forEach(botao => {
    botao.addEventListener('click', async () => {
      botao.disabled = true
      const ativo = Number(botao.dataset.usuarioAtivo) === 1
      const resposta = await api('PUT', `/admin/usuarios/${botao.dataset.usuarioId}/status`, { ativo })
      exibirToast(resposta.mensagem || t(resposta.sucesso ? 'statusAtualizado' : 'erroAtualizarStatus'), resposta.sucesso ? 'sucesso' : 'erro')
      if (resposta.sucesso) carregarPainelAdmin()
      else botao.disabled = false
    })
  })

  tabela.querySelectorAll('.delete-usuario').forEach(botao => {
    botao.addEventListener('click', async () => {
      if (!confirm(tf('confirmarExclusaoUsuarioNome', { nome: botao.dataset.usuarioNome }))) return
      botao.disabled = true
      const resposta = await api('DELETE', `/admin/usuarios/${botao.dataset.usuarioId}`)
      exibirToast(resposta.mensagem || t(resposta.sucesso ? 'usuarioRemovido' : 'erroExcluirUsuario'), resposta.sucesso ? 'sucesso' : 'erro')
      if (resposta.sucesso) carregarPainelAdmin()
      else botao.disabled = false
    })
  })
}

function aplicarFiltroAdmin() {
  const inicio = document.getElementById('admin-data-inicio').value
  const fim = document.getElementById('admin-data-fim').value
  if (!inicio || !fim || inicio > fim) {
    exibirToast(t('periodoInvalido'), 'erro')
    return
  }
  adminState.inicio = inicio
  adminState.fim = fim
  carregarResumoAdmin()
}

function buscarUsuariosAdmin(evento) {
  evento.preventDefault()
  adminState.pagina = 1
  adminState.pesquisa = document.getElementById('admin-busca-usuarios').value.trim()
  carregarUsuariosAdmin()
}

function exportarRelatorioCsv() {
  const dados = adminState.resumo
  if (!dados) return

  const celula = valor => {
    const texto = String(valor ?? '')
    return /[";,\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto
  }
  const linha = valores => valores.map(celula).join(',')
  const totais = dados.totais
  const emocao = dados.emocao_mais_usada

  const linhas = [
    linha([t('csvIndicador'), t('csvValor')]),
    linha([t('dataInicial'), dados.periodo.inicio]),
    linha([t('dataFinal'), dados.periodo.fim]),
    linha([t('usuariosCadastrados'), totais.usuarios]),
    linha([t('usuariosNovos'), totais.usuarios_novos]),
    linha([t('usuariosAtivos'), totais.usuarios_ativos]),
    linha([t('serieAcessos'), totais.acessos]),
    linha([t('emocaoMaisUsada'), emocao ? `${emocao.emoji} ${nomeHumor(emocao.emoji)} (${emocao.percentual}%)` : '']),
    linha([t('registrosHumor'), totais.registros_humor]),
    linha([t('mediaSono'), totais.media_sono ?? '']),
    linha([t('energiaMedia'), totais.media_energia ?? '']),
    '',
    linha([t('humor'), t('colunaRegistros'), t('usuarios')]),
    ...(dados.distribuicao_humor || []).map(item => linha([`${item.emoji} ${nomeHumor(item.emoji)}`, item.total, item.usuarios])),
    '',
    linha([t('csvDia'), t('serieAcessos'), t('usuariosAtivos'), t('colunaRegistros')]),
    ...(dados.atividade_diaria || []).map(item => linha([item.dia, item.acessos, item.usuarios_ativos, item.registros]))
  ]

  const blob = new Blob(['\ufeff' + linhas.join('\r\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = t('csvNomeArquivo')
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function lerConfiguracoes() {
  let resultado = { ...configuracoes }
  try {
    const salvas = JSON.parse(localStorage.getItem('dailymind_configuracoes') || '{}')
    resultado = { ...resultado, ...salvas }
  } catch (erro) {}
  if (!traducoes[resultado.idioma]) resultado.idioma = configuracoes.idioma
  try {
    const url = new URL(window.location.href)
    const idiomaUrl = url.searchParams.get('lang')
    if (traducoes[idiomaUrl]) {
      resultado.idioma = idiomaUrl
      localStorage.setItem('dailymind_configuracoes', JSON.stringify(resultado))
      url.searchParams.delete('lang')
      window.history.replaceState({}, '', url)
    }
  } catch (erro) {}
  return resultado
}

let manifestOriginal = null
let urlManifestTraduzido = null

// O manifesto traduzido é servido por uma URL blob:, e URLs relativas dentro dele
// seriam resolvidas contra essa URL blob: (inválida). Por isso, todos os caminhos
// são convertidos em URLs absolutas com base na URL do manifesto original.
function absolutizarUrlsManifest(manifest, urlBase) {
  const absoluta = caminho => (typeof caminho === 'string' ? new URL(caminho, urlBase).href : caminho)
  return {
    ...manifest,
    id: absoluta(manifest.id),
    start_url: absoluta(manifest.start_url),
    scope: absoluta(manifest.scope),
    icons: Array.isArray(manifest.icons)
      ? manifest.icons.map(icone => ({ ...icone, src: absoluta(icone.src) }))
      : manifest.icons
  }
}

async function atualizarManifestIdioma() {
  const link = document.querySelector('link[rel="manifest"]')
  if (!link) return
  if (!manifestOriginal) {
    try {
      const urlManifest = link.href
      const resposta = await fetch(urlManifest)
      if (!resposta.ok) return
      manifestOriginal = absolutizarUrlsManifest(await resposta.json(), urlManifest)
    } catch (_) {
      return
    }
  }
  const manifest = {
    ...manifestOriginal,
    lang: configuracoes.idioma,
    name: t('documentTitulo'),
    description: t('manifestDescricao')
  }
  const blob = new Blob([JSON.stringify(manifest)], { type: 'application/manifest+json' })
  const url = URL.createObjectURL(blob)
  link.href = url
  if (urlManifestTraduzido) URL.revokeObjectURL(urlManifestTraduzido)
  urlManifestTraduzido = url
}

function traduzirInterface() {
  document.querySelectorAll('[data-i18n]').forEach(elemento => {
    const texto = t(elemento.dataset.i18n, elemento.textContent)
    if (texto) elemento.textContent = semEmoji(texto)
  })
  document.querySelectorAll('[data-i18n-aria]').forEach(elemento => {
    const texto = t(elemento.dataset.i18nAria, elemento.getAttribute('aria-label') || '')
    if (texto) elemento.setAttribute('aria-label', texto)
  })
  document.querySelectorAll('[data-i18n-placeholder]').forEach(elemento => {
    const texto = t(elemento.dataset.i18nPlaceholder, elemento.placeholder)
    if (texto) elemento.placeholder = texto
  })
  document.querySelectorAll('[data-i18n-title]').forEach(elemento => {
    const texto = t(elemento.dataset.i18nTitle, elemento.title)
    if (texto) elemento.title = texto
  })
  document.querySelectorAll('.mood-option').forEach(botao => {
    const traducao = traducoesHumor[configuracoes.idioma]?.[botao.dataset.humor]
    if (traducao) {
      botao.querySelector('span:last-child').textContent = traducao.nome
      botao.setAttribute('aria-label', traducao.nome)
    }
  })
  const modalSono = document.getElementById('modal-sono')
  if (modalSono && !modalSono.classList.contains('hidden')) {
    document.getElementById('modal-sono-titulo').textContent = registroSonoEditando
      ? `${t('editar')} ${t('sono').toLowerCase()}`
      : t('horasSono')
    document.getElementById('btn-salvar-sono').textContent = registroSonoEditando ? t('salvarAlteracoes') : t('confirmar')
  }
  const modalEnergia = document.getElementById('modal-energia')
  if (modalEnergia && !modalEnergia.classList.contains('hidden')) {
    document.getElementById('modal-energia-titulo').textContent = registroEnergiaEditando
      ? `${t('editar')} ${t('energia').toLowerCase()}`
      : t('nivelEnergia')
    document.getElementById('btn-salvar-energia').textContent = registroEnergiaEditando ? t('salvarAlteracoes') : t('confirmar')
  }
  document.documentElement.lang = configuracoes.idioma
  document.title = t('documentTitulo')
  atualizarManifestIdioma()
}

function aplicarConfiguracoes() {
  document.body.dataset.tema = configuracoes.tema
  document.body.classList.toggle('fonte-grande', configuracoes.fonteMaior)
  document.body.classList.toggle('alto-contraste', configuracoes.altoContraste)
  document.body.classList.toggle('reduzir-movimento', configuracoes.reduzirMovimento)
  const seletorIdiomaAcesso = document.getElementById('seletor-idioma-acesso')
  if (seletorIdiomaAcesso) seletorIdiomaAcesso.value = configuracoes.idioma
  traduzirInterface()

  if (typeof Chart !== 'undefined') {
    const cores = coresGraficos()
    Chart.defaults.color = cores.texto
    Chart.defaults.borderColor = cores.grade
    Chart.defaults.font.family = "'Nunito', ui-rounded, 'Segoe UI', system-ui, sans-serif"
  }
}

function atualizarConteudoDinamico() {
  if (!usuarioAtual) return
  // A tradução da interface reescreve os textos padrão; o nome real do usuário volta aqui.
  atualizarIdentidadeCabecalho()
  atualizarPreviaPerfil()
  carregarSugestoes()
  carregarHistoricoBemEstar()
  api('GET', `/humor/${usuarioAtual.id}/hoje`).then(resultado => {
    if (resultado.dado) atualizarVisualHumor(resultado.dado.emoji)
  })
  if (!document.getElementById('tela-graficos').classList.contains('hidden')) carregarGraficos()
  if (!document.getElementById('tela-lembretes').classList.contains('hidden')) carregarTodosLembretes()
  if (!document.getElementById('tela-admin').classList.contains('hidden')) carregarPainelAdmin()
  if (notificacoesAbertas) carregarNotificacoes()
}

function atualizarContadorSugestoes() {
  const contador = document.getElementById('sugestoes-contador')
  if (!contador) return
  const minutos = Math.floor(proximaSugestaoEm / 60)
  const segundos = String(proximaSugestaoEm % 60).padStart(2, '0')
  contador.textContent = `${minutos}:${segundos}`
  contador.setAttribute('aria-label', `${t('proximaEm')} ${minutos}:${segundos}`)
}

function iniciarAtualizacaoSugestoes() {
  pararAtualizacaoSugestoes()
  proximaSugestaoEm = 120
  atualizarContadorSugestoes()
  intervaloSugestoes = setInterval(() => {
    proximaSugestaoEm -= 1
    if (proximaSugestaoEm <= 0) {
      proximaSugestaoEm = 120
      carregarSugestoes(true)
    }
    atualizarContadorSugestoes()
  }, 1000)
}

function pararAtualizacaoSugestoes() {
  if (intervaloSugestoes) clearInterval(intervaloSugestoes)
  intervaloSugestoes = null
}

function salvarConfiguracoes() {
  localStorage.setItem('dailymind_configuracoes', JSON.stringify(configuracoes))
  aplicarConfiguracoes()
  atualizarConteudoDinamico()
  const status = document.getElementById('configuracoes-status')
  if (status) {
    status.textContent = t('salvoConfiguracoes')
    setTimeout(() => { status.textContent = '' }, 2500)
  }
}

function carregarConfiguracoesTela() {
  document.getElementById('seletor-tema').value = configuracoes.tema
  document.getElementById('seletor-idioma').value = configuracoes.idioma
  document.getElementById('opcao-fonte-maior').checked = configuracoes.fonteMaior
  document.getElementById('opcao-alto-contraste').checked = configuracoes.altoContraste
  document.getElementById('opcao-reduzir-movimento').checked = configuracoes.reduzirMovimento
}

document.getElementById('seletor-tema').addEventListener('change', (evento) => {
  configuracoes.tema = evento.target.value === 'escuro' ? 'escuro' : 'claro'
  salvarConfiguracoes()
})

document.getElementById('seletor-idioma').addEventListener('change', (evento) => {
  configuracoes.idioma = traducoes[evento.target.value] ? evento.target.value : 'pt-BR'
  salvarConfiguracoes()
})

// Seletor próprio das telas de login e criação de conta: troca os textos na hora
// e guarda a escolha neste dispositivo (mesma preferência das Configurações).
document.getElementById('seletor-idioma-acesso').addEventListener('change', (evento) => {
  configuracoes.idioma = traducoes[evento.target.value] ? evento.target.value : 'pt-BR'
  salvarConfiguracoes()
})

document.getElementById('opcao-fonte-maior').addEventListener('change', (evento) => {
  configuracoes.fonteMaior = evento.target.checked
  salvarConfiguracoes()
})

document.getElementById('opcao-alto-contraste').addEventListener('change', (evento) => {
  configuracoes.altoContraste = evento.target.checked
  salvarConfiguracoes()
})

document.getElementById('opcao-reduzir-movimento').addEventListener('change', (evento) => {
  configuracoes.reduzirMovimento = evento.target.checked
  salvarConfiguracoes()
})

document.getElementById('btn-atualizar-sugestoes').addEventListener('click', () => {
  proximaSugestaoEm = 120
  atualizarContadorSugestoes()
  carregarSugestoes(true)
})

document.getElementById('btn-admin-filtrar').addEventListener('click', aplicarFiltroAdmin)
document.getElementById('form-admin-busca').addEventListener('submit', buscarUsuariosAdmin)
document.getElementById('btn-exportar-csv').addEventListener('click', exportarRelatorioCsv)

// ==================== MODAIS ====================

function abrirModalHumor() {
  const emojiAtual = document.getElementById('humor-atual').textContent
  document.querySelectorAll('.mood-option').forEach(botao => {
    botao.classList.toggle('selected', botao.dataset.humor === emojiAtual)
  })
  document.getElementById('modal-humor').classList.remove('hidden')
}

function abrirModalSono(registro = null) {
  registroSonoEditando = registro
  const titulo = document.getElementById('modal-sono-titulo')
  const botao = document.getElementById('btn-salvar-sono')
  const horas = registro ? registro.horas_sono : document.getElementById('input-sono').value
  const qualidade = registro ? registro.qualidade : document.getElementById('input-qualidade-sono').value
  document.getElementById('input-sono').value = horas
  document.getElementById('sono-valor').textContent = horas
  document.getElementById('input-qualidade-sono').value = qualidade
  document.getElementById('qualidade-sono-valor').textContent = `${qualidade}/5`
  titulo.textContent = registro ? `${t('editar')} ${t('sono').toLowerCase()}` : t('horasSono')
  botao.textContent = registro ? t('salvarAlteracoes') : t('confirmar')
  document.getElementById('modal-sono').classList.remove('hidden')
}

function abrirModalEnergia(registro = null) {
  registroEnergiaEditando = registro
  const titulo = document.getElementById('modal-energia-titulo')
  const botao = document.getElementById('btn-salvar-energia')
  const nivel = registro ? registro.nivel_energia : document.getElementById('input-energia').value
  document.getElementById('input-energia').value = nivel
  document.getElementById('energia-valor').textContent = nivel
  titulo.textContent = registro ? `${t('editar')} ${t('energia').toLowerCase()}` : t('nivelEnergia')
  botao.textContent = registro ? t('salvarAlteracoes') : t('confirmar')
  document.getElementById('modal-energia').classList.remove('hidden')
}

function abrirModalLembrete() {
  document.getElementById('modal-lembrete').classList.remove('hidden')
}

function fecharModal(id) {
  // Fechar o ajuste de imagem (botão, Esc) equivale a cancelar: nada é aplicado.
  if (id === 'modal-ajuste-imagem') {
    cancelarAjusteImagem()
    return
  }
  // Fechar o código (botão Cancelar, Esc) não cria a conta e para a contagem do reenvio.
  if (id === 'modal-codigo') {
    fecharModalCodigo()
    return
  }
  document.getElementById(id).classList.add('hidden')
}

// ==================== HUMOR ====================

const classesHumor = {
  '😊': 'mood-feliz',
  '😔': 'mood-triste',
  '😰': 'mood-ansioso',
  '😫': 'mood-cansado',
  '😤': 'mood-irritado',
  '😐': 'mood-neutro'
}

function informacaoHumor(emoji) {
  const traducao = traducoesHumor[configuracoes.idioma] || traducoesHumor['pt-BR']
  return traducao[emoji] || traducao['😐']
}

function atualizarVisualHumor(emoji, registrado = true) {
  const informacao = informacaoHumor(emoji)
  const card = document.getElementById('card-humor')
  card.className = `mood-card ${classesHumor[emoji] || classesHumor['😐']} dm-card dm-card-interativo`
  document.getElementById('humor-atual').textContent = emoji
  document.getElementById('humor-texto').textContent = registrado ? informacao.nome : t('humorPergunta')
  document.getElementById('humor-descricao').textContent = registrado
    ? informacao.descricao
    : t('humorEscolha')
  document.getElementById('humor-status').textContent = registrado ? t('registradoHoje') : t('aindaNaoRegistrado')
  document.querySelectorAll('.mood-option').forEach(botao => {
    botao.classList.toggle('selected', registrado && botao.dataset.humor === emoji)
  })
}

async function registrarHumor(emoji) {
  const resultado = await api('POST', '/humor', { usuario_id: usuarioAtual.id, emoji })
  if (resultado.sucesso) {
    atualizarVisualHumor(emoji)
    exibirToast(`${t('humorAtualizado')}: ${informacaoHumor(emoji).nome}!`)
    fecharModal('modal-humor')
    carregarSugestoes()
    carregarHistoricoBemEstar()
    carregarGraficos()
  } else {
    exibirToast(resultado.mensagem || t('erroHumor'), 'erro')
  }
}

// ==================== SONO ====================

function atualizarBarraSono(horas) {
  const valor = Math.min(Math.max((horas / 12) * 100, 0), 100)
  const barra = document.getElementById('sono-bar')
  if (barra) barra.style.width = `${valor}%`
}

function atualizarBarraEnergia(nivel) {
  const valor = Math.min(Math.max((nivel / 10) * 100, 0), 100)
  const barra = document.getElementById('energia-bar')
  if (barra) barra.style.width = `${valor}%`
}

document.getElementById('input-sono').addEventListener('input', (e) => {
  document.getElementById('sono-valor').textContent = e.target.value
  atualizarBarraSono(parseFloat(e.target.value))
})

document.getElementById('input-qualidade-sono').addEventListener('input', (e) => {
  document.getElementById('qualidade-sono-valor').textContent = `${e.target.value}/5`
})

async function registrarSono() {
  const horas = parseFloat(document.getElementById('input-sono').value)
  const qualidade = parseInt(document.getElementById('input-qualidade-sono').value)
  const editando = Boolean(registroSonoEditando)
  const endpoint = editando ? `/sono/${registroSonoEditando.id}` : '/sono'
  const resultado = await api(editando ? 'PUT' : 'POST', endpoint, {
    usuario_id: usuarioAtual.id,
    horas_sono: horas,
    qualidade
  })
  if (resultado.sucesso) {
    exibirToast(editando ? t('sonoAtualizado') : t('sonoRegistrado'))
    fecharModal('modal-sono')
    registroSonoEditando = null
    document.getElementById('sono-texto').textContent = `${horas}h ${t('sonoResumo')}`
    atualizarBarraSono(horas)
    carregarHistoricoBemEstar()
    carregarGraficos()
  } else {
    exibirToast(resultado.mensagem || t('naoSalvo'), 'erro')
  }
}

// ==================== ENERGIA ====================

document.getElementById('input-energia').addEventListener('input', (e) => {
  document.getElementById('energia-valor').textContent = e.target.value
  atualizarBarraEnergia(parseInt(e.target.value))
})

async function registrarEnergia() {
  const nivel = parseInt(document.getElementById('input-energia').value)
  const editando = Boolean(registroEnergiaEditando)
  const endpoint = editando ? `/energia/${registroEnergiaEditando.id}` : '/energia'
  const resultado = await api(editando ? 'PUT' : 'POST', endpoint, {
    usuario_id: usuarioAtual.id,
    nivel_energia: nivel
  })
  if (resultado.sucesso) {
    exibirToast(editando ? t('energiaAtualizada') : t('energiaRegistrada'))
    fecharModal('modal-energia')
    registroEnergiaEditando = null
    document.getElementById('energia-texto').textContent = `${nivel}/10 ${t('energiaResumo')}`
    atualizarBarraEnergia(nivel)
    carregarHistoricoBemEstar()
    carregarGraficos()
  } else {
    exibirToast(resultado.mensagem || t('naoSalvo'), 'erro')
  }
}

// ==================== LEMBRETES ====================

function selecionarIcone(icone) {
  iconeSelecionado = icone
  document.querySelectorAll('.icone-btn').forEach(btn => {
    btn.classList.remove('border-mint-500', 'bg-mint-50')
    btn.classList.add('border-gray-200')
  })
  event.target.classList.remove('border-gray-200')
  event.target.classList.add('border-mint-500', 'bg-mint-50')
}

document.getElementById('form-lembrete').addEventListener('submit', async (e) => {
  e.preventDefault()
  const titulo = document.getElementById('lembrete-titulo').value.trim()
  const objeto_deixado = document.getElementById('lembrete-objeto').value.trim()
  const hora_deixado = document.getElementById('lembrete-hora').value

  const resultado = await api('POST', '/lembretes', {
    usuario_id: usuarioAtual.id,
    titulo,
    icone: iconeSelecionado,
    objeto_deixado: objeto_deixado || null,
    hora_deixado: hora_deixado || null
  })

  if (resultado.sucesso) {
    exibirToast(t('lembreteCriado'))
    fecharModal('modal-lembrete')
    document.getElementById('lembrete-titulo').value = ''
    document.getElementById('lembrete-objeto').value = ''
    document.getElementById('lembrete-hora').value = ''
    carregarLembretes()
    atualizarBadge()
  }
})

async function carregarLembretes() {
  const resultado = await api('GET', `/lembretes/${usuarioAtual.id}`)
  const container = document.getElementById('lista-lembretes')

  if (!resultado.sucesso || !Array.isArray(resultado.dados) || resultado.dados.length === 0) {
    container.innerHTML = `<div class="dm-vazio"><img src="img/mimo/mimo.svg" alt="Mimo" class="dm-vazio-mimo" width="200" height="250"><p>${t('semLembretes')}</p></div>`
    return
  }

  container.innerHTML = resultado.dados.map(l => `
    <div class="dm-lembrete ${l.concluido ? 'concluido' : ''}">
      <button type="button" onclick="alternarLembrete(${l.id})" aria-pressed="${l.concluido ? 'true' : 'false'}" aria-label="${escaparHtml(l.titulo)}" class="dm-lembrete-check ${l.concluido ? 'marcado' : ''}">
        ${l.concluido ? '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"></path></svg>' : ''}
      </button>
      <span class="dm-lembrete-icone">${imagemIcone(l.icone)}</span>
      <div class="flex-1 min-w-0">
        <span class="dm-lembrete-texto">${escaparHtml(l.titulo)}</span>
        ${l.objeto_deixado ? `<span class="dm-lembrete-detalhe">${imagemIcone('caixa', 'dm-ico-inline', true)} ${t('objeto')}: ${escaparHtml(l.objeto_deixado)}</span>` : ''}
        ${l.hora_deixado ? `<span class="dm-lembrete-detalhe">${imagemIcone('relogio', 'dm-ico-inline', true)} ${t('horario')}: ${escaparHtml(l.hora_deixado)}</span>` : ''}
      </div>
      <button type="button" onclick="removerLembrete(${l.id})" aria-label="${t('excluir')}: ${escaparHtml(l.titulo)}" class="dm-lembrete-remover">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
      </button>
    </div>
  `).join('')
}

async function carregarTodosLembretes() {
  const resultado = await api('GET', `/lembretes/${usuarioAtual.id}`)
  const container = document.getElementById('lista-lembretes-tela')

  if (!resultado.sucesso || !Array.isArray(resultado.dados) || resultado.dados.length === 0) {
    container.innerHTML = `<div class="dm-vazio"><img src="img/mimo/mimo.svg" alt="Mimo" class="dm-vazio-mimo" width="200" height="250"><p>${t('nenhumLembrete')}</p></div>`
    return
  }

  container.innerHTML = resultado.dados.map(l => `
    <div class="dm-lembrete dm-lembrete-tela ${l.concluido ? 'concluido' : ''}">
      <div class="flex items-center gap-3">
        <button type="button" onclick="alternarLembrete(${l.id})" aria-pressed="${l.concluido ? 'true' : 'false'}" aria-label="${escaparHtml(l.titulo)}" class="dm-lembrete-check ${l.concluido ? 'marcado' : ''}">
          ${l.concluido ? '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"></path></svg>' : ''}
        </button>
        <span class="dm-lembrete-icone dm-lembrete-icone-grande">${imagemIcone(l.icone)}</span>
      </div>
      <div class="flex-1 min-w-0">
        <span class="dm-lembrete-texto">${escaparHtml(l.titulo)}</span>
        ${l.objeto_deixado ? `<span class="dm-lembrete-detalhe mt-1">${imagemIcone('caixa', 'dm-ico-inline', true)} ${t('objeto')}: <strong>${escaparHtml(l.objeto_deixado)}</strong></span>` : ''}
        ${l.hora_deixado ? `<span class="dm-lembrete-detalhe">${imagemIcone('relogio', 'dm-ico-inline', true)} ${t('horario')}: <strong>${escaparHtml(l.hora_deixado)}</strong></span>` : ''}
      </div>
      <button type="button" onclick="removerLembrete(${l.id})" aria-label="${t('excluir')}: ${escaparHtml(l.titulo)}" class="dm-lembrete-remover">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
      </button>
    </div>
  `).join('')
}

async function alternarLembrete(id) {
  const resultado = await api('PUT', `/lembretes/${id}/toggle`)
  if (!resultado.sucesso) {
    exibirToast(resultado.mensagem || t('acaoFalhou'), 'erro')
    return
  }
  carregarLembretes()
  carregarTodosLembretes()
  atualizarBadge()
}

async function removerLembrete(id) {
  if (confirm(t('removerLembrete'))) {
    const resultado = await api('DELETE', `/lembretes/${id}`)
    if (!resultado.sucesso) {
      exibirToast(resultado.mensagem || t('acaoFalhou'), 'erro')
      return
    }
    exibirToast(t('lembreteRemovido'))
    carregarLembretes()
    carregarTodosLembretes()
    atualizarBadge()
  }
}

async function atualizarBadge() {
  if (!usuarioAtual) return
  const resultado = await api('GET', `/lembretes/${usuarioAtual.id}/pendentes`)
  const badge = document.getElementById('badge-notificacoes')
  if (!resultado.sucesso) return
  if (resultado.total > 0) {
    badge.textContent = resultado.total
    badge.classList.remove('hidden')
  } else {
    badge.classList.add('hidden')
  }
  if (notificacoesAbertas) carregarNotificacoes()
}

async function carregarNotificacoes() {
  if (!usuarioAtual) return
  const lista = document.getElementById('lista-notificacoes')
  const resultado = await api('GET', `/lembretes/${usuarioAtual.id}`)
  if (!resultado.sucesso) {
    lista.innerHTML = `<p class="dm-texto-sm py-3" style="color: var(--perigo)">${t('naoFoiPossivel')}</p>`
    return
  }

  const pendentes = resultado.dados.filter(lembrete => !lembrete.concluido)
  if (pendentes.length === 0) {
    lista.innerHTML = `<p class="dm-texto-fraco dm-texto-sm py-3">${t('tudoEmDia')}</p>`
    return
  }

  lista.innerHTML = pendentes.map(lembrete => `
    <button type="button" onclick="abrirLembretesAPartirDaNotificacao()" class="notification-item">
      <span class="dm-icone-tile dm-tile-pessego">${imagemIcone(lembrete.icone || '📌', 'dm-ico', true)}</span>
      <span class="min-w-0 text-left">
        <strong class="block truncate">${escaparHtml(lembrete.titulo)}</strong>
        <small class="block">${lembrete.hora_deixado ? `${t('horario')}: ${escaparHtml(lembrete.hora_deixado)}` : t('lembretePendente')}</small>
      </span>
    </button>
  `).join('')
}

function alternarNotificacoes() {
  notificacoesAbertas = !notificacoesAbertas
  const painel = document.getElementById('painel-notificacoes')
  const botao = document.getElementById('btn-notificacoes')
  painel.classList.toggle('hidden', !notificacoesAbertas)
  botao.setAttribute('aria-expanded', String(notificacoesAbertas))
  if (notificacoesAbertas) carregarNotificacoes()
}

function fecharNotificacoes() {
  notificacoesAbertas = false
  document.getElementById('painel-notificacoes').classList.add('hidden')
  document.getElementById('btn-notificacoes').setAttribute('aria-expanded', 'false')
}

function abrirLembretesAPartirDaNotificacao() {
  fecharNotificacoes()
  mostrarTela('lembretes')
}

document.getElementById('btn-notificacoes').addEventListener('click', alternarNotificacoes)
document.addEventListener('click', (evento) => {
  const painel = document.getElementById('painel-notificacoes')
  const botao = document.getElementById('btn-notificacoes')
  if (notificacoesAbertas && !painel.contains(evento.target) && !botao.contains(evento.target)) fecharNotificacoes()
})

// ==================== SUGESTÕES ====================

async function carregarSugestoes(renovar = false) {
  if (!usuarioAtual || sugestoesCarregando) return
  sugestoesCarregando = true
  const container = document.getElementById('lista-sugestoes')
  const botao = document.getElementById('btn-atualizar-sugestoes')
  botao.disabled = true
  botao.setAttribute('aria-busy', 'true')
  botao.classList.add('is-loading')
  if (renovar) container.classList.add('is-refreshing')

  try {
    const resultado = await api('GET', `/sugestoes/${usuarioAtual.id}`)

    if (!resultado.sucesso || !Array.isArray(resultado.dados)) {
      container.innerHTML = `<p class="dm-vazio col-span-full">${t('erroSugestoes')}</p>`
      return
    }

    if (resultado.dados.length === 0) {
      container.innerHTML = `<div class="dm-vazio col-span-full"><img src="img/mimo/mimo-neutro.svg" alt="Mimo" class="dm-vazio-mimo" width="200" height="184"><p>${t('carregarSugestoes')}</p></div>`
      return
    }

    container.innerHTML = resultado.dados.map(s => {
      const sugestao = traduzirSugestao(s)
      return `
      <div class="suggestion-card">
        <div class="flex items-start justify-between gap-3">
          <div class="suggestion-icon">${imagemIcone(s.icone)}</div>
          <span class="suggestion-tag">${t('paraVoce')}</span>
        </div>
        <h4 class="suggestion-titulo">${sugestao.titulo}</h4>
        <p class="suggestion-descricao">${sugestao.descricao}</p>
      </div>
    `
    }).join('')
  } finally {
    sugestoesCarregando = false
    botao.disabled = false
    botao.setAttribute('aria-busy', 'false')
    botao.classList.remove('is-loading')
    container.classList.remove('is-refreshing')
  }
}

// ==================== GRÁFICOS ====================

let graficoHumor = null
let graficoSono = null
let graficoEnergia = null

function resetarCanvasVazio(idCanvas, mensagem) {
  const canvas = document.getElementById(idCanvas)
  if (!canvas) return
  const area = canvas.parentElement
  const vazio = area.querySelector('.chart-empty')
  if (vazio) vazio.remove()
  canvas.style.display = 'block'
  canvas.dataset.empty = 'false'

  const placeholder = document.createElement('div')
  placeholder.className = 'chart-empty'
  placeholder.textContent = mensagem
  area.appendChild(placeholder)
  canvas.style.display = 'none'
  canvas.dataset.empty = 'true'
}

function limparEstadoGraficoVazio(idCanvas) {
  const canvas = document.getElementById(idCanvas)
  if (!canvas) return
  const area = canvas.parentElement
  const placeholder = area.querySelector('.chart-empty')
  if (placeholder) placeholder.remove()
  canvas.style.display = 'block'
  canvas.dataset.empty = 'false'
}

function formatarData(data) {
  return new Date(`${data}T12:00:00`).toLocaleDateString(configuracoes.idioma, {
    day: '2-digit',
    month: 'short'
  })
}

function editarSonoHistorico(id) {
  const registro = historicoSono.find(item => item.id === id)
  if (registro) abrirModalSono(registro)
}

function editarEnergiaHistorico(id) {
  const registro = historicoEnergia.find(item => item.id === id)
  if (registro) abrirModalEnergia(registro)
}

function renderizarHistoricoBemEstar() {
  const listaSono = document.getElementById('historico-sono')
  const listaEnergia = document.getElementById('historico-energia')

  listaSono.innerHTML = historicoSono.length
    ? historicoSono.slice(0, 5).map(registro => `
      <div class="dm-item-historico">
        <div class="dm-item-historico-info">
          <span class="dm-lembrete-icone">${imagemIcone('lua', 'dm-ico', true)}</span>
          <div class="min-w-0">
            <p class="dm-item-titulo">${registro.horas_sono}h ${t('sonoResumo')}</p>
            <p class="dm-item-meta">${formatarData(registro.data_registro)} · ${t('qualidade')} ${registro.qualidade}/5</p>
          </div>
        </div>
        <button type="button" onclick="editarSonoHistorico(${registro.id})" class="dm-item-editar">${t('editar')}</button>
      </div>
    `).join('')
    : `<p class="dm-vazio">${t('nenhumSono')}</p>`

  listaEnergia.innerHTML = historicoEnergia.length
    ? historicoEnergia.slice(0, 5).map(registro => `
      <div class="dm-item-historico">
        <div class="dm-item-historico-info">
          <span class="dm-lembrete-icone">${imagemIcone('raio', 'dm-ico', true)}</span>
          <div class="min-w-0 flex-1">
            <div class="flex items-center justify-between gap-3">
              <p class="dm-item-titulo">${registro.nivel_energia}/10</p>
              <span class="dm-item-meta">${formatarData(registro.data_registro)}</span>
            </div>
            <div class="dm-mini-barra" aria-hidden="true"><div style="width: ${registro.nivel_energia * 10}%"></div></div>
          </div>
        </div>
        <button type="button" onclick="editarEnergiaHistorico(${registro.id})" class="dm-item-editar">${t('editar')}</button>
      </div>
    `).join('')
    : `<p class="dm-vazio">${t('nenhumaEnergia')}</p>`
}

async function carregarHistoricoBemEstar() {
  const [sono, energia] = await Promise.all([
    api('GET', `/sono/${usuarioAtual.id}`),
    api('GET', `/energia/${usuarioAtual.id}`)
  ])
  historicoSono = sono.dados || []
  historicoEnergia = energia.dados || []
  renderizarHistoricoBemEstar()
}

async function carregarGraficos() {
  if (!usuarioAtual) return
  const usuarioId = usuarioAtual.id
  const [dadosHumor, dadosSono, dadosEnergia] = await Promise.all([
    api('GET', `/humor/${usuarioId}`),
    api('GET', `/sono/${usuarioId}`),
    api('GET', `/energia/${usuarioId}`)
  ])
  if (!usuarioAtual || usuarioAtual.id !== usuarioId) return
  if (![dadosHumor, dadosSono, dadosEnergia].every(resultado => resultado.sucesso && Array.isArray(resultado.dados))) {
    // Só avisa quando a pessoa está vendo os gráficos; a atualização em segundo plano
    // (após registrar humor, sono ou energia) não deve exibir erro fora dessa tela.
    if (!document.getElementById('tela-graficos').classList.contains('hidden')) exibirToast(t('erroGraficos'), 'erro')
    return
  }

  const humorVazio = !Array.isArray(dadosHumor.dados) || dadosHumor.dados.length === 0
  const sonoVazio = !Array.isArray(dadosSono.dados) || dadosSono.dados.length === 0
  const energiaVazia = !Array.isArray(dadosEnergia.dados) || dadosEnergia.dados.length === 0

  if (graficoHumor) { graficoHumor.destroy(); graficoHumor = null }
  if (graficoSono) { graficoSono.destroy(); graficoSono = null }
  if (graficoEnergia) { graficoEnergia.destroy(); graficoEnergia = null }

  limparEstadoGraficoVazio('grafico-humor')
  limparEstadoGraficoVazio('grafico-sono')
  limparEstadoGraficoVazio('grafico-energia')

  if (humorVazio) resetarCanvasVazio('grafico-humor', t('semHumorGrafico'))
  if (sonoVazio) resetarCanvasVazio('grafico-sono', t('semSonoGrafico'))
  if (energiaVazia) resetarCanvasVazio('grafico-energia', t('semEnergiaGrafico'))

  if (humorVazio && sonoVazio && energiaVazia) return

  const cores = coresGraficos()
  const semMovimento = configuracoes.reduzirMovimento || window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const opcoesBase = {
    responsive: true,
    maintainAspectRatio: false,
    animation: semMovimento ? false : { duration: 600, easing: 'easeOutCubic' },
    interaction: { mode: 'nearest', intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: { ...tooltipGraficos(cores), displayColors: false }
    },
    scales: {
      x: {
        grid: { display: false, drawBorder: false },
        border: { display: false },
        ticks: { color: cores.texto, font: { weight: '700', size: 12 } }
      },
      y: {
        grid: { color: cores.grade, drawBorder: false },
        border: { display: false },
        ticks: { color: cores.texto, font: { weight: '700', size: 12 } }
      }
    }
  }
  const transparente = (hex, alfa) => {
    const n = parseInt(hex.slice(1), 16)
    return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${alfa})`
  }

  const mapaEmoji = { '😊': 5, '😔': 2, '😰': 3, '😫': 2, '😤': 1, '😐': 3 }

  if (!humorVazio) {
    const labelsHumor = dadosHumor.dados.map(d => formatarData(d.data_registro)).reverse()
    const valoresHumor = dadosHumor.dados.map(d => mapaEmoji[d.emoji] || 3).reverse()
    graficoHumor = new Chart(document.getElementById('grafico-humor'), {
      type: 'line',
      data: {
        labels: labelsHumor,
        datasets: [{
          label: t('humor'),
          data: valoresHumor,
          borderColor: cores.rosa,
          borderWidth: 3,
          pointRadius: 4,
          pointHoverRadius: 6,
          pointBackgroundColor: cores.rosa,
          pointBorderColor: cores.superficie,
          pointBorderWidth: 2,
          backgroundColor: transparente(cores.rosa, 0.14),
          fill: true,
          tension: 0.38,
          cubicInterpolationMode: 'monotone'
        }]
      },
      options: {
        ...opcoesBase,
        scales: {
          ...opcoesBase.scales,
          y: {
            ...opcoesBase.scales.y,
            min: 0,
            max: 6,
            ticks: { ...opcoesBase.scales.y.ticks, stepSize: 1 }
          }
        }
      }
    })
  }

  if (!sonoVazio) {
    const labelsSono = dadosSono.dados.map(d => formatarData(d.data_registro)).reverse()
    const valoresSono = dadosSono.dados.map(d => d.horas_sono).reverse()
    graficoSono = new Chart(document.getElementById('grafico-sono'), {
      type: 'bar',
      data: {
        labels: labelsSono,
        datasets: [{
          label: t('horasSono'),
          data: valoresSono,
          backgroundColor: cores.azul,
          hoverBackgroundColor: cores.azulClaro,
          borderRadius: 10,
          borderSkipped: false,
          borderColor: cores.azul,
          borderWidth: 0,
          maxBarThickness: 40
        }]
      },
      options: {
        ...opcoesBase,
        scales: {
          ...opcoesBase.scales,
          y: {
            ...opcoesBase.scales.y,
            min: 0,
            max: 12,
            ticks: { ...opcoesBase.scales.y.ticks, stepSize: 2 }
          }
        }
      }
    })
  }

  if (!energiaVazia) {
    const labelsEnergia = dadosEnergia.dados.map(d => formatarData(d.data_registro)).reverse()
    const valoresEnergia = dadosEnergia.dados.map(d => d.nivel_energia).reverse()
    graficoEnergia = new Chart(document.getElementById('grafico-energia'), {
      type: 'line',
      data: {
        labels: labelsEnergia,
        datasets: [{
          label: t('energia'),
          data: valoresEnergia,
          borderColor: cores.verde,
          borderWidth: 3,
          pointRadius: 4,
          pointHoverRadius: 6,
          pointBackgroundColor: cores.verde,
          pointBorderColor: cores.superficie,
          pointBorderWidth: 2,
          backgroundColor: transparente(cores.verde, 0.14),
          fill: true,
          tension: 0.34,
          cubicInterpolationMode: 'monotone'
        }]
      },
      options: {
        ...opcoesBase,
        scales: {
          ...opcoesBase.scales,
          y: {
            ...opcoesBase.scales.y,
            min: 0,
            max: 10,
            ticks: { ...opcoesBase.scales.y.ticks, stepSize: 2 }
          }
        }
      }
    })
  }
}

// ==================== PERFIL ====================

async function carregarPerfil() {
  if (perfilAlteradoLocalmente) return
  const idSessao = sessaoPerfil
  const usuarioId = usuarioAtual.id
  const resultado = await api('GET', `/usuarios/${usuarioId}`)
  if (idSessao !== sessaoPerfil || !usuarioAtual || usuarioAtual.id !== usuarioId) return
  if (!resultado.sucesso || !resultado.usuario) {
    exibirToast(t('erroSessao'), 'erro')
    fazerLogout()
    return
  }

  usuarioAtual = resultado.usuario

  document.getElementById('perfil-nome').value = usuarioAtual.nome || ''
  document.getElementById('perfil-email').value = usuarioAtual.email || ''
  document.getElementById('perfil-idade').value = usuarioAtual.idade || ''
  document.getElementById('perfil-ocupacao').value = usuarioAtual.ocupacao || ''
  document.getElementById('perfil-bio').value = usuarioAtual.bio || ''
  preencherIdentificacao('perfil', usuarioAtual)
  atualizarPreviaPerfil()
}

function atualizarPreviaPerfil() {
  const nome = document.getElementById('perfil-nome').value.trim() || t('usuarioPadrao')
  const idade = document.getElementById('perfil-idade').value
  const ocupacao = document.getElementById('perfil-ocupacao').value.trim()
  const bio = document.getElementById('perfil-bio').value.trim()
  const avatar = document.getElementById('perfil-avatar-preview')
  const banner = document.getElementById('perfil-banner-preview')
  const bannerImagem = document.getElementById('perfil-banner-imagem')

  document.getElementById('perfil-nome-preview').textContent = nome
  document.getElementById('perfil-idade-preview').textContent = idade ? `${idade} ${t('anos')}` : t('perfilPadrao')
  document.getElementById('perfil-ocupacao-preview').textContent = ocupacao || 'DailyMind'
  document.getElementById('perfil-bio-preview').textContent = bio
  document.getElementById('perfil-bio-contador').textContent = `${bio.length}/280`
  // O símbolo acompanha o que está marcado no formulário (como a foto e o nome).
  document.getElementById('selo-cordao-perfil').classList.toggle('hidden', !exibeCordao(lerIdentificacaoForm('perfil')))
  const fotoPerfilExibida = fotosPerfilPendentes.foto_perfil || usuarioAtual?.foto_perfil
  if (fotoPerfilExibida) {
    avatar.textContent = ''
    avatar.style.backgroundImage = `url("${fotoPerfilExibida}")`
    avatar.classList.add('has-image')
  } else {
    avatar.textContent = inicialDoNome(nome)
    avatar.style.backgroundImage = ''
    avatar.classList.remove('has-image')
  }

  // O cabeçalho mostra apenas o que já está salvo na conta.
  atualizarIdentidadeCabecalho()

  const bannerPerfilExibido = fotosPerfilPendentes.banner_perfil || usuarioAtual?.banner_perfil
  if (bannerPerfilExibido) {
    bannerImagem.src = bannerPerfilExibido
    bannerImagem.hidden = false
    banner.classList.add('has-image')
  } else {
    bannerImagem.removeAttribute('src')
    bannerImagem.hidden = true
    banner.classList.remove('has-image')
  }
}

function limparImagensPerfil() {
  fotosPerfilPendentes = { foto_perfil: null, banner_perfil: null }
  const avatar = document.getElementById('perfil-avatar-preview')
  const banner = document.getElementById('perfil-banner-preview')
  const botaoPerfil = document.getElementById('btn-perfil')
  if (avatar) {
    avatar.style.backgroundImage = ''
    avatar.classList.remove('has-image')
  }
  if (banner) {
    banner.classList.remove('has-image')
    const bannerImagem = document.getElementById('perfil-banner-imagem')
    if (bannerImagem) {
      bannerImagem.removeAttribute('src')
      bannerImagem.hidden = true
    }
  }
  if (botaoPerfil) {
    botaoPerfil.style.backgroundImage = ''
    botaoPerfil.classList.remove('has-image')
  }
  const inicial = document.getElementById('inicial-usuario')
  if (inicial) inicial.hidden = false
  fecharAjusteImagem()
}

// ==================== AJUSTE DE IMAGEM (FOTO E BANNER) ====================
// A imagem escolhida abre num editor; só ao Confirmar o recorte vira a prévia
// pendente do perfil, que é gravada na conta ao clicar em "Salvar alterações".

const configuracaoAjusteImagem = {
  foto_perfil: { proporcao: 1, saidaLargura: 512, saidaAltura: 512, circular: true, permiteGirar: true, titulo: 'ajustarFotoTitulo', input: 'perfil-foto' },
  banner_perfil: { proporcao: 4, saidaLargura: 1600, saidaAltura: 400, circular: false, permiteGirar: false, titulo: 'ajustarBannerTitulo', input: 'perfil-banner' }
}
const LADO_MAXIMO_EDICAO = 2048
const ZOOM_MAXIMO = 4
const PASSO_TECLADO = 12
let ajusteImagem = null

// Lê o arquivo e cria uma cópia reduzida para editar com fluidez, sem distorcer.
function lerImagemParaAjuste(arquivo) {
  return new Promise((resolve, reject) => {
    const endereco = URL.createObjectURL(arquivo)
    const imagem = new Image()
    imagem.onload = () => {
      URL.revokeObjectURL(endereco)
      if (!imagem.naturalWidth || !imagem.naturalHeight) {
        reject(new Error('Imagem vazia'))
        return
      }
      const escala = Math.min(1, LADO_MAXIMO_EDICAO / Math.max(imagem.naturalWidth, imagem.naturalHeight))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(imagem.naturalWidth * escala))
      canvas.height = Math.max(1, Math.round(imagem.naturalHeight * escala))
      const contexto = canvas.getContext('2d')
      contexto.imageSmoothingQuality = 'high'
      contexto.drawImage(imagem, 0, 0, canvas.width, canvas.height)
      resolve(canvas)
    }
    imagem.onerror = () => {
      URL.revokeObjectURL(endereco)
      reject(new Error('Imagem inválida'))
    }
    imagem.src = endereco
  })
}

function dimensoesGiradas() {
  const { fonte, rotacao } = ajusteImagem
  return rotacao % 180 === 0
    ? { largura: fonte.width, altura: fonte.height }
    : { largura: fonte.height, altura: fonte.width }
}

// Menor escala em que a imagem ainda cobre toda a moldura (zoom 1).
function escalaBaseAjuste() {
  const { largura, altura } = dimensoesGiradas()
  const { quadro } = ajusteImagem
  return Math.max(quadro.largura / largura, quadro.altura / altura)
}

function escalaAtualAjuste() {
  return escalaBaseAjuste() * ajusteImagem.zoom
}

// Impede que a imagem deixe espaços vazios dentro da moldura.
function limitarPosicaoAjuste() {
  const { largura, altura } = dimensoesGiradas()
  const escala = escalaAtualAjuste()
  const { quadro } = ajusteImagem
  const limiteX = Math.max(0, (largura * escala - quadro.largura) / 2)
  const limiteY = Math.max(0, (altura * escala - quadro.altura) / 2)
  ajusteImagem.x = Math.min(limiteX, Math.max(-limiteX, ajusteImagem.x))
  ajusteImagem.y = Math.min(limiteY, Math.max(-limiteY, ajusteImagem.y))
}

function medirAreaAjuste() {
  const area = document.getElementById('ajuste-imagem-area')
  const canvas = document.getElementById('ajuste-imagem-canvas')
  const { config } = ajusteImagem
  const larguraArea = Math.max(200, area.clientWidth)
  let alturaArea
  let quadro

  if (config.circular) {
    alturaArea = Math.round(Math.min(larguraArea, 340, Math.max(220, window.innerHeight * 0.45)))
    const margem = Math.max(18, Math.round(alturaArea * 0.09))
    const diametro = alturaArea - margem * 2
    quadro = { x: (larguraArea - diametro) / 2, y: margem, largura: diametro, altura: diametro }
  } else {
    const margemX = Math.max(14, Math.round(larguraArea * 0.04))
    const larguraQuadro = larguraArea - margemX * 2
    const alturaQuadro = larguraQuadro / config.proporcao
    const margemY = Math.max(36, Math.round(alturaQuadro * 0.45))
    alturaArea = Math.round(alturaQuadro + margemY * 2)
    quadro = { x: margemX, y: margemY, largura: larguraQuadro, altura: alturaQuadro }
  }

  // Mantém o mesmo enquadramento quando a tela muda de tamanho.
  if (ajusteImagem.quadro) {
    const fator = quadro.largura / ajusteImagem.quadro.largura
    ajusteImagem.x *= fator
    ajusteImagem.y *= fator
  }

  const densidade = window.devicePixelRatio || 1
  const bordasVerticais = area.offsetHeight - area.clientHeight
  area.style.height = `${alturaArea + bordasVerticais}px`
  canvas.width = Math.round(larguraArea * densidade)
  canvas.height = Math.round(alturaArea * densidade)
  canvas.style.width = `${larguraArea}px`
  canvas.style.height = `${alturaArea}px`
  Object.assign(ajusteImagem, { larguraArea, alturaArea, densidade, quadro })
  limitarPosicaoAjuste()
}

function tracarMolduraAjuste(contexto) {
  const { quadro, config } = ajusteImagem
  if (config.circular) {
    contexto.arc(quadro.x + quadro.largura / 2, quadro.y + quadro.altura / 2, quadro.largura / 2, 0, Math.PI * 2)
  } else {
    contexto.rect(quadro.x, quadro.y, quadro.largura, quadro.altura)
  }
}

function desenharAjusteImagem() {
  if (!ajusteImagem?.quadro) return
  const { fonte, quadro, larguraArea, alturaArea, densidade, rotacao, x, y } = ajusteImagem
  const contexto = document.getElementById('ajuste-imagem-canvas').getContext('2d')
  const escala = escalaAtualAjuste()

  contexto.setTransform(densidade, 0, 0, densidade, 0, 0)
  contexto.clearRect(0, 0, larguraArea, alturaArea)
  contexto.imageSmoothingQuality = 'high'

  contexto.save()
  contexto.translate(quadro.x + quadro.largura / 2 + x, quadro.y + quadro.altura / 2 + y)
  contexto.rotate(rotacao * Math.PI / 180)
  contexto.scale(escala, escala)
  contexto.drawImage(fonte, -fonte.width / 2, -fonte.height / 2)
  contexto.restore()

  // Escurece tudo o que ficará de fora do recorte.
  contexto.save()
  contexto.beginPath()
  contexto.rect(0, 0, larguraArea, alturaArea)
  tracarMolduraAjuste(contexto)
  contexto.fillStyle = 'rgba(30, 27, 45, 0.62)'
  contexto.fill('evenodd')

  // Guias discretas (regra dos terços) e contorno da área visível.
  contexto.beginPath()
  tracarMolduraAjuste(contexto)
  contexto.clip()
  contexto.strokeStyle = 'rgba(255, 255, 255, 0.35)'
  contexto.lineWidth = 1
  contexto.beginPath()
  for (let i = 1; i < 3; i += 1) {
    const gx = quadro.x + (quadro.largura * i) / 3
    const gy = quadro.y + (quadro.altura * i) / 3
    contexto.moveTo(gx, quadro.y)
    contexto.lineTo(gx, quadro.y + quadro.altura)
    contexto.moveTo(quadro.x, gy)
    contexto.lineTo(quadro.x + quadro.largura, gy)
  }
  contexto.stroke()
  contexto.restore()

  contexto.save()
  contexto.beginPath()
  tracarMolduraAjuste(contexto)
  contexto.strokeStyle = '#FFFFFF'
  contexto.lineWidth = 2
  contexto.stroke()
  contexto.restore()
}

// Muda o zoom mantendo fixo o ponto indicado (centro, cursor ou pinça).
function definirZoomAjuste(novoZoom, ponto = null) {
  if (!ajusteImagem) return
  const zoom = Math.min(ZOOM_MAXIMO, Math.max(1, novoZoom))
  const { quadro } = ajusteImagem
  const escalaAntes = escalaAtualAjuste()
  const px = ponto ? ponto.x - (quadro.x + quadro.largura / 2) : 0
  const py = ponto ? ponto.y - (quadro.y + quadro.altura / 2) : 0
  ajusteImagem.zoom = zoom
  const proporcao = escalaAtualAjuste() / escalaAntes
  ajusteImagem.x = px - (px - ajusteImagem.x) * proporcao
  ajusteImagem.y = py - (py - ajusteImagem.y) * proporcao
  limitarPosicaoAjuste()
  document.getElementById('ajuste-imagem-zoom').value = String(zoom)
  desenharAjusteImagem()
}

function moverAjusteImagem(dx, dy) {
  if (!ajusteImagem) return
  ajusteImagem.x += dx
  ajusteImagem.y += dy
  limitarPosicaoAjuste()
  desenharAjusteImagem()
}

function girarAjusteImagem() {
  if (!ajusteImagem?.config.permiteGirar) return
  // Gira em torno do centro da moldura, mantendo o mesmo ponto em foco.
  const { x, y } = ajusteImagem
  ajusteImagem.rotacao = (ajusteImagem.rotacao + 90) % 360
  ajusteImagem.x = -y
  ajusteImagem.y = x
  limitarPosicaoAjuste()
  desenharAjusteImagem()
}

function pontoNaAreaAjuste(evento) {
  const retangulo = document.getElementById('ajuste-imagem-canvas').getBoundingClientRect()
  return { x: evento.clientX - retangulo.left, y: evento.clientY - retangulo.top }
}

function distanciaPinca() {
  const [a, b] = Array.from(ajusteImagem.ponteiros.values())
  return {
    distancia: Math.hypot(a.x - b.x, a.y - b.y),
    centro: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
  }
}

function capturarStatusPerfil() {
  const status = document.getElementById('perfil-status')
  return { texto: status.textContent, classe: status.className }
}

function restaurarStatusPerfil(anterior) {
  if (!anterior) return
  const status = document.getElementById('perfil-status')
  status.textContent = anterior.texto
  status.className = anterior.classe
}

function abrirAjusteImagem(campo, fonte, statusAnterior) {
  const config = configuracaoAjusteImagem[campo]
  ajusteImagem = {
    campo, config, fonte, statusAnterior,
    sessao: sessaoPerfil, usuarioId: usuarioAtual?.id,
    zoom: 1, rotacao: 0, x: 0, y: 0,
    ponteiros: new Map(), pinca: null, quadro: null
  }

  const titulo = document.getElementById('ajuste-imagem-titulo')
  titulo.dataset.i18n = config.titulo
  titulo.textContent = t(config.titulo)
  document.getElementById('ajuste-imagem-area').classList.toggle('is-circular', config.circular)
  document.getElementById('ajuste-imagem-girar').classList.toggle('hidden', !config.permiteGirar)
  document.getElementById('ajuste-imagem-legenda-cortada').classList.toggle('is-circular', config.circular)
  document.getElementById('ajuste-imagem-zoom').value = '1'
  document.getElementById('btn-confirmar-ajuste-imagem').disabled = false

  document.getElementById('modal-ajuste-imagem').classList.remove('hidden')
  medirAreaAjuste()
  desenharAjusteImagem()
}

// Fecha o editor sem aplicar nada e libera os campos de arquivo para nova escolha.
function fecharAjusteImagem() {
  ajusteImagem = null
  const modal = document.getElementById('modal-ajuste-imagem')
  if (modal) modal.classList.add('hidden')
  const foto = document.getElementById('perfil-foto')
  const banner = document.getElementById('perfil-banner')
  if (foto) foto.value = ''
  if (banner) banner.value = ''
}

function cancelarAjusteImagem() {
  const anterior = ajusteImagem?.statusAnterior
  const mesmaSessao = ajusteImagem && ajusteImagem.sessao === sessaoPerfil
  fecharAjusteImagem()
  if (mesmaSessao) restaurarStatusPerfil(anterior)
}

function confirmarAjusteImagem() {
  if (!ajusteImagem?.quadro) return
  const { campo, config, fonte, quadro, rotacao, x, y, sessao, usuarioId } = ajusteImagem
  if (sessao !== sessaoPerfil || !usuarioAtual || usuarioAtual.id !== usuarioId) {
    fecharAjusteImagem()
    return
  }

  const botao = document.getElementById('btn-confirmar-ajuste-imagem')
  botao.disabled = true
  try {
    const canvas = document.createElement('canvas')
    canvas.width = config.saidaLargura
    canvas.height = config.saidaAltura
    const contexto = canvas.getContext('2d')
    const fator = config.saidaLargura / quadro.largura
    const escala = escalaAtualAjuste() * fator
    contexto.imageSmoothingQuality = 'high'
    // Fundo claro para imagens com transparência (JPEG não tem canal alfa).
    contexto.fillStyle = '#FFFFFF'
    contexto.fillRect(0, 0, canvas.width, canvas.height)
    contexto.translate(canvas.width / 2 + x * fator, canvas.height / 2 + y * fator)
    contexto.rotate(rotacao * Math.PI / 180)
    contexto.scale(escala, escala)
    contexto.drawImage(fonte, -fonte.width / 2, -fonte.height / 2)

    fotosPerfilPendentes[campo] = canvas.toDataURL('image/jpeg', 0.9)
    perfilAlteradoLocalmente = true
    fecharAjusteImagem()
    atualizarPreviaPerfil()
    atualizarStatusPerfil(t('prontoSalvar'))
  } catch (erro) {
    botao.disabled = false
    exibirToast(t('erroImagem'), 'erro')
  }
}

async function carregarImagemPerfil(input, campo) {
  const arquivo = input.files[0]
  if (!arquivo) return
  if (!arquivo.type.startsWith('image/')) {
    input.value = ''
    exibirToast(t('erroImagem'), 'erro')
    return
  }

  const idSessao = sessaoPerfil
  const usuarioId = usuarioAtual?.id
  const statusAnterior = capturarStatusPerfil()
  imagensPerfilCarregando += 1
  atualizarStatusPerfil(t('carregandoImagem'), 'saving')
  try {
    const fonte = await lerImagemParaAjuste(arquivo)
    if (idSessao !== sessaoPerfil || !usuarioAtual || usuarioAtual.id !== usuarioId) return
    abrirAjusteImagem(campo, fonte, statusAnterior)
  } catch (erro) {
    if (idSessao !== sessaoPerfil) return
    input.value = ''
    restaurarStatusPerfil(statusAnterior)
    exibirToast(t('erroImagem'), 'erro')
  } finally {
    imagensPerfilCarregando = Math.max(0, imagensPerfilCarregando - 1)
  }
}

;(function configurarAjusteImagem() {
  const canvas = document.getElementById('ajuste-imagem-canvas')
  const area = document.getElementById('ajuste-imagem-area')

  canvas.addEventListener('pointerdown', (evento) => {
    if (!ajusteImagem) return
    evento.preventDefault()
    canvas.setPointerCapture(evento.pointerId)
    ajusteImagem.ponteiros.set(evento.pointerId, pontoNaAreaAjuste(evento))
    area.classList.add('is-dragging')
    if (ajusteImagem.ponteiros.size === 2) {
      ajusteImagem.pinca = { ...distanciaPinca(), zoom: ajusteImagem.zoom }
    }
  })

  canvas.addEventListener('pointermove', (evento) => {
    if (!ajusteImagem || !ajusteImagem.ponteiros.has(evento.pointerId)) return
    const anterior = ajusteImagem.ponteiros.get(evento.pointerId)
    const atual = pontoNaAreaAjuste(evento)
    ajusteImagem.ponteiros.set(evento.pointerId, atual)
    if (ajusteImagem.ponteiros.size === 1) {
      moverAjusteImagem(atual.x - anterior.x, atual.y - anterior.y)
    } else if (ajusteImagem.ponteiros.size === 2 && ajusteImagem.pinca) {
      const { distancia, centro } = distanciaPinca()
      if (ajusteImagem.pinca.distancia > 0) {
        definirZoomAjuste(ajusteImagem.pinca.zoom * (distancia / ajusteImagem.pinca.distancia), centro)
      }
    }
  })

  const soltar = (evento) => {
    if (!ajusteImagem) return
    ajusteImagem.ponteiros.delete(evento.pointerId)
    if (ajusteImagem.ponteiros.size < 2) ajusteImagem.pinca = null
    if (!ajusteImagem.ponteiros.size) area.classList.remove('is-dragging')
  }
  canvas.addEventListener('pointerup', soltar)
  canvas.addEventListener('pointercancel', soltar)

  canvas.addEventListener('wheel', (evento) => {
    if (!ajusteImagem) return
    evento.preventDefault()
    definirZoomAjuste(ajusteImagem.zoom * Math.exp(-evento.deltaY * 0.0015), pontoNaAreaAjuste(evento))
  }, { passive: false })

  area.addEventListener('keydown', (evento) => {
    if (!ajusteImagem) return
    const passo = evento.shiftKey ? PASSO_TECLADO * 4 : PASSO_TECLADO
    const acoes = {
      ArrowLeft: () => moverAjusteImagem(-passo, 0),
      ArrowRight: () => moverAjusteImagem(passo, 0),
      ArrowUp: () => moverAjusteImagem(0, -passo),
      ArrowDown: () => moverAjusteImagem(0, passo),
      '+': () => definirZoomAjuste(ajusteImagem.zoom + 0.1),
      '=': () => definirZoomAjuste(ajusteImagem.zoom + 0.1),
      '-': () => definirZoomAjuste(ajusteImagem.zoom - 0.1)
    }
    if (acoes[evento.key]) {
      evento.preventDefault()
      acoes[evento.key]()
    }
  })

  document.getElementById('ajuste-imagem-zoom').addEventListener('input', (evento) => {
    definirZoomAjuste(Number(evento.target.value))
  })
  document.getElementById('ajuste-imagem-afastar').addEventListener('click', () => {
    if (ajusteImagem) definirZoomAjuste(ajusteImagem.zoom - 0.25)
  })
  document.getElementById('ajuste-imagem-aproximar').addEventListener('click', () => {
    if (ajusteImagem) definirZoomAjuste(ajusteImagem.zoom + 0.25)
  })
  document.getElementById('ajuste-imagem-girar').addEventListener('click', girarAjusteImagem)
  document.getElementById('btn-confirmar-ajuste-imagem').addEventListener('click', confirmarAjusteImagem)
  document.getElementById('btn-cancelar-ajuste-imagem').addEventListener('click', cancelarAjusteImagem)

  window.addEventListener('resize', () => {
    if (!ajusteImagem?.quadro) return
    medirAreaAjuste()
    desenharAjusteImagem()
  })
})()

function atualizarStatusPerfil(texto, estado = '') {
  const status = document.getElementById('perfil-status')
  status.textContent = texto
  status.className = `profile-save-status ${estado}`
}

document.getElementById('perfil-foto').addEventListener('change', (e) => carregarImagemPerfil(e.target, 'foto_perfil'))
document.getElementById('perfil-banner').addEventListener('change', (e) => carregarImagemPerfil(e.target, 'banner_perfil'))
function marcarPerfilAlterado() {
  perfilAlteradoLocalmente = true
  atualizarPreviaPerfil()
}
document.getElementById('perfil-nome').addEventListener('input', marcarPerfilAlterado)
document.getElementById('perfil-idade').addEventListener('input', marcarPerfilAlterado)
document.getElementById('perfil-ocupacao').addEventListener('input', marcarPerfilAlterado)
document.getElementById('perfil-bio').addEventListener('input', marcarPerfilAlterado)
document.getElementById('perfil-bio').addEventListener('input', (e) => {
  document.getElementById('perfil-bio-contador').textContent = `${e.target.value.length}/280`
})
document.getElementById('btn-logout').addEventListener('click', fazerLogout)

document.getElementById('form-perfil').addEventListener('submit', async (e) => {
  e.preventDefault()
  const nome = document.getElementById('perfil-nome').value.trim()
  const idade = document.getElementById('perfil-idade').value
  const ocupacao = document.getElementById('perfil-ocupacao').value.trim()
  const bio = document.getElementById('perfil-bio').value.trim()
  const botaoSalvar = document.getElementById('btn-salvar-perfil')
  // Troca só o texto do rótulo, preservando o span traduzível do botão.
  const rotuloSalvar = botaoSalvar.querySelector('[data-i18n]') || botaoSalvar

  if (!nome) {
    exibirToast(t('nomeObrigatorio'), 'erro')
    return
  }

  if (imagensPerfilCarregando) {
    exibirToast(t('aguardeImagem'), 'erro')
    return
  }

  if (nome.length > 100 || ocupacao.length > 100 || bio.length > 280) {
    exibirToast(t('campoMuitoLongo'), 'erro')
    return
  }

  botaoSalvar.disabled = true
  rotuloSalvar.textContent = t('salvando')
  atualizarStatusPerfil(t('salvando'), 'saving')

  try {
    const resultado = await api('PUT', '/usuarios/perfil', {
      id: usuarioAtual.id,
      nome,
      idade: idade ? parseInt(idade) : null,
      ocupacao: ocupacao || null,
      bio: bio || null,
      foto_perfil: fotosPerfilPendentes.foto_perfil || usuarioAtual.foto_perfil || null,
      banner_perfil: fotosPerfilPendentes.banner_perfil || usuarioAtual.banner_perfil || null,
      ...lerIdentificacaoForm('perfil')
    })

    if (resultado.sucesso) {
      usuarioAtual = resultado.usuario
      fotosPerfilPendentes = { foto_perfil: null, banner_perfil: null }
      perfilAlteradoLocalmente = false
      atualizarPreviaPerfil()
      document.getElementById('perfil-bio-contador').textContent = `${bio.length}/280`
      atualizarStatusPerfil(t('salvoAgora'))
      exibirToast(t('salvoAgora'))
      document.getElementById('modal-confirmacao-perfil').classList.remove('hidden')
    } else {
      atualizarStatusPerfil(t('naoSalvo'), 'error')
      exibirToast(resultado.mensagem || t('erroSalvarPerfil'), 'erro')
    }
  } catch (erro) {
    atualizarStatusPerfil(t('naoSalvo'), 'error')
    exibirToast(t('erroSalvarPerfil'), 'erro')
  } finally {
    botaoSalvar.disabled = false
    rotuloSalvar.textContent = t('salvarAlteracoes')
  }
})

// ==================== CARREGAMENTO INICIAL ====================

async function carregarDados() {
  carregarLembretes()
  atualizarBadge()
  carregarSugestoes()
  carregarHistoricoBemEstar()

  // Carregar dados de hoje
  const [humor, sono, energia] = await Promise.all([
    api('GET', `/humor/${usuarioAtual.id}/hoje`),
    api('GET', `/sono/${usuarioAtual.id}/hoje`),
    api('GET', `/energia/${usuarioAtual.id}/hoje`)
  ])

  if (humor.dado) {
    atualizarVisualHumor(humor.dado.emoji)
  } else {
    atualizarVisualHumor('😊', false)
  }

  if (sono.dado) {
    document.getElementById('sono-texto').textContent = `${sono.dado.horas_sono}h ${t('sonoResumo')}`
    document.getElementById('input-sono').value = sono.dado.horas_sono
    document.getElementById('sono-valor').textContent = sono.dado.horas_sono
    atualizarBarraSono(sono.dado.horas_sono)
  }

  if (energia.dado) {
    document.getElementById('energia-texto').textContent = `${energia.dado.nivel_energia}/10 ${t('energiaResumo')}`
    document.getElementById('input-energia').value = energia.dado.nivel_energia
    document.getElementById('energia-valor').textContent = energia.dado.nivel_energia
    atualizarBarraEnergia(energia.dado.nivel_energia)
  }
}

// Verificar se já está logado
window.addEventListener('DOMContentLoaded', async () => {
  configuracoes = lerConfiguracoes()
  aplicarConfiguracoes()

  localStorage.removeItem('dailymind_usuario')
  const retornoSocial = lerRetornoLoginSocial()
  const resultado = await api('GET', '/usuarios/sessao')
  if (resultado.sucesso && resultado.usuario?.id && resultado.usuario?.nome) {
    if (retornoSocial?.acesso === 'ok') sessaoPerfil += 1
    usuarioAtual = resultado.usuario
    entrarApp()
  }
  tratarRetornoLoginSocial(retornoSocial)
})
