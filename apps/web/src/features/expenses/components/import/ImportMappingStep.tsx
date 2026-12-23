'use client';

import { Ban, ChevronDown, UserRound } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode, Ref } from 'react';
import { Button } from '@/components/ui/button';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { ThumbAction } from '@/components/wg/ThumbAction';
import { UNKNOWN_NAME } from '@/features/expenses/import-parsers';
import { cn } from '@/shared/lib/cn';
import { ImportStepHeading } from './ImportStepHeading';
import { SKIP_NAME } from './import-wizard-types';
import type { ImportWizardState } from './use-import-wizard';

interface MappingRowProps {
	index: number;
	/** The name as the file has it. */
	name: string;
	/** A member id, `SKIP_NAME` or empty while the name is open. */
	value: string;
	members: ImportWizardState['memberOptions'];
	/** The server matched the name by similarity only. */
	suggested: boolean;
	invalid: boolean;
	/** An earlier name of the list that already points at the same member. */
	sharedWith: string | undefined;
	onChange: (memberId: string | null) => void;
}

/** A name from the file and who that is in the flat; the native select lies invisibly over the row. */
function MappingRow({
	index,
	name,
	value,
	members,
	suggested,
	invalid,
	sharedWith,
	onChange,
}: MappingRowProps) {
	const t = useTranslations('expenses-import.mapping');
	const member = members.find((candidate) => candidate.id === value);
	const skipped = value === SKIP_NAME;
	const note = invalid
		? t('required')
		: skipped
			? t('skipHint', { name })
			: member && sharedWith
				? t('shared', { member: member.name, other: sharedWith })
				: suggested
					? t('suggestion')
					: null;
	const Placeholder = skipped ? Ban : UserRound;
	return (
		<li className="relative flex min-h-19 min-w-0 flex-wrap items-center gap-x-3 gap-y-2 rounded-xl py-2 has-[select:focus-visible]:ring-3 has-[select:focus-visible]:ring-ring">
			{member ? (
				<MemberAvatar name={member.name} size={48} />
			) : (
				<span
					aria-hidden
					className="flex size-[48px] shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground"
				>
					<Placeholder className="size-5.5" />
				</span>
			)}
			<span className="flex min-w-[min(100%,4.75rem)] flex-1 flex-col">
				<span className="text-body font-semibold [overflow-wrap:anywhere]">{name}</span>
				{note && (
					<span
						id={`import-map-note-${index}`}
						className={cn(
							'text-meta text-pretty',
							invalid
								? 'text-destructive'
								: sharedWith && !skipped
									? 'font-medium'
									: 'text-muted-foreground',
						)}
					>
						{note}
					</span>
				)}
			</span>
			<span
				aria-hidden
				className={cn(
					'ml-auto flex h-11 max-w-full items-center gap-1 rounded-full bg-secondary pr-3 pl-3.5 text-body font-semibold',
					invalid && 'ring-2 ring-destructive ring-inset',
				)}
			>
				<span className="truncate">
					{member ? member.name : skipped ? t('skip') : t('unassigned')}
				</span>
				<ChevronDown className="size-4.5 shrink-0" />
			</span>
			<select
				id={`import-map-${index}`}
				data-slot="native-select"
				value={value}
				onChange={(event) => onChange(event.target.value || null)}
				aria-label={t('selectAria', { name })}
				aria-invalid={invalid || undefined}
				aria-describedby={note ? `import-map-note-${index}` : undefined}
				className="absolute inset-0 size-full cursor-pointer appearance-none opacity-0"
			>
				<option value="">{t('unassigned')}</option>
				{members.map((option) => (
					<option key={option.id} value={option.id}>
						{option.name}
					</option>
				))}
				<option value={SKIP_NAME}>{t('skip')}</option>
			</select>
		</li>
	);
}

export function ImportMappingStep({
	headingRef,
	wizard,
	error,
}: {
	headingRef: Ref<HTMLHeadingElement>;
	wizard: ImportWizardState;
	error: ReactNode;
}) {
	const t = useTranslations('expenses-import');
	const tCommon = useTranslations('common');
	const suggested = wizard.preview?.memberMapping ?? {};
	// A suggestion stops being one as soon as the member picks something else.
	const isSuggestion = (name: string) =>
		Boolean(wizard.preview?.fuzzyNames?.includes(name)) && wizard.mapping[name] === suggested[name];
	const names = wizard.namesNeedingMapping;
	const label = (name: string) => (name === UNKNOWN_NAME ? tCommon('unknownPerson') : name);
	return (
		<section className="flex flex-col gap-5">
			<ImportStepHeading
				headingRef={headingRef}
				hint={
					names.length === 0
						? t('mapping.noNames')
						: wizard.conflicts.length > 0
							? t('mapping.open')
							: names.some(isSuggestion)
								? t('mapping.fuzzy')
								: t('mapping.allRecognised')
				}
			>
				{t('mapping.heading')}
			</ImportStepHeading>
			{error}
			<ul className="flex flex-col">
				{names.map((name, index) => {
					const mapped = wizard.mapping[name];
					// A stale id (e.g. a moved-out member) is shown as unassigned and flagged.
					const value =
						mapped &&
						(mapped === SKIP_NAME || wizard.memberOptions.some((member) => member.id === mapped))
							? mapped
							: '';
					const sharedWith =
						value && value !== SKIP_NAME
							? names.slice(0, index).find((earlier) => wizard.mapping[earlier] === value)
							: undefined;
					return (
						<MappingRow
							key={name}
							index={index}
							name={label(name)}
							value={value}
							members={wizard.memberOptions}
							suggested={value !== '' && isSuggestion(name)}
							invalid={wizard.mappingValidated && !value}
							sharedWith={sharedWith && label(sharedWith)}
							onChange={(memberId) => wizard.updateMapping(name, memberId)}
						/>
					);
				})}
			</ul>
			<ThumbAction bar>
				<Button size="lg" className="w-full" onClick={wizard.continueFromMapping}>
					{t('actions.next')}
				</Button>
			</ThumbAction>
		</section>
	);
}
