import { Minus, Package, Plus, Ruler, ShoppingBag, Tag } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { DetailRow } from '@/components/wg/DetailRow';
import {
	clampQuantity,
	decimalQuantityText,
	INVENTORY_CATEGORIES,
	INVENTORY_LIMITS,
	INVENTORY_UNITS,
	type InventoryCategory,
	type InventoryUnit,
	isBelowThreshold,
	quantityInputText,
} from '@/features/inventory/inventory';
import { useQuantityText } from '@/features/inventory/use-quantity-text';
import type { Locale } from '@/shared/i18n/locale';
import { type Message, useMessage } from '@/shared/i18n/message';
import { ShelfPhotos, ShelfStage } from './Shelf';

const PREVIEW_BOX = 104;

/** The form as typed; quantities stay text so a field can be empty for a moment. */
export interface InventoryDraft {
	name: string;
	quantityText: string;
	thresholdText: string;
	unit: InventoryUnit;
	category: InventoryCategory;
}

interface InventoryFormFieldsProps {
	draft: InventoryDraft;
	quantity: number;
	threshold: number;
	isNew: boolean;
	nameError: Message | null;
	disabled: boolean;
	onChange: (patch: Partial<InventoryDraft>) => void;
}

/** The shelf on top shows what the entries mean: the thing, how many, and the gap to the minimum. */
export function InventoryFormFields({
	draft,
	quantity,
	threshold,
	isNew,
	nameError,
	disabled,
	onChange,
}: InventoryFormFieldsProps) {
	const t = useTranslations('inventory');
	const render = useMessage();
	const quantityText = useQuantityText();
	const nameRef = useRef<HTMLInputElement>(null);

	useEffect(() => {
		if (nameError) nameRef.current?.focus();
	}, [nameError]);

	return (
		<>
			<ShelfStage box={PREVIEW_BOX} className="shrink-0">
				<ShelfPhotos
					name={draft.name}
					quantity={quantity}
					threshold={threshold}
					box={PREVIEW_BOX}
					className="justify-center"
				/>
			</ShelfStage>
			<div className="flex shrink-0 flex-col gap-1.5">
				<div className="rounded-lg bg-secondary px-4 pt-2.5 focus-within:ring-2 focus-within:ring-ring has-aria-invalid:ring-2 has-aria-invalid:ring-destructive">
					<label htmlFor="inventory-name" className="block text-meta text-muted-foreground">
						{t('form.name')}
					</label>
					<Input
						ref={nameRef}
						id="inventory-name"
						type="text"
						value={draft.name}
						onChange={(event) => onChange({ name: event.target.value })}
						maxLength={INVENTORY_LIMITS.NAME_MAX}
						required
						aria-required="true"
						aria-invalid={Boolean(nameError)}
						aria-describedby={nameError ? 'inventory-name-error' : undefined}
						placeholder={t('form.namePlaceholder')}
						disabled={disabled}
						enterKeyHint="next"
						className="h-11 border-0 bg-transparent px-0 text-lg font-semibold placeholder:font-normal focus-visible:ring-0 aria-invalid:ring-0"
					/>
				</div>
				{nameError && <FieldError id="inventory-name-error">{render(nameError)}</FieldError>}
			</div>
			<div className="mt-3 shrink-0">
				<DetailRow
					icon={Package}
					label={<label htmlFor="inventory-qty">{t('form.quantity')}</label>}
				>
					<AmountStepper
						id="inventory-qty"
						label={t('form.quantity')}
						text={draft.quantityText}
						value={quantity}
						disabled={disabled}
						onChange={(quantityText) => onChange({ quantityText })}
					/>
				</DetailRow>
				<DetailRow icon={Ruler} label={<label htmlFor="inventory-unit">{t('form.unit')}</label>}>
					<RowSelect
						id="inventory-unit"
						value={draft.unit}
						disabled={disabled}
						onChange={(unit) => onChange({ unit: unit as InventoryUnit })}
					>
						{INVENTORY_UNITS.map((unit) => (
							<NativeSelectOption key={unit} value={unit}>
								{t('unit', { unit, count: 1 })}
							</NativeSelectOption>
						))}
					</RowSelect>
				</DetailRow>
				<DetailRow
					icon={ShoppingBag}
					label={<label htmlFor="inventory-threshold">{t('form.threshold')}</label>}
				>
					<AmountStepper
						id="inventory-threshold"
						label={t('form.threshold')}
						text={draft.thresholdText}
						value={threshold}
						disabled={disabled}
						onChange={(thresholdText) => onChange({ thresholdText })}
					/>
				</DetailRow>
				<DetailRow
					icon={Tag}
					label={<label htmlFor="inventory-category">{t('form.category')}</label>}
				>
					<RowSelect
						id="inventory-category"
						value={draft.category}
						disabled={disabled}
						onChange={(category) => onChange({ category: category as InventoryCategory })}
					>
						{INVENTORY_CATEGORIES.map((category) => (
							<NativeSelectOption key={category} value={category}>
								{t(`categories.${category}`)}
							</NativeSelectOption>
						))}
					</RowSelect>
				</DetailRow>
			</div>
			<p aria-live="polite" className="mt-3 shrink-0 text-sm text-muted-foreground">
				{isNew && isBelowThreshold({ quantity, threshold })
					? t('form.hintCreateLow')
					: t('form.hint', { amount: quantityText(threshold, draft.unit) })}
			</p>
		</>
	);
}

function AmountStepper({
	id,
	label,
	text,
	value,
	disabled,
	onChange,
}: {
	id: string;
	label: string;
	text: string;
	value: number;
	disabled: boolean;
	onChange: (text: string) => void;
}) {
	const t = useTranslations('inventory.form');
	const locale = useLocale() as Locale;
	const step = (delta: number) => onChange(quantityInputText(clampQuantity(value + delta), locale));
	return (
		<>
			<Button
				type="button"
				variant="secondary"
				size="icon"
				disabled={disabled || value === 0}
				// The field itself takes typed amounts, so "next" on the keyboard goes from field to field.
				tabIndex={-1}
				aria-label={t('lessAria', { label })}
				onClick={() => step(-1)}
			>
				<Minus aria-hidden />
			</Button>
			<Input
				id={id}
				type="text"
				inputMode="decimal"
				maxLength={String(INVENTORY_LIMITS.QUANTITY_MAX).length + 3}
				value={text}
				onChange={(event) => onChange(decimalQuantityText(event.target.value, locale))}
				onFocus={(event) => event.currentTarget.select()}
				disabled={disabled}
				className="h-11 w-[4.5ch] rounded-md border-0 bg-transparent px-0 text-center text-lg font-semibold"
			/>
			<Button
				type="button"
				variant="secondary"
				size="icon"
				disabled={disabled}
				tabIndex={-1}
				aria-label={t('moreAria', { label })}
				onClick={() => step(1)}
			>
				<Plus aria-hidden />
			</Button>
		</>
	);
}

/** The native picker, dressed as the value of its row. */
function RowSelect({
	id,
	value,
	disabled,
	onChange,
	children,
}: {
	id: string;
	value: string;
	disabled: boolean;
	onChange: (value: string) => void;
	children: ReactNode;
}) {
	return (
		<NativeSelect
			id={id}
			value={value}
			onChange={(event) => onChange(event.target.value)}
			disabled={disabled}
			className="[&_select]:min-h-11 [&_select]:rounded-md [&_select]:border-0 [&_select]:bg-transparent [&_select]:pr-7 [&_select]:pl-2 [&_select]:font-semibold [&_select]:[field-sizing:content] [&_svg]:right-0"
		>
			{children}
		</NativeSelect>
	);
}
