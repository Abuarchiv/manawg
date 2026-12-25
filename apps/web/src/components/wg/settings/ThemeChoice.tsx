'use client';

import { useTranslations } from 'next-intl';
import { useId } from 'react';
import { useTheme } from '@/components/app/ThemeProvider';
import { CheckIcon } from '@/components/ui/icons';
import { ThingPhoto } from '@/components/ui/thing';
import { haptic } from '@/shared/lib/haptics';
import styles from './theme-choice.module.css';

const THEMES = {
	light: [styles.day],
	dark: [styles.night],
	// The night lies over the right half of the day.
	system: [styles.day, `${styles.night} ${styles.half}`],
} as const;
type Choice = keyof typeof THEMES;

// Sized by the width of the room instead of in pixels.
const SOFA = { box: 90, className: `${styles.sofa}`, style: { width: '76cqw', height: 'auto' } };
const PLANT = { box: 42, className: `${styles.plant}`, style: { width: '22cqw', height: 'auto' } };

/** The same room by day, by night and half of each; native radios bring the arrow keys along. */
export function ThemeChoice() {
	const t = useTranslations('settings.profile');
	const { theme, setTheme } = useTheme();
	const name = useId();
	return (
		<div role="radiogroup" aria-label={t('appearance')} className="grid grid-cols-3 gap-2.5">
			{(Object.keys(THEMES) as Choice[]).map((value) => (
				<label key={value} className={styles.choice}>
					<input
						type="radio"
						name={name}
						value={value}
						checked={value === theme}
						onChange={() => {
							haptic('selection');
							setTheme(value);
						}}
						className={styles.input}
					/>
					<span aria-hidden className={styles.room}>
						{THEMES[value].map((scene) => (
							<span key={scene} className={`${styles.scene} ${scene}`}>
								<ThingPhoto thing="sofa" {...SOFA} />
								<ThingPhoto thing="plant" {...PLANT} />
							</span>
						))}
						<span className={styles.check}>
							<CheckIcon />
						</span>
					</span>
					<span className={styles.name}>{t(`themes.${value}`)}</span>
				</label>
			))}
		</div>
	);
}
