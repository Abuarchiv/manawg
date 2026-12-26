import { createContext, type ReactNode, useContext, useState } from 'react';
import {
	type LayoutChangeEvent,
	type StyleProp,
	useWindowDimensions,
	View,
	type ViewStyle,
} from 'react-native';
import type { Thing as ThingName } from '@/shared/things';
import { Thing } from '~/components/thing';
import { Typography } from '~/components/ui';
import { useGround } from '~/lib/people';
import { DONE_INK, InkContext, PERSON_INK, RADIUS, useColors } from '~/lib/theme';

/** Share of the width the photo has; the words take the rest. */
const PHOTO_SHARE = 0.42;
/** Optical size of the photo of a lead. */
const LEAD_BOX = 148;
/** Narrower than 14 rem the words take the whole width and the photo goes (large text, small phone). */
const NARROW = 224;

/** A lead narrower than this keeps its photo inside the column, without the overhang of a panel. */
const TIGHT = 280;

const LeadContext = createContext({ wide: true, panel: false, width: Number.POSITIVE_INFINITY });

/**
 * The one large surface of a page, in the colour of the person it is about; green the moment it
 * is done, grey while it is nobody's. Words and button on it are dark, or white once done.
 */
export function PersonPanel({
	name,
	done = false,
	figure = false,
	style,
	children,
}: {
	/** Whose it is; without one the panel is grey. */
	name: string | null;
	done?: boolean;
	/** A sum or a name instead of a `LeadCard`: 20 above and below, not 12 around a card of 152. */
	figure?: boolean;
	style?: StyleProp<ViewStyle>;
	children: ReactNode;
}) {
	const colors = useColors();
	const { color } = useGround(name ?? '');
	const ground = done ? colors.brand : name ? color : colors.secondary;
	return (
		<InkContext.Provider value={done ? DONE_INK : name ? PERSON_INK : null}>
			<LeadContext.Provider value={{ wide: true, panel: true, width: Number.POSITIVE_INFINITY }}>
				<View
					style={[
						{
							borderRadius: RADIUS.card,
							borderCurve: 'continuous',
							paddingHorizontal: 20,
							paddingVertical: figure ? 20 : 12,
							backgroundColor: ground,
						},
						style,
					]}
				>
					{children}
				</View>
			</LeadContext.Provider>
		</InkContext.Provider>
	);
}

/** The head of a page: words on the left, one large photo at the same place on the right, no box. */
export function LeadCard({
	children,
	center = false,
	style,
}: {
	children: ReactNode;
	/** Centre the words vertically, as a card with nothing to do does. */
	center?: boolean;
	style?: StyleProp<ViewStyle>;
}) {
	const { panel } = useContext(LeadContext);
	const { fontScale } = useWindowDimensions();
	const [width, setWidth] = useState(Number.POSITIVE_INFINITY);
	const wide = width >= NARROW * fontScale;
	const onLayout = ({ nativeEvent }: LayoutChangeEvent) => setWidth(nativeEvent.layout.width);
	return (
		<LeadContext.Provider value={{ wide, panel, width }}>
			<View
				onLayout={onLayout}
				style={[{ minHeight: 152 }, center && { justifyContent: 'center' }, style]}
			>
				{children}
			</View>
		</LeadContext.Provider>
	);
}

/** Place of the photo. On a `PersonPanel` the thing is larger and looks out over the top edge. */
export function LeadPhoto({ thing }: { thing: ThingName }) {
	const { wide, panel: onPanel, width } = useContext(LeadContext);
	if (!wide) return null;
	// On a narrow phone the photo stays in its column: it neither reaches the words nor the edge.
	const tight = width < TIGHT;
	const column = Math.floor(width * PHOTO_SHARE);
	const panel = onPanel && !tight;
	return (
		<View
			pointerEvents="none"
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
			style={[
				{ position: 'absolute', top: 0, bottom: 0, right: 0, width: `${PHOTO_SHARE * 100}%` },
				{ alignItems: 'center', justifyContent: 'center' },
				panel && { top: -24, right: -8, transform: [{ scale: 1.16 }] },
			]}
		>
			<Thing thing={thing} box={tight ? Math.min(LEAD_BOX, column) : LEAD_BOX} shadow />
		</View>
	);
}

/** Width of the words next to the photo. */
export function LeadWords({ children }: { children: ReactNode }) {
	const { wide } = useContext(LeadContext);
	return <View style={{ width: wide ? '58%' : '100%' }}>{children}</View>;
}

/**
 * A page with nothing to do on it: nothing entered yet, everything settled, a free day. A few
 * words, one thing beside them and at most one button.
 */
export function QuietCard({
	thing,
	title,
	detail,
	action,
}: {
	thing: ThingName;
	title: string;
	detail?: string;
	action?: ReactNode;
}) {
	return (
		<LeadCard center>
			<LeadPhoto thing={thing} />
			<LeadWords>
				<Typography variant="title" accessibilityRole="header">
					{title}
				</Typography>
				{detail ? (
					<Typography variant="meta" color="mutedForeground" style={{ marginTop: 4 }}>
						{detail}
					</Typography>
				) : null}
			</LeadWords>
			{action ? <View style={{ flexDirection: 'row', paddingTop: 16 }}>{action}</View> : null}
		</LeadCard>
	);
}
