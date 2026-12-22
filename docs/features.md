# Using Papelito

What Papelito does, and how to try the sharing locally.

## The board

A board holds notes and todos, drawn as sticky notes. Press **+** to add one, and choose todo or note and open the look button beside it, a small sticky note with a brush showing the look so far, to pick the color, size, paper and frame (including four that say what a note means: urgent, idea, done and deadline) on one white panel as you write it. An open note has the same button and panel. Tap a note to open it, tick it to finish it (**Undo** is there for a few seconds), and find finished ones under **Done**. To delete a note, press the small bin at the bottom of its tile and confirm with the tick; **Undo** stays for a few seconds, and on a note that is someone else's the same button says leave. Light and dark mode are in the menu behind your photo, top right. If a save gets no answer, a small note at the bottom left turns coral with a **!**; open it to see each entry as a paper note with **Try again** (where repeating is safe), **Check** (to refresh and see whether it landed) and **Dismiss**. Saving never holds the screen: a new note closes its form at once and shows as a faded tile on the board until it is saved, and an edit shows the new text while it saves; if a save fails, the coral note offers **Recover draft**.

On a shared todo, the owner picks how the note looks and everyone sees the same.

Each note has an **Activity** section: who created, renamed, joined, started, finished or left it, and when. Everyone on the todo sees the same activity, including from before they joined, except that the addresses you invite are shown only to you.

A note can have **subtasks**, and those can have their own. A subtask is a todo like any other: it opens as a note, with its own description, comments, activity and due date. It shows as a line inside the note it belongs to and stays off the board unless you pin it. A note can be ticked done once all its subtasks are. Everyone on a note is on everything under it. You can also invite someone to a single subtask: they see it and what is under it, and nothing above it.

The open board's **name** is in the header, and can include emoji. On a phone the logo is also the new-note button: it shows a plus, which turns into a smile while the note is being written. Touching or hovering it brings out your boards as small cork boards with their notes pinned on. On a phone they open as a large card in the middle of the screen over a dimmed page, and stay until you pick a board, touch outside the card or press Escape.

A note's **title** keeps its normal size. On a narrow screen, when its longest word would not fit, the title shrinks just enough for that word to fit, down to a small floor; only a word that still does not fit, such as an address, is broken in the middle.

Any todo or subtask can be **assigned** to one or more of the people on it, or to nobody. Assigning doesn't lock it: anyone on it can still tick it done.

Everyone on a note can **comment** on it, in the same timeline as the activity. New comments notify the others in the app, grouped per note, and by email once until they have looked. Displayed emoji use colored drawings by [OpenMoji](https://openmoji.org) (CC BY-SA 4.0, see `public/emoji/LICENSE.txt`); editable fields retain the original text.

## Search and filters

One button in the board's header, with a magnifier and filter lines on it, opens a small cork board with a search field and the filters. Press **Ctrl** or **Cmd** and **K** to open it from the keyboard. It looks through every card you can see, on every board, in titles and descriptions, including done cards and subtasks. Words can be in any order, and case, accents and the Arabic letter variants are ignored. The best few matches are listed as small notes with their frame, status and board name, and **See all** opens the full results.

When a board is open, a toggle in the field narrows the search to that board; it names the board. The three filter buttons (status, who made it, who it is for) each open their choices in place, and close again when you move away. A dot on the search button says a board filter is on.

The results page is at `/search`. All matches sit on one board, drawn like the notes on a board, with a strip of tape naming each one's board. It has filters of its own, apart from the board's, and its address holds the words and where to look, so a search can be bookmarked.

## Shared boards

A board can be **shared**. Open a board's panel (click its title, or the people on it) and use the **Sharing** tab: invite someone by email or with a reusable link, and the board becomes shared. Everyone on it sees its notes together, with the people hanging as name tags above them: the owner first (crown), admins with a shield, and you in a warmer paper.

- **Roles.** The owner and **admins** can invite and remove people, turn the invite link on, replace it or turn it off, rename and restyle the board, and choose the options below. Admins are made and unmade in the members list. **Members** can add, change and remove their own notes and use the board. Anyone but the owner can **leave** the board. Removing someone or turning off a link ends access that came only from the board.
- **Notes on a shared board.** A new note made on the board is on it right away. An existing note you own or are on can be added from its **Boards** button, after a warning that everyone on the board will see it and what is under it. Taking a note off a board is for its owner and the board's owner and admins. Only a note's owner deletes it.
- **Access is the board's.** People get a note through the board, not through the todo's own people: nobody is added to the note, its status and activity are unchanged, and nobody is notified about it for being on the board. They are shown among the note's people (marked "from the board", with no remove button) and a todo can be assigned to any of them. When a note leaves the board, or a person leaves it, they come off the note's people and their assignment of it is cleared, unless they are on the note another way; whoever had access some other way keeps it. A note can also stay on your own boards.
- **Order and looks.** Owners and admins can turn on **Same order for everyone** and **Same frames and sizes for everyone**, both off by default. With the first, pins and the custom order are the board's, and pinning shows in the note's activity. With the second, frames and sizes are the board's, and a new note starts with the ones it was made with. Turning an option off brings back everyone's own order or looks. Sort choice and filters are always your own, and a note's color and paper are always the note's.

## Sharing a todo

Open one of your todos and click your photo under the description. The photos there are everyone on the todo. There are two ways to add people, and you can use both on the same todo:

- **Invite by email.** Type one or more Google addresses. Each gets their own invitation, which only that address can accept.
- **Invite link.** Press **Create link** and send it to whoever you like. Anyone with it can join until you press **Turn off**. It is shown once; **Get a new link** replaces it.

Everyone on a todo can see each other's names, edit the description, and tick it done or reopen it. Only the owner renames or deletes it, and adds or removes people. Someone you remove can't come back through the link, only through a new invite. Anyone else can **Leave** by themselves.

To try it locally you need two or three Google accounts (added as test users on the OAuth consent screen):

1. Sign in as the first account and create a todo with the **+** button. Open it, click your photo, then **Create link**, and copy the link.
2. Open the link in a private window, press **Continue with Google** and sign in as the second account.
3. Press **Accept**. The todo appears in the second account's list, and their name appears in the first.
4. Keep both windows open and open the todo in both. Press **Start**, edit the description, or tick the todo as done in one, and the other updates by itself.
5. As the first account, click your photo and remove the second. The todo leaves their list, and if they have it open they see that it isn't available.
