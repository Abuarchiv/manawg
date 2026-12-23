import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { RowPicture } from './parts';

const AREAS = ['shopping', 'chores', 'expenses'] as const;
const ENTRIES = [
	['oatmilk', 'shopping', 'oatmilk', 'Ben'],
	['bathroom', 'chores', 'spray', 'Lea'],
	['pizza', 'expenses', 'pizza', 'Mika'],
	['dishsoap', 'shopping', 'dishsoap', 'Emma'],
	['trash', 'chores', 'trashbag', 'Emma'],
] as const;

/** What happened in the flat, all of it or one area. */
export function ActivityPreview() {
	const t = useTranslations('entry');
	const [area, setArea] = useState<string>('all');
	return (
		<>
			<ToggleGroup
				variant="outline"
				aria-label={t('preview.activity.filter')}
				value={[area]}
				onValueChange={([next]) => next && setArea(next)}
			>
				<ToggleGroupItem value="all">{t('preview.activity.all')}</ToggleGroupItem>
				{AREAS.map((slug) => (
					<ToggleGroupItem key={slug} value={slug}>
						{t(`modules.${slug}.title`)}
					</ToggleGroupItem>
				))}
			</ToggleGroup>
			<ul aria-live="polite" className="-mx-5 flex flex-col">
				{ENTRIES.filter(([, of]) => area === 'all' || of === area).map(([id, , thing, name]) => (
					<li
						key={id}
						className="@container flex min-w-0 items-center gap-3.5 px-5 py-2 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-2 motion-safe:duration-250"
					>
						<RowPicture thing={thing} person={name} />
						<span className="flex min-w-0 flex-1 flex-col">
							<span className="text-body">
								<b className="font-bold">{name}</b> {t(`preview.activity.${id}`)}
							</span>
							<span className="text-meta text-muted-foreground">
								{t(`preview.activity.${id}When`)}
							</span>
						</span>
					</li>
				))}
			</ul>
		</>
	);
}
