# ink-emoji Specification

## Purpose
Gives the emoji people use most on their notes a hand-drawn look that belongs on paper, from a fixed set, without changing the text that is stored.

## Requirements

### Requirement: Drawn emoji set
The system SHALL draw these 48 emoji in OpenMoji's color style: 👍 👎 👌 👏 🙏 💪 🤝 👀 ✅ ❓ ❗ 💯 🙂 😄 😂 🤣 😅 😍 😎 🤔 😮 😕 😢 😡 🥳 😴 ❤️ 🎉 🔥 ⭐ 📅 ⏰ 📍 💡 💰 🛒 🏠 🚗 ✈️ 🏖️ 📞 💻 📚 🍕 ☕ 🎂 🎁 🐶. Any other emoji SHALL be shown as the device draws it.

#### Scenario: In the set
- **WHEN** a comment contains 🎉
- **THEN** it is shown as the drawn party popper, in color

#### Scenario: Outside the set
- **WHEN** a comment contains 🦖
- **THEN** it is shown as the device's own emoji

#### Scenario: Assistive technology
- **WHEN** a screen reader reads text containing a drawn emoji
- **THEN** the emoji is announced

### Requirement: Where emoji are drawn
The system SHALL draw the set's emoji in comments, in todo titles on the board and on the todo screen, and in descriptions. It MUST NOT change what is stored: the text keeps the ordinary emoji characters.

#### Scenario: Title on the board
- **WHEN** a todo is titled "pack for ✈️"
- **THEN** its note shows the drawn plane

#### Scenario: Editing
- **WHEN** a user edits a description that contains 🏠
- **THEN** the field contains the ordinary 🏠 character, and saving without changes leaves the description unchanged

### Requirement: Emoji picker
The system SHALL offer a picker with the drawn emoji wherever a comment, a todo's title or a description is written: the new comment input, a comment being edited, and the fields for creating and editing a todo. Choosing one SHALL insert it at the cursor in that field. The picker SHALL be usable with a keyboard and fit a 375 pixel wide screen.

#### Scenario: Insert in the middle
- **WHEN** a user places the cursor between two words and picks 🍕
- **THEN** 🍕 is inserted there and the rest of the text is unchanged

#### Scenario: Title of a new todo
- **WHEN** a user writing a new todo opens the picker beside the title and picks 🎂
- **THEN** 🎂 is inserted in the title

#### Scenario: Editing a comment
- **WHEN** a user edits their comment
- **THEN** a picker is available for that field

#### Scenario: Keyboard
- **WHEN** a user opens the picker with the keyboard and presses Escape
- **THEN** the picker closes, focus returns to the input and the todo stays open
