import type { Catalog } from '../catalog';
import type de from '../de/mail';

export default {
	shell: {
		linkFallback: 'Se o botão não funcionar: {url}',
		legalNotice: 'Aviso legal',
		privacy: 'Política de privacidade',
		changeSettings: 'Alterar definições',
		unsubscribe: 'Cancelar subscrição',
	},
	welcome: {
		subject: 'Boas-vindas ao ManaWG',
		preheader: 'Três passos e a vossa casa fica pronta.',
		title: 'A tua conta está pronta.',
		intro:
			'{named, select, yes {Olá, {firstName}. } other {}}O ManaWG junta num só sítio as despesas, a escala de limpezas, as compras e os eventos de toda a casa.',
		stepCreate: 'Cria uma casa ou entra com um convite',
		stepInvite: 'Convida os teus colegas de casa',
		stepFirstExpense: 'Adiciona a primeira despesa',
		button: 'Configurar a casa',
		footer: 'Recebes este e-mail porque criaste uma conta no ManaWG.',
	},
	invitation: {
		subject: '{inviter} convidou-te para entrar em {wgName}',
		title: '{inviter} convidou-te para entrar em {wgName}.',
		preheader:
			'{count, plural, =0 {Já há # pessoas na casa.} one {Já há uma pessoa na casa.} other {Já há # pessoas na casa.}}',
		captionOne: '{name} já faz parte.',
		captionMany: '{names} já fazem parte.',
		captionMore: '{names} e mais {count} já fazem parte.',
		button: 'Aceitar convite',
		footer:
			'O link é válido durante {days, plural, =0 {# dias} one {# dia} other {# dias}}. {inviter} introduziu o teu endereço. Não o guardamos para além deste e-mail.',
	},
	reminder: {
		subject: '{amount} a {creditor}, ainda por pagar',
		title: 'Ainda por pagar a {creditor}.',
		amountLabel: 'Valor por pagar',
		age: '{days, plural, =0 {Por pagar desde hoje.} one {Por pagar há um dia.} other {Por pagar há # dias.}}',
		netted:
			'Os registos mais recentes. Os pagamentos e despesas em sentido contrário já estão descontados no valor acima.',
		oneClick: 'Depois de pagares, regista o pagamento na app. {creditor} vê-o lá de imediato.',
		button: 'Abrir despesas',
		footer:
			'Os lembretes da mesma pessoa chegam no máximo de dois em dois dias e só se os tiveres ativado.',
	},
	secondMember: {
		subject: '{name} agora também mora em {wgName}',
		preheader: 'A partir de agora são duas pessoas.',
		title: '{name} agora também mora em {wgName}.',
		body: 'A partir de agora podem gerir em conjunto as despesas, a escala de limpezas e as compras.',
		button: 'Abrir a casa',
		footer: 'Este e-mail só é enviado uma vez, quando entra a segunda pessoa na tua casa.',
	},
	soloInvite: {
		subject: 'Ainda não há mais ninguém em {wgName}',
		preheader: 'Basta um link para os teus colegas de casa entrarem.',
		title: 'Ainda não há mais ninguém em {wgName}.',
		body: 'Partilha o link de convite a partir da app por WhatsApp, Signal ou e-mail, e cada pessoa adiciona as suas despesas.',
		button: 'Convidar colegas de casa',
		footer: 'Este e-mail só é enviado uma vez, um dia depois de criares a casa.',
	},
	soloInviteFollowUp: {
		subject: '{wgName} ainda espera pelos teus colegas de casa',
		preheader: 'Um toque abre o WhatsApp com o convite pronto.',
		title: 'Continua a não haver mais ninguém em {wgName}.',
		body: 'O ManaWG só funciona com os teus colegas de casa: as despesas e a escala de limpezas precisam de pelo menos duas pessoas. O botão abre o WhatsApp com uma mensagem pronta e o teu link de convite.',
		link: 'Preferes Signal ou e-mail? Envia este link: {url}',
		button: 'Convidar por WhatsApp',
		openFlat: 'Abrir a casa',
		footer: 'Este é o segundo e último lembrete sobre esta casa.',
	},
	accountDeleted: {
		subject: 'A tua conta foi eliminada',
		preheader: 'Os teus dados de acesso foram removidos.',
		title: 'A tua conta foi eliminada.',
		removed:
			'Os teus dados de acesso e as tuas subscrições push e de calendário foram removidos. O teu nome mantém-se nos registos anteriores da casa, para que os valores continuem certos para os outros.',
		thanks: 'Obrigado pelo tempo em conjunto. Podes criar uma conta nova quando quiseres.',
		footer: 'Este é o último e-mail que vais receber de nós.',
	},
	moveOut: {
		subject: 'A tua saída de {wgName}',
		preheaderOpen: 'Os teus saldos em aberto à saída.',
		preheaderSettled: 'Está tudo acertado.',
		title: 'Saíste de {wgName}.',
		intro:
			'Este é o teu resumo final de {wgName}. Os teus registos ficam na casa, para que os valores continuem certos para os outros.',
		settled: 'Não tens saldos em aberto. Está tudo acertado.',
		row: '{direction, select, owes {A {name}} other {De {name}}}',
		settleUp:
			'Acerta as contas diretamente com os teus colegas de casa. Um admin da casa pode reintegrar-te, se for preciso.',
		footer: 'Este e-mail só é enviado uma vez, quando sais de uma casa.',
	},
	statement: {
		subject: 'O resumo de {month} está pronto',
		title: 'O resumo de {month} está pronto.',
		preheader:
			'{people, plural, =0 {# pessoas} one {# pessoa} other {# pessoas}}, {expenses, plural, =0 {# despesas} one {# despesa} other {# despesas}}, {status, select, settled {tudo acertado} owed {tens a receber {amount}} multiple {valores por pagar em várias moedas} other {deves {amount}}}.',
		segmentSettled: 'Tudo acertado',
		segmentOwed: 'Tens a receber',
		segmentOwes: 'Tens a pagar',
		openAsOf: 'Por pagar a {date}',
		total: 'Total',
		expenses: 'Despesas',
		share: 'A tua parte',
		transferFrom: 'de {name}',
		transferTo: 'para {name}',
		viewStatement: 'Ver resumo',
		attached: 'O resumo segue em anexo, em PDF.',
		cadence: 'Uma vez por mês, no dia 1.',
	},
} satisfies Catalog<typeof de>;
