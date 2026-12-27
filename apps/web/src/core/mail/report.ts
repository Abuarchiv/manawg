import { type RenderedMail, renderBrandMail } from './brand-mail';

/** A content report for the operator of the instance; members never see it, so it is English only. */
export function renderReportMail(input: {
	wgId: string;
	/** The member who reports. */
	memberId: string;
	kind: string;
	id: string;
	text: string;
	reason: string;
}): RenderedMail {
	return renderBrandMail({
		locale: 'en',
		subject: `Report: ${input.kind} ${input.id}`,
		preheader: `A member reported this ${input.kind}.`,
		title: 'Content report',
		blocks: [
			{
				kind: 'rows',
				rows: [
					{ label: 'Reason', detail: input.reason },
					{ label: 'Reported text', detail: input.text },
					{ label: 'Kind', detail: input.kind },
					{ label: 'Entry', detail: input.id },
					{ label: 'Flat', detail: input.wgId },
					{ label: 'Reported by member', detail: input.memberId },
				],
			},
		],
		footerNote: 'You receive this because your address is the support address of this instance.',
	});
}
