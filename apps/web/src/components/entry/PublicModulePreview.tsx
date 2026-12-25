'use client';

import { useTranslations } from 'next-intl';
import type { ComponentType } from 'react';
import { SectionHead } from '@/components/wg/SectionHead';
import { ActivityPreview } from './preview/ActivityPreview';
import { CalendarPreview } from './preview/CalendarPreview';
import { ChatPreview } from './preview/ChatPreview';
import { ChoresPreview } from './preview/ChoresPreview';
import { ExpensesPreview } from './preview/ExpensesPreview';
import { PinboardPreview } from './preview/PinboardPreview';
import { RecurringPreview } from './preview/RecurringPreview';
import { RemindersPreview } from './preview/RemindersPreview';
import { ShoppingPreview } from './preview/ShoppingPreview';
import { SuppliesPreview } from './preview/SuppliesPreview';
import type { PublicModuleSlug } from './public-modules';

const PREVIEWS: Record<PublicModuleSlug, ComponentType> = {
	chores: ChoresPreview,
	shopping: ShoppingPreview,
	expenses: ExpensesPreview,
	pinboard: PinboardPreview,
	recurring: RecurringPreview,
	reminders: RemindersPreview,
	supplies: SuppliesPreview,
	calendar: CalendarPreview,
	activity: ActivityPreview,
	chat: ChatPreview,
};

/** One area of the app with example entries, to be tried out; nothing leaves the page. */
export function PublicModulePreview({ slug }: { slug: PublicModuleSlug }) {
	const t = useTranslations('entry.preview');
	const title = useTranslations('entry.modules')(`${slug}.title`);
	const Preview = PREVIEWS[slug];
	return (
		<article aria-label={t('article', { title })} className="flex flex-col gap-4">
			<div className="flex flex-col gap-0.5">
				<SectionHead>{t('example')}</SectionHead>
				<p className="text-meta text-muted-foreground">{t('tryIt')}</p>
			</div>
			<Preview />
		</article>
	);
}
