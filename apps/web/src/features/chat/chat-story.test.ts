import assert from 'node:assert/strict';
import { test } from 'node:test';
import de from '@/shared/i18n/messages/de/home';
import en from '@/shared/i18n/messages/en/home';
import es from '@/shared/i18n/messages/es/home';
import { parseStoryReply, storyPicture, writtenText } from './chat-story';

const NAMES = ['Mina', 'Anna', 'Anna Lena'];

for (const [locale, catalog] of Object.entries({ de, en, es })) {
	test(`a story reply written in ${locale} is taken apart again`, () => {
		const body = catalog.stories.replyBody
			.replace('{name}', 'Anna Lena')
			.replace('{subject}', 'Brot, Butter')
			.replace('{reply}', 'Ist das: Vollkorn?');
		assert.deepEqual(parseStoryReply(body, NAMES), {
			name: 'Anna Lena',
			subject: 'Brot, Butter',
			reply: 'Ist das: Vollkorn?',
		});
		assert.equal(writtenText(body, NAMES), 'Ist das: Vollkorn?');
	});
}

test('other messages stay as they were written', () => {
	for (const body of [
		null,
		'Brot ist aus.',
		'@Mina zu „Brot“ sage ich nichts',
		'@Fremder zu „Brot“: Hallo',
		'Hallo @Mina zu „Brot“: Ja',
	]) {
		assert.equal(parseStoryReply(body, NAMES), null);
		assert.equal(writtenText(body, NAMES), body);
	}
});

test('the picture follows what the story named', () => {
	assert.deepEqual(storyPicture('Brot, Butter'), { ground: 'cloth', thing: 'bread' });
	assert.deepEqual(storyPicture('Pflanzen gießen'), { ground: 'chore', thing: 'wateringcan' });
	assert.deepEqual(storyPicture('Wocheneinkauf'), { ground: 'expense', thing: 'tote' });
	assert.equal(storyPicture('Danke euch!').ground, 'note');
	assert.equal(
		storyPicture('Am Donnerstag zwischen 8 und 12 Uhr wird das Bad gestrichen.').ground,
		'note',
	);
});
