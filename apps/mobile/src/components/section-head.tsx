import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Tappable, Typography } from '~/components/ui';
import { FONT, TOUCH } from '~/lib/theme';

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
