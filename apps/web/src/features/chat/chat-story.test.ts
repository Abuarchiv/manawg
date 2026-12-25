import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LOCALES } from '@/shared/i18n/locale';
import messages from '@/shared/i18n/messages';
import { parseStoryReply, storyPicture, writtenText } from './chat-story';

const NAMES = ['Mina', 'Anna', 'Anna Lena'];

for (const locale of LOCALES) {
	const catalog = messages[locale].home;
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
	assert.equal(storyPicture('Brot, Butter'), 'bread');
	assert.equal(storyPicture('Pflanzen gießen'), 'wateringcan');
	assert.equal(storyPicture('Wocheneinkauf'), 'tote');
});
