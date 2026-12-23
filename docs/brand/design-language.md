# ManaWG design language

The design contract for the app. Follow it for UI, typography, icons, motion and wording.

## Implementation contract

- One phone column on every screen size, within `--app-frame-width`. No desktop layout.
- shadcn `base-nova` with CSS variables is the base; the primitives in `apps/web/src/components/ui/` carry the look. Reuse them before writing a new one.
- Mona Sans for everything, from 13px details to 67px amounts; size makes the hierarchy first and weight second, never capitals or a second typeface. Titles, section headings and sums use the narrow end of its width axis (`font-cut`), so they stand large and strong and long German words stay in one piece; running text keeps the normal width. The variable WOFF2 subsets are self-hosted in `apps/web/src/shared/fonts/`, with the OFL license next to them. 
- White paper, near-black ink and one brand color, yellow (`--yellow`). Black is the primary action in light mode, yellow in dark mode. Only `settled` and `destructive` add meaning through color, and amounts always say it in words too.
- Lists are plain rows on the page. The page itself has no color: color means a person, and yellow means today, done or selected. Sections are separated by space and a 23px heading (`SectionHead`).
- Compact and easy to scan: a list row is about 60px high with a photo and two lines, sections are 24px apart, and the first screen of a page shows its content. Only the first card of a page is larger than a few rows.
- One main action per page, in thumb reach: `ThumbAction` puts it next to the tab capsule or above it as a bar.
- No decorative gradients, light effects or textures, and no props such as paper, cloth, tickets or shelves; a photo of a real thing on a flat color is enough.
- Radius: 12px for pictures, 16px for fields, 30px for sheets and cards, full for buttons.
- Plain language, no guilt, no jokes, no decorative status colors. Visible focus and invalid states.
- Text on destructive tints uses `--destructive-text` (at least 4.5:1 contrast in light and dark), never the raw `destructive` fill. The armed confirm step of a destructive action uses the `destructive-solid` button variant.
- Pending labels are present tense with an ellipsis character: "Speichert…", "Löscht…", "Lädt…".

## The page

Every page of the flat is built the same way: the title, the tabs of the section directly below it, then the content, all on the plain page ground. No page has a colored head. Colored heads (`Stage`) belong to the pages outside the flat, such as sign-in, and to the error pages.

- **Color is a person.** `memberGround(name)` gives a card, a capsule or a story the color of the member it is about: who has the chore, who paid. In a list the photo of the thing lies on a round in that color (`PersonThing`), so one picture says who and what and no second face stands next to it; the words name the person. A chore nobody has is neutral. Events, today and what is done are yellow.
- **The large card** (`.studio`) is that color, flat, with large words and one large photo that may run off its edge. It leads the start page, the chores and the money pages; a free day and a settled flat are yellow. Color and dark words are the same in light and dark mode.
- **Nothing to do** looks the same everywhere: `QuietCard`, yellow, with large words, one thing that runs off the corner and at most one button. Suggestions to begin with follow below it.
- **Things that belong together touch.** The week, the days of the plan, the shopping list, what was bought before, supplies that run out and the people of the flat (`PersonStrip`) are fields 2px apart that form one strip or one grid, rounded only at its ends. So are the posts of the noticeboard. Do not turn them back into single rounded tiles with gaps.
- **Chores** are the strip of the week and below it a line of capsules, one for each chore, in the order of the days.
- **Shopping** is a grid of photos from edge to edge, three in a row, each on the color of whoever put it on the list and yellow once it is ticked: a tap on the photo ticks the item, a tap on the name opens it.
- **Money** is a card with one large amount and the button to settle it, in the color of the other person, or of the viewer when there are several. The fixed costs and the monthly statement have the same card. Rows show the photo of the expense on the color of the person who paid. The page has no statistics.
- **Noticeboard** posts are fields in the color of their author with the text in large type. The last reply lies on a lighter strip at the bottom.
- **Events** are yellow: a round in the lists, the card of the next one and the card at the top of their sheet.
- **Sheets** have the plain sheet ground. One that is about an expense, a fixed cost or an event starts with its card, one about a chore or an item with a head in the color of the person.

## What the flat does: stories, feed and the done moment

The start page shows what people did, not what the app counted.

- **Stories**: a row of members with a ring for what is new. One story is one done chore, purchase, expense or post, full screen, with a real thing as the picture. Tap for the next one, hold to pause, swipe down to close. Each story can be answered in the chat and opens its page.
- **Feed**: posts, purchases, expenses and chores mix by time and share one compact entry: at the left the thing on the color of the person, then who, what, and when with the way to answer. A post shows the avatar instead and is only its words. Large pictures belong to the stories. The history looks the same.
- **Done moment**: after the server has confirmed a chore, the card turns yellow and shows the thing, a check mark and the next person. Nothing below it moves, and undo stays in reach.
- Every story has the same composition: what happened, its name in large type and one large photo on the color of the member; posts are neutral.
- A story or a post can be answered in the chat, with words or with one tap on an emoji. The emoji set is the chat's own (`QUICK_REACTIONS`).
- Letters in circles are always people. A thing without a photo gets a neutral picture; only in the shopping grid it shows its first letter, in a square tile.

