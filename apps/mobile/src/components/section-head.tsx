import { type ReactNode, useState } from 'react';
import { View } from 'react-native';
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
				alignItems: 'baseline',
				justifyContent: 'space-between',
				gap: 12,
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
	children,
}: {
	title: string;
	/** How much is inside, only while it is closed. */
	aside?: string;
	/** So few entries that hiding them would save nothing: they stay below a plain heading. */
	folds?: boolean;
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
	return (
		<View style={{ gap: 4 }}>
			<Tappable
				accessibilityRole="button"
				accessibilityLabel={aside && !open ? `${title}, ${aside}` : title}
				accessibilityState={{ expanded: open }}
				onPress={() => setOpen((value) => !value)}
				scale={0.98}
				style={{
					flexDirection: 'row',
					// With large text the number moves below the name instead of squeezing it.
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
					<View style={open && { transform: [{ rotate: '180deg' }] }}>
						<Glyph name="chevronDown" size={20} color={colors.mutedForeground} />
					</View>
				</View>
				{aside && !open ? (
					<Typography
						variant="meta"
						color="mutedForeground"
						style={{ flexGrow: 1, textAlign: 'right' }}
					>
						{aside}
					</Typography>
				) : null}
			</Tappable>
			{open ? children : null}
		</View>
	);
}
