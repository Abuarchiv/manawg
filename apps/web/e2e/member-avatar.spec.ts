import { expect, test } from '@playwright/test';
import { initials, memberColors } from '../src/components/wg/MemberAvatar';

// Stays a Playwright spec because the component module is `.tsx`, which the node test runner
// cannot load; Playwright's transform can.
test('avatar initials never cut an emoji in half', () => {
	expect(initials('😀 Max')).toBe('😀M');
	expect(initials('😀😀😀')).toBe('😀😀');
});

test('flatmates never share a colour, and a new one leaves the others as they are', () => {
	const flat = ['Mika', 'Lina', 'Jona', 'Lea', 'Ben', 'Ida', 'Noah'];
	const before = memberColors(flat);
	expect(new Set(Object.values(before)).size).toBe(flat.length);
	expect(memberColors([...flat, 'Emma'])).toMatchObject(before);
});
