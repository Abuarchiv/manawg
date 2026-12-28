import type { Catalog } from '../catalog';
import type de from '../de/expenses-form';

export default {
	title: {
		editTemplate: 'Editar despesa fixa',
		editQueuedTemplate: 'Editar despesa fixa em fila',
		editQueuedExpense: 'Editar despesa em fila',
		edit: 'Editar despesa',
		add: 'Nova despesa',
	},
	submit: {
		saveTemplate: 'Guardar despesa fixa',
		saveTemplateAria: 'Guardar despesa fixa',
		saveAsExpense: 'Guardar como despesa',
		save: 'Guardar despesa',
		saveAria: 'Guardar despesa',
	},
	fields: {
		description: 'Descrição',
		descriptionPlaceholder: 'p. ex. Compras',
		amount: 'Valor',
		category: 'Categoria',
		date: 'Data',
		paidBy: 'Pago por',
		yourShare: 'A tua parte',
		dateMissing: 'Escolhe uma data',
		you: 'Tu',
		payerYou: '{name} (tu)',
		payerLocked: 'Não pode ser alterado depois.',
	},
	actions: {
		loadServer: 'Carregar versão do servidor',
		keepDraft: 'Manter o meu rascunho',
	},
	draft: {
		replaceTitle: 'Descartar o rascunho?',
		replaceBody:
			'O que ainda não guardaste será substituído por “{description}”. As despesas já guardadas mantêm-se.',
		replaceKeep: 'Manter rascunho',
		replaceDiscard: 'Descartar rascunho',
		closeTitle: 'Manter o que escreveste?',
		closeBody: 'Podes continuar mais tarde.',
		closeContinue: 'Voltar à despesa',
		closeDiscard: 'Descartar',
		closeKeep: 'Guardar para depois',
		existingKept: 'O teu rascunho atual mantém-se.',
		replaceWith: 'Descartar o rascunho e usar “{description}”',
		kept: 'Rascunho, ainda por guardar',
		clear: 'Limpar',
		notSynced: 'Ainda não sincronizado. A alteração é enviada quando tiveres ligação.',
	},
	split: {
		alone: 'Ainda não há mais ninguém. A despesa conta só para ti e podes alterá-la depois.',
		toggleAria: 'Divisão',
		equal: 'Por igual',
		equalAria: 'Divisão: por igual',
		manual: 'Manual',
		manualAria: 'Divisão: manual',
		shares: 'Partes',
		sharesAria: 'Divisão: por partes',
		weightAria: '{self, select, yes {Tu, o teu peso} other {Peso de {name}}}, de 1 a 9',
		weightHint: 'Dá a cada pessoa um peso de 1 a 9. Deixa em branco para não ter parte.',
		lockedHint: 'As partes de quem saiu de casa não mudam. As outras pessoas dividem o resto.',
		movedOut: '(saiu)',
		shareAria:
			'{self, select, yes {Tu, a tua parte} other {Parte de {name}}} em {currency, select, EUR {euros} other {{currency}}}',
		shareAriaMovedOut:
			'Parte de {name} em {currency, select, EUR {euros} other {{currency}}}, saiu de casa. A parte não muda.',
		zeroHint: 'Deixa em branco ou escreve {zero} para não ter parte.',
		settledShareLocked:
			'A parte de {name} ({previous}) já está paga{removed, select, yes {} other { e passaria a ser {next}}}. Retira primeiro o visto junto a {name} na despesa.',
		participantsAria: 'Pessoas envolvidas',
		distribute: 'Dividir o resto',
	},
	extras: {
		addReceipt: 'Adicionar',
		attached: 'Anexado',
		receipt: 'Talão',
		repeat: 'Repetir',
		never: 'Nunca',
		repeatHint: 'Volta a ser registada automaticamente a {date} e fica em Despesas fixas.',
		readReceipt: 'Ler o valor do talão',
		readingReceipt: 'A ler o talão…',
		receiptFound: 'Reconhecido: {details}',
		receiptApply: 'Usar',
		receiptNothing: 'Não foi encontrado nenhum valor no talão.',
		receiptMatches: 'O valor já coincide.',
	},
	duplicate: {
		hint: 'Já registada? {day}, paga por {name}: “{title}”',
	},
	blocked: {
		settledShare: 'A parte de {name} já está paga.',
		amount: 'O valor ainda não está certo.',
		open: 'Faltam {amount}',
		tooMuch: '{amount} a mais',
		ownShare: 'Sem uma parte tua, só {payer} pode registar isto.',
		uploading: 'O talão ainda está a carregar.',
	},
	intervals: {
		monthly: 'mensal',
		quarterly: 'trimestral',
		halfYearly: 'semestral',
		yearly: 'anual',
		everyMonths: 'a cada {count} meses',
	},
	validation: {
		description: 'Escreve uma descrição curta.',
		date: 'Escolhe uma data que não seja no futuro.',
		amountDecimals:
			'{digits, plural, =0 {Introduz o valor sem casas decimais.} one {No máximo # casa decimal.} other {No máximo # casas decimais.}}',
		amountTooLarge: 'O valor pode ser, no máximo, {max}.',
		amountInvalid: 'Introduz um valor superior a {zero}, p.\u00a0ex. {example}.',
	},
	notices: {
		receiptUploadFailed: 'Não foi possível carregar o talão. Tenta novamente ou remove-o.',
		draftBroken:
			'Já não é possível associar este rascunho à respetiva despesa. Abre novamente a despesa original ou descarta o rascunho.',
		draftBrokenKept:
			'Já não é possível associar este rascunho à respetiva despesa. O que escreveste mantém-se; abre novamente a despesa original ou descarta o rascunho.',
		reloadFailed: 'Não foi possível recarregar a lista. Tenta novamente daqui a pouco.',
		conflict:
			'Esta despesa foi alterada entretanto. Recarrega a lista e decide que versão está certa.',
		templateUnavailable:
			'Esta despesa fixa não está disponível neste momento. Atualiza a página e tenta novamente.',
		saved: 'Despesa guardada.',
		updated: 'Despesa atualizada.',
		savedLent:
			'{count, plural, =0 {Guardada. Adiantaste {amount} por {count} pessoas.} one {Guardada. Adiantaste {amount} por {name}.} other {Guardada. Adiantaste {amount} por {count} pessoas.}}',
		savedOwe: 'Guardada. A tua parte: {amount}.',
		savedOwn: 'Guardada. Só para ti, não há nada a dividir.',
		noMoneyMoved: 'Os pagamentos são feitos fora da app.',
		repeatSaved: 'Agora também está em Despesas fixas.',
		repeatFailed: 'A despesa está guardada, mas não em Despesas fixas. Adiciona-a lá mais uma vez.',
		keyUnavailableExpense: 'Não foi possível enviar a despesa com segurança. Tenta novamente.',
		keyUnavailableRecurring:
			'Não foi possível enviar a despesa fixa com segurança. Tenta novamente.',
		keyUnavailableTemplate:
			'Não foi possível guardar a despesa fixa com segurança. Tenta novamente.',
		recurringQueued:
			'Despesa guardada na fila offline. A despesa fixa só muda quando voltares a ter ligação.',
		recurringQueueBlocked:
			'O armazenamento offline está bloqueado. Não foi possível colocar a despesa fixa em fila e a operação foi anulada.',
		recurringBooked: 'Despesa fixa registada.',
		templateSavedOffline: 'A despesa fixa está a aguardar ligação.',
		templateGoneRemoved: 'Esta despesa fixa já não existe.',
		templateUpdated: 'Despesa fixa atualizada.',
		templateSaved: 'Despesa fixa guardada.',
		queueBlockedDraft:
			'O armazenamento offline está bloqueado. Mantém o rascunho aberto e tenta mais tarde.',
		offlineDraftCleanupFailed:
			'Guardado offline, mas não foi possível remover o rascunho antigo. Verifica a fila offline.',
		draftCleanupFailed: 'Guardado, mas não foi possível remover o antigo rascunho offline.',
		queueEditAlreadySent: 'O registo já foi enviado. Verifica a lista.',
	},
	errors: {
		withPeriod: '{subject}.',
		invalidRequest: 'O pedido não era válido.',
		splitSumMismatch: 'Os valores não batem certo. As partes têm de somar exatamente o total.',
		paidByMustIncludeCaller:
			'Se registares uma despesa em nome de outra pessoa, a tua parte tem de ser superior a zero.',
		notTemplateOwner:
			'Só quem criou esta despesa fixa ou um admin da casa a pode alterar ou eliminar.',
		recurringNotFound: 'Esta despesa fixa já não existe. Recarrega as despesas.',
		editedExpenseDeleted:
			'A despesa original foi eliminada. As alterações por guardar continuam no rascunho; podes copiá-las ou descartar o rascunho.',
		save: {
			subject: 'Não foi possível guardar a despesa',
			amountInvalid: 'O valor não é válido.',
			descriptionInvalid: 'A descrição tem de ter entre 1 e {max} caracteres.',
			currencyInvalid: 'A moeda não é válida.',
			imageInvalid: 'O anexo não é válido.',
			imageRemoved: 'O anexo foi removido. Volta a carregá-lo.',
			expectedUpdatedAtInvalid: 'Recarrega a lista e tenta novamente.',
			occurredAtInvalid: 'Verifica a data da despesa.',
			splitsDuplicateDebtor:
				'A divisão inclui uma pessoa duas vezes. Cada pessoa só pode aparecer uma vez.',
			notPayer: 'Só quem pagou pode editar esta despesa.',
			hasSettledShares:
				'Uma parte já está paga, por isso o valor e a divisão mantêm-se; ainda podes alterar a descrição, a data e a categoria.',
			recurringPaused: 'Esta despesa fixa está em pausa. Retoma-a em Despesas fixas.',
			recurringAdvanced:
				'Esta despesa fixa já foi registada para este vencimento. Recarrega as despesas e verifica a lista.',
			recurringChanged:
				'Esta despesa fixa foi alterada entretanto. A lista foi recarregada: verifica o valor e a divisão e volta a registá-la.',
			memberNotInWg: 'Pelo menos um membro já não está nesta casa.',
			insertFailed: 'Verifica a lista de despesas e tenta novamente.',
			splitInsertFailed:
				'Não foi possível guardar a despesa por completo: recarrega as despesas e verifica a divisão.',
			fetchFailed: 'A despesa pode ter sido guardada: recarrega as despesas e verifica o registo.',
		},
		template: {
			subject: 'Não foi possível guardar a despesa fixa',
			memberNotInWg: 'Pelo menos um membro desta despesa fixa já não está nesta casa.',
			insertFailed: 'Verifica a lista e tenta novamente.',
			updateFailed:
				'Não foi possível atualizar a despesa fixa: recarrega as despesas e verifica-a.',
			amountInvalid: 'Verifica o valor.',
			descriptionInvalid: 'Escreve uma descrição.',
			intervalInvalid: 'Escolhe um intervalo válido.',
			dueDateInvalid: 'Verifica o próximo vencimento.',
			changed:
				'Esta despesa fixa acabou de ser usada ou alterada. Recarrega as despesas e edita-a novamente.',
		},
		templateDelete: {
			subject: 'Não foi possível eliminar a despesa fixa',
			idInvalid: 'Não foi possível identificar esta despesa fixa.',
			deleteFailed: 'Recarrega as despesas e verifica se ainda existe.',
		},
		advance: {
			alreadyAdvanced:
				'A despesa foi registada, mas a despesa fixa já tinha passado para o vencimento seguinte. Verifica se foi registada duas vezes.',
			updateFailed:
				'A despesa foi registada, mas não foi possível passar a despesa fixa para o vencimento seguinte. Recarrega as despesas e verifica o próximo vencimento.',
			generic:
				'A despesa foi registada, mas não foi possível passar a despesa fixa para o vencimento seguinte. Volta a verificar mais tarde.',
		},
		split: {
			invalidShare:
				'Pelo menos uma parte não é válida. Introduz um valor válido ou deixa o campo em branco.',
			invalidWeight: 'Introduz um número inteiro de 1 a 9 para pelo menos uma pessoa.',
			empty: 'Introduz pelo menos um valor.',
			noMembers: 'Escolhe pelo menos uma pessoa envolvida.',
		},
	},
} satisfies Catalog<typeof de>;
