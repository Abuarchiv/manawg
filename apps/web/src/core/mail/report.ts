import { type RenderedMail, renderBrandMail } from './brand-mail';

interface ContentReport {
	reason: string;
	text: string;
	kind: string;
	id: string;
	wgId: string;
	/** The member who reports. */
	memberId: string;
}

/** A content report for the operator of the instance; members never see it, so it is English only. */
export function renderReportMail(report: ContentReport): RenderedMail {
	const facts: [label: string, detail: string][] = [
		['Reason', report.reason],
		['Reported text', report.text],
		['Kind', report.kind],
		['Entry id', report.id],
		['Flat id', report.wgId],
		['Reported by member id', report.memberId],
	];
	return renderBrandMail({
		locale: 'en',
		subject: `Report: ${report.kind} ${report.id}`,
		preheader: `A member reported this ${report.kind}.`,
		// i18n-ignore mail to the operator
		title: 'Content report',
		blocks: [{ kind: 'rows', rows: facts.map(([label, detail]) => ({ label, detail })) }],
		footerNote: 'You receive this because your address is the support address of this instance.',
	});
}
