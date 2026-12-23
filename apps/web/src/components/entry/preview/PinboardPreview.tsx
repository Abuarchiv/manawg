import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import type { Thing } from '@/shared/things';

/** Who already answered the question. */
const HELPER = 'Mika';

/** A post as on the pinboard: who, what, the thing it is about, and what can be done. */
function Post({
	name,
	meta,
	text,
	thing,
	action,
	children,
}: {
	name: string;
	meta: string;
	text: string;
	thing: Thing;
	action: ReactNode;
	children?: ReactNode;
}) {
	return (
		<li className="@container relative -mx-5 overflow-hidden border-t border-border px-5 py-4 first:border-t-0">
			<div className="flex gap-3">
				<MemberAvatar name={name} size={44} className="@max-[14rem]:hidden" />
				<div className="flex min-w-0 flex-1 flex-col gap-2">
					<p className="text-body">
						<b className="font-bold">{name}</b>{' '}
						<span className="text-meta text-muted-foreground">{meta}</span>
					</p>
					<p className="max-w-[72%] text-base text-pretty @max-[14rem]:max-w-full">{text}</p>
					{children}
					<div className="flex justify-end">{action}</div>
				</div>
			</div>
			<span aria-hidden className="absolute top-3 -right-10 @max-[14rem]:hidden">
				<ThingPhoto thing={thing} box={130} />
			</span>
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
				thing="plant"
				action={
					<Button
						type="button"
						aria-pressed={helping}
						onClick={() => setHelping(!helping)}
						className="bg-yellow text-on-yellow hover:bg-yellow/85 active:bg-yellow/85 aria-pressed:bg-secondary aria-pressed:text-foreground"
					>
						{helping && <Check data-icon="inline-start" aria-hidden />}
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
				thing="keys"
				action={
					<Button
						type="button"
						variant="secondary"
						aria-pressed={fine}
						onClick={() => setFine(!fine)}
						className="aria-pressed:bg-yellow aria-pressed:text-on-yellow"
					>
						<Check data-icon="inline-start" aria-hidden />
						{t('fine', { count: fine ? 2 : 1 })}
					</Button>
				}
			/>
		</ul>
	);
}
