'use client';

import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field';
import { InputGroup, InputGroupInput } from '@/components/ui/input-group';
import { isUnreadableWeight } from '@/features/expenses/expense-split-input';

interface ShareWeightFieldsProps {
	members: ReadonlyArray<{ id: string; name: string }>;
	/** Typed weights keyed by member id; empty or 0 means the person is not involved. */
	weights: Record<string, string>;
	onChange: (memberId: string, value: string) => void;
	idPrefix: string;
	hint: string;
	ariaLabel: (name: string) => string;
	/** Id of the shown split error; unreadable fields point to it. */
	errorId: string | undefined;
	disabled?: boolean;
}

/** One small whole-number field per member for a split by shares (1 to 9). */
export function ShareWeightFields({
	members,
	weights,
	onChange,
	idPrefix,
	hint,
	ariaLabel,
	errorId,
	disabled = false,
}: ShareWeightFieldsProps) {
	return (
		<FieldGroup className="gap-3">
			<FieldDescription>{hint}</FieldDescription>
			{members.map((member, index) => {
				const invalid = Boolean(errorId) && isUnreadableWeight(weights[member.id]);
				return (
					<Field key={member.id} orientation="responsive" data-disabled={disabled}>
						<FieldLabel htmlFor={`${idPrefix}-${member.id}`} className="min-w-0 flex-1 break-words">
							{member.name}
						</FieldLabel>
						<InputGroup className="w-full min-w-32 shrink-0 @md/field-group:max-w-32">
							<InputGroupInput
								id={`${idPrefix}-${member.id}`}
								type="text"
								inputMode="numeric"
								maxLength={1}
								value={weights[member.id] ?? ''}
								onChange={(event) => onChange(member.id, event.target.value)}
								placeholder="0"
								disabled={disabled}
								enterKeyHint={index === members.length - 1 ? 'done' : 'next'}
								aria-label={ariaLabel(member.name)}
								aria-invalid={invalid ? true : undefined}
								aria-describedby={invalid ? errorId : undefined}
								className="min-h-11 font-mono tabular-nums text-base"
							/>
						</InputGroup>
					</Field>
				);
			})}
		</FieldGroup>
	);
}
