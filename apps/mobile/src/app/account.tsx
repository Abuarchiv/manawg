import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { ScrollView } from 'react-native';
import { Avatar, Button, Card, ErrorText, Row, Typography } from '~/components/ui';
import { API_URL } from '~/lib/config';
import { useT } from '~/lib/i18n';
import { useMembers } from '~/lib/queries';
import { useFlat, useSession } from '~/lib/session';

export default function Account() {
	const t = useT();
	const flat = useFlat();
	const { openFlat, signOut } = useSession();
	const members = useMembers().data?.members.filter((member) => member.active) ?? [];
	const [busy, setBusy] = useState(false);
	const [failed, setFailed] = useState(false);

	async function leaveSession() {
		setBusy(true);
		setFailed(false);
		try {
			await signOut();
		} catch {
			setFailed(true);
			setBusy(false);
		}
	}

	return (
		<ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
			<Typography variant="heading">{flat.name}</Typography>
			<Card>
				{members.map((member, index) => (
					<Row key={member.id} first={index === 0}>
						<Avatar name={member.name} />
						<Typography style={{ flex: 1 }}>{member.name}</Typography>
						{member.id === flat.memberId ? (
							<Typography variant="meta" color="mutedForeground">
								{t('home.agenda.you')}
							</Typography>
						) : null}
					</Row>
				))}
			</Card>
			<Button variant="outline" label={t('native.switchFlat')} onPress={() => openFlat(null)} />
			<Button
				variant="outline"
				label={t('native.openWeb')}
				onPress={() => void WebBrowser.openBrowserAsync(`${API_URL}/wg/${flat.code}/settings`)}
			/>
			<Typography variant="meta" color="mutedForeground">
				{t('native.openWebHint')}
			</Typography>
			<ErrorText>{failed ? t('settings.signOut.failed') : null}</ErrorText>
			<Button
				label={t('settings.signOut.account')}
				busy={busy}
				onPress={() => void leaveSession()}
			/>
		</ScrollView>
	);
}
