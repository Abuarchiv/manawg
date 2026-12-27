import 'server-only';
import { sql } from 'drizzle-orm';
import { auditEvents, expenses, recurringExpenses } from '@/core/db';

/**
 * Who wrote the description of an expense, which need not be who paid it: whoever saved it last, or
 * who set up the fixed cost that booked it. Null for imports and people who are gone. The outer
 * column carries its table, because Drizzle leaves the names of a query on one table bare.
 */
export const expenseAuthor = sql<string | null>`coalesce(
	(
		select ${auditEvents.memberId}
		from ${auditEvents}
		where ${auditEvents.entityType} = 'expense'
			and ${auditEvents.entityId} = ${expenses}.id::text
			and ${auditEvents.eventType} in ('expense.created', 'expense.updated')
		order by ${auditEvents.createdAt} desc
		limit 1
	),
	(
		select ${recurringExpenses.createdByMemberId}
		from ${recurringExpenses}
		where ${recurringExpenses.id} = ${expenses}.recurring_expense_id
	)
)`;
