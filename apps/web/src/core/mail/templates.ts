import { serverT } from '@/core/i18n/server-t';
import { INVITE_VALID_DAYS, invitePath } from '@/core/utils/invite-token';
import { formatEuroCents } from '@/core/utils/money';
import { listFormat } from '@/shared/i18n/intl';
import { DEFAULT_LOCALE, type Locale } from '@/shared/i18n/locale';
import { APP_ORIGIN, type MailBlock, type RenderedMail, renderBrandMail } from './brand-mail';

/*
 * The transactional mails: one thought per mail, amounts in mono, no
 * exclamation marks, nothing that is not actionable.
 */

const WG_PATH = (shareCode: string) => `${APP_ORIGIN}/wg/${encodeURIComponent(shareCode)}`;

function joinNames(names: readonly string[], locale: Locale): string {
	return listFormat(locale).format(names);
}

/** Welcome mail, sent after the address is confirmed or on the first social sign-in. */
export function renderWelcomeMail(input: {
	firstName: string | null;
	locale?: Locale;
}): RenderedMail {
	const locale = input.locale ?? DEFAULT_LOCALE;
	const t = serverT(locale, 'mail');
	return renderBrandMail({
		locale,
		subject: t('welcome.subject'),
		preheader: t('welcome.preheader'),
		eyebrow: 'ManaWG',
		title: t('welcome.title'),
		blocks: [
			{
				kind: 'paragraph',
				text: t('welcome.intro', {
					named: input.firstName ? 'yes' : 'other',
					firstName: input.firstName ?? '',
				}),
			},
			{
				kind: 'steps',
				items: [t('welcome.stepCreate'), t('welcome.stepInvite'), t('welcome.stepFirstExpense')],
			},
		],
		button: { label: t('welcome.button'), url: `${APP_ORIGIN}/login` },
		footerNote: t('welcome.footer'),
	});
}

/** Invitation mail: a member types an address; the mail carries a personal invitation link, valid for 14 days. */
export function renderInvitationMail(input: {
	inviterName: string;
	wgName: string;
	inviteToken: string;
	memberNames: readonly string[];
	locale?: Locale;
}): RenderedMail {
	const locale = input.locale ?? DEFAULT_LOCALE;
	const t = serverT(locale, 'mail');
	const others = input.memberNames.filter((name) => name !== input.inviterName);
	const names = [input.inviterName, ...others];
	const listed = names.length > 3 ? names.slice(0, 3).join(', ') : joinNames(names, locale);
	const caption =
		names.length === 1
			? t('invitation.captionOne', { name: input.inviterName })
			: names.length > 3
				? t('invitation.captionMore', { names: listed, count: names.length - 3 })
				: t('invitation.captionMany', { names: listed });
	const joinUrl = `${APP_ORIGIN}${invitePath(input.inviteToken)}`;
	const title = { inviter: input.inviterName, wgName: input.wgName };
	return renderBrandMail({
		locale,
		subject: t('invitation.subject', title),
		preheader: t('invitation.preheader', { count: names.length }),
		eyebrow: t('invitation.eyebrow'),
		title: t('invitation.title', title),
		blocks: [{ kind: 'people', names, caption }],
		button: { label: t('invitation.button'), url: joinUrl },
		linkFallback: joinUrl,
		footerNote: t('invitation.footer', {
			days: String(INVITE_VALID_DAYS),
			inviter: input.inviterName,
		}),
	});
}

