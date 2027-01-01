'use client';

import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { CheckIcon } from '@/components/ui/icons';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { useWg } from '@/components/wg/WgContextProvider';
import type { ChoreMember } from '@/features/chores/components/chore-types';
import { cn } from '@/shared/lib/cn';

/** Pick a person by face. `nobody` offers an empty choice at the end. */
export function MemberPicker({
	name,
	label,
	members,
	value,
	nobody,
	away = [],
	disabled,
	onChange,
}: {
	/** Groups the radio buttons. */
	name: string;
	label: string;
	members: ChoreMember[];
	value: string;
	nobody?: string;
	/** Members who are not there on the day in question; they can still be picked. */
	away?: string[];
	disabled: boolean;
	onChange: (memberId: string) => void;
}) {
	const t = useTranslations('chores.row');
	const { identity } = useWg();
	const revealed = useRef(false);
	/** The preselected face can stand outside the strip. Only the strip scrolls, never the form. */
	const revealOnce = (node: HTMLInputElement | null) => {
		const face = node?.closest('label');
		const strip = face?.parentElement;
		if (!face || !strip || revealed.current) return;
		revealed.current = true;
		if (face.offsetLeft + face.clientWidth <= strip.clientWidth) return;
		strip.scrollLeft = face.offsetLeft - (strip.clientWidth - face.clientWidth) / 2;
	};
	const options = nobody ? [...members, { id: '', name: nobody }] : members;
	return (
		<fieldset disabled={disabled} className="min-w-0 disabled:opacity-60">
			<legend className="mb-2 text-body">{label}</legend>
			<div
				className={cn(
					'relative -mx-5 flex overflow-x-auto px-[clamp(0px,calc(50vw-160px),6px)] pb-1 [scrollbar-width:none]',
					// Up to five faces share the width; more of them scroll and the last one is cut.
					options.length <= 5 ? '*:min-w-[56px] *:flex-auto' : 'gap-1 *:w-18 *:shrink-0',
				)}
			>
				{options.map((member) => (
					<label
						key={member.id}
						className="relative flex cursor-pointer flex-col items-center gap-1 rounded-2xl py-1.5 has-focus-visible:ring-3 has-focus-visible:ring-ring has-focus-visible:ring-inset motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-95"
					>
						<input
							ref={value === member.id ? revealOnce : undefined}
							type="radio"
							name={name}
							value={member.id}
							checked={value === member.id}
							onChange={() => onChange(member.id)}
							className="peer sr-only"
						/>
						<span className="rounded-full p-0.5 ring-2 ring-transparent transition-shadow duration-200 peer-checked:ring-foreground">
							{member.id ? (
								<MemberAvatar
									name={member.name}
									size={56}
									className={away.includes(member.id) ? 'opacity-45' : ''}
								/>
							) : (
								<span
									aria-hidden
									// Pixels like the faces, so all stay in one line with large text.
									className="flex size-[56px] items-center justify-center rounded-full border-2 border-dashed border-input"
								/>
							)}
						</span>
						<span
							aria-hidden
							className="absolute top-1 left-[calc(50%+0.7rem)] flex size-5.5 scale-0 items-center justify-center rounded-full bg-brand text-on-brand ring-2 ring-popover transition-transform duration-200 peer-checked:scale-100"
						>
							<CheckIcon className="size-3" strokeWidth={4} />
						</span>
						<span className="line-clamp-2 w-full text-center break-words text-meta text-muted-foreground peer-checked:font-semibold peer-checked:text-foreground">
							{member.id === identity.memberId ? t('you') : member.name}
						</span>
						{away.includes(member.id) && (
							// Wraps inside its column, so two of them side by side stay two.
							<span className="-mt-1 w-full px-1 text-center text-xs leading-tight text-balance text-muted-foreground">
								{t('away')}
							</span>
						)}
					</label>
				))}
			</div>
		</fieldset>
	);
}
