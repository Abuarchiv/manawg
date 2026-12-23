import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { Button } from '@/components/ui/button';
import { CheckIcon } from '@/components/ui/icons';
import { MemberAvatar } from '@/components/wg/MemberAvatar';

/** Who already answered the question. */
const HELPER = 'Mika';

/** A post as on the pinboard: who, what, and what can be done. */
function Post({
	name,
	meta,
	text,
	action,
	children,
}: {
	name: string;
	meta: string;
	text: string;
	action: ReactNode;
	children?: ReactNode;
}) {
	return (
		<li className="@container -mx-5 px-5 py-4">
			<div className="flex gap-3">
				<MemberAvatar name={name} size={44} className="@max-[14rem]:hidden" />
				<div className="flex min-w-0 flex-1 flex-col gap-2">
					<p className="text-body">
						<b className="font-bold">{name}</b>{' '}
						<span className="text-meta text-muted-foreground">{meta}</span>
					</p>
					<p className="text-base text-pretty">{text}</p>
					{children}
					<div className="flex justify-end">{action}</div>
				</div>
			</div>
		</li>
	);
}

/** A question someone can take on, and a note to acknowledge. */
export function PinboardPreview() {
	const t = useTranslations('entry.preview.pinboard');
	const [helping, setHelping] = useState(false);
	const [fine, setFine] = useState(false);
	return (
		<ul className="flex flex-col">
			<Post
				name="Lea"
				meta={t('questionMeta')}
				text={t('question')}
				action={
					<Button
						type="button"
						aria-pressed={helping}
						onClick={() => setHelping(!helping)}
						className="bg-yellow text-on-yellow hover:bg-yellow/85 active:bg-yellow/85 aria-pressed:bg-secondary aria-pressed:text-foreground"
					>
						{helping && <CheckIcon data-icon="inline-start" aria-hidden />}
						{helping ? t('helping') : t('help')}
					</Button>
				}
			>
				<p className="flex items-center gap-2 text-body">
					<MemberAvatar name={HELPER} size={26} />
					<span className="min-w-0">
						<b className="font-bold">{HELPER}</b> {t('answer')}
					</span>
				</p>
			</Post>
			<Post
				name="Emma"
				meta={t('noteMeta')}
				text={t('note')}
				action={
					<Button
						type="button"
						variant="secondary"
						aria-pressed={fine}
						onClick={() => setFine(!fine)}
						className="aria-pressed:bg-yellow aria-pressed:text-on-yellow"
					>
						<CheckIcon data-icon="inline-start" aria-hidden />
						{t('fine', { count: fine ? 2 : 1 })}
					</Button>
				}
			/>
		</ul>
	);
}
