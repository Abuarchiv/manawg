import 'server-only';
import { type SQL, sql } from 'drizzle-orm';
import { auditEvents, chores, expenses } from './schema';

const TEXTS = {
	chore: { table: chores, column: 'title' },
	expense: { table: expenses, column: 'description' },
};

/**
 * Who wrote the text an entry has now: the first person who saved it with exactly these words, so
 * a later change of its amount or day does not make somebody else the author. Null when the log
 * knows nobody, or when these words came from booking a fixed cost. The outer column carries its
 * table, because Drizzle leaves the names of a query on one table bare.
 */
export function textAuthor(entity: keyof typeof TEXTS): SQL<string | null> {
	const { table, column } = TEXTS[entity];
	return sql<string | null>`(
		select ${auditEvents.memberId}
		from ${auditEvents}
		where ${auditEvents.entityType} = ${entity}
			and ${auditEvents.entityId} = ${table}.id::text
			and ${auditEvents.eventType} in (${`${entity}.created`}, ${`${entity}.updated`}, 'recurring.charged')
			and ${auditEvents.metadataJson}::jsonb ->> ${column}::text = ${table}.${sql.identifier(column)}
		order by ${auditEvents.createdAt}
		limit 1
	)`;
}
