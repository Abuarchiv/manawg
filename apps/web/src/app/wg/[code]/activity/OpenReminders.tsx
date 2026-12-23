import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SectionHead } from '@/components/wg/SectionHead';
import { useText } from '@/components/wg/use-text';
import type { ActivityReminder } from '@/composition/activity';
import { cn } from '@/shared/lib/cn';
import { choreThing, groceryThing, thingTone } from '@/shared/things';
import { postThing } from '@/shared/things/post-thing';

/** What has been lying around for days, as cards to swipe through. */
export function OpenReminders({
	reminders,
	baseHref,
}: {
	reminders: ActivityReminder[];
	baseHref: string;
}) {
	const t = useTranslations('activity.page');
	const text = useText();
	return (
		<section className="flex flex-col gap-3 border-t border-border pt-5 pb-4">
			<SectionHead>{t('open')}</SectionHead>
			<ul
				aria-label={t('open')}
				className="-mx-5 flex snap-x scroll-px-5 gap-2.5 overflow-x-auto px-5 [scrollbar-width:none]"
			>
				{reminders.map((item) => {
					const post = item.kind === 'announcement';
					const { title, name } = item.title.values ?? {};
					const what = post ? text(item.detail) : String(title ?? name);
					// A flatmate's name; "nobody" arrives as a message.
					const assignee = typeof item.detail === 'object' && item.detail.values?.assignee;
					const thing = post
						? postThing(what)
						: item.kind === 'chore'
							? choreThing(what)
							: (groceryThing(what) ?? 'tote');
					return (
						<li
							key={item.href}
							className="@container flex w-[17.25rem] max-w-[85%] shrink-0 snap-start only:w-full only:max-w-full"
						>
							<Link
								href={`${baseHref}${item.href}`}
								style={thing && !post ? { background: thingTone(thing) } : undefined}
								className={cn(
									'relative flex min-h-[108px] w-full flex-col gap-0.5 overflow-hidden rounded-3xl px-4 py-3.5 outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.97]',
									post && 'bg-post-note text-on-post-note',
									!post && !thing && 'bg-secondary',
									thing && '@min-[13rem]:pr-[92px]',
								)}
							>
								{/* With large text the words need the whole card. */}
								{thing && (
									<span
										aria-hidden
										className="absolute inset-y-0 -right-5 hidden items-center @min-[13rem]:flex"
									>
										<ThingPhoto
											thing={thing}
											box={118}
											className="thing-shadow rotate-6"
											style={{ maxHeight: 104 }}
										/>
									</span>
								)}
								<span className="text-meta">{text(item.title)}</span>
								<span className="line-clamp-3 text-body leading-tight font-bold text-pretty [overflow-wrap:anywhere] @max-[13rem]:hyphens-auto [-webkit-hyphenate-limit-after:3] [-webkit-hyphenate-limit-before:3] [hyphenate-limit-chars:8_3_3]">
									{what}
								</span>
								{!post && (
									<span className="mt-auto flex items-center gap-2 pt-1.5 text-meta">
										{typeof assignee === 'string' ? (
											<>
												<MemberAvatar name={assignee} size={24} />
												{assignee}
											</>
										) : (
											text(item.detail)
										)}
									</span>
								)}
							</Link>
						</li>
					);
				})}
			</ul>
		</section>
	);
}
