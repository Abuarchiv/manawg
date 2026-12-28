import { EntryLayout } from '~/components/entry-layout';
import { PlateButton } from '~/components/plate-button';
import { UPDATE_URL } from '~/lib/config';
import { useT } from '~/lib/i18n';
import { openLink } from '~/lib/open-link';

/** In the place of the whole app when the server no longer supports this version. */
export function UpdateRequired() {
	const t = useT();
	return (
		<EntryLayout title={t('native.updateTitle')} hint={t('native.updateHint')} plate="ship" tall>
			<PlateButton label={t('native.update')} onPress={() => openLink(UPDATE_URL)} />
		</EntryLayout>
	);
}
