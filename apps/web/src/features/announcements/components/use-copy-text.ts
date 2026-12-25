import { useTranslations } from 'next-intl';
import { useToast } from '@/components/ui/Toast';
import { copyText } from '@/core/utils/clipboard';

/** Copies the text of a post or a reply and says whether it worked. */
export function useCopyText(): (text: string) => Promise<void> {
	const t = useTranslations('pinboard.card');
	const toast = useToast();
	return async (text) => {
		if (await copyText(text)) toast.success(t('copied'));
		else toast.error(t('copyFailed'));
	};
}
