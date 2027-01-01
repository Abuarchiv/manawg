import { type ReactNode, useState } from 'react';
import { Keyboard, View } from 'react-native';
import { Glyph } from '~/components/glyph';
import { Tappable, Typography } from '~/components/ui';
import { FONT, TOUCH, useColors } from '~/lib/theme';

/** Heading of a page section: 20, with an optional word at the end that leads to all of it. */
export function SectionHead({
	children,
	action,
	onAction,
}: {
	children: ReactNode;
	/** The word at the end, such as "All". */
	action?: string;
	onAction?: () => void;
}) {
	return (
		<View
			style={{
				flexDirection: 'row',
				// The word moves below before a long title would break inside a word.
				flexWrap: 'wrap',
				alignItems: 'baseline',
				justifyContent: 'space-between',
				columnGap: 12,
				rowGap: 4,
			}}
		>
			<Typography variant="heading" accessibilityRole="header" style={{ flexShrink: 1 }}>
				{children}
			</Typography>
			{action && onAction ? (
				<Tappable
					accessibilityRole="link"
					onPress={onAction}
					hitSlop={{ top: (TOUCH - 18) / 2, bottom: (TOUCH - 18) / 2, left: 8, right: 8 }}
				>
					<Typography variant="meta" color="mutedForeground" style={{ fontFamily: FONT.semibold }}>
						{action}
					</Typography>
				</Tappable>
			) : null}
		</View>
	);
}

/**
 * What is over or rarely needed, behind one row with its name and how much there is. The same rule
 * as `Fold` of the web app: it never hides what waits for somebody, nor just a few rows.
 */
export function Fold({
	title,
	aside,
	folds = true,
	field = false,
	children,
}: {
	title: string;
	/** How much is inside, only while it is closed. */
	aside?: string;
	/** So few entries that hiding them would save nothing: they stay below a plain heading. */
	folds?: boolean;
	/** A field of a form that has an answer already: a row like the others, with the answer in bold. */
	field?: boolean;
	children: ReactNode;
}) {
	const colors = useColors();
	const [open, setOpen] = useState(false);
	// One more entry must not hide the few that were in sight.
	const [wasFolding, setWasFolding] = useState(folds);
	if (folds !== wasFolding) {
		setWasFolding(folds);
		if (folds) setOpen(true);
	}
	if (!folds)
		return (
			<View style={{ gap: 12 }}>
				<SectionHead>{title}</SectionHead>
				{children}
			</View>
		);
	const arrow = (
		<View style={open && { transform: [{ rotate: '180deg' }] }}>
			<Glyph name="chevronDown" size={20} color={colors.mutedForeground} />
		</View>
	);
	return (
		<View style={{ gap: 4 }}>
			<Tappable
				accessibilityRole="button"
				accessibilityLabel={aside && !open ? `${title}, ${aside}` : title}
				accessibilityState={{ expanded: open }}
				onPress={() => {
					// The answers would open behind the keyboard of the field above.
					if (field) Keyboard.dismiss();
					setOpen((value) => !value);
				}}
				scale={0.98}
				style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48 }}
			>
				{/* With large text the answer moves below the name instead of squeezing it. */}
				<View
					style={{
						flex: 1,
						flexDirection: 'row',
						flexWrap: 'wrap',
						alignItems: 'center',
						columnGap: 8,
					}}
				>
					<View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, maxWidth: '100%' }}>
						<Typography variant={field ? 'body' : 'heading'} style={{ flexShrink: 1 }}>
							{title}
						</Typography>
						{field ? null : arrow}
					</View>
					{aside && !open ? (
						<Typography
							variant={field ? 'strong' : 'meta'}
							color={field ? 'foreground' : 'mutedForeground'}
							style={{ flexGrow: 1, maxWidth: '100%', textAlign: 'right' }}
						>
							{aside}
						</Typography>
					) : null}
				</View>
				{field ? arrow : null}
			</Tappable>
			{open ? children : null}
		</View>
	);
}

/** A section that opens as a sheet: its name and, on the right, what there is to know of it. */
export function OpenRow({
	title,
	aside,
	onPress,
}: {
	title: string;
	aside?: string | undefined;
	onPress: () => void;
}) {
	const colors = useColors();
	return (
		<Tappable
			accessibilityRole="button"
			accessibilityLabel={aside ? `${title}, ${aside}` : title}
			onPress={onPress}
			scale={0.98}
			style={{
				flexDirection: 'row',
				flexWrap: 'wrap',
				alignItems: 'center',
				columnGap: 8,
				minHeight: 48,
			}}
		>
			<View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, maxWidth: '100%' }}>
				<Typography variant="heading" style={{ flexShrink: 1 }}>
					{title}
				</Typography>
				<Glyph name="chevronRight" size={20} color={colors.mutedForeground} />
			</View>
			{aside ? (
				<Typography
					variant="meta"
					color="mutedForeground"
					style={{ flexGrow: 1, maxWidth: '100%', textAlign: 'right' }}
				>
					{aside}
				</Typography>
			) : null}
		</Tappable>
	);
}