/** Reminder mail: a creditor reminds a debtor who has no push; the debtor sees who and how much. */
export function renderReminderMail(input: {
	wgName: string;
	shareCode: string;
	creditorName: string;
	amountCents: number;
	currency?: string;
	oldestDebtAgeDays: number;
	items: ReadonlyArray<{ description: string; date: string; cents: number }>;
	unsubscribeUrl: string;
	locale?: Locale;
}): RenderedMail {
	const locale = input.locale ?? DEFAULT_LOCALE;
	const t = serverT(locale, 'mail');
	const money = (cents: number) => formatEuroCents(cents, input.currency, { locale });
	const amount = money(input.amountCents);
	const creditor = { creditor: input.creditorName };
	const blocks: MailBlock[] = [
		{
			kind: 'amount',
			label: t('reminder.amountLabel'),
			value: `−${amount}`,
			tone: 'owes',
		},
	];
	if (input.items.length > 0) {
		blocks.push({
			kind: 'rows',
			rows: input.items.map((item) => ({
				label: item.description,
				detail: item.date,
				value: money(item.cents),
			})),
		});
		// The list holds the newest unsettled shares; payments and shares the
		// other way are already netted into the amount above.
		const itemsCents = input.items.reduce((sum, item) => sum + item.cents, 0);
		if (itemsCents !== input.amountCents) {
			blocks.push({ kind: 'paragraph', text: t('reminder.netted') });
		}
	}
	blocks.push({ kind: 'paragraph', text: t('reminder.oneClick', creditor) });
	return renderBrandMail({
		locale,
		subject: t('reminder.subject', { ...creditor, amount }),
		preheader: t('reminder.age', { days: Math.max(0, input.oldestDebtAgeDays) }),
		eyebrow: input.wgName,
		title: t('reminder.title', creditor),
		blocks,
		button: { label: t('reminder.button'), url: `${WG_PATH(input.shareCode)}/expenses` },
		footerNote: t('reminder.footer'),
		footerLinks: [
			{
				label: t('shell.changeSettings'),
				url: `${WG_PATH(input.shareCode)}/settings#notifications`,
			},
			{ label: t('shell.unsubscribe'), url: input.unsubscribeUrl },
		],
	});
}

/** Invitation nudge: the creator of a WG that is still alone a day later gets one button to the WG home. */
export function renderSoloInviteMail(input: {
	wgName: string;
	shareCode: string;
	unsubscribeUrl: string;
	locale?: Locale;
}): RenderedMail {
	const locale = input.locale ?? DEFAULT_LOCALE;
	const t = serverT(locale, 'mail');
	const wg = { wgName: input.wgName };
	return renderBrandMail({
		locale,
		subject: t('soloInvite.subject', wg),
		preheader: t('soloInvite.preheader'),
		eyebrow: t('soloInvite.eyebrow'),
		title: t('soloInvite.title', wg),
		blocks: [{ kind: 'paragraph', text: t('soloInvite.body') }],
		button: { label: t('soloInvite.button'), url: WG_PATH(input.shareCode) },
		footerNote: t('soloInvite.footer'),
		footerLinks: [{ label: t('shell.unsubscribe'), url: input.unsubscribeUrl }],
	});
}

/**
 * Second and last nudge for a WG still alone after three days: one tap opens WhatsApp with the
 * invite text and a working link, the link itself is there for other messengers, and the
 * quieter button leads into the app.
 */
export function renderSoloInviteFollowUpMail(input: {
	wgName: string;
	shareCode: string;
	inviteUrl: string;
	/** Days the link has left, promised in the shared text. */
	inviteDays: number;
	unsubscribeUrl: string;
	locale?: Locale;
}): RenderedMail {
	const locale = input.locale ?? DEFAULT_LOCALE;
	const t = serverT(locale, 'mail');
	const wg = { wgName: input.wgName };
	const message = serverT(locale, 'shell')('inviteShare.text', {
		wgName: input.wgName,
		url: input.inviteUrl,
		days: input.inviteDays,
	});
	return renderBrandMail({
		locale,
		subject: t('soloInviteFollowUp.subject', wg),
		preheader: t('soloInviteFollowUp.preheader'),
		eyebrow: t('soloInvite.eyebrow'),
		title: t('soloInviteFollowUp.title', wg),
		blocks: [
			{ kind: 'paragraph', text: t('soloInviteFollowUp.body') },
			{ kind: 'paragraph', text: t('soloInviteFollowUp.link', { url: input.inviteUrl }) },
		],
		button: {
			label: t('soloInviteFollowUp.button'),
			url: `https://wa.me/?text=${encodeURIComponent(message)}`,
		},
		secondaryButton: { label: t('soloInviteFollowUp.openFlat'), url: WG_PATH(input.shareCode) },
		footerNote: t('soloInviteFollowUp.footer'),
		footerLinks: [{ label: t('shell.unsubscribe'), url: input.unsubscribeUrl }],
	});
}

