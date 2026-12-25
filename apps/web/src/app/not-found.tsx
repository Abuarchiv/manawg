import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { EntryFrame } from '@/components/entry/EntryFrame';
import { buttonVariants } from '@/components/ui/button';

export async function generateMetadata(): Promise<Metadata> {
	const t = await getTranslations('meta.notFound');
	return { title: t('title'), robots: { index: false, follow: false } };
}

export default async function NotFound() {
	const t = await getTranslations('shell.notFound');
	return (
		<EntryFrame title={t('title')} description={t('description')} photo="labyrinth" tall lazyPhoto>
			<Link href="/" className={buttonVariants({ variant: 'plate', size: 'lg' })}>
				{t('toHome')}
			</Link>
		</EntryFrame>
	);
}
