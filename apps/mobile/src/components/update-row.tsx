import { Glyph } from '~/components/glyph';
import { ThingTile } from '~/components/thing';
import { Row, RowWords } from '~/components/ui';
import { UPDATE_URL } from '~/lib/config';
import { useT } from '~/lib/i18n';
import { openLink } from '~/lib/open-link';
import { FACE, useColors } from '~/lib/theme';
import { useAppVersion } from '~/lib/use-app-version';

/** Says that a newer app can be downloaded; it does not update itself. */
export function UpdateRow() {
	const t = useT();
	const colors = useColors();
	const { updateReady } = useAppVersion();
	if (!updateReady) return null;
	return (
		<Row onPress={() => openLink(UPDATE_URL)}>
			<ThingTile thing="box" size={FACE.row} />
			<RowWords title={t('native.updateReady')} detail={t('native.updateReadyHint')} />
			<Glyph name="chevronRight" size={20} color={colors.mutedForeground} />
		</Row>
	);
}