/** A second person has joined the WG; goes to the other member when push cannot reach them. */
export function renderSecondMemberMail(input: {
	name: string;
	wgName: string;
	shareCode: string;
	unsubscribeUrl: string;
	locale?: Locale;
}): RenderedMail {
	const locale = input.locale ?? DEFAULT_LOCALE;
	const t = serverT(locale, 'mail');
	const names = { name: input.name, wgName: input.wgName };
	return renderBrandMail({
		locale,
		subject: t('secondMember.subject', names),
		preheader: t('secondMember.preheader'),
		eyebrow: input.wgName,
		title: t('secondMember.title', names),
		blocks: [{ kind: 'paragraph', text: t('secondMember.body') }],
		button: { label: t('secondMember.button'), url: WG_PATH(input.shareCode) },
		footerNote: t('secondMember.footer'),
		footerLinks: [{ label: t('shell.unsubscribe'), url: input.unsubscribeUrl }],
	});
}

/** Farewell mail, the last one an account receives. */
export function renderAccountDeletedMail(locale: Locale = DEFAULT_LOCALE): RenderedMail {
	const t = serverT(locale, 'mail');
	return renderBrandMail({
		locale,
		subject: t('accountDeleted.subject'),
		preheader: t('accountDeleted.preheader'),
		eyebrow: 'ManaWG',
		title: t('accountDeleted.title'),
		blocks: [
			{ kind: 'paragraph', text: t('accountDeleted.removed') },
			{ kind: 'paragraph', text: t('accountDeleted.thanks') },
		],
		footerNote: t('accountDeleted.footer'),
	});
}

/**
 * Final overview for a member who moved out: the open balances they leave behind, one row per
 * person and currency. The member cannot open the flat any more, so there is no button.
 */
export function renderMoveOutMail(input: {
	wgName: string;
	balances: ReadonlyArray<{
		name: string | null;
		amount_cents: number;
		currency: string;
		direction: 'owes' | 'owed';
	}>;
	unsubscribeUrl: string;
	locale?: Locale;
}): RenderedMail {
	const locale = input.locale ?? DEFAULT_LOCALE;
	const t = serverT(locale, 'mail');
	const unknown = serverT(locale, 'common')('unknownPerson');
	const wg = { wgName: input.wgName };
	const settled = input.balances.length === 0;
	const blocks: MailBlock[] = [{ kind: 'paragraph', text: t('moveOut.intro', wg) }];
	if (settled) {
		blocks.push({ kind: 'paragraph', text: t('moveOut.settled') });
	} else {
		blocks.push({
			kind: 'rows',
			rows: input.balances.map((balance) => {
				const money = formatEuroCents(balance.amount_cents, balance.currency, { locale });
				const owes = balance.direction === 'owes';
				return {
					label: t('moveOut.row', { direction: balance.direction, name: balance.name ?? unknown }),
					value: owes ? `−${money}` : `+${money}`,
					tone: owes ? ('owes' as const) : ('settled' as const),
				};
			}),
		});
		blocks.push({ kind: 'paragraph', text: t('moveOut.settleUp') });
	}
	return renderBrandMail({
		locale,
		subject: t('moveOut.subject', wg),
		preheader: t(settled ? 'moveOut.preheaderSettled' : 'moveOut.preheaderOpen'),
		eyebrow: input.wgName,
		title: t('moveOut.title', wg),
		blocks,
		footerNote: t('moveOut.footer'),
		footerLinks: [{ label: t('shell.unsubscribe'), url: input.unsubscribeUrl }],
	});
}
