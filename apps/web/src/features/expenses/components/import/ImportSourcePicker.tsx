'use client';

import { useTranslations } from 'next-intl';
import { CheckIcon } from '@/components/ui/icons';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/shared/lib/cn';
import { SOURCE_GROUNDS, SourcePicture } from './SourcePicture';

/** Every source with the key of its texts, in the order of the list. */
export const SOURCE_KEYS = {
	splitwise_csv: 'splitwise',
	splid_csv: 'splid',
	tricount_csv: 'tricount',
	settleup_csv: 'settleup',
	ocr_screenshot: 'screenshot',
} as const;

export type ImportSourceKind = keyof typeof SOURCE_KEYS;

export const IMPORT_SOURCES = Object.keys(SOURCE_KEYS) as ImportSourceKind[];

interface Props {
	value: ImportSourceKind | null;
	onChange: (value: ImportSourceKind) => void;
}

export function ImportSourcePicker({ value, onChange }: Props) {
	const t = useTranslations('expenses-import.source');
	return (
		<ToggleGroup
			aria-label={t('heading')}
			value={value ? [value] : []}
			orientation="vertical"
			spacing={0}
			className="-mx-3 w-auto max-w-none"
		>
			{IMPORT_SOURCES.map((id) => (
				<ToggleGroupItem
					key={id}
					value={id}
					// onClick instead of onValueChange: tapping the selected source again yields an empty list there.
					onClick={() => onChange(id)}
					className="h-auto min-h-16 w-auto justify-start gap-3.5 rounded-2xl py-2 text-left whitespace-normal hover:bg-transparent active:scale-[0.97] group-data-[spacing=0]/toggle-group:rounded-2xl group-data-[spacing=0]/toggle-group:px-3 aria-pressed:bg-secondary"
				>
					<span
						className={cn(
							'flex size-12 shrink-0 items-center justify-center rounded-[0.875rem]',
							SOURCE_GROUNDS[id],
						)}
					>
						<SourcePicture source={id} size={38} />
					</span>
					<span className="min-w-0 flex-1">
						<span className="block text-body font-semibold hyphens-auto [overflow-wrap:break-word]">
							{t(`${SOURCE_KEYS[id]}.title`)}
						</span>{' '}
						<span className="block text-meta font-normal hyphens-auto text-muted-foreground [overflow-wrap:break-word]">
							{t(`${SOURCE_KEYS[id]}.hint`)}
						</span>
					</span>
					{value === id && <CheckIcon aria-hidden className="size-5 shrink-0" />}
				</ToggleGroupItem>
			))}
		</ToggleGroup>
	);
}
