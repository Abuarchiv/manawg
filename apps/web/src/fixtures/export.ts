import { type NextRequest, NextResponse } from 'next/server';
import {
	buildWgExport,
	EXPORT_SECTION_KEYS,
	type ExportRow,
	type ExportSectionKey,
	getExportSectionHeaders,
	getExportSectionRows,
	isExportSectionKey,
	toCsv,
} from '@/composition/export';
import { badRequest } from '@/core/http/api-errors';
import { requestLocale } from '@/core/i18n/request-locale';
import type { E2EWgFixture } from './data';

export function exportResponse(req: NextRequest, fixture: E2EWgFixture): NextResponse {
	const params = req.nextUrl.searchParams;
	const now = new Date().toISOString();
	const members: ExportRow[] = fixture.members.map((member) => ({
		id: member.id,
		name: member.name,
		createdAt: now,
	}));
	const data = buildWgExport({
		wg: { name: fixture.name, shareCode: fixture.shareCode },
		...(Object.fromEntries(
			EXPORT_SECTION_KEYS.map((section): [ExportSectionKey, ExportRow[]] => [
				section,
				section === 'members' ? members : [],
			]),
		) as Record<ExportSectionKey, ExportRow[]>),
	});
	if (params.get('summary') === 'counts') {
		return NextResponse.json({
			counts: Object.fromEntries(
				EXPORT_SECTION_KEYS.map((section) => [section, data.sections[section].length]),
			),
		});
	}
	if (params.get('format') === 'csv') {
		const requested = params.get('section') ?? 'expenses';
		if (!isExportSectionKey(requested)) return badRequest('section_invalid');
		return new NextResponse(
			toCsv(
				getExportSectionRows(data, requested),
				getExportSectionHeaders(requested),
				requestLocale(req),
			),
			{
				headers: {
					'content-type': 'text/csv; charset=utf-8',
					'content-disposition': `attachment; filename="${fixture.shareCode}-${requested}.csv"`,
				},
			},
		);
	}
	return NextResponse.json(data);
}

/** The export route rejects an unknown format before anything else; leave that to it. */
export function exportFormatValid(req: NextRequest): boolean {
	const format = req.nextUrl.searchParams.get('format');
	return format === null || format === 'json' || format === 'csv';
}
