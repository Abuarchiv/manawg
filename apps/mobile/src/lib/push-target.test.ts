import assert from 'node:assert/strict';
import test from 'node:test';
import { pushTarget } from '~/lib/push-target';

test('a notification leads to the entry it is about', () => {
	assert.deepEqual(pushTarget('/wg/ABC/expenses?highlight=e-1'), {
		code: 'ABC',
		route: '/expense/e-1',
	});
	assert.deepEqual(pushTarget('/wg/ABC/chores?highlight=c-1'), {
		code: 'ABC',
		route: '/chore/c-1',
	});
});

test('a chat notification leads to its message', () => {
	assert.deepEqual(pushTarget('/wg/ABC/chat#message-m-1'), {
		code: 'ABC',
		route: '/chat',
		message: 'm-1',
	});
	assert.deepEqual(pushTarget('/wg/ABC/chat#other'), { code: 'ABC', route: '/chat' });
	assert.deepEqual(pushTarget('/wg/ABC/expenses#message-m-1'), { code: 'ABC', route: '/expenses' });
});

test('a notification about the noticeboard leads to its post', () => {
	assert.deepEqual(pushTarget('/wg/ABC/pinboard#announcement-p-1'), {
		code: 'ABC',
		route: '/post/p-1',
	});
	assert.deepEqual(pushTarget('/wg/ABC/pinboard'), { code: 'ABC', route: '/' });
});

test('a notification about an event opens it, and the plan when it is gone', () => {
	assert.deepEqual(pushTarget('/wg/ABC/calendar?highlight=e-1'), {
		code: 'ABC',
		route: '/event/e-1',
	});
	assert.deepEqual(pushTarget('/wg/ABC/calendar'), { code: 'ABC', route: '/chores' });
});

test('without an entry it leads to the tab, and to the start for a page the app lacks', () => {
	const route = (url: string) => pushTarget(url)?.route;
	assert.equal(route('/wg/ABC/shopping?highlight=s-1'), '/shopping');
	assert.equal(route('/wg/ABC/expenses'), '/expenses');
	assert.equal(route('/wg/ABC/reminders'), '/expenses');
	assert.equal(route('/wg/ABC/chores?highlight=../account'), '/chores');
	assert.equal(route('/wg/ABC/settings#notifications'), '/');
	assert.equal(route('/wg/ABC/constructor'), '/');
	assert.equal(route('/wg/ABC/'), '/');
	assert.equal(route('/wg/ABC'), '/');
});

test('an address outside a flat leads nowhere', () => {
	for (const url of [
		'https://example.com/wg/ABC',
		'//example.com/wg/ABC',
		'/invite/x',
		'/wg/',
		'',
	]) {
		assert.equal(pushTarget(url), null, url);
	}
});
