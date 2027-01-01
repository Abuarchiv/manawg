# Changelog

All notable changes to ManaWG are listed here, newest first. Versions follow
[Semantic Versioning](https://semver.org). Until 1.0.0, the middle number counts feature releases:
0.1.1 only fixes bugs, while 0.2.0 adds features and may need a manual step on a self-hosted
instance. Every release says whether it does. 1.0.0 will follow once setup and data model have
settled.

## [Unreleased]

### Added

- Native app, with its next version:
  - The chat is the fifth tab: write, answer, mention, react, edit, delete and report, with the
    number of unread messages on the tab. What you write without a connection waits and goes out by
    itself, also after a restart. Photos are shown but still sent from the web app.
  - Chat notifications reach the phone, for every message, only for mentions or not at all, chosen
    under "Flat and account". Earlier versions of the app are not notified about the chat.
  - The noticeboard is on the start page: write a post, also from a template, pin, edit and remove
    it, take on what somebody asks for, answer, and tick off what you have read. A request to
    swap a chore hands the chore over right there. Its notifications reach the phone as well and
    open the post.
  - The calendar is part of the plan: events stand between the chores of their day, and "Calendar"
    opens the month. Add, change and remove an event, a series as a whole or only one of its dates;
    a day or time in the title is taken over. The next events are on the start page, and their
    notifications and reminders reach the phone.
  - Whoever goes away enters it below the plan, with the days and a reason. The app then asks who
    takes the own chores that fall due meanwhile. A tap on an absence changes it. The plan and the
    calendar say who is away, and a chore of somebody who is away can be taken over.
  - A tap on the tab that is already open goes back to the top of the page, in the chat to the newest
    message.
  - Without a connection the app opens with the lists as they last were, also after it was closed.
    Shopping goes on: what you tick off or add waits on the phone and is sent once there is a
    connection. Before, the app stayed empty and every tick jumped back.
  - Fixed costs such as rent and electricity. The money page
    leads to them; they can be added, changed, paused and deleted, and split evenly, by weight or by
    amount. One that is due on the start page opens from there.
    Whoever moves in later is taken into them from one sheet, and an expense you enter every month is
    offered as a fixed cost. On Android, marked text in a field stays readable, and buttons keep the
    hook of a ş or ç in very large text.

### Fixed

- An evenly split fixed cost stays evenly split when somebody in it has moved out. The form used to
  open with the amounts from before and the share of that person still to be given out.
- A visit from the meter reader has its picture in French, Italian, Dutch and Polish too. Before, it
  had none or a wrong one.

## [0.8.0] - 2027-01-01

### Added

- A payment can cover any part of a debt. "Other amount" in the sheet takes what was handed over
  and says what stays open.
- A chore can be entered for an earlier day, up to six days back: "Done on an earlier day" in the
  menu of its sheet.
- Undo lasts longer. The notice after a payment has "Undo", and the sheet of a chore takes "done"
  back for a day, on the device where it was ticked off.
- Several shopping items can be typed at once: "eggs, butter, 2 bread" becomes three. "Milk,
  lactose-free" stays one.
- "I am going shopping" can ask the others in the chat what they still need. The words are already
  written, you only send them.
- The calendar shows who is away on the chosen day. A tap leads to the absences.
- Before someone moves out, the app names the chores nobody is on afterwards.
- An absence can be changed: a tap on it opens its days again.
- The shopping list is there without a connection. The offline page shows it as this device saw it
  last, and what is ticked off there is sent later.
- A post with a line like "Password: …" offers to copy only the password.
- A chore can come round every 2, 10 or 21 days and every 2 months.
- A flat has its own time zone. It is taken from the device that creates the flat, and the admin can
  change it in the settings. What is due today, when a month ends, quiet hours and reminders follow
  it; reminders go out and fixed costs are booked between 8:00 and 16:00 there. Existing flats stay on Europe/Berlin.
  Native apps up to 1.2.0 still count days in Berlin time, so update them in other zones. On a
  self-hosted instance the update migrates the database by itself.
- The week begins on the day usual in the country of the flat: on Sunday in the United States, Canada,
  Brazil, India or Japan, on Saturday in Egypt or Kuwait, on Monday in Europe. This holds for the
  calendar, the plan and the activity feed.

### Changed

- The example amounts shown before signing in are in the visitor's currency where it is a common one.
- After creating a flat, inviting the others is the first thing on the page, with what it brings:
  the cleaning rota alternates and expenses are split. Inviting later stays possible.
- The second reminder email to whoever is alone in a flat names that same benefit. It no longer says
  that expenses and the cleaning plan need two people.
- The large invitation on the start page of a flat with one member is gone. The row "Invite
  flatmates" there shares the link with one tap, as on the lists and in the settings.
- In a browser tab the mark is larger and plain white, so it stays clear at 16 pixels.
- Native app 1.2.0: the Android app from manawg.com records in the currency of the flat. It
  is chosen when the flat is created; the admin changes it in the settings of the web app.
  Earlier versions record in euros only, so they now ask for the update before they go on.
- Dark mode is chosen in one row of the settings, like the language, instead of from three pictures.
- The web app says less at once:
  - Supplies that run low say "All on the list" once instead of in every row, and a plain number
    counts pieces.
  - The hint to install the app waits until the welcome of a new flat is closed, and it no longer
    covers "Try again" on an error page.
  - Suggested chores end in a plus instead of an empty ring, which looked like ticking them off.
  - The currency and the time zone stand next to appearance and language in the settings.
  - "Use elsewhere" on a message or post is now "Add elsewhere", because it makes an event, a
    shopping item, a chore or an expense out of it.
  - Open chores on the start page have an empty ring, as in the plan. The tick in it looked done.
  - An item that is already on the list is a note now instead of an error, and the field is empty
    again.
  - Closing an expense the app filled in asks nothing while you have not changed anything.
  - Fixed costs you may not change say who can.
  - The invitation shows everybody who lives in the flat, not only the first five.
  - The notification settings say when the push for an event comes.
  - Bought items show the day when it was not today.
  - "I am going shopping" says why somebody should pay: they owe the most.
  - A free day in the calendar names the chores that are expected then, as the plan does.
  - The sheet of an expense says who can change it, and a share that was never paid in cash says
    "Counts in the balances" instead of settled.
  - A new amount for a fixed cost says from when it counts.
  - Flatmates who join one after the other are one line in the chat.
  - The same thing done several times in a row is one line in the activity, with how often.
  - The form for a new chore says who starts ("First turn"), since everybody takes turns after that.
  - A request to swap a chore names its day, and a new invitation link says that the old one still
    works.
  - A visit starts out as whole days, so its last day is in sight, and a house meeting repeats only if
    you choose so.
  - In the month calendar the line of a visit over several days runs below the pictures instead of
    through them.
  - Settling up says which part of a debt comes from setting off debts within the flat, also when all
    of it is paid.
  - "Divide up" in the plan says who got which chore, and has "Undo".
  - Whoever lives in several flats finds the others higher up in the settings, and sees them right
    after leaving one.
  - A date names its year only when it is far away. Right after New Year "29 December 2026" is
    "29 December" again, and the week of 1 January no longer stands under "December 2026".
  - In the chat an expense or a chore fills a card only today and yesterday. Older ones are one line,
    so after a holiday the messages are not lost between pictures.
  - How the chores are divided counts the last 30 days. It used to start at zero on the first of every
    month.
  - A repeating event stands in the plan once, with its next date, as a chore does. The calendar
    shows all of its dates.
  - The month calendar marks the days of later rounds of a chore with a dot, as the plan does. Those
    days looked free.
  - A chore opened from a day it was done on no longer offers "Mark as done", which would have ticked
    off the next round.
  - Whoever has no chore yet, for example after moving in, reads on the start page that one will come
    round.
  - A reversed payment leaves the list of payments at once.
  - "Settle up" and "Remind" on the Money page have the same height and fit side by side on a narrow
    phone.
  - About 45 wordings in the nine languages are corrected, and the field to answer a story has a
    shorter hint that fits.
- Native app, with its next version:
  - Days follow the time zone of the flat.
  - The plan shows one week at a time and moves to the next or last one. What is done stays in its
    week, later rounds of a chore are shown as well, and a free day offers to add a chore for it.
  - A chore nobody is on has "Take over" on the start page and in the plan, with a way to undo it.
  - A chore on the start page opens its sheet. The sheet has one button: it ticks the chore off, or
    saves once something is changed.
  - A tap on the name of a shopping item opens it, to change its name and amount or to remove it.
    After shopping, one row turns what you just ticked off into an expense. The admin can remove all
    bought items at once.
  - What flatmates owe each other is folded away on the Money page, and the sheet of a flatmate shows
    what is open between the two of you.
  - Whoever is alone in a flat finds the invitation on the start page.
  - Closing an expense or a chore with unsaved changes asks first, also on a swipe or the back
    button.
  - Android: the system dialogs have the colours and shape of the app. A notice no longer covers the
    round button, and titles keep the hook of a ş or ç.
  - With large system text, names wrap in full instead of being cut off, and figures stay centred.
  - Currencies are listed by name, not only by code.
  - The currency suggested for a new flat follows where the phone is, as on the web. Before, a phone
    set to American English suggested the dollar everywhere.
  - An expense in the activity opens it. Its sheet says when a share is offset by a payment or by
    other expenses, and payments stay in sight when all expenses are deleted.
  - A chore ticked off on the start page leaves it at once. Before, a second tap could tick off the
    next person's turn.
  - "Today", "tomorrow" and the week move on at midnight while the app stays open, in open forms too.
  - Undo brings a removed shopping item back with the same name and amount. When a flatmate changes
    an item you are editing, the form takes over what you have not touched.
  - When a new flat was created but could not be opened, the app offers to load it again, so nobody
    creates it twice.
  - "Switch flat" has a way back to the flat you came from.
  - Large amounts keep their comma clear of the digits: "7,70" looked like "77,0".
  - Android: the app follows when the language of the phone changes. A day picked in the calendar and
    a ticked shopping item are round again instead of square.
  - Screen readers say errors and results out loud. They name the way to undo as well, and it stays
    for half a minute.
  - Whoever closes a form while it is being saved stays on the page below and is told when saving
    failed. Before, the app went back twice, and what was entered was gone without a word.
  - A chore that a flatmate has moved or deleted meanwhile is no longer shown as done on the start
    page.
  - An expense made from the shopping list no longer carries "Hidden" for items of somebody whose
    texts are hidden on this phone.
  - Closing a report with text in it asks first.
  - Someone moved out and taken back in gets notifications again.
  - Android: notifications also show while the app is open. Before, they were lost.
  - Only the page in view asks the server for news, instead of all four every 30 seconds.
  - Screen readers say that a reminder went out and why an invitation failed. They read the amount
    and the time in the activity, and the date of a payment.
  - With large text, who paid an expense wraps instead of running out of the screen.
  - A quick double tap opens a sheet once. The shopping item with a name that is on the list already
    marks the name, not the amount.

### Fixed

- In currencies without decimals, such as yen, rupiah or Chilean pesos, an amount typed as 150.000
  was saved as 150 in English, and 150,000 in German. Both marks now group thousands.
- A receipt scan reads totals written as R$ 12,50, HK$ 120.00 or US$ 12.00 instead of offering the
  price of an item, and takes the month first on receipts in US dollars.
- The search in the expenses finds Turkish words with ı and names with ł, however they are typed.
- Dates far away show their year, also in the activity feed: a yearly chore done today no longer
  seems due today again.
- Whoever has quiet hours in the morning gets the reminder of a chore in the afternoon or evening
  instead of never.
- The currency suggested for a new flat is right on iPhones and in Safari in countries whose time
  zone was renamed, such as India, Vietnam, Ukraine and Argentina. Before, it followed the language.
- After a reload in the shop, what you ticked off still waits at the input to become an expense. An
  expense entered on the Money page puts it away as well, so nobody pays twice.
- While an expense is being marked as paid, the question follows a change of its amount instead of
  ending without a word. An open event or shopping item says so once somebody else has removed it.
- Marking an expense as paid names what has been paid to the same person since, because a recorded
  payment leaves the single expense open and the money could be counted twice.
- The link of a request to swap a chore opens the chore with its button to take it over.
- After an invitation by email the address is named. If it already had one today, the sheet says to
  share the link instead.
- Moving somebody out says which fixed costs pause because of it. A due fixed cost with somebody who
  moved out opens its own page, which says what to do, instead of an expense that cannot be saved.
- The first visit to the chat starts at the first message since you moved in, with the line above
  it. The badge counted those messages, but the chat opened at the end.
- "Saved" no longer covers the amount of the next expense.
- The time of a new event stays as it was when you pick another day.
- After saving an event the calendar shows its day once, not again in front of earlier events.
- Items typed at once that are already on the list are named together in one note, which says that an
  amount typed with them was not applied.
- With the keyboard: editing a chore puts the focus into the form instead of leaving it on the page
  behind. Arrow down in the last week of the calendar goes on to the next month. The focus stays in
  place after sending a message, removing an absence and adding a suggested item, and on the button
  of a form while it saves. Rows of the settings no longer hide behind the tab bar.
- Screen readers say when a typed shopping item is on the list and read a new answer to a post.
- The green check of a chore you ticked off takes it back while that is possible, and shows that it is
  working on it. A chore ticked off keeps its place among the others of the day.
- Your own new post is there at once. On a slow connection it could wait as "1 new post".
- The question before removing a time away waits for an answer instead of going away after four
  seconds.
- After moving an event the calendar shows its new day.
- "More" in a form scrolls to the fields it opens.
- A long post that becomes an event is named by its first sentences, and its note says the rest
  instead of everything once more.
- Photos at the top of a sheet are not cut off, and on a narrow phone the shares of an expense stay
  readable while you type them in.
- The plan keeps your late chore on top after a reload.
- The activity names the author of the post somebody answered. For older posts the words below could
  be mistaken for the answer.
- German: after a payment the sheet says that nothing is open "zwischen euch" (between the two of
  you). It used to sound as if the other person had no debts left at all.
- A notification about a reply to a pinned post no longer shows its text on the lock screen. The
  reply may hold the new Wi-Fi password.
- An item ticked off in the shop stays ticked off when its add had reached the server without an
  answer.
- A chat message is no longer dropped without a word when the same text was sent just before it.
- An entry that may have been sent already can no longer be edited in the list of unsent entries,
  which could book an expense twice. It can still be sent or discarded. When the first try to send
  it fails while its form is open, the form says so and keeps what you typed.
- "Plan again" leaves chores alone that keep their day. It used to move the day for good.
- Undoing a take-over opens the swap request of the other person again, on the web and in the native
  app.
- Moving an all-day event over a clock change keeps its last day.
- Tapping tomorrow's row of a daily event on the start page opens tomorrow, not today.
- A fixed cost saved offline on the 31st stays on month ends when it is edited before it is sent.
- A notification setting is saved when it is chosen again after a lost connection.
- Whoever signs up with Google from an invitation no longer gets the mail about setting up a flat.
- The @ button in the chat opens the list of names after a word, too.
- Reversing a cash payment right after another reversal had failed said it was reversed, although it
  still counted.
- A big shopping trip no longer pushes finished chores, expenses and posts off the start page.
- An open start page notices by itself that an event has begun or is over.
- The reminders page no longer names an expense that was already paid in cash as the reason for a
  debt.
- "Add another flat" opens the choice right after joining by invitation, instead of going back to
  the flat.
- Switching the calendar link off or renewing it right after a failed try really does so. It could
  say "done" while an old link still worked.
- A supply counted up or down after a failed try is counted every time.
- An expense edit kept for later stays kept when it is opened and closed again without a change.
- Cancelling the change of an absence that was not sent yet leaves it as it was. The next absence
  used to replace it.
- The absence form always starts with today, not with the day it was last opened.
- A suggested chore is taken over at once again after an unsent entry was changed.
- Turkish: the account can be deleted. The word to confirm it could not be typed in small letters.
- The chat export contains the text of the app's own notices. Those rows were empty.
- Moving somebody out ends the invitation links they made. With one of them they could come back with
  a second account. Links of somebody who leaves by themselves stay valid.
- Signing out asks first when a chat message was not sent yet. It used to delete it without a word.
- Leaving the chat during a slow send and coming back no longer offers to send the same message
  again.
- A chat message that waited longer than a week can be sent again after taking it back.
- Cancelling or moving a whole series reaches people during their quiet hours when one of its dates
  is within a day, as it does for a single event.
- A message sent in a chat that was closed and opened again meanwhile stays in sight.
- A kept edit of a post says when somebody else changed the post in the meantime. Saving it used to
  replace their text without a word.
- Taking the photo out of an unsent entry deletes it only when that change is saved.
- A chore ticked off offline on one page and once more on another is sent once. The second one was
  left behind as an entry to check.
- Linking a Google account that was cancelled leads back to the settings. So does one that belongs to
  another ManaWG account, and the settings say so. Both used to end on a page about an expired mail
  link.
- Native app: closing an expense or a chore while it is being saved no longer closes the page below
  it as well, and an error is shown there.
- Native app: every debt somebody owes you can be reminded of, not only those from a shared expense
  between the two of you.
- A push subscription made with an earlier server key is removed once another device of the same
  person got the message, instead of failing on every notification from then on.
- The app stays up while the service that counts requests (Upstash Redis) is down or its monthly
  quota is used up. It counts in its own memory until the service answers again, instead of answering
  every request and every scheduled job with 503.
- `/api/health` counts in memory, so a monitor that asks every minute no longer uses up that quota.
- Error reports (only with a Sentry DSN) no longer carry the city that Sentry looked up from the
  address of the sender.

### Self-hosting

- No manual step. The update applies one database migration by itself: every flat gets a time zone,
  existing ones Europe/Berlin.
- The jobs for chore reminders, event reminders and fixed costs run three times a day now. The `cron`
  service takes the new times with the update; whoever calls these addresses from a scheduler of their
  own has to call them every eight hours, as in `apps/web/vercel.json`.

## [0.7.0] - 2026-12-28

### Added

- A flat can keep its books in its own currency, one of about 150. It is chosen when the flat is
  created, and the admin can change it in the settings. Nothing is converted: amounts that are
  already there stay in the currency they were entered in (euros for every existing flat), and after
  a change old and new balances stand side by side and are settled separately. Imports keep the
  currency named in the file. Native apps from earlier releases record in euros and show wrong
  amounts in currencies without cents, such as the yen, so update them before a flat switches. The
  same goes for the MCP server, which used to record in euros by default.
- Native app 1.1.0: the Android app from manawg.com can get notifications. Turn them on under "Flat and
  account".
- A new post offers templates for what everyone in the flat needs: Wi-Fi, bins, house rules, landlord
  and meters. It starts out pinned, and fields left empty are dropped. A new flat is asked for the
  Wi-Fi on the start page, so whoever joins finds it there at once.
- A post can be pinned while it is written. The notification about a pinned post leaves out its text,
  so a password never shows up on a lock screen.
- The Android app says on the start page when a newer version can be downloaded. This starts with the
  version after 1.1.1.

### Changed

- The arrows of the plan's week also move the list below: another week shows its own chores. What
  comes next for you has a heading of its own. A chore in the month calendar opens its sheet, and a
  visit over several days is on each of them.
- "Cash payments" are called "Payments" everywhere. An entry about one in the activity and its
  notification open the list of payments, and an unfolded month leads to its statement.
- Settling a part of a debt is called "Only single expenses". A debt reminder says "You still owe
  Jonas €23.40", an expense in the news is called an expense, and "Sign out" is only that.
- Your own posts, comments and answers say "You". A flatmate's chore says "I did it" where you tick it
  off for them. Settings name the role only of admins, and a flatmate's sheet has no small pictures.
- The mark in the app icon is larger, and every drop has its own light, with green shining through
  its lower half. The splash screen, the pages before the sign-in, mails and link previews follow. An
  app that is already on an iPhone home screen keeps its old icon until it is removed and added again.
- Native app 1.1.1: the Android app from manawg.com has the new icon, and Android can colour it with the
  wallpaper. In the dark icon style of iOS it is a green mark on black, like the icons of the system.
- A due fixed cost on the start page says who pays it and how much, for example "Mina pays €88.00".
- When a chore reminder cannot reach a flatmate, its button leads to the chat with the chore already
  in the message. A netted debt can be reminded of from the Money page as well.
- Tapping the photos in the shopping cart opens the ticked items, where a wrong tick can be undone.
- The first page of the settings lists the account's other flats, and "Sign out on all devices" asks
  before it does.
- Chores repeat every 28 days instead of every 30 or 90, so a round keeps its weekday; months stay
  available. Existing chores keep their rhythm.
- Going back leads to where you were: the open week, the search and the filter of the activity page,
  the open activity on the start page, and the month and day of the calendar. A new visit starts
  closed, as before.
- The plan shows your own overdue chores before today's. Long names of chores, people and items take
  a second line instead of being cut off, also in a flat of seven.
- "Balances" is a row on the Money page instead of an entry in a menu. An expense says once that a
  share is settled, not at every person.
- A flatmate's reminder about a debt opens the Money page, where the debt can be settled.
- Several answers to an older post are one entry in the activity.
- A supply that was just bought says so for twelve hours. A suggestion on the shopping list shows the
  amount you typed.
- A flat with one person no longer talks about swapping chores or being even.
- Switches, checkboxes and folding sections are now ManaWG's own code under the Apache License. They
  look and work as before. The versions they replace came from animate-ui, whose licence restricts
  selling the software.

### Fixed

- Opening the start page, the plan, the shopping list or the Money page for the first time without a
  connection ended in an error page that stayed after the connection was back.
- A tap on a quote in the chat opened the menu of the message instead of going to the quoted one, and
  a quote of a message further back read "Older message" instead of its text.
- A post marked as done by mistake can be put back from a link to it.
- An event you were typing survives a reload, like an expense or a chore does.
- The notification about a settled share says how to open it again. It named a dispute the app does
  not have.
- A post started from the plus button of the start page was never sent and its text was lost.
- The week of the cleaning plan, on the web and in the native app, forgot a chore's earlier rounds as
  soon as it was done again.
- A swap request showed as not asked after a reload.
- In Safari the start page was built twice when it named a day further ahead.
- On an iPhone SE the main button of the sign-in and sign-up pages was below the screen.
- Several expense drafts can wait at once. Before, keeping a new expense and then editing another one
  dropped the edit that was already waiting.
- A chore made without a connection stays in sight even when it is more than a week ahead, months
  opened in the ledger are still open after a search, and a third invitation no longer folds away the
  two in sight.
- A failed export of a single area scrolls to its message, closing the invitation by email keeps the
  address, and the activity page names everything of a purchase again.
- The name of a supply that runs low is as easy to tap as any other, and the keyboard focus stays on
  the shopping page after the last supply that runs low is on the list.
- In the native app a month that is not shown in full no longer gives a number that is too small.
- The splash of the installed app counted its time only from the moment all scripts were loaded. It now
  ends 1.6 seconds after it appears, so on a slow connection the flat shows about 2.7 seconds earlier.
- The font file no longer carries widths the app never uses: 40 instead of 98 kB, loaded before
  anything else on the first visit.
- The Docker image sends scripts and styles with Brotli, about 12 % less than with gzip, so a first visit
  over a slow connection is usable about 0.3 seconds earlier. There is nothing to set up.

### Self-hosting

Migration `0052` adds a currency to flats and fixed costs, both set to EUR. Apply it before starting
the new version.

## [0.6.0] - 2026-12-28

### Added

- The server accepts reports about a flatmate, an expense, a chore, a shopping item or a post and
  mails them to the support address of the instance. A report is only confirmed when that mail went
  out.
- Self-hosting: with your own build of the native apps, `APPLE_APP_ID` and `ANDROID_CERT_SHA256` let
  invitation links open the app. Without them nothing changes.
- Self-hosting: with your own build of the native apps, `APNS_*` and `FCM_SERVICE_ACCOUNT` send
  notifications straight to iPhones and Android phones. See
  [Native apps](docs/self-hosting.md#native-apps). The database migration only adds to the table of
  push devices and runs by itself on Docker.
- Native app: delete your account, with or without a flat, and find the privacy policy, the terms, the
  legal notice and a contact address. Signing in with a password works as well as with a code.
- Native app: report a flatmate or what somebody else wrote (a post, a shopping item, an expense, a
  chore) to the operator, by a long press or on its page. You can also hide the texts of a flatmate on
  your phone: they read "Hidden", while amounts and due dates stay. Notifications still show them. An
  insult is refused with the reason.
- Native app: a version the server no longer supports asks for an update instead of failing.
- In the native app you can change an expense you paid: description, category and date at any time,
  amount and split while nobody has settled their share.
- In the native app a tap on a chore opens it, to change its name, person, rhythm or day, skip a
  round, remind whoever is late, or remove it as an admin. The ring still completes it.
- An invitation link opens in the native app when it is installed. It names the flat and who invited
  you, and after signing up you are back at the invitation, even if you closed the app in between.
- Native app: a switch under "Flat and account" turns on notifications for this phone in all your
  flats. A tap opens the chore, the expense or the list in the right flat, and signing out stops
  them. An app built without push has no switch, and with a server without push it says so.
- The native app has a page for each person in the flat. On your own you change your name or leave
  the flat; on someone else's an admin hands over the role or marks them as moved out.

### Changed

- The native app shows older expenses itself, and opens the rest of ManaWG in the phone's own browser.
- Pages show what is open or current, and the rest waits behind a row with its name and number: the
  activity on the start page, older expenses by month, chores more than a week ahead, and older weeks
  on the activity page. The tab bar names its five sections.
- Rows, pictures, buttons and the head of a page are smaller, so a screen shows more at the same text
  size. Supplies that run low are rows like all others.
- Forms and sheets ask less at once. Place and note of an event, the invitation by email, more than
  two active invitations, and leaving or deleting wait behind a row. A new fixed cost picks its
  category like an expense does, the kinds of a post and the categories are all in sight instead of
  running off the screen, and editing a supply moved into its menu. Several hints are shorter.
- The native app follows: a new expense and a new chore show category, payer, split, rhythm and day
  as rows with their answer, and deleting an expense is a quiet button that only shows when it works.
- The create menu on the start page no longer lists shopping, and the activity page no longer repeats
  what has been open for days. The list of flats in the settings shows only your other flats, without
  flat codes or a button to copy one.
- The app icon has the glass look of iOS 27: the white mark sits in a green glass edge on a lit green
  ground. The mark on the splash screen and in link previews follows. An app that is already on an
  iPhone home screen keeps its old icon until it is removed and added again.

### Fixed

- Signing out on all devices also stops the notifications on all of them. A browser gets them
  again once you sign in on it, and the push switch shows whether this browser itself is registered,
  not only whether any of your devices is.
- "New expense" opened an edit that had been left open. It now starts an empty expense, and the edit
  waits as a draft.
- In the native app the empty amount of a new expense was cut off at the top.

### Self-hosting

- No manual step. The `setup` service applies the database migration on start.

## [0.5.1] - 2026-12-27

### Changed

- The app icon now shows the white ManaWG mark on green on the home screen, in browser tabs and in
  notifications. An app that is already on an iPhone home screen keeps its old icon until it is
  removed and added again.

### Self-hosting

- No manual step and no database migration.

## [0.5.0] - 2026-12-26

### Added

- French, Italian, Dutch, Polish, Portuguese and Turkish join German, English and Spanish: the
  web app, the native app, mails, push notifications, the monthly statement and exports. ManaWG
  follows the device language, and the settings pick a language from a list. All languages come
  from one register (`LANGUAGES` in `apps/web/src/shared/i18n/locale.ts`);
  [CONTRIBUTING.md](CONTRIBUTING.md#adding-a-language) describes how to add another. See
  Self-hosting below.
- Typed text is read in every language of the register, the interface language first: quantities
  before or after the name on the shopping list, dates and times in calendar titles and posts, CSV
  imports, and the photo and category of chores, items and expenses. A new expense takes the
  category you last chose for the same description, else the one anyone in the flat last chose for
  the same words. Receipt scanning loads the model of
  the interface language next to German and English. Nothing to do on a self-hosted instance.
- Pasting a list into the shopping field offers to add each line as its own item and leaves out
  what is already on the list. Nothing to do on a self-hosted instance.
- A chat message can be used elsewhere: it opens the shopping list, the calendar, a new chore or a
  new expense with its text filled in, and nothing is saved before you confirm. The text stays in
  the browser tab and never enters the address. Nothing to do on a self-hosted instance.
- A new calendar entry takes date and time from its title as a suggestion you can remove. Nothing
  to do on a self-hosted instance.
- The expense form reads amount, shop and date from a receipt photo and applies them with one tap.
  Nothing to do on a self-hosted instance.
- The expense form points out an expense that is probably entered already: same amount and title,
  at most a day apart, with who paid it. Nothing to do on a self-hosted instance.
- An expense you pay about once a month without a fixed cost for it is offered as a new fixed cost;
  nothing is saved until you confirm. Nothing to do on a self-hosted instance.
- Imported expenses get a category from their description instead of "Other". Nothing to do on a
  self-hosted instance.
- First version of a native app for iPhone and Android in `apps/mobile`: sign-in, creating and
  joining a flat, inviting flatmates, start screen, shopping list, cleaning plan with new chores,
  and expenses with details, deleting, settling up and reminders. Every flatmate has one colour
  that marks their chores, items and expenses throughout the app, the same colour and letters as
  on the web. It looks like the web app: a white page with one colour surface per page, photos of
  things instead of icons, Mona Sans, and the green sign-in pages with the engraving. It is not in
  the app stores yet. Nothing to do on a self-hosted instance.
- An expense has an "Ask about it" button. It opens the flat chat with a line naming the expense
  already in the input, below anything typed before; nothing is sent by itself. Nothing to do on a
  self-hosted instance.
- When one person in the flat is clearly furthest behind on money (10 € or more, from three
  expenses on), the shopping list says that it would be their turn to pay, without an amount and
  without a notification. Nothing to do on a self-hosted instance.
- Fixed costs that leave out someone who moved in later are named in one row to whoever may change
  them. It shows each share before and after and takes them in from the next booking on; booked
  expenses stay as they are. Custom amounts are changed by hand. Nothing to do on a self-hosted
  instance.
- "I am going shopping" on the shopping list: one tap sends the others a push with the number of
  open items, so they can add what is missing. At most once per person every two hours; their
  shopping notification setting and quiet hours apply. Nothing to do on a self-hosted instance.
- An empty chore plan offers twelve usual chores to tick and create in one go. They start today,
  one per day, and the flatmates take turns. Nothing to do on a self-hosted instance.
- While every chore is assigned to the same person in a flat of two or more, the plan offers to
  divide them up. Nothing to do on a self-hosted instance.
- An overdue chore of a flatmate has a "Remind" button that sends them one push notification, at
  most once per chore and day for the whole flat. It respects their chore notification setting and
  quiet hours. Nothing to do on a self-hosted instance.
- A flat that is still alone three days after it was created gets a second and last reminder
  email (72 to 120 hours after creation, once per flat). Its button opens WhatsApp with the
  invitation text and a working invite link (a fresh one if the newest has expired), and a second
  button opens the flat. The same opt-out under onboarding emails applies. Nothing to do on a
  self-hosted instance.
- Once the first shopping item is saved, a member who is still alone in the flat sees one quiet
  line below the list saying flatmates can add items too, with the existing invite button. It
  never moves focus away from the add field, can be closed for good, and disappears when a second
  member joins. Nothing to do on a self-hosted instance.
- The invite step after creating a flat and the invite card on the home screen can show the
  invitation as a QR code, for flatmates who are in the same room. Nothing to do on a self-hosted
  instance.
- After sharing the invitation, the invite card says on which day that was and that nobody has
  joined yet. Nothing to do on a self-hosted instance.
- When the second person joins a flat and the first one has no push notifications, they get one
  email saying who moved in, with a button that opens the flat. Once per flat, with the same opt-out
  as the other setup emails. Nothing to do on a self-hosted instance.
- After saving your own absence, the plan asks whether your chores due in that time should go to
  flatmates, and shows who would take each. Nothing changes without that tap, and nothing is handed
  back afterwards. Nothing to do on a self-hosted instance.
- Once three chores have been overdue for a week or longer, the plan offers to start again: it
  shows new dates from today for everything overdue, the most frequent chores first, and moves them
  after a tap. Assignees stay and nothing counts as done. Nothing to do on a self-hosted instance.
- A chore note with two or more lines shows them as boxes to tick in the chore's sheet and in the
  completion dialog. The ticks are not saved and never block "Done". Nothing to do on a
  self-hosted instance.

### Changed

- The page behind an invitation link names who invites you and offers "Join the flat" as soon as
  it appears, without waiting or jumping, when you are not signed in yet. Nothing to do on a
  self-hosted instance.
- Pages no longer download the picture of the "page not found" screen in advance.
- The home page arrives with its content instead of grey placeholders that wait for the scripts. On
  a slow phone connection it is readable about five seconds earlier. Nothing to do on a self-hosted
  instance.
- The chat says when someone has joined the flat. Nothing to do on a self-hosted instance.
- Someone who taps "Join the flat" on an invitation without being signed in is in the flat right
  after signing up; the second tap on "Join as ..." is gone. The tap counts for an hour, and
  opening a link alone never adds anyone to a flat. Nothing to do on a self-hosted instance.
- Someone who signs up through an invitation no longer gets the welcome email about setting up a
  flat of their own. Nothing to do on a self-hosted instance.
- The home page shows open shopping items again, as one row with names and count. Nothing to do
  on a self-hosted instance.
- While you type, the shopping list searches everything the flat has bought, most frequent first,
  with the amount used last. Nothing to do on a self-hosted instance.
- From six open items on, the shopping list is ordered the way through a supermarket. Items added
  while the page is open join at the end, so nothing moves under your finger. Nothing to do on a
  self-hosted instance.
- A new chore is due today, not one interval later, as long as no chore of the flat was ever
  done. The date can still be changed.
- The app has a new design on every page. Home leads with your next task, Money with your balance
  as one large number, and everyday things are shown as photos. The five sections sit in a floating
  bar: Home, Plan, Shopping, Money, Chat, with the main action of each page next to it. Forms and
  details open as sheets from below, the settings are grouped anew, and dark mode was drawn
  separately. All data, links and API paths stay the same. Nothing to do on a self-hosted
  instance.
- The start page tells what flatmates did as stories and as posts with pictures: chores done, things
  bought, expenses paid and notices. Each can be answered in the chat, with words or one emoji.
- `activity` in the dashboard response only lists these entries. Edits and settings are still in
  the full activity log.
- The invite step after creating a flat leads with one button that sends the invitation: the
  share sheet where the device has one, WhatsApp otherwise. It says why flatmates are needed and
  previews the message they receive. Copying the link stays available below, and continuing
  without sending is a quiet "Invite later" until the link has been shared.
- The invite card on the home screen of a flat with one member leads with a large button that sends
  the invitation in one tap: the share sheet where the device has one, WhatsApp otherwise. Copying
  the link is always available right below. Nothing to do on a self-hosted instance.
- Someone who opens an invitation link without being signed in sees who invited them to which flat,
  one sentence about ManaWG and one large "Join the flat" button. It leads to the registration page
  with Google and email, and from there back to the invitation. Nothing to do on a self-hosted
  instance.
- On iPhone and iPad, the hint to install ManaWG and its steps now say why: reminders only arrive in
  the app on the home screen. Instances without push notifications show neither sentence.
- If you have a chore in the plan, the question about notifications now sits right below your tasks
  on the home page instead of at the very end.
- An overdue chore is mentioned once more about a week after it was due, together with your other
  chores. Before, the reminders stopped after the day after.
- Adding an expense while you are alone in the flat now says that it counts only for you and can be
  changed later, where nothing about the split was shown before.
- The home screen lists up to three chores nobody is assigned to that are due today or overdue,
  with a button to take one over, instead of saying that there is no chore. Members marked as away
  do not see them. Nothing to do on a self-hosted instance.
- Sign-in, sign-up, invitation, error and offline pages and the unsubscribe page look like the
  website: green ground, a headline in Newsreader, one white engraving and the engraved button.
  Secondary actions next to the main button are underlined words. Nothing to do on a self-hosted
  instance.
- The preview picture of a shared link shows the mark and wordmark with the house engraving rising
  from the lower edge, without words, so a square crop no longer cuts it. Nothing to do on a
  self-hosted instance.
- Every email has the same look as those pages: the green head with mark, wordmark and engraving,
  the title in Newsreader, and a white sheet with the engraved button. The auth emails of Supabase
  (code, confirmation, password reset, email change, password changed) were redrawn and no longer
  have a small heading above the text. On a self-hosted instance, apply the auth mail templates of
  Supabase again: the Docker setup takes them on its next start; with a hosted Supabase project,
  run `scripts/supabase-auth-templates.mjs` once.
- The monthly statement email shows each person named in a transfer with their coloured face, as the
  PDF and the print view do. Nothing to do on a self-hosted instance.
- The statement PDF and the print view are set in Mona Sans with coloured faces, and each PDF is
  made for the person who gets it: it says for whom it was made and shows their share. Nothing to do
  on a self-hosted instance.

### Fixed

- A token an agent receives through the MCP server's sign-in works only as a bearer token for the
  flat API. Copied into the browser's session cookie, it used to reach the account and auth routes
  too, including account deletion. Nothing to do on a self-hosted instance.
- The print view of the monthly statement no longer leaves a section heading alone at the bottom of
  a page; it moves to the next page together with its table. Nothing to do on a self-hosted
  instance.
- The statement PDF shows long names in the "From" column in full where the page has room. Nothing to
  do on a self-hosted instance.
- The mail with the sign-up or sign-in code fits a phone screen; the code used to make it wider than
  the screen. The Docker setup takes the new template on its next start; with a hosted Supabase
  project, run `scripts/supabase-auth-templates.mjs` once.
- Reloading the page while entering the emailed code keeps the code step, the name and the address
  for as long as the code works. Before, a phone that reloaded on the way back from the mail app
  started over. Nothing to do on a self-hosted instance.
- After dismissing the invite card, the home screen of a flat with one member still offers the
  invite button. Nothing to do on a self-hosted instance.
- "Next" on the keyboard creates the flat when only its name is asked. Nothing to do on a
  self-hosted instance.
- After signing in on the way to an invitation, the list of flats no longer flashes up. Nothing to
  do on a self-hosted instance.
- The shopping list reads more German packaging words as part of the amount: "2 Tüten Chips" is
  saved as "Chips" with the amount "2 Tüten", and the same goes for Becher, Kiste, Kasten, Tafel,
  Netz, Stange, Tube, Sack, Paket and Päckchen. When the packaging is the item itself, as in
  "20 Becher mit Deckel", the name stays whole. Nothing to do on a self-hosted instance.
- The Docker image installs the patched busybox packages (CVE-2026-124747) on amd64. Alpine has not
  published the patch for arm64 yet, so arm64 images keep the old version until it does.
- The hint to install ManaWG comes back after you have typed in a field, for example after signing
  in. It used to stay away until the next reload.
- The overview mailed after moving out, and the open balances in the move-out dialog, list the same
  payments as the Money page. In a chain of debts they could name amounts the app showed as settled,
  so somebody could pay twice.

### Self-hosting

- Pull the new image and `compose.yaml` and restart. `setup` applies the migration `0050` on start;
  it only widens the allowed values of the stored member language. The Docker setup takes the auth
  mail templates in all nine languages on its next start; with a hosted Supabase project, run
  `scripts/supabase-auth-templates.mjs` once.

## [0.4.0] - 2026-12-11

### Added

- Cleaning tasks can keep their weekday or day of the month (fixed schedule) instead of moving
  with a late completion, carry a short note on what counts as done, and have an effort level
  (1 to 3) that, together with how often a task comes round, weighs into who is next.
- A round of a cleaning task can be skipped, for example during holidays, without faking a
  completion. The task moves to its next date and the next person, and the activity log notes it.
- Expenses and fixed costs can be split by shares (weights 1 to 9 per person, for example by room
  size). Fixed costs keep the weights, so a changed amount is split again automatically.
- Chat notifications can be set to all messages, mentions only or off, and chore reminders can
  arrive the day before as well.
- A member who moves out gets one final email with their open balances per person, if they have
  an account and statement emails are on. The move-out dialog says so.
- The property-free analytics event `first_chore_completed` counts the first completed task on a
  plan.

### Changed

- The app runs on Node 24 LTS: Docker image, CI, devcontainer and `engines`. pnpm is 9.15.9.
- Two property-free analytics events measure the start of the funnel: `signup_started` (the
  sign-up form is shown, once per page session) and `first_shopping_item_added` (the first item on
  a loaded shopping list). The cookieless, no-properties setup is unchanged.

### Fixed

- Fixed costs created or moved through the API or MCP with a local-midnight time are stored at
  noon of their Berlin day, so the series no longer drifts off its day or skips a month.
- Resuming a fixed cost that a member paused no longer books every month it was paused. Only an
  automatic pause (a member moved out, or the split no longer adds up) keeps the due charge.
- Failed web pushes report the push service status code in error reports.
- Fixed costs are booked on their due day again. The daily run started before the stored time of
  day, so a fixed cost due today was only booked the next morning.
- Fix invitation sharing from solo lists and the welcome card on browsers that require a tap.
- Hide email invitations when mail is unavailable and report the degraded email feature in health checks.
- Turning push notifications on again after the server's VAPID key changed reused the old browser
  subscription, and the push service rejected every notification. The app now renews a
  subscription that was made with another key.
- A failed load on the cleaning plan and the pinboard shows only the error with its retry button,
  and load errors read as two sentences, in German, English and Spanish.
- The "This week" list on the home page notes that its times follow Berlin time when the device is
  in another time zone.

### Self-hosting

- Pull the new image and `compose.yaml` and restart. `setup` applies the migrations `0047`,
  `0048` and `0049` on start (new columns with defaults only); take a backup first
  (`./docker/backup.sh`). The image now uses Node 24; if you build it yourself, use Node 24 and
  pnpm 9.15.9. Without SMTP or Resend, email invitations are hidden and `/api/health` lists
  `email` under `degradedFeatures`.

## [0.3.1] - 2026-11-26

### Changed

- Opening an invitation that has expired, been revoked or been used up now tells you to ask the
  person who invited you for a new link, in German, English and Spanish, and still shows no flat or
  inviter details. A connection or server problem while checking the invitation keeps offering
  "Check again" instead of calling the link invalid.
- The **Docker** workflow checks the new-password rule against the GoTrue image in `compose.yaml`
  as its own step, "GoTrue password contract" (`./docker/smoke.sh password-contract`). It types
  passwords below and at the minimum, with emoji, into the reset form and fails when the form and
  GoTrue judge their length differently, or when GoTrue is not running.

### Fixed

- Discarding a new expense opened from a shortcut link could bring the empty form straight back
  on a slow phone. It now stays closed.
- After closing a new-expense form that a shortcut link opened (`?new=1`) by saving or by
  discarding, the system Back button no longer opens the empty form again. It goes to the page
  before the link. The same holds for links that prefill the form.
- In Safari, keyboard focus no longer drops to the page background after you complete a chore
  with the keyboard and the Undo notification goes away. It now moves to the page's main content.

### Self-hosting

- No manual step. Pull the `0.3.1` image and restart; there are no new database migrations and
  `compose.yaml` is unchanged.

## [0.3.0] - 2026-11-23

### Added

- Settings → Profile → Help links the frequently asked questions on manawg.com first, in German
  or English (Spanish readers get the English page), opening in a new tab. The report-by-email
  link follows it.
- Accounts without a flat can be deleted from the "Your flat" screen after sign-in, with the same
  confirmation as in the flat settings. After a completed deletion the start page confirms
  "Account deleted".
- While a flat has only one member, the Start card shows the current invitation link with a
  share button (the share sheet, or copying the link where there is none). When the newest link
  has expired, been used up or revoked, opening the card creates a fresh one, so a flat that is
  still alone never shows a dead link. "Remind me later" now hides the card for three days instead
  of seven. The card is gone within seconds of a second member joining, and every share checks
  the link with the server first.
- Self-hosted instances refuse passwords from known data breaches in Supabase Auth as well
  (`GOTRUE_PASSWORD_HIBP_ENABLED`), so direct calls to `/auth/v1` get the same check as the app's
  registration and password change. Pull the new `compose.yaml` and restart.
- The link preview of an invitation in WhatsApp, Signal, Telegram and other messengers names who
  invites to which flat ("Mika invites you to the flat “Lindenstraße”") and, once the flat has two
  members, how many are already in. Links that can no longer be used keep the generic preview.
- The Docker image takes `SENTRY_RELEASE`, `SENTRY_ORG` and `SENTRY_PROJECT` build arguments and
  a `sentry_auth_token` build secret. With them, error reports carry the release and point at the
  original source lines; the token is not stored in the image.
- The creator of a flat that is still alone a day after it was created gets one email with a
  button to invite flatmates. It goes out once per flat, between 24 and 72 hours after creation,
  from the daily maintenance job, in the member's language, and only to a confirmed address. Its
  unsubscribe link turns off setup tips by email for every flat of the account. Self-hosted
  instances apply the new column with the usual migrations on start.
- Members get a push when a new flatmate joins ("Mina joined Altbau"). It follows the
  noticeboard notification setting; the person who joined does not get it.
- Debtors get a push when an expense changes in amount, share or date ("your share 5.00 EUR to
  8.00 EUR") and when it is deleted. Edits to category, description or receipt stay quiet. The
  activity log shows the old and the new amount of an edit, and an edited expense shows "Edited" with
  the date of the edit in the details.
- The start page shows "New since your last visit": what other members added since you last had
  the page open, with their name first. The marker stays in this browser only and follows the
  server's clock. Without anything new, a single quiet line links to the activity list; without a
  marker (first visit, blocked storage) the heading stays neutral.
- Marking a task as done takes one tap and no confirm step. The toast has an Undo button that puts
  the task, its due date and its assignee back; it works for two minutes, as long as nobody has
  changed the task since, and it also removes a completion that is still waiting offline. A swap
  request closed by the completion opens again. With the keyboard, focus moves to Undo. Late
  tasks still ask first. Push notifications that were already sent are not withdrawn.
- Adding an expense is quicker: the amount comes right after the description, the category is a row
  of buttons instead of a drop-down, and a new expense starts on the category you used for the same
  description before (otherwise the last one you used). When the form opens with a description
  already filled in, the cursor is in the amount, and Enter there saves.
- After saving an expense, the confirmation says what it means for you, for example "You get €4.80
  back (Mina)" or "You owe Mina €10.00". The note that no money is transferred appears only for the
  first expense of a flat.
- Receipt scanning recognises Spanish text: with the interface in Spanish, the scanner loads the
  Spanish model as well, so `ñ` and accents are kept. Other languages do not download it.
- The self-hosting guide has tested nginx and Traefik reverse-proxy examples with the `.env` values,
  the headers and limits ManaWG needs from a proxy, and a check that the sign-in limit sees each
  visitor separately ([Reverse proxy examples](docs/self-hosting.md#reverse-proxy-examples)).
- While you are the only person in the flat, a short "invite flatmates" line stays on the Expenses
  tab, the empty shopping list and the empty cleaning rota. It disappears once someone joins.

### Changed

- An open flat tab sends one small "what changed" request every 30 seconds instead of one
  request per list, member roster and unread badge, and reloads only what changed. A list page
  that nobody else changes now costs at most two requests a minute. The chat checks every 8
  seconds while messages come in and slows to every 30 seconds after two quiet minutes; a new
  message, sending or typing speeds it up again. Self-hosted instances apply the new table and
  triggers with the usual migrations on start.
- The **Database** workflow runs the unit and database suites together with coverage and uploads
  the report as the `coverage` artifact. It fails when settle-up, ledger, payment or invite code
  drops below its measured coverage floor, and when any test skips itself although a database is
  set.
- A healthy `/api/health` answer may now be cached by a CDN or caching proxy for four minutes
  (`Cache-Control: public, s-maxage=240`), so an uptime monitor checking every minute no longer
  runs the health check each time. An unhealthy or rate-limited answer is still never cached, and
  an outage shows within five minutes. To always get a live answer, add a unique query parameter.
- The **Release production** workflow no longer needs Vercel. With the repository variable
  `PREVIEW_GATE` set to `database`, its Preview gate is the Preview database migration check and
  the new `PRODUCTION_DEPLOY_HOOK` secret deploys a self-hosted instance; `PREVIEW_GATE=on` keeps
  the Vercel Preview gate. The workflow checks gate and hook before it migrates anything, and
  still tags only after `/api/health` reports the new version. A misconfigured `PREVIEW_GATE`
  stops the release with an error that names the value it found. See the Releases section of
  `docs/development.md`, which also has the checklist, backup and rollback plan for a
  self-hosted release. `docs/database-recovery.md` explains how to restore the encrypted
  nightly backup.
- A page nobody has used for five minutes stops refreshing its lists, the chat and the unread
  count, even while it stays in front. The first click, key press or scroll refreshes it at once.
  A tab left open all day no longer sends thousands of requests to the server.
- While you are alone in the flat, the Start card's dismiss button reads "Remind me later" and
  hides it only for a week; with flatmates it stays hidden for good as before. Once a flatmate has
  joined and nothing has been entered yet, the card names them, links to "Add expense" and "Open
  shopping" and keeps the invite button.
- An invitation link that no longer works offers a "Copy message" button with a ready-made request for
  a new link to send to whoever invited you.
- Invitation links are valid for 14 days instead of 7. The invitation page, the invitation mail and
  the settings say so.
- Joining through an invitation takes one tap when your account already has a name: the button reads
  "Join as Mira", and "Change name" opens the name field. Creating a WG asks for the WG name only,
  with "You are Mira · change" for the name.
- The invitation page for visitors without an account says what ManaWG is for and how many
  flatmates are already in. The shared invitation text says what ManaWG is in one line.
- Opening the expense form from the shopping list now selects the category Groceries. For "Add as
  expense" on a single bought item, an earlier expense with the same description keeps its category.
- The balance card says "owes €5.00", "gets €12.00" or "settled" for each member instead of a
  signed number, and leaves the list out in a flat of two, where the heading already says it. The
  link to all reminders has a history icon; the bell stays for sending a reminder.
- The settle-up dialog opens at once and fills in the amounts as soon as they are checked. When the
  shares cover the whole balance it has one button, "Mark €10.00 as paid"; the cash option appears
  only when it would cover more. The notes sit under "Details", and more than three shares are
  collapsed.

### Fixed

- Text typed into the shopping list field right as the list or pantry finished loading could
  vanish, mostly in Safari. The field now keeps it.

- Moving focus with Tab in Safari no longer leaves the focused button or field hidden under the
  bottom bar when the smooth scroll to it stopped part way.

- The new-password form counts characters the way Supabase Auth does, so an emoji counts as one
  character. A password of four emoji is now rejected in the form with the minimum-length hint
  instead of being sent and refused by the server.
- After signing up, each step of creating or joining a flat ("Your flat", "Create a new flat",
  "Flat created") shows its own tab title and is announced to screen readers, instead of
  "Sign in". Reloading the "Flat created" step shows the invite link again instead of opening
  the flat.
- Creating a flat answers sooner: the response no longer waits for the activity-log entry, and
  the share code is checked by the database's unique index instead of a lookup before the write.
- Screen readers read a busy button by its label alone ("Saving…") instead of "Loading Saving…".
  Twenty buttons in chat, expenses, debts, import and the noticeboard showed a spinner that
  added its own name.
- The import instructions in the README no longer tell you to export from Tricount, which removed
  its export in version 8 (2024). Files exported from an earlier Tricount version still import.
- A taken name on the join page now moves focus to the name field even when the field was hidden.
- Going offline no longer puts a red error above the expenses, fixed costs, debts, pinboard or
  activity you were already looking at. The offline bar says it; the error only appears when nothing could
  be loaded or the server answered with an error.
- The structured data (JSON-LD) of the app now lists all supported interface languages instead
  of German only.
- Spanish shopping entries such as "2 kg de arroz" or "2 l de leche" no longer keep the "de" in the
  item name after a metric unit.
- The Settle Up import reads split amounts such as "1.234,56" correctly instead of as 1.23.
- A pause sent to the recurring-expenses collection endpoint pauses the template instead of moving
  its due date.
- Signing out with unsent offline changes still asks before discarding them when the last sync
  attempt fails.
- Editing an expense keeps what you typed when the member list refreshes in the background.
- Deleting a WG also removes the stored request replays that still held its text.
- A slow rate-limit service no longer holds the WG's write lock, so posts, comments, reactions and
  chat messages cannot stall the WG's other writes.
- Chat mentions notify only members whose `@name` is in the message, for new and edited messages.
- Absence entries in the activity log use one entity type. Migration `0044` converts older
  entries; the `setup` service applies it on start.
- The agent consent screen shows the host the authorization code is sent to, not the host the
  client declares for itself.
- The payment reminder mail no longer promises a one-click settlement; it asks to record the
  payment in the app.
- Failed post-commit steps when adding a shopping item, failed chore reminder dispatches and failed
  receipt scans are now reported with their cause instead of being dropped.

### Self-hosting

- Docker setups pull the `0.3.0` image and the new `compose.yaml` (password breach check in
  Supabase Auth) and restart; `setup` applies the migrations `0044`, `0045` and `0046` on start.
  Take a backup first (`./docker/backup.sh`).

## [0.2.0] - 2026-11-09

### Added

- Spanish (Español) as a third language: the interface, mails, push notifications, monthly
  statements and exports follow the device language or the choice in the profile settings.
  Migration 0043 allows the new value for the stored language. The Splitwise and Splid CSV
  importers also read Spanish column headers. Receipt scanning still recognises German and
  English text only.
- Import from Tricount and Settle Up (CSV) under *Expenses → Import*, next to Splitwise and Splid.
  Money transfers are marked as repayments like Splitwise payments, income entries and rows in other
  currencies than euros are listed as not imported. Needs a database migration (`0042`), which
  `setup` applies on start.

### Changed

- Quieter pushes: several shopping items added in a row replace one notification ("Mina added 3
  items to the shopping list") instead of buzzing each time, and a burst of chat messages from
  one person replaces the previous notification from that person without a new sound. Mentions,
  due chores and money pushes still alert. Chore reminders, assigned or not, arrive as one push per
  person and day ("Open for you: Bathroom, Trash (+1)") and only on the due day and the day after;
  the chore stays in "For you" and in the cleaning rota.
- The invitation page for visitors without an account names who invited them to which flat, offers
  Google next to *Create account* as the main action, and links to sign-in as a plain text link. A
  link that is expired, used up or wrong is reported before the sign-up instead of after it. A
  signed-out member who reopens a used-up link now sees that notice instead of being forwarded to
  their flat after signing in.
- The notice after a mail link that could not be used points to the *Code by email* tab, because
  the password from before the confirmation is discarded.
- Registration no longer asks for a password: enter your name and email address, then the 8-digit
  code from the mail on the same page. An address that already has an account is signed in by the
  code instead. A password stays optional and can be set under *Settings → Access*. The
  confirmation mail of such an account shows the code and no link, because opening the link
  would use up the code. Docker setups pick the new template up on
  start; with Supabase hosted, run `scripts/supabase-auth-templates.mjs --apply` again (see the
  self-hosting guide).
- The installed app's description and its "Join a flat" home-screen shortcut follow the device
  language instead of always being German. The PWA manifest is now served at
  `/manifest.webmanifest`.
- Links that open a new tab are announced as such by screen readers.

### Fixed

- A mail or Google link that failed during sign-up from an invitation no longer drops the
  invitation: after signing in on the page that follows, the visitor still lands on it.
- The English crash page labels its mail link "Report a problem by email", the wording the other
  error screens use.

### Self-hosting

- A Portainer template and a stack file for it: `portainer-template.json` and
  `docker/portainer/compose.yaml` run the Docker stack from Portainer without a shell, without
  `./docker/setup.sh` and without bind mounts ([Portainer](docs/self-hosting.md#portainer)). The
  normal `compose.yaml` is unchanged.
- Manual step only with Supabase hosted: run `scripts/supabase-auth-templates.mjs --apply` again,
  otherwise the sign-up code mail has no code. Docker setups need nothing beyond pulling the
  `0.2.0` image and restarting; `setup` applies the migrations `0042` and `0043` on start.

## [0.1.1] - 2026-11-05

### Fixed

- The data export calls its payment section "Cash payments", the name used on the expenses
  page. As "Settled payments" it showed 0 after shares had been marked as paid, which are listed
  with their expenses.
- The cleaning rota groups the tasks due within a week under "Next 7 days" instead of "This week",
  which also covered days of the following week.
- After confirming the email address, the page that asks for the password again explains why,
  instead of reading like a password reset.
- A new flat's only member no longer reads that they should reactivate a member who moved out
  before leaving; the danger zone now also mentions inviting someone.
- The sign-in page has "Sign in" as its browser tab title again instead of "Create or join a
  flat".
- A chat link ending in a closing bracket, such as a Wikipedia page "…_(disambiguation)", opens
  with the bracket instead of a page that does not exist.
- Screen readers announce the balances and expense tables of the monthly statement once each,
  instead of twice as regions with the same name.

### Self-hosting

- No manual step. Pull the `0.1.1` image and restart; there are no new database migrations.

## [0.1.0] - 2026-11-05

The first public release. From here on, every change that reaches app.manawg.com and the Docker
image is listed in this file.

### Added

- Expenses split evenly or by amount, balances, settle-up suggestions with as few transfers as
  possible, cash payments, payment reminders and recurring costs such as rent.
- A monthly statement page and mail with a PDF attached, and import from Splitwise or Splid (CSV)
  or from a screenshot, with text recognition in the browser.
- A cleaning rota that rotates chores by workload and skips flatmates who are away.
- Shopping list, household supplies, pinboard with comments and reactions, and chat.
- Calendar with recurring dates, reminders and an iCal feed.
- Push notifications, offline use with changes that sync later without duplicates, and English and
  German following the device language.
- Export of a WG as JSON or CSV, and account deletion.
- Self-hosting with Docker Compose: app, PostgreSQL, sign-in, image storage, a gateway with HTTPS
  and a mail catcher, plus backup and restore scripts.

### Self-hosting

- No manual step. The `setup` service applies all database migrations on start.

[0.8.0]: https://github.com/Abuarchiv/manawg/releases/tag/v0.8.0
[0.7.0]: https://github.com/Abuarchiv/manawg/releases/tag/v0.7.0
[0.6.0]: https://github.com/Abuarchiv/manawg/releases/tag/v0.6.0
[0.5.1]: https://github.com/Abuarchiv/manawg/releases/tag/v0.5.1
[0.5.0]: https://github.com/Abuarchiv/manawg/releases/tag/v0.5.0
[0.4.0]: https://github.com/Abuarchiv/manawg/releases/tag/v0.4.0
[0.3.1]: https://github.com/Abuarchiv/manawg/releases/tag/v0.3.1

[0.3.0]: https://github.com/Abuarchiv/manawg/releases/tag/v0.3.0
[0.2.0]: https://github.com/Abuarchiv/manawg/releases/tag/v0.2.0
[0.1.1]: https://github.com/Abuarchiv/manawg/releases/tag/v0.1.1
[0.1.0]: https://github.com/Abuarchiv/manawg/releases/tag/v0.1.0
