# ManaWG design language

The design contract for the app. Follow it for UI, typography, icons, motion and wording.

## Implementation contract

- One phone column on every screen size, within `--app-frame-width`. No desktop layout.
- shadcn `base-nova` with CSS variables is the base; the primitives in `apps/web/src/components/ui/` carry the look. Reuse them before writing a new one.
- Mona Sans at its normal width for everything. Hierarchy comes from weight and the short type scale under [The size raster](#the-size-raster). Titles and sums use `font-cut` (weight 640, slightly tightened). No capitals as labels. The only second typeface is Newsreader, the serif of the website, for the headline of the pages outside the flat. The variable WOFF2 subsets are self-hosted in `apps/web/src/shared/fonts/`, with the OFL license next to them.
- White paper, near-black ink and one brand color, the green of the website (`--brand`, a little lighter at night). It is the primary action, today, done and selected, always with white on it; buttons on the color of a person are black. Only `settled` and `destructive` add meaning through color, and amounts always say it in words too.
- The page is white, black and one neutral grey. Its color comes from the people: the one large surface of a page has the color of the person it is about. Lists are plain rows on the page. Green is also the ground of the pages outside the flat. Sections are separated by space and a 20px heading (`SectionHead`).
- Compact and easy to scan: a list row is about 52px high with a photo and two lines, and the first screen of a page shows its content. A page has at most one lead that is larger than a few rows.
- One main action per page, in thumb reach: `ThumbAction` puts it next to the tab capsule or above it as a bar.
- No decorative gradients, glows, borders around cards or textures, and no props such as paper, cloth, tickets or shelves. A photo of a real thing on the neutral ground is enough.
- Radius: 14px for fields in rows, 20px for highlighted places, 28px for sheets, full for buttons.
- Plain language, no guilt, no jokes, no decorative status colors. Visible focus and invalid states.
- Text on destructive tints uses `--destructive-text` (at least 4.5:1 contrast in light and dark), never the raw `destructive` fill. The armed confirm step of a destructive action uses the `destructive-solid` button variant.
- Pending labels are present tense with an ellipsis character: "Speichert…", "Löscht…", "Lädt…".

## The size raster

Every size comes from this table. A new screen picks from it instead of adding a value; two things of the same kind are the same size on every page.

| What | Sizes in px |
| --- | --- |
| Text | 14 details, 16 rows, 20 headings and sheet titles, 24 card titles, 28 page titles, 44 the one large sum |
| Faces | 20 on a picture, 32 in a reply, 40 in a row, 56 in a strip, 72 as a portrait |
| Picture in a row | 40 square, radius 14 |
| Thing in a grid | a third of the content width, photo in a box of 80, name centered below |
| Page lead | at least 120 high, photo in a box of 116, title 28 on a colored panel and 24 without one |
| Buttons and fields | 40 inside content, 44 round header buttons and search, 48 main action and form field |
| Lines | content starts at 20, the words of every row start at 72 |
| Between sections | 20, in the settings 32 |

- On a colored surface the thing is a little too large for it and looks out over the top edge (`LeadPhoto`, `PlaceStrip`). It never covers words.
- Photos are never cut off. `fitThing` sizes them so that a banana and a bottle look equally large in the same box.
- Text may shrink below its step only to keep a long word in one piece on a narrow phone.

## The page

Every page of the flat is built the same way: the title, one large surface in the color of a person, then rows on the plain page ground. Green heads (`Stage`) belong to the pages outside the flat, such as sign-in, and to the error pages.

- **Color is a person.** `PersonPanel` is the one large surface: your chore in your color, a debt in the color of the other person, an expense in the color of whoever paid. It turns green with white words the moment the thing is done and is grey (`bg-secondary`) while it is nobody's. Until then its words and its button are dark in both themes. In rows the person is a small face on the corner of the picture (`PersonThing`).
- **No other boxes.** Photos stand directly on the page, in rows and grids. `bg-secondary` is only for what can be typed in or pressed: fields, chips, secondary buttons and the strip that leads to a page behind this one (`PlaceStrip`). There is no second grey. A value that is chosen in a form row has no ground, only an arrow behind it (`FieldValue`), and icons of rows have none either.
- **The content of the panel** is the same everywhere (`lead-card.tsx`): the words on the left, one large photo at the same place on the right, at most one button. Sheets about a thing start with it too.
- **A large surface has something to do.** The colored panel of a page is a chore of today, a debt or the thing a sheet is about. The same thing is large in one place only: Start shows the chore of today as a panel, the plan as a strip of 60px (`ChoreRow` with `lead`) that turns green when it is done. A free day is a `PlaceStrip`, and a chore of another day is a row. The panel of a sheet also says who, when and how often, so the rows below it only hold what is left.
- **At rest a page shows what is open or current.** What is over or rarely needed waits one tap away behind a row with its name and how much there is (`Fold`): the activity on Start, the expenses before the newest five, chores more than a week ahead, bought items, older weeks on the activity page. Leaving and deleting at the end of the settings is always closed. `Fold` is the only way to hide a part of a page, so it looks and works the same everywhere. It never hides what waits for somebody now, nor just one or two rows, and it opens by itself when a link leads into it. Going back finds it as it was left (`usePageMemory`); a new visit starts closed. What needs a sheet of its own has the same row with an arrow to the right (`OpenRow`): time away and the distribution of chores. Rare fields of a form are behind `FormDisclosure`.
- **Everything once.** A page does not repeat what is one row further down or on the page behind it, and one thing has one name in every place. What is true for every row of a list stands once under its heading, and only the exception is marked in its row: the supplies that run low say "All on the list" once.
- **Nothing to do** is `QuietCard`: the same content with one photo and at most one button. Suggestions to begin with follow below it.
- **What looks like a button is one.** A date or a number that can only be read is text, never a grey field.
- **The grid** (`ShoppingItemTile`) shows the photo with its name centered below; the supplies are rows with a stepper. People stand next to each other as faces without a tile (`PersonStrip`).
- **Start** answers what is waiting: the stories, your chore, what is open for you, and the newest four posts of the flat with the field to write something at their top; a button shows the others. What the flat has done, bought and paid is behind one row, "Activity", that says how much of it is new.
- **Plan** holds chores and events together: a slim week, today with your own next chore right below it, then one list by day with the day on the left for the next seven days. Everything after that is behind "Later", and the month is a page of its own.
- **Shopping** is a grid of photos, three in a row. The face of whoever put a thing on the list is in the corner, the name below. A ticked tile turns green. A tap on the photo ticks the item, a tap on the name opens it. Next to an open list only supplies that run low are suggested; the field offers the rest.
- **Money** starts with one large sum in the color of the other person and the button to settle it. Below it is a row to the balances of the flat, then the newest five expenses, and the others month by month behind a row each. Rows show the photo of the expense with the face of the person who paid. No money page has bars or charts: a name, a second line and the amount on the right are enough, also in the statement, the balances and the distribution of chores.
- **Settings** start with your own panel and the people of the flat. Each further area is a row that opens a page.

## What the flat does: stories, feed and the done moment

A page without entries starts with a `QuietCard` and, where it helps, a few typical entries as rows with a plus, never with an empty ring: a ring ticks a chore off. A tap opens the form with the name filled in. The start page of a new flat lists in the same rows what has not been started yet. Settings are plain rows on the page as well: a heading with a switch, and below it values to pick.

In the feed a finished chore, a purchase and an expense are rows like everywhere else (`PersonThing`), an expense with its amount on the right. The way to answer them is one quiet speech bubble at the right edge; only posts spell it out.

The start page shows what people did, not what the app counted.

- **Stories**: a row of members with a ring for what is new. One story is one done chore, purchase, expense or post, full screen, with a real thing as the picture. Tap for the next one, hold to pause, swipe down to close. Each story can be answered in the chat and opens its page.
- **Feed**: the newest four posts stand open, the pinned ones first, and a button shows the others. Purchases, expenses and chores follow as short rows behind one row. The activity page shows the same for the whole time: the two newest days open, the weeks before them behind a row each. A search opens everything it finds.
- **Done moment**: after the server has confirmed a chore, the lead turns green and shows the thing, a check mark and the next person. Nothing below it moves, and undo stays in reach.
- Every story has the same composition: what happened, its name in large type and one large photo on the color of the member; posts are neutral.
- A story or a post can be answered in the chat, with words or with one tap on an emoji. The emoji set is the chat's own (`QUICK_REACTIONS`).
- The replies to a post are a comment list, not a second chat: face, name and time in one line, the words below, the same for everybody. Above the field a row of emojis goes into the text with one tap.
- Letters in circles are always people. A thing without a photo gets a neutral picture; only in the shopping grid it shows its first letter.

## The conversation

The chat has the whole screen: no tab bar, a warm wall in the hue of the brand with one soft light, white bubbles for the others and green ones for you. Only the name above a bubble carries the color of its person. Back button, title, faces, field and send button float over the messages as glass, and so does the menu of a message, so the conversation stays in sight. The header reads from the left: back, then the flat with its people. Everything about the message being written sits in one capsule: mention, field, quoted message and send button. Messages of one person in a row share one name and one tail, and the reactions to a message share one pill with their total. Chores and expenses appear in it as small cards with their thing.

## Photos of things

Inside the flat everyday things are shown as cut-out photos instead of icons: `choreThing`, `groceryThing`, `expenseThing` and `eventThing` in `apps/web/src/shared/things/` match a title in every language of the register, the interface language first. Photos and credits are in `apps/web/public/things/`. A photo always stands for the thing it shows; it is never decoration. In lists it stands freely (`PersonThing`, or `ThingTile` when nobody is behind it). At the top of a page and in stories it is large and has `thing-shadow`, which also works around a Safari repaint bug. People are never photos, only their colored initial.

## Engravings on the pages outside the flat

Sign-in, sign-up, invitations, the public pages and the error pages look like the website: green ground, a Newsreader headline and one white engraving across the page (`StagePhoto`, files in `apps/web/public/entry/`, the same plates as on manawg.com). Pages that follow each other keep the same picture. Mails and the preview card (`opengraph-image.tsx`: mark and wordmark, the house engraving rising from the lower edge, no words) follow the same look. `public/email/manawg-mark-96.png` and `manawg-mark-96-light.png` are no longer used by any mail; they stay because mails sent before this look still load them from the inbox, and can go once those mails are unlikely to be opened again. Engravings never appear inside the flat, and photos of things never stand on the green ground.

## Motion

- 150 to 300ms. Springs only for things that move through space, such as sheets and the tab marker; everything frequent is short.
- Pressed controls and rows scale to 0.97 or 0.98. Reduced motion turns scaling and movement off; nothing depends on it.
- Scroll effects (shrinking title, `Stage`) are CSS scroll timelines without JavaScript and fall back to a static header.
- No page entrance animations and no artificial startup delay.

## Navigation

`AppBottomNav` is a floating capsule with five sections: Start, Plan, Shopping, Money, Chat. Each has its icon with the name below it, and the capsule gets smaller while the page scrolls down. The names do not grow with large text, so that all five fit side by side. The capsule, the round header buttons and what floats over the chat are the only translucent surfaces; reduced transparency and forced colors make them solid. There are no tabs inside a section: a page behind another one is reached from its content and shows a back button. The round button next to the capsule creates something; where a page can create several things it opens `CreateMenu`. The header shows the title and the own face, which leads to the settings.

Safari on iOS 27 tints its bars with the background color of a fixed element at the edge of the page that is at least 6px high. `StageEdge` and the strip below the tab capsule exist for that; keep the top 6px free of content.

## Member avatar color

The color of member avatars is intentional. `MemberAvatar` picks one of eight strong grounds from the member's name, so every avatar of a person (members, chat, noticeboard, balances) matches in light and dark, with at least 4.5:1 contrast for the letters. It shows two of them, because flatmates often share the first one. Do not reuse these hues for status.

## Controls

- Buttons are pills of 40 or 48px, form fields are 48px high with 16px text. Hit regions are at least 44px and grow when text wraps; adjacent controls never overlap. The one exception is the main action of a page outside the flat, the engraved plate (`plate` variant of `Button`, size `lg`): a square with four scooped corners and a fine line inside that appears when it is touched or focused. It takes `--primary`, so it is green with white words on the sheet and white with green words on the stage. Secondary actions beside it (`quiet` variant) are underlined words in the ink colour, like the links inside a sentence and in the mails.
- Do not use zoom or transforms to simulate smaller fields, and never clip focus rings.
- Icon-only actions keep an accessible name.
- Sheets come from below, with the close button on the left, the title in the middle and one primary button at the bottom.
- A sheet asks and shows only what is needed most of the time. Editing and removing are in its round menu. A field that already has an answer is a row that says it (`SelectRow`, in the native app `Fold` with `field`), and a few choices wrap onto a second line instead of leaving the screen sideways.
- A sheet ends above the on-screen keyboard, so its button stays in reach while typing (`DrawerContent`). A tall head gets lower while the keyboard is open.
- The button of a form (`SubmitButton`) looks inactive while something is missing and tells screen readers what. It stays tappable, leads to the missing field and names the error there.
- Rows are separated by space, not by hairlines, and carry no icon beside their label. A second step inside a sheet has a back button in place of the close button.
- A row with a date (`DayRow`) is the platform's date picker as a whole and shows the day in words.

## Secondary text contrast

`--muted-foreground` reaches at least 4.5:1 on the page, on `--muted` surfaces and on the head of a page, in light and dark. Check new grounds before putting secondary text on them.

## Icons and favicon

The tab icons are drawn for the app (`NavItem`): outlined at rest, filled when active. Everything else comes from the app's own set in `src/components/ui/icons.tsx`: solid shapes with cut-outs, or round 2.4px lines, only where a word or a photo does not do the job better. Do not add an icon library. The mark is eight circles merged by a blur and threshold filter, with an off-center aperture; the favicon keeps all eight. App icons and favicons show the mark as white glass on ManaWG green: every drop is white above and lets brand green (`#97e6b9`) through below, on a ground that runs from `#109a53` at the top to `#075229` at the bottom around the brand green `#0a6938`. The outline never changes. iOS lights the Icon Composer document `apps/mobile/assets/AppIcon.icon` itself, in light, dark, clear and tinted. In the dark icon style it follows the system: the ground is near black and the drops run from `#8bf5bd` to `#1db066`. Android colours the flat mark itself when the home screen uses themed icons. The web has one picture for every style, so it stays green there, and every other file carries the same glass in the picture. Files that a platform cuts (home screen, maskable, Android layers) fill the square, the others bring their own corners. On brand green the mark is glass too (splash screen, head of the entry pages, preview card). In one ink on paper, in the loading mark, the PDF and the notification badge it stays flat.

## English copy

English copy follows the same persona as German: it states, it does not demand, and it never blames. No exclamation marks, emojis, slang or office jargon. The app reminds, it does not chase.

- Address the reader as "you", descriptively rather than as a command. Sentence case everywhere, including buttons.
- British spelling with -ise (organise, cancelled, colour). Curly quotes.
- Pending labels use the present tense with an ellipsis: "Saving…", "Loading…".
- Amounts and dates use `en-GB`: `€24.80`, `+€42.30`, the Intl minus, 24-hour time, `3 Mar` and `3 March 2026`.
- Reference sentence: "€24.80 to Lena, open since 3 March." Never "You owe Lina money!", "Great job, team", "Task overdue" or "Pay up".
- "ManaWG" is never translated and never takes an article. "WG" in prose is "flat"; onboarding explains it once as "WG (shared flat)".
- The rule of one German everyday noun per concept becomes one everyday English noun from the [English glossary](glossary-en.md).

## Native app

`apps/mobile` is the same product on the phone and takes its look from this contract, not from a second one. Tokens, sizes and rules are the ones above; `apps/mobile/src/lib/theme.ts` carries the values under the names of `globals.css`.

- **Taken over as it is**: the white page and the dark ground, ink, the one grey and the brand green; Mona Sans, and Newsreader for the headline of the pages outside the flat; the size raster (text, faces, pictures, buttons, fields, the 20 gutter and the words at 72); radii 14, 20 and 28; the person colours and letters, which both apps take from `shared/lib/member-color.ts`; the photos of things, matched by the same `shared/things`; the green pages with the white mark, one engraving and a white sheet, whose main button is the engraved plate of the website; the pill buttons inside the flat; plain rows without lines; the wording from the message catalogs.
- **The page**: title with the own face, one `PersonPanel`, then rows. Start, Plan, Shopping, Money and Chat are the five tabs; the one main action is the round green button above the tab bar, or the add bar on the shopping list. A tap on a row opens it and the ring beside it ticks it off; on the shopping list the picture ticks and the name opens. Sheets have the round close button on the left, the title in the middle and one large button at the bottom. A failed load is a heading, one sentence and a grey "Try again" button, on a tab and in a sheet alike.
- **What the platform decides**: the tab bar (the system's, with the icons of `assets/tabs`, outlined at rest and filled when active), the height, grabber and corners of sheets, the system date picker, the switch (green when on), the keyboard and its accessory, the share sheet, the browser for what only the web has, the status bar, haptics and the splash screen (the glass mark on the green ground). Press feedback is the 0.97 scale and turns off with reduced motion.
- **The chat**: the pale green ground, white bubbles and the green own ones of the web, with its day lines, posters and unread line. A tap on a bubble or a long press opens its sheet, two taps give a heart, a swipe to the right answers it, and a number on the tab counts what is unread. A message written without a connection waits in the chat and goes out by itself. Links are semibold in the brand green, not underlined, because iOS draws the underline of Mona Sans thick and broken.
- **The noticeboard** is a section of the start page, not a tab: the grey pill that writes a post, then pinned posts, then the newest. Three are in sight and the rest unfold, but a problem or request nobody has taken on is never folded away. The ring ticks off an info or a decision; everything else opens as a sheet with one green button, the replies and the field to answer.
- **Not in the native app**: stories, sending photos in the chat, supplies, fixed costs, import and the month page. They stay on the web.
- A change to the web look is made in the native app as well, in the same pull request, and a new size is added to the raster here first.

## Sources in code

`apps/web/src/shared/globals.css` owns colors, type roles, radius, the head of the entry pages and basic motion. `apps/web/components.json` owns the shadcn registry configuration. `src/shared/lib/brand-mark.json` holds the mark geometry; `src/components/ui/LogoMark.tsx` renders it. `mark.svg` in `apps/mobile/assets/AppIcon.icon/Assets` is the same mark as paths, with its light; `scripts/generate-brand-assets.mjs` draws its dark version and the browser, PWA and Android icons from it (`node scripts/generate-brand-assets.mjs`).
