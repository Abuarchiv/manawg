import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mock, test } from 'node:test';

mock.module('server-only', { namedExports: {} });
mock.module('@/core/db/index', { namedExports: { db: {} } });

const { isReminderTime } = await import('./flat-time-zones');

const { crons } = JSON.parse(
	readFileSync(new URL('../../../vercel.json', import.meta.url), 'utf8'),
) as { crons: { path: string; schedule: string }[] };

for (const job of ['chore-reminders', 'event-reminders', 'recurring-advance']) {
	test(`${job} meets every zone of the world once a day`, () => {
		const hours = crons
			.filter(({ path }) => path === `/api/cron/${job}`)
			.map(({ schedule }) => Number(schedule.split(' ')[1]));
		assert.equal(hours.length, 3);
		for (const day of ['2026-01-15', '2026-07-15']) {
			for (const zone of Intl.supportedValuesOf('timeZone')) {
				const met = hours.filter((hour) =>
					isReminderTime(zone, new Date(`${day}T${String(hour).padStart(2, '0')}:00:00Z`)),
				);
				assert.equal(met.length, 1, `${zone} on ${day}: ${met}`);
			}
		}
	});
}
