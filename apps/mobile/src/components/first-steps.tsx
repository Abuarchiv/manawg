import { useRouter } from 'expo-router';
import { View } from 'react-native';
import type { Thing } from '@/shared/things';
import { Glyph } from '~/components/glyph';
import { Section } from '~/components/screen';
import { ThingTile } from '~/components/thing';
import { Row, RowWords } from '~/components/ui';
import { useT } from '~/lib/i18n';
import { FACE, useColors } from '~/lib/theme';

const STEPS = {
	chore: { thing: 'spray', go: '/new-chore' },
	shopping: { thing: 'tote', go: '/shopping' },
	expense: { thing: 'receipt', go: '/new-expense' },
} as const satisfies Record<string, { thing: Thing; go: string }>;

export type FirstStep = keyof typeof STEPS;

/** What the flat has not started with yet, one row each. */
export function FirstSteps({ steps }: { steps: FirstStep[] }) {
	const t = useT();
	const router = useRouter();
	const colors = useColors();
	return (
		<Section title={t('home.firstSteps.heading')}>
			<View>
				{steps.map((step) => {
					const title = t(`home.firstSteps.${step}.title`);
					const detail = t(`home.firstSteps.${step}.detail`);
					return (
						<Row
							key={step}
							label={`${title}. ${detail}`}
							onPress={() =>
								step === 'shopping' ? router.navigate(STEPS[step].go) : router.push(STEPS[step].go)
							}
						>
							<ThingTile thing={STEPS[step].thing} size={FACE.row} />
							<RowWords title={title} detail={detail} />
							<Glyph name="plus" size={24} color={colors.foreground} />
						</Row>
					);
				})}
			</View>
		</Section>
	);
}
