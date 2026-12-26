import { foldText } from '@/shared/i18n/lexicon/fold';

/** Two titles with the same key read as the same: case, accents and spacing do not count. */
export const titleKey = (title: string): string => foldText(title.trim().replace(/\s+/g, ' '));
