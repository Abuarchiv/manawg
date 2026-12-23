# ManaWG design language

The design contract for the app. Follow it for UI, typography, icons, motion and wording.

## Implementation contract

- One phone column on every screen size, within `--app-frame-width`. No desktop layout.
- shadcn `base-nova` with CSS variables is the base; the primitives in `apps/web/src/components/ui/` carry the look. Reuse them before writing a new one.
- Mona Sans for everything, from 13px details to 67px amounts; size makes the hierarchy first and weight second, never capitals or a second typeface. The weights are light for their names: medium 500, semibold 560, bold 620, extrabold 660. The variable WOFF2 subsets are self-hosted in `apps/web/src/shared/fonts/`, with the OFL license next to them. 
- White paper, near-black ink and one brand color, yellow (`--yellow`). Black is the primary action in light mode, yellow in dark mode. Only `settled` and `destructive` add meaning through color, and amounts always say it in words too.
- Lists are plain rows on the page. A page has one color, that of its area, on the stage and on at most one card; everything else is neutral. Sections are separated by space and an 18px heading (`SectionHead`).
- Compact and easy to scan: a list row is about 60px high with a 46px photo tile and two lines, sections are 24px apart, and the first screen of a page shows its content and not only its stage. A page has at most one card larger than a row.
- One main action per page, in thumb reach: `ThumbAction` puts it next to the tab capsule or above it as a bar.
- Flat color only: no gradients, no light effects, no textures. No props either, such as paper, cloth, tickets or shelves; a photo of a real thing on a plain ground is enough.
- Radius: 12px for pictures, 16px for fields, 30px for sheets and cards, full for buttons.
- Plain language, no guilt, no jokes, no decorative status colors. Visible focus and invalid states.
- Text on destructive tints uses `--destructive-text` (at least 4.5:1 contrast in light and dark), never the raw `destructive` fill. The armed confirm step of a destructive action uses the `destructive-solid` button variant.
- Pending labels are present tense with an ellipsis character: "Speichert…", "Löscht…", "Lädt…".

## The stage

Start, Chores, Shopping and Money open with a colored stage (`Stage`, `StageSheet`) that shows the one thing the page is about: the next task with a large photo, the week, the first items of the list, the balance as a large amount with the button to settle it. It stays low, about 100px without the header. A white sheet slides over it while scrolling. The color is flat; in dark mode it is a deep tone of the same hue. Other pages stay on paper.

Each area has its own color, Chores green (`ground="green"`), Shopping and Supplies orange (`ground="orange"`), everything else yellow. The color is set on the root through `data-ground`, so the status bar, the pull to refresh and the offline card follow. Do not add a fourth without an area for it; the noticeboard, the chat and the calendar stay neutral.

## What the flat does: stories, feed and the done moment

The start page shows what people did, not what the app counted.

- **Stories**: a row of members with a ring for what is new. One story is one done chore, purchase, expense or post, full screen, with a real thing as the picture. Tap for the next one, hold to pause, swipe down to close. Each story can be answered in the chat and opens its page.
- **Feed**: posts, purchases, expenses and chores mix by time and share one compact entry: who, what, when with the way to answer, and at the right a 52px tile with the thing (`FeedTile`). A post is only its words. Large pictures belong to the stories. The history uses the same tile.
- **Done moment**: after the server has confirmed a chore, the stage unrolls over the page with the thing, a check mark and the next person. Nothing below it moves, and undo stays in reach.
- Every story has the same composition: what happened, its name in large type and one large photo on the color of its area; posts are neutral.
- A story or a post can be answered in the chat, with words or with one tap on an emoji. The emoji set is the chat's own (`QUICK_REACTIONS`).
- Letters in circles are always people. A thing without a photo gets a neutral picture, never its first letter.

## The conversation

The chat has the whole screen: no tab bar, a plain ground, one color per member. Messages of one person in a row share one name and one tail. Chores and expenses appear in it as small cards with their thing.

## Photos of things

Everyday things are shown as cut-out photos instead of icons: `choreThing`, `groceryThing`, `expenseThing` and `eventThing` in `apps/web/src/shared/things/` match a title in German, English or Spanish. Photos and credits are in `apps/web/public/things/`. A photo always stands for the thing it shows; it is never decoration. In lists it stands on the neutral `ThingTile`, without a badge and never loose. On a stage and in stories it lies on the ground with `thing-shadow`, which also works around a Safari repaint bug. People are never photos, only their colored initial.

## Motion

- 150 to 300ms. Springs only for things that move through space, such as sheets and the tab marker; everything frequent is short.
- Pressed controls and rows scale to 0.97 or 0.98. Reduced motion turns scaling and movement off; nothing depends on it.
- Scroll effects (shrinking title, stage) are CSS scroll timelines without JavaScript and fall back to a static header.
- No page entrance animations and no artificial startup delay.

## Navigation

`AppBottomNav` is a floating capsule with five sections: Start, Chores, Shopping, Money, Flat. The capsule and the round header buttons are the only translucent surfaces; reduced transparency and forced colors make them solid. `SubNav` switches between the pages of a section: plain words, the current one underlined. The header shows the title, the chat and the own avatar; pages below a section show a back button.

Safari on iOS 27 tints its bars with the background color of a fixed element at the edge of the page that is at least 6px high. `StageEdge` and the strip below the tab capsule exist for that; keep the top 6px free of content.

## Member avatar color

The color of member avatars is intentional. `MemberAvatar` picks a pastel ground from the member's name, so every avatar of a person (members, chat, noticeboard, balances) matches in light and dark, with at least 4.5:1 contrast for the letter. Do not reuse these hues for status.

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

`--muted-foreground` reaches at least 4.5:1 on the page, on `--muted` surfaces and on the stage, in light and dark. Check new grounds before putting secondary text on them.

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

`apps/web/src/shared/globals.css` owns colors, type roles, radius, the stage and basic motion. `apps/web/components.json` owns the shadcn registry configuration. `src/shared/lib/brand-mark.json` holds the mark geometry; `src/components/ui/LogoMark.tsx` renders it. `scripts/generate-brand-assets.mjs` derives the browser and PWA icons from it (`node scripts/generate-brand-assets.mjs`).
