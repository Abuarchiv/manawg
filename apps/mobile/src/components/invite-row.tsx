import { View } from 'react-native';
import { Button, ErrorText, Typography } from '~/components/ui';
import { useT } from '~/lib/i18n';
import { useInvite } from '~/lib/use-invite';

/** One quiet line with the invitation while nobody else lives in the flat. */
export function InviteRow({ text, centered = false }: { text?: string; centered?: boolean }) {
	const t = useT();
	const { invite, inviting, error } = useInvite();
	return (
		<View style={{ alignItems: centered ? 'center' : 'flex-start', gap: centered ? 16 : 8 }}>
			<Typography
				variant="meta"
				color="mutedForeground"
				style={centered && { textAlign: 'center' }}
			>
				{text ?? t('home.soloInvite.text')}
			</Typography>
			<Button
				// Alone on the chat's green ground it is the one thing to do, and the grey would vanish.
				variant={centered ? 'primary' : 'secondary'}
				label={t('home.invite.invite')}
				busy={inviting}
				onPress={() => void invite()}
			/>
			<ErrorText>{error ? t(error) : null}</ErrorText>
		</View>
	);
}
