import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { Glyph } from '~/components/glyph';
import { Fold } from '~/components/section-head';
import { Row, RowWords } from '~/components/ui';
import { legalUrl, supportEmail } from '~/lib/config';
import { useT } from '~/lib/i18n';
import { openLink } from '~/lib/open-link';
import { useColors } from '~/lib/theme';

/** What an account needs with or without a flat: the way to delete it, the legal pages and an address. */
export function AccountRows() {
	const t = useT();
	const router = useRouter();
	const colors = useColors();
	const email = supportEmail();
	const pages = (['privacy', 'terms', 'imprint'] as const).flatMap((page) => {
		const url = legalUrl(page);
		return url ? [{ page, url }] : [];
	});
	return (
		<View style={{ gap: 8 }}>
			<Row onPress={() => router.navigate('/delete-account')}>
				<RowWords title={t('settings.accountDelete.confirm')} />
				<Glyph name="chevronRight" size={20} color={colors.mutedForeground} />
			</Row>
			{pages.length > 0 || email ? (
				<Fold title={t('native.legalAndContact')}>
					<View>
						{pages.map(({ page, url }) => (
							<Row key={page} onPress={() => openLink(url)}>
								<RowWords title={t(`settings.data.legal.${page}`)} />
							</Row>
						))}
						{email ? (
							<Row onPress={() => openLink(`mailto:${email}`)}>
								<RowWords title={t('native.contact')} detail={email} />
							</Row>
						) : null}
					</View>
				</Fold>
			) : null}
		</View>
	);
}
