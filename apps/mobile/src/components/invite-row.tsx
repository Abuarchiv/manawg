import { View } from 'react-native';
import { Button, ErrorText, Typography } from '~/components/ui';
import { useT } from '~/lib/i18n';
import { useInvite } from '~/lib/use-invite';

/** One quiet line with the invitation while nobody else lives in the flat. */
export function InviteRow() {
	const t = useT();
	const { invite, inviting, error } = useInvite();
	return (
		<View style={{ alignItems: 'flex-start', gap: 8 }}>
			<Typography variant="meta" color="mutedForeground">
				{t('home.soloInvite.text')}
			</Typography>
			<Button
				variant="secondary"
				label={t('home.invite.invite')}
				busy={inviting}
				onPress={() => void invite()}
			/>
			<ErrorText>{error ? t(error) : null}</ErrorText>
		</View>
	);
}
