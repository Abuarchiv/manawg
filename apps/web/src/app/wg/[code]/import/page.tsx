'use client';

import { ImportWizard } from '@/features/expenses/components/import/ImportWizard';

export default function ImportPage() {
	return (
		<div data-finance-content className="flex w-full min-w-0 flex-col">
			<ImportWizard />
		</div>
	);
}
