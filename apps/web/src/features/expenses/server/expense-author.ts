import 'server-only';
import { sql } from 'drizzle-orm';
import { expenses, recurringExpenses } from '@/core/db';
import { textAuthor } from '@/core/db/text-author';

/**
 * Who wrote the description of an expense, which need not be who paid it; a booked fixed cost has
 * the text of whoever set it up. Null for imports and people who are gone.
 */
export const expenseAuthor = sql<string | null>`coalesce(
	${textAuthor('expense')},
	(
		select ${recurringExpenses.createdByMemberId}
		from ${recurringExpenses}
		where ${recurringExpenses.id} = ${expenses}.recurring_expense_id
	)
)`;
