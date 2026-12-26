import type { Catalog } from '../catalog';
import type de from '../de/expenses-import';

export default {
	title: 'Importar despesas',
	shortTitle: 'Importar',
	back: 'Voltar às despesas',
	stepOf: 'Passo {step} de 5',
	progressAria: 'Importação: passo {step} de 5',
	boundary: {
		title: 'Não é possível carregar a importação neste momento',
	},
	actions: {
		back: 'Voltar',
		next: 'Continuar',
		import: 'Importar {count, plural, =0 {# despesas} one {# despesa} other {# despesas}}',
		importing: 'A importar…',
		toExpenses: 'Ir para as despesas',
		again: 'Importar novamente',
	},
	source: {
		heading: 'De onde vêm as despesas?',
		hint: 'Exporta lá o vosso grupo como ficheiro. Escolhes o ficheiro no passo seguinte.',
		splitwise: { title: 'Splitwise', hint: 'Ficheiro CSV' },
		splid: { title: 'Splid', hint: 'Ficheiro CSV' },
		tricount: { title: 'Tricount', hint: 'Guarda a folha de cálculo como CSV' },
		settleup: { title: 'Settle Up', hint: 'Ficheiro CSV' },
		screenshot: { title: 'Captura de ecrã', hint: 'Foto ou captura de ecrã' },
	},
	input: {
		headingImage: 'Que imagem?',
		headingFile: 'Ficheiro do {source}',
		screenshot: {
			ariaLabel: 'Escolher captura de ecrã',
			fallback: 'Escolher imagem',
			hint: 'Foto ou captura de ecrã até 10 MB, apenas valores em euros',
			change: 'Escolher outra imagem',
			running: 'A ler a imagem. Pode demorar até 30 segundos.',
			summary: 'Verifica ou corrige o resultado',
			label: 'Dados reconhecidos',
			placeholder: 'Verifica e corrige aqui o resultado',
		},
		csv: {
			ariaLabel: 'Escolher ficheiro CSV',
			fallback: 'Escolher ficheiro',
			hint: 'Ficheiro de exportação até 5 MB',
			change: 'Escolher outro ficheiro',
			summary: 'Ou cola o conteúdo',
			label: 'Conteúdo da exportação',
			placeholder: 'Cola aqui o conteúdo da tua exportação',
		},
		errors: {
			imageTooLarge: 'A imagem é demasiado grande (máx. 10 MB).',
			csvTooLarge: 'O ficheiro CSV é demasiado grande (máx. 5 MB).',
			fileUnreadable: 'Não foi possível ler o ficheiro. Escolhe-o novamente.',
			ocrNeedsReload:
				'Não foi possível carregar o reconhecimento de texto. Verifica a tua ligação à internet e recarrega a página antes de tentares novamente.',
			ocrInit:
				'Não foi possível iniciar o reconhecimento de texto. Verifica a tua ligação à internet e tenta novamente.',
			ocrFailed: 'O reconhecimento de texto falhou. Experimenta uma imagem mais nítida.',
		},
	},
	mapping: {
		heading: 'Quem é quem?',
		open: 'Associa os nomes que ainda faltam.',
		fuzzy: 'Alguns nomes foram associados apenas por semelhança. Verifica-os.',
		allRecognised: 'Todos os nomes foram reconhecidos automaticamente. Verifica-os.',
		noNames: 'Nenhum nome encontrado.',
		suggestion: 'Sugestão, verifica',
		selectAria: 'Escolher colega de casa para {name}',
		unassigned: 'Associar',
		skip: 'Omitir',
		skipHint: 'As despesas com {name} não são importadas, por exemplo porque saiu de casa.',
		required: 'Escolhe um colega de casa.',
		shared: '{other} já está atribuído a {member}. As duas partes vão para {member}.',
	},
	preview: {
		heading: 'Está tudo certo?',
		selected: '{count} de {total} despesas',
		hint: 'Verifica os valores e as partes. Desmarca os registos que não quiseres.',
		skipDuplicates: 'Ignorar duplicados',
		skipDuplicatesHint: 'Mesma data, descrição, valor e pagador.',
		listAria: 'Pré-visualização da importação',
		entryAria: 'Registo de importação {number}',
		paidBy: 'pago por {name}',
		splitAria: 'Divisão',
		each: '{amount} cada',
		rejectedTitle:
			'{count, plural, =0 {Não foi possível ler # linhas} one {Não foi possível ler # linha} other {Não foi possível ler # linhas}}',
		rejectedDetails: 'Mostrar detalhes',
		rejectedRow: 'Linha {line}: {description} ({reason})',
	},
	result: {
		heading:
			'{count, plural, =0 {Nada importado} one {# despesa importada} other {# despesas importadas}}',
		skipped:
			'{count, plural, =0 {# registos ignorados} one {# registo ignorado} other {# registos ignorados}}',
		warningFailed:
			'A importação foi guardada, mas não foi possível entregar a notificação a todas as pessoas da casa.',
		warningUnknown:
			'A importação foi guardada, mas não foi possível confirmar a entrega da notificação à casa.',
		rejectedTitle: 'Registos não importados',
		rejectedEntry: 'Registo {number}',
	},
	leave: {
		title: 'Descartar os dados da importação?',
		description:
			'Os dados e as associações introduzidos até agora perdem-se. Não é importada nenhuma despesa nova.',
		keep: 'Continuar a editar',
		discard: 'Descartar',
	},
	history: {
		title: 'Importações anteriores',
		loadFailed: 'Não foi possível carregar as importações anteriores.',
		splitwise: 'Splitwise',
		splid: 'Splid',
		tricount: 'Tricount',
		settleup: 'Settle Up',
		screenshot: 'Captura de ecrã',
		other: 'Importação',
		description: '{source} de {date}',
		entry: '{count, plural, =0 {# despesas} one {# despesa} other {# despesas}}, {date}',
		by: 'por {author}',
	},
	undo: {
		button: 'Anular importação',
		title: 'Anular a importação?',
		body: 'Todas as despesas desta importação são removidas.',
		confirm: 'Remover',
		actionsAria: 'Mais ações: importação {description}',
		cancel: 'Cancelar',
		doneTitle: 'Importação anulada',
		removed:
			'{count, plural, =0 {# despesas foram removidas} one {# despesa foi removida} other {# despesas foram removidas}}',
		doneUnknown: 'Importação anulada.',
		done: 'Importação anulada: {count, plural, =0 {# despesas removidas} one {# despesa removida} other {# despesas removidas}}.',
		errors: {
			settled:
				'Algumas partes desta importação já estão pagas. Se as despesas estiverem erradas, elimina-as uma a uma.',
			notOwner: 'Só quem fez a importação ou um admin a pode anular.',
			notFound: 'Esta importação já não existe.',
			fallback: 'Não foi possível anular a importação.',
		},
	},
	errors: {
		failedPreview: 'A pré-visualização falhou',
		failedImport: 'A importação falhou',
		keyUnavailable: 'Não foi possível enviar a importação com segurança. Tenta novamente.',
		rateLimited: 'Demasiadas tentativas de importação. Aguarda um momento e tenta novamente.',
		retryLater: 'Não foi possível processar a importação agora. Tenta novamente em breve.',
		sessionExpired: 'Abre novamente a casa para carregar o teu acesso como membro.',
		wgUnavailable: 'A casa não foi encontrada. Abre novamente o link atual da casa.',
		invalidShareCode: 'O link da casa não é válido. Abre a casa novamente.',
		authInvalidated: 'Já não constas como membro desta casa. Volta a entrar na casa.',
		memberDeactivated: 'A tua participação já não está ativa. Volta a entrar na casa.',
		memberNotInWg:
			'Pelo menos uma associação já não pertence a esta casa. Verifica as associações.',
		mappingIncomplete: 'Associa cada nome a um colega de casa.',
		payloadChanged: 'Os dados mudaram depois da pré-visualização. Cria-a novamente.',
		payloadTooLarge:
			'O ficheiro é demasiado grande. Escolhe um mais pequeno (CSV até 5 MB, imagem até 10 MB).',
		tooManyRows:
			'O ficheiro tem demasiadas linhas (máx. 2000). Divide a exportação em vários ficheiros.',
		emptyPayload: 'Nenhuma despesa encontrada. Verifica o conteúdo e tenta novamente.',
		noneFromSource: 'Este ficheiro não tem despesas do {source}.',
		rowsUnreadable:
			'Não foi possível ler nenhuma linha do ficheiro. Verifica a data, o valor e o pagador no ficheiro.',
		invalidSkipIndexes: 'A seleção está desatualizada. Abre novamente a pré-visualização.',
		previewHashRequired: 'Falta a pré-visualização. Cria-a novamente.',
		invalidBody:
			'Não foi possível ler os dados da importação. Verifica a exportação e tenta novamente.',
		payerUnmapped: 'Não foi possível associar o pagador. Verifica as associações.',
		noValidSplits: 'Nenhuma divisão válida encontrada. Verifica as partes.',
		splitSumMismatch: 'A soma das partes não corresponde ao total. Verifica o ficheiro.',
		paidByMustIncludeCaller:
			'Só podes importar despesas que pagaste ou em que participas. O admin importa o histórico completo da casa.',
		insertFailed: 'Não foi possível guardar este registo. Tenta novamente.',
		importInsertFailed: 'Não foi possível guardar a importação agora. Tenta novamente em breve.',
		fallback: 'Não foi possível concluir a importação. Tenta novamente.',
	},
	recovery: {
		mapping: 'Verificar associações',
		preview: 'Abrir pré-visualização',
		input: 'Corrigir os dados',
		retry: 'Tentar novamente',
	},
	rejected: {
		dateInvalid: 'Data ilegível',
		amountInvalid: 'Valor ilegível',
		noParticipants: 'Sem pessoas envolvidas',
		payerMissing: 'Falta o pagador',
		multiplePayers: 'Vários pagadores, introduz à mão',
		incomeUnsupported: 'Receita, introduz à mão',
		currencyUnsupported: 'Moeda estrangeira, só se importa EUR',
		fallback: 'Não é possível importar a linha',
	},
	warnings: {
		quoted: '“{name}”',
		list: '{head}, {tail}',
		unknownColumns:
			'{count, plural, =0 {As colunas {columns} não foram reconhecidas e foram ignoradas.} one {A coluna {columns} não foi reconhecida e foi ignorada.} other {As colunas {columns} não foram reconhecidas e foram ignoradas.}}',
		splitsDrift: 'A divisão diferia ligeiramente do total e foi ajustada automaticamente.',
		splitsDiscarded:
			'A divisão personalizada diferia demasiado do total e foi descartada. Em vez disso, o valor é dividido por igual.',
		paymentRow: 'Reembolso, não é uma despesa. Ignora esta linha se não a quiseres nas contas.',
		ocr: 'Lido da imagem: verifica a data, o valor e o pagador. A despesa é atribuída apenas ao pagador, por isso não se cria nenhum valor por pagar.',
		fallback: 'Verifica esta linha.',
	},
} satisfies Catalog<typeof de>;
