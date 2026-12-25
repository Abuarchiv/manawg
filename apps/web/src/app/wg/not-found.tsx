import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { EntryFrame } from '@/components/entry/EntryFrame';
import { buttonVariants } from '@/components/ui/button';

// Lives in app/wg (not app/wg/[code]): a not-found file does not catch notFound()
// thrown by the layout of its own segment, the parent segment's boundary does.
export async function generateMetadata(): Promise<Metadata> {
	const t = await getTranslations('meta.wg');
	return { title: t('notFound'), robots: { index: false, follow: false } };
}

export default async function WgNotFound() {
	const t = await getTranslations('shell.wgNotFound');
	return (
		<EntryFrame title={t('title')} description={t('description')} photo="labyrinth" tall lazyPhoto>
			<Link href="/login" className={buttonVariants({ variant: 'plate', size: 'lg' })}>
				{t('create')}
			</Link>
		</EntryFrame>
	);
}
