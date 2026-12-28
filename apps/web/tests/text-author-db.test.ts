import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import { auditValues } from '../src/core/audit-values.ts';
import * as schema from '../src/core/db/schema.ts';
import { textAuthor } from '../src/core/db/text-author.ts';
import { generateShareCode } from '../src/core/utils/share-code.ts';

// The native app hides the texts of a member by who wrote them; the log decides that in SQL.
// Opt-in like wg-member-routes.test.ts.
const url = process.env.TEST_DATABASE_URL?.trim() ?? '';
const skip = url ? false : 'TEST_DATABASE_URL is not set';
if (url) {
	assert.ok(
		['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname),
		'TEST_DATABASE_URL must be a loopback database',
	);
}

test('the author of a title is whoever wrote these words first, and a booked fixed cost has none', {
	skip,
}, async () => {
	const pool = new pg.Pool({ connectionString: url, max: 1 });
	const database = drizzle(pool, { schema });
	const [wg] = await database
		.insert(schema.wgs)
		.values({ shareCode: generateShareCode(), name: `Author ${randomUUID()}` })
		.returning({ id: schema.wgs.id });
	assert.ok(wg);
	try {
		const [tom, lisa] = await database
			.insert(schema.wgMembers)
			.values(['Tom', 'Lisa'].map((name) => ({ wgId: wg.id, name, authUserId: randomUUID() })))
			.returning({ id: schema.wgMembers.id });
		assert.ok(tom && lisa);
		const now = new Date();
		const [chore] = await database
			.insert(schema.chores)
			.values({ wgId: wg.id, title: 'Bath', nextDueAt: now, anchorAt: now })
			.returning({ id: schema.chores.id });
		assert.ok(chore);
		let minute = 0;
		const save = async (memberId: string, event: 'created' | 'updated', title: string) => {
			minute += 1;
			await database.update(schema.chores).set({ title }).where(eq(schema.chores.id, chore.id));
			await database.insert(schema.auditEvents).values({
				...auditValues({
					wgId: wg.id,
					memberId,
					eventType: `chore.${event}`,
					entityType: 'chore',
					entityId: chore.id,
					actorName: 'Someone',
					metadata: { title },
				}),
				createdAt: new Date(now.getTime() + minute * 60_000),
			});
		};
		const author = async () =>
			(
				await database
					.select({ author: textAuthor('chore') })
					.from(schema.chores)
					.where(eq(schema.chores.wgId, wg.id))
			)[0]?.author;

		assert.equal(await author(), null);
		await save(tom.id, 'created', 'Bath');
		assert.equal(await author(), tom.id);
		// Another day or person for the chore is not another author.
		await save(lisa.id, 'updated', 'Bath');
		assert.equal(await author(), tom.id);
		await save(lisa.id, 'updated', 'Kitchen');
		assert.equal(await author(), lisa.id);

		// A booked fixed cost carries the words of its template; correcting the amount changes no author.
		const [expense] = await database
			.insert(schema.expenses)
			.values({
				wgId: wg.id,
				paidByMemberId: tom.id,
				amountCents: 1000,
				description: 'Internet',
				occurredAt: now,
			})
			.returning({ id: schema.expenses.id });
		assert.ok(expense);
		for (const [index, eventType] of (['recurring.charged', 'expense.updated'] as const).entries())
			await database.insert(schema.auditEvents).values({
				...auditValues({
					wgId: wg.id,
					memberId: eventType === 'expense.updated' ? lisa.id : null,
					eventType,
					entityType: 'expense',
					entityId: expense.id,
					metadata: { description: 'Internet' },
				}),
				createdAt: new Date(now.getTime() + index * 60_000),
			});
		const [booked] = await database
			.select({ author: textAuthor('expense') })
			.from(schema.expenses)
			.where(eq(schema.expenses.wgId, wg.id));
		assert.equal(booked?.author, null);
	} finally {
		await database.delete(schema.wgs).where(eq(schema.wgs.id, wg.id));
		await pool.end();
	}
});
