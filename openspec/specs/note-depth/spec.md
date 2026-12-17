# note-depth Specification

## Purpose
How a note on the board lifts when it is touched: a drop shadow lit from one side, visible in both color modes, without animation when motion is reduced.

## Requirements

### Requirement: Notes lift with a drop shadow when touched
A note on the board SHALL throw a drop shadow straight down from the middle of its bottom edge, sharp close to the note and softer and wider farther away, while it is hovered, focused with the keyboard or carried for dragging, and SHALL return to its resting shadow afterward. The shadow SHALL NOT change the note's color, paper pattern, frame or sticker, and a note at rest SHALL look as it does today.

#### Scenario: Hover
- **WHEN** Alaa rests the pointer on a note
- **THEN** a drop shadow appears below it, centered, as wide as the note and a little beyond and deep, as if it is raised, and not showing above it, sharper near the edge and softer farther out

#### Scenario: Carrying
- **WHEN** Alaa picks a note up to move it
- **THEN** the note she carries shows the drop shadow

#### Scenario: Leaving
- **WHEN** the pointer leaves the note
- **THEN** it returns to its resting shadow

### Requirement: The lift does not animate when motion is reduced
The change of shadow SHALL NOT be animated when the device asks for reduced motion.

#### Scenario: Reduced motion
- **WHEN** the device asks for reduced motion and Alaa hovers a note
- **THEN** the drop shadow appears at once, with no transition

### Requirement: The shadow stays visible in both modes
The drop shadow SHALL be visible on the board in both Light and Dark mode.

#### Scenario: Dark mode
- **WHEN** Alaa switches to Dark mode and hovers a note
- **THEN** the drop shadow is visible against the dark board