## The conversation

The chat has the whole screen: no tab bar, a plain ground, one color per member. Messages of one person in a row share one name and one tail. Chores and expenses appear in it as small cards with their thing.

## Photos of things

Everyday things are shown as cut-out photos instead of icons: `choreThing`, `groceryThing`, `expenseThing` and `eventThing` in `apps/web/src/shared/things/` match a title in German, English or Spanish. Photos and credits are in `apps/web/public/things/`. A photo always stands for the thing it shows; it is never decoration. In lists it stands on the round of a person or, when nobody is behind it, on the neutral `ThingTile`. On a large card and in stories it lies on the ground with `thing-shadow`, which also works around a Safari repaint bug. People are never photos, only their colored initial.

## Motion

- 150 to 300ms. Springs only for things that move through space, such as sheets and the tab marker; everything frequent is short.
- Pressed controls and rows scale to 0.97 or 0.98. Reduced motion turns scaling and movement off; nothing depends on it.
- Scroll effects (shrinking title, colored head) are CSS scroll timelines without JavaScript and fall back to a static header.
- No page entrance animations and no artificial startup delay.

## Navigation

`AppBottomNav` is a floating capsule with five sections: Start, Chores, Shopping, Money, Flat. The capsule and the round header buttons are the only translucent surfaces; reduced transparency and forced colors make them solid. `SubNav` switches between the pages of a section: plain words, the current one underlined. The header shows the title, the chat and the own avatar; pages below a section show a back button.

Safari on iOS 27 tints its bars with the background color of a fixed element at the edge of the page that is at least 6px high. `StageEdge` and the strip below the tab capsule exist for that; keep the top 6px free of content.

## Member avatar color

The color of member avatars is intentional. `MemberAvatar` picks one of eight strong grounds from the member's name, so every avatar of a person (members, chat, noticeboard, balances) matches in light and dark, with at least 4.5:1 contrast for the letters. It shows two of them, because flatmates often share the first one. `memberGround` uses the same colors for cards. Do not reuse these hues for status.

## Controls

- Buttons are pills of 36, 40 or 52px, fields are 52px high with 16px text. Hit regions are at least 44px and grow when text wraps; adjacent controls never overlap.
- Do not use zoom or transforms to simulate smaller fields, and never clip focus rings.
- Icon-only actions keep an accessible name.
- Sheets come from below, with the close button on the left, the title in the middle and one primary button at the bottom.
- A sheet ends above the on-screen keyboard, so its button stays in reach while typing (`DrawerContent`). A tall head gets lower while the keyboard is open.
- The button of a form (`SubmitButton`) looks inactive while something is missing and tells screen readers what. It stays tappable, leads to the missing field and names the error there.
- Rows are separated by space, not by hairlines, and carry no icon beside their label. A second step inside a sheet has a back button in place of the close button.
- A row with a date (`DayRow`) is the platform's date picker as a whole and shows the day in words.

## Secondary text contrast

`--muted-foreground` reaches at least 4.5:1 on the page, on `--muted` surfaces and on a colored head, in light and dark. Check new grounds before putting secondary text on them.

## Icons and favicon

The tab icons are drawn for the app (`NavItem`): outlined at rest, filled when active. Everything else comes from the app's own set in `src/components/ui/icons.tsx`: solid shapes with cut-outs, or round 2.4px lines, only where a word or a photo does not do the job better. Do not add an icon library. The mark is eight circles merged by a blur and threshold filter, with an off-center aperture; the favicon keeps all eight.

## English copy

English copy follows the same persona as German: it states, it does not demand, and it never blames. No exclamation marks, emojis, slang or office jargon. The app reminds, it does not chase.

- Address the reader as "you", descriptively rather than as a command. Sentence case everywhere, including buttons.
- British spelling with -ise (organise, cancelled, colour). Curly quotes.
- Pending labels use the present tense with an ellipsis: "Saving…", "Loading…".
- Amounts and dates use `en-GB`: `€24.80`, `+€42.30`, the Intl minus, 24-hour time, `3 Mar` and `3 March 2026`.
- Reference sentence: "€24.80 to Lena, open since 3 March." Never "You owe Lina money!", "Great job, team", "Task overdue" or "Pay up".
- "ManaWG" is never translated and never takes an article. "WG" in prose is "flat"; onboarding explains it once as "WG (shared flat)".
- The rule of one German everyday noun per concept becomes one everyday English noun from the [English glossary](glossary-en.md).

## Sources in code

`apps/web/src/shared/globals.css` owns colors, type roles, radius, `.studio`, the colored head and basic motion. `apps/web/components.json` owns the shadcn registry configuration. `src/shared/lib/brand-mark.json` holds the mark geometry; `src/components/ui/LogoMark.tsx` renders it. `scripts/generate-brand-assets.mjs` derives the browser and PWA icons from it (`node scripts/generate-brand-assets.mjs`).
