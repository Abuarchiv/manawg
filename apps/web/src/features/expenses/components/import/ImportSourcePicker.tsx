'use client';

import { ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/shared/lib/cn';
import { SOURCE_GROUNDS, SourcePicture } from './SourcePicture';

export type ImportSourceKind =
	| 'splitwise_csv'
	| 'splid_csv'
	| 'tricount_csv'
	| 'settleup_csv'
	| 'ocr_screenshot';

interface Props {
	value: ImportSourceKind | null;
	onChange: (value: ImportSourceKind) => void;
}

const OPTIONS: ReadonlyArray<{
	id: ImportSourceKind;
	text: 'splitwise' | 'splid' | 'tricount' | 'settleup' | 'screenshot';
}> = [
	{ id: 'splitwise_csv', text: 'splitwise' },
	{ id: 'splid_csv', text: 'splid' },
	{ id: 'tricount_csv', text: 'tricount' },
	{ id: 'settleup_csv', text: 'settleup' },
	{ id: 'ocr_screenshot', text: 'screenshot' },
];

export function ImportSourcePicker({ value, onChange }: Props) {
	const t = useTranslations('expenses-import.source');
	return (
		<ToggleGroup
			aria-label={t('heading')}
			value={value ? [value] : []}
			orientation="vertical"
			spacing={0}
			className="w-full"
		>
			{OPTIONS.map(({ id, text }) => (
				<ToggleGroupItem
					key={id}
					value={id}
					// onClick instead of onValueChange: tapping the selected source again yields an empty list there.
					onClick={() => onChange(id)}
					className="h-auto min-h-20 w-full justify-start gap-3.5 rounded-xl px-0 py-2 text-left whitespace-normal hover:bg-transparent active:scale-[0.97] group-data-[spacing=0]/toggle-group:px-0 aria-pressed:bg-transparent"
				>
					<span
						className={cn(
							'flex size-[60px] shrink-0 items-center justify-center overflow-hidden rounded-[1.125rem]',
							SOURCE_GROUNDS[id],
						)}
					>
						<SourcePicture source={id} height={40} />
					</span>
					<span className="min-w-0 flex-1">
						<span className="block text-lg font-semibold hyphens-auto [overflow-wrap:break-word]">
							{t(`${text}.title`)}
						</span>{' '}
						<span className="block text-meta font-normal hyphens-auto text-muted-foreground [overflow-wrap:break-word]">
							{t(`${text}.hint`)}
						</span>
					</span>
					<ChevronRight aria-hidden className="size-[20px] shrink-0 text-muted-foreground" />
				</ToggleGroupItem>
			))}
		</ToggleGroup>
	);
}
