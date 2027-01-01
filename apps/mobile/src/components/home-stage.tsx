import { useRouter } from 'expo-router';
import { View } from 'react-native';
import type { TodayImportantItem } from '@/composition/dashboard-today';
import { calendarDayDistance } from '@/features/chores/chore-status';
import { choreThing, type Thing } from '@/shared/things';
import { Glyph } from '~/components/glyph';
import { LeadCard, LeadPhoto, LeadWords, PersonPanel, QuietCard } from '~/components/lead';
import { PlaceStrip } from '~/components/place-strip';
import { Button, Typography, type TypographyVariant } from '~/components/ui';
import { shortDay } from '~/lib/day-label';
import { locale, useT } from '~/lib/i18n';
import { useFlat } from '~/lib/session';
import { useColors } from '~/lib/theme';
import { useAnnounce } from '~/lib/use-announce';
import { useInvite } from '~/lib/use-invite';
import { useToday } from '~/lib/use-today';

/** A chore named in a whole sentence steps back a size, and the longest word always fits the line. */
function titleSize(title: string): TypographyVariant {
	const longest = Math.max(...title.split(/[\s-]+/).map((word) => word.length), 4);
	if (title.length > 40 || longest > 14) return 'heading';
	return title.length > 24 || longest > 10 ? 'card' : 'title';
}

function whenTurn(
	t: ReturnType<typeof useT>,
	dueAt: string | undefined,
	zone: string,
	now: number,
): string {
	const days = calendarDayDistance(dueAt ?? '', now, zone);
	if (days === null) return t('home.stage.yourTurn');
	if (days < 0) return t('home.stage.overdue', { count: -days });
	if (days === 0) return t('home.stage.today');
	return days === 1 ? t('home.stage.tomorrow') : t('home.stage.inDays', { count: days });
}

/** Inside the panel, so the sign has the colour of the button's words. */
function DoneButton({ onPress }: { onPress: () => void }) {
	const t = useT();
	const colors = useColors();
	return (
		<Button
			label={t('home.stage.done')}
			onPress={onPress}
			leading={<Glyph name="check" size={18} color={colors.primaryForeground} strokeWidth={2.4} />}
			// A long word may reach under the photo on a narrow phone, it never breaks.
			style={{ alignSelf: 'flex-start', marginTop: 16, marginRight: -32 }}
		/>
	);
}

/** The member's next chore with its photo, done with one tap. */
export function ChoreStage({
	name,
	item,
	onComplete,
}: {
	name: string;
	item: TodayImportantItem;
	onComplete: () => void;
}) {
	const t = useT();
	const flat = useFlat();
	const today = useToday();
	const title = typeof item.title === 'string' ? item.title : t(item.title);
	return (
		<PersonPanel name={name}>
			<LeadCard center>
				<LeadPhoto thing={choreThing(title, locale)} />
				<LeadWords>
					<View style={{ gap: 2 }}>
						<Typography variant="meta" color="mutedForeground">
							{whenTurn(t, item.expectedNextDueAt, flat.timeZone, today)}
						</Typography>
						<Typography variant={titleSize(title)} accessibilityRole="header" numberOfLines={4}>
							{title}
						</Typography>
					</View>
					<DoneButton onPress={onComplete} />
				</LeadWords>
			</LeadCard>
		</PersonPanel>
	);
}

/** The outcome takes the place of the chore on the same panel, so nothing the reader looks at moves. */
export function DoneStage({ name, title }: { name: string; title: string }) {
	const t = useT();
	const colors = useColors();
	return (
		<PersonPanel name={name} done>
			<LeadCard center>
				<LeadPhoto thing={choreThing(title, locale)} />
				<LeadWords>
					<View accessibilityRole="alert" style={{ gap: 2 }}>
						<Typography variant="meta" color="mutedForeground">
							{t('home.stage.done')}
						</Typography>
						<Typography variant={titleSize(title)} numberOfLines={4}>
							{title}
						</Typography>
					</View>
				</LeadWords>
				<View
					pointerEvents="none"
					style={{
						position: 'absolute',
						right: 4,
						bottom: 4,
						width: 32,
						height: 32,
						borderRadius: 16,
						alignItems: 'center',
						justifyContent: 'center',
						backgroundColor: colors.onBrand,
					}}
				>
					<Glyph name="check" size={18} color={colors.brand} strokeWidth={3} />
				</View>
			</LeadCard>
		</PersonPanel>
	);
}

/** No chore for today: the plan is missing, or the day is free or done. */
export function FreeStage({
	hasPlan,
	doneToday,
	next,
}: {
	hasPlan: boolean;
	/** Title of the chore finished last today. */
	doneToday: string | undefined;
	next: { title: string; dueAt: string } | undefined;
}) {
	const t = useT();
	const flat = useFlat();
	const router = useRouter();
	if (!hasPlan && !doneToday)
		return (
			<QuietCard
				thing="spray"
				title={t('home.stage.noPlan')}
				action={
					<Button label={t('home.stage.addChore')} onPress={() => router.navigate('/new-chore')} />
				}
			/>
		);
	const thing: Thing = doneToday ? choreThing(doneToday, locale) : 'sofa';
	return (
		<PlaceStrip
			title={t(doneToday ? 'home.stage.doneToday' : 'home.stage.noChore')}
			detail={
				next
					? t('home.stage.nextTurn', {
							day: shortDay(next.dueAt, flat.timeZone),
							title: next.title,
						})
					: (doneToday ?? '')
			}
			things={[thing]}
			onPress={() => router.navigate('/chores')}
		/>
	);
}

/** The first thing for a flat with one member: bring the others in. */
export function WelcomeStage() {
	const t = useT();
	const { invite, inviting, error } = useInvite();
	useAnnounce(error ? t(error) : null);
	return (
		<QuietCard
			thing="keys"
			title={t('home.welcome.titleAlone')}
			detail={t(error ?? 'home.welcome.descriptionAlone')}
			action={
				<Button label={t('home.invite.invite')} busy={inviting} onPress={() => void invite()} />
			}
		/>
	);
}
