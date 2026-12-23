'use client';

import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { useWg } from '@/components/wg/WgContextProvider';
import type { ChoreMember } from '@/features/chores/components/chore-types';

/** Pick a person by face. `nobody` offers an empty choice at the end. */
export function MemberPicker({
	name,
	label,
	members,
	value,
	nobody,
	disabled,
	onChange,
}: {
	/** Groups the radio buttons. */
	name: string;
	label: string;
	members: ChoreMember[];
	value: string;
	nobody?: string;
	disabled: boolean;
	onChange: (memberId: string) => void;
}) {
	const t = useTranslations('chores.row');
	const { identity } = useWg();
	const revealed = useRef(false);
	/** On a narrow phone the preselected face can stand outside the strip. */
	const revealOnce = (node: HTMLInputElement | null) => {
		if (!node || revealed.current) return;
		revealed.current = true;
		node.closest('label')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
	};
	const options = nobody ? [...members, { id: '', name: nobody }] : members;
	return (
		<fieldset disabled={disabled} className="min-w-0 disabled:opacity-60">
			<legend className="mb-2 text-body">{label}</legend>
			<div className="-mx-5 flex gap-1 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
				{options.map((member) => (
					<label
						key={member.id}
						className="relative flex w-18 shrink-0 scroll-mx-5 cursor-pointer flex-col items-center gap-1 rounded-2xl py-1.5 has-focus-visible:ring-3 has-focus-visible:ring-ring has-focus-visible:ring-inset motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-95"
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
								<MemberAvatar name={member.name} size={52} />
							) : (
								<span
									aria-hidden
									className="flex size-13 items-center justify-center rounded-full border-2 border-dashed border-input"
								/>
							)}
						</span>
						<span
							aria-hidden
							className="absolute top-1 right-2 flex size-5.5 scale-0 items-center justify-center rounded-full bg-yellow text-on-yellow ring-2 ring-popover transition-transform duration-200 peer-checked:scale-100"
						>
							<Check className="size-3" strokeWidth={4} />
						</span>
						<span className="w-full truncate text-center text-meta text-muted-foreground peer-checked:font-semibold peer-checked:text-foreground">
							{member.id === identity.memberId ? t('you') : member.name}
						</span>
					</label>
				))}
			</div>
		</fieldset>
	);
}
