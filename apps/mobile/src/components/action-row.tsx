import { ActivityIndicator, View } from 'react-native';
import { Row, Typography } from '~/components/ui';
import { useColors } from '~/lib/theme';

/** Something a sheet can do besides its main button. Without `onPress` it says why it cannot. */
export function ActionRow({
	title,
	detail,
	destructive = false,
	busy = false,
	onPress,
}: {
	title: string;
	detail?: string | undefined;
	destructive?: boolean;
	busy?: boolean;
	onPress?: (() => void) | undefined;
}) {
	const colors = useColors();
	return (
		<Row {...(onPress && !busy ? { onPress } : {})}>
			<View style={{ flex: 1, minWidth: 0 }}>
				<Typography
					variant="strong"
					color={!onPress ? 'mutedForeground' : destructive ? 'destructiveText' : 'foreground'}
				>
					{title}
				</Typography>
				{detail ? (
					<Typography accessibilityLiveRegion="polite" variant="meta" color="mutedForeground">
						{detail}
					</Typography>
				) : null}
			</View>
			{busy ? <ActivityIndicator color={colors.mutedForeground} /> : null}
		</Row>
	);
}
