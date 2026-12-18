# notifications Specification

## Purpose

Tells each person on a shared todo about the things the other person did that matter to them, in the app and, for the events worth interrupting for, by email.

## Requirements

### Requirement: Never notify the actor
The system MUST NOT create a notification for the user whose action caused the event.

#### Scenario: Own action
- **WHEN** a user marks a shared todo as done
- **THEN** that user receives no notification about it

#### Scenario: Unshared todo
- **WHEN** a user completes, reopens or deletes a todo that has no members
- **THEN** no notification is created

### Requirement: Description edits are silent
The system MUST NOT create a notification when anyone edits a todo's description, title, due date, color or paper.

#### Scenario: Description edited
- **WHEN** a member changes the description of a shared todo
- **THEN** no notification is created for anyone

#### Scenario: Look changed
- **WHEN** the owner changes the color or paper of a shared todo
- **THEN** no notification is created for anyone

### Requirement: Notifications outlive the todo
A notification SHALL keep the todo's title and the actor's name as they were when the event happened, and SHALL remain readable after the todo is deleted or the reader loses access to it.

#### Scenario: After deletion
- **WHEN** a user reads a notification about a todo that has since been deleted
- **THEN** it still shows the title and who acted

#### Scenario: Renamed later
- **WHEN** the owner renames a todo after a notification was created
- **THEN** the existing notification shows the earlier title

### Requirement: Notifications are private
A notification MUST be readable only by the user it is addressed to. That user SHALL be able to mark it read and MUST NOT be able to create notifications or change their content. This MUST hold for direct requests to the backend as well as through the UI.

#### Scenario: Another user's notification
- **WHEN** user B requests or tries to mark read a notification addressed to user A
- **THEN** nothing is returned or changed

#### Scenario: Forged notification
- **WHEN** a user sends a direct request to create a notification
- **THEN** it is refused

### Requirement: In-app notifications
The system SHALL show a signed-in user their unread count and a list of their notifications, newest first, and SHALL mark their notifications as read when they open the list. Notifications that were unread when the list was opened stay highlighted until it is closed.

#### Scenario: Arrives while the app is open
- **WHEN** a notification is created for a user who has the app open
- **THEN** a toast appears and the unread count increases within a few seconds, without a reload

#### Scenario: Arrives while the app is closed
- **WHEN** a user opens the app after notifications were created for them
- **THEN** the unread count includes them and they appear in the list

#### Scenario: Opening the list
- **WHEN** the user opens the notification list while they have unread notifications
- **THEN** the unread count becomes zero and stays zero after a reload, and those notifications are highlighted until the list is closed

### Requirement: Delayed email
The system SHALL send a scheduled notification email to the addressee's verified address no sooner than 30 seconds after the event. The email names the actor, the event and the todo's title, links to that todo's screen, and SHALL show the todo's description, due date and subtasks as they are when it is sent, shortened where they are long. Comment text appears only in comment emails. Attachments MUST NOT appear.

#### Scenario: Still true after the delay
- **WHEN** a member marks a todo done and it is still done, and the owner's notification unread, 30 seconds later
- **THEN** the owner is sent one email, whose link opens that todo

#### Scenario: Before the delay has passed
- **WHEN** the sender runs less than 30 seconds after the event
- **THEN** no email is sent for it

#### Scenario: Assigned with details
- **WHEN** Mia is emailed that Lena gave them "book flights", which has a description, a due date and two subtasks, one done
- **THEN** the email shows the description, the due date and both subtasks with their ticks

### Requirement: Stale emails are dropped
The system MUST NOT send a scheduled email if, when it becomes due, the event no longer holds, the addressee is no longer involved in the todo, or the notification has been read. A later event that does not undo or repeat the emailed one MUST NOT cancel the email.

#### Scenario: Done then undone
- **WHEN** a todo is marked done and reopened before the email is due
- **THEN** no "done" email is sent

#### Scenario: Flapping
- **WHEN** a todo is marked done, reopened and marked done again within the delay
- **THEN** at most one "done" email is sent, for the latest event

#### Scenario: Reopened then finished
- **WHEN** the owner reopens a todo and it is marked done again before the email is due
- **THEN** no "reopened" email is sent

#### Scenario: Access ended
- **WHEN** the addressee is removed, leaves, or the todo is deleted before an email about it is due
- **THEN** that email is not sent

#### Scenario: Already read
- **WHEN** the addressee reads the notification in the app before the email is due
- **THEN** no email is sent

#### Scenario: Unrelated later event
- **WHEN** Sam marks a todo done and, before the owner's email is due, Mia joins the todo and the owner is notified of that
- **THEN** the "Sam finished" email is still sent

### Requirement: Email failures are isolated
A failure to send an email MUST NOT affect the action that caused it or the in-app notification. The system SHALL retry a failed email a bounded number of times and MUST NOT send the same email twice because the sender ran concurrently.

#### Scenario: Mail server unavailable
- **WHEN** the mail server cannot be reached
- **THEN** the todo change and in-app notification stand, and the email is retried on a later run

#### Scenario: Repeated failure
- **WHEN** an email has failed five times
- **THEN** it is no longer retried

#### Scenario: Overlapping runs
- **WHEN** two sender runs start at the same time
- **THEN** each due email is sent once

### Requirement: Activity notifications
When a shared todo is started, marked done or reopened, the system SHALL give the owner and every current member except the actor an in-app notification naming the actor. It SHALL additionally schedule an email to the owner when a member marks it done, and to each member when the owner reopens it. No other activity schedules an email.

#### Scenario: A member starts it
- **WHEN** Sam starts a todo owned by Alice with members Sam and Mia
- **THEN** Alice and Mia each receive an in-app notification and no email

#### Scenario: A member finishes it
- **WHEN** Sam marks that todo done
- **THEN** Alice receives an in-app notification and an email is scheduled for her, and Mia receives an in-app notification only

#### Scenario: The owner finishes it
- **WHEN** Alice marks that todo done
- **THEN** Sam and Mia each receive an in-app notification and no email

#### Scenario: A member reopens it
- **WHEN** Mia reopens that todo
- **THEN** Alice and Sam each receive an in-app notification and no email

#### Scenario: The owner reopens it
- **WHEN** Alice reopens that todo
- **THEN** Sam and Mia each receive an in-app notification and an email is scheduled for each

### Requirement: Membership notifications
The system SHALL notify in the app, without email, the owner and existing members when someone joins, the owner when a member leaves, a member when the owner removes them, and every member when the owner deletes the todo. A rejected email invite SHALL notify the owner in the app and by email.

#### Scenario: Someone joins
- **WHEN** Sam joins a todo owned by Alice that Mia is already a member of
- **THEN** Alice and Mia each receive an in-app notification naming Sam

#### Scenario: Someone leaves
- **WHEN** Sam leaves that todo
- **THEN** Alice receives an in-app notification and Mia receives nothing

#### Scenario: Someone is removed
- **WHEN** Alice removes Sam
- **THEN** Sam receives one in-app notification saying they no longer have access, and Mia receives nothing

#### Scenario: Deleted
- **WHEN** Alice deletes a todo with members Sam and Mia
- **THEN** Sam and Mia each receive one in-app notification saying it was deleted

#### Scenario: Invite rejected
- **WHEN** an invited person rejects their invite for the first time
- **THEN** the owner receives an in-app notification and an email is scheduled

#### Scenario: Link rejected
- **WHEN** a user rejects an invite link
- **THEN** no notification is created

#### Scenario: Pending invite withdrawn
- **WHEN** the owner withdraws an invite nobody has accepted
- **THEN** no notification is created

### Requirement: Notifications open their todo
The system SHALL let a user open the todo a notification is about by selecting that notification in the list. A notification whose todo has been deleted MUST NOT be offered as a link.

#### Scenario: Todo still exists
- **WHEN** a user selects "Sam finished “book the flights”"
- **THEN** the notification list closes and that todo's screen opens

#### Scenario: Todo was deleted
- **WHEN** a user reads a notification about a deleted todo
- **THEN** it is shown as text and selecting it does nothing

#### Scenario: Access has ended
- **WHEN** a user selects a notification about a todo they can no longer read
- **THEN** they see the "not available" screen

### Requirement: Undone completions
When a completion is undone, the system SHALL remove the notifications that completion created, cancel any email it scheduled that has not been sent, and MUST NOT create a "reopened" notification or email.

#### Scenario: Member undoes
- **WHEN** Sam marks a shared todo done and undoes it
- **THEN** "Sam finished" is no longer in anyone's notification list, the owner is sent no email, and nobody is told it was reopened

#### Scenario: Owner undoes
- **WHEN** the owner marks a shared todo done and undoes it
- **THEN** no member receives a "reopened" email

#### Scenario: Earlier notifications
- **WHEN** a completion is undone on a todo that has older notifications
- **THEN** the older notifications are unaffected

### Requirement: Comment notifications
When someone comments on a todo, the system SHALL notify the owner and every current member except the author in the app. A recipient SHALL have at most one unread comment notification per todo, which states how many comments it covers and who wrote them.

#### Scenario: First comment
- **WHEN** Sam comments on a todo shared by Lena with Sam and Mia
- **THEN** Lena and Mia are each notified that Sam commented, and Sam is not notified

#### Scenario: More comments before reading
- **WHEN** Sam and then Mia comment again before Lena has read the notification
- **THEN** Lena still has one notification for that todo, reading that Sam and Mia left 3 comments, and it moves to the top of the list

#### Scenario: After reading
- **WHEN** Lena has read the notification and Sam comments again
- **THEN** Lena gets a new notification that counts only the new comment

#### Scenario: Comment deleted
- **WHEN** the only comment an unread notification covers is deleted
- **THEN** the notification is removed

#### Scenario: Edits are silent
- **WHEN** an author edits a comment
- **THEN** no notification is created or changed

#### Scenario: App is open
- **WHEN** a comment is added to a notification the recipient already has unread, while they have the app open
- **THEN** a toast appears with the updated text, without a reload

### Requirement: Opening a todo reads its comment notification
The system SHALL mark a user's comment notification for a todo as read when the user has that todo's screen open and visible, including for comments that arrive while it is open.

#### Scenario: Opened from the board
- **WHEN** Lena has an unread comment notification for a todo and opens that todo from the board
- **THEN** the notification becomes read, without Lena opening the notification list

#### Scenario: Arrives while looking
- **WHEN** Lena has the todo open in a visible tab and Sam comments
- **THEN** Lena's notification for it becomes read

#### Scenario: Tab in the background
- **WHEN** Lena has the todo open in a hidden tab and Sam comments
- **THEN** the notification stays unread until Lena returns to the tab

### Requirement: Comment emails
The system SHALL email a recipient about new comments once per unread comment notification: scheduled 30 seconds after the first comment it covers, stating who commented and how many comments there are when it is sent, and showing the text of up to the three latest of those comments that still exist, shortened where they are long. Further comments MUST NOT schedule another email until the recipient has read the notification.

#### Scenario: Burst
- **WHEN** Sam posts two comments twelve seconds apart and Lena reads neither
- **THEN** Lena is sent one email saying Sam left 2 comments on the todo, showing both, linking to the todo

#### Scenario: Already emailed
- **WHEN** Lena has been emailed about comments on a todo, has not read them, and Mia comments
- **THEN** no further email is sent to Lena

#### Scenario: Re-armed
- **WHEN** Lena opens the todo and Sam comments again an hour later
- **THEN** Lena is sent a new email

#### Scenario: Read in time
- **WHEN** Lena opens the todo within 30 seconds of Sam's comment
- **THEN** no email is sent

#### Scenario: Deleted in time
- **WHEN** Sam deletes their only comment before the email is due
- **THEN** no email is sent

#### Scenario: Access ended
- **WHEN** Lena leaves the todo before the email is due
- **THEN** no email is sent

#### Scenario: One of them deleted
- **WHEN** Sam posts two comments and deletes the first before the email is due
- **THEN** the email shows only the second

### Requirement: Subtask notifications
When a subtask is added, the system SHALL give everyone on its parent except the person who added it an in-app notification. Marking a subtask done or reopening it SHALL notify everyone else on it in the app. Marking it done SHALL additionally schedule an email to the subtask's owner and to the owner of its direct parent, one per person and never to the actor. Adding and reopening schedule no email.

#### Scenario: A subtask is added
- **WHEN** Sam adds "book flights" to a todo owned by Alice with members Sam and Mia
- **THEN** Alice and Mia each receive an in-app notification naming Sam and "book flights", and no email

#### Scenario: A subtask is finished
- **WHEN** Sam marks "book flights" done
- **THEN** everyone else on it receives an in-app notification, and an email is scheduled for Alice, who owns the parent

#### Scenario: Someone else's subtask is finished
- **WHEN** Mia marks done a subtask that Sam added to Alice's todo
- **THEN** an email is scheduled for Sam and one for Alice, and none for Mia

#### Scenario: Creator owns the parent too
- **WHEN** Sam marks done a subtask that Alice added to her own todo
- **THEN** Alice is sent one email

#### Scenario: Unticked in time
- **WHEN** a subtask is marked done and reopened before the email is due
- **THEN** no email is sent

#### Scenario: Reopened
- **WHEN** anyone reopens a done subtask
- **THEN** no email is scheduled

### Requirement: Attachment notifications
When something is attached to a todo or subtask, the system SHALL give everyone on it except the person who attached it an in-app notification naming that person and the todo. The notification MUST NOT contain the attachment's name or address. No email is scheduled, and removing an attachment notifies nobody.

#### Scenario: Attached
- **WHEN** Sam attaches "Budget 2027" to a todo owned by Alice with members Sam and Mia
- **THEN** Alice and Mia are each notified that Sam attached a file to the todo, without the file's name, and no email is scheduled

#### Scenario: Removed
- **WHEN** Sam removes it
- **THEN** nobody is notified

### Requirement: Email actions
Each notification email SHALL offer actions that open the app at the relevant todo with that step ready. Opening a link MUST NOT change anything: a change of status SHALL happen only after the person confirms in the app. An action MUST survive signing in first.

#### Scenario: Actions per email
- **WHEN** a notification email is delivered
- **THEN** its actions are: assigned "Take a look" and "Start it"; done "Take a look" and "Reopen"; subtask done "See what's left" on the parent; reopened "Open todo" and "Mark done"; comments "Reply"; invite declined "Invite someone else"

#### Scenario: Reopen from an email
- **WHEN** Lena follows Reopen in the email saying Sam finished "book venue"
- **THEN** the todo opens asking whether to reopen it, and it stays done until Lena confirms

#### Scenario: Reply
- **WHEN** Lena follows Reply in a comment email
- **THEN** the todo opens with the comment box focused

#### Scenario: Signed out
- **WHEN** Mia follows Start it while signed out and then signs in
- **THEN** the todo opens asking whether to start it

#### Scenario: No longer applies
- **WHEN** Lena follows Reopen and the todo has already been reopened
- **THEN** the todo opens without asking anything

#### Scenario: A scanner follows the links
- **WHEN** a mail scanner requests every link in a notification email
- **THEN** no todo, invite or assignment has changed

### Requirement: Notification list presentation
The notification list SHALL group notifications into Today and Earlier by the viewer's local date. Each entry SHALL show who did it, what they did, the todo's title and how long ago, and unread entries SHALL be marked by more than color. The list SHALL open as a sheet from the bottom on a small screen.

#### Scenario: Grouped
- **WHEN** Lena was notified once this morning and once last week, and opens the list
- **THEN** the first is under Today and the second under Earlier

#### Scenario: Unread
- **WHEN** an entry was unread when the list was opened
- **THEN** it shows a dot and is announced as new until the list is closed

#### Scenario: On a phone
- **WHEN** a user opens the list at 375 pixels wide
- **THEN** it opens from the bottom of the screen without horizontal scrolling

### Requirement: Comment preview in the list
An entry about comments SHALL show the start of the latest comment by someone else on that todo, when the viewer can still read it. It MUST NOT show text the viewer can no longer read.

#### Scenario: A comment
- **WHEN** Mia comments "is friday ok?" on a todo Lena is on and Lena opens the list
- **THEN** the entry shows "is friday ok?"

#### Scenario: Deleted since
- **WHEN** Mia deletes that comment before Lena opens the list
- **THEN** its text is not shown

#### Scenario: Access ended
- **WHEN** Lena is no longer on the todo
- **THEN** no text from its comments is shown

### Requirement: Photo of who acted
A notification in the list SHALL show the photo of the person who acted when the viewer can see exactly one person by that name, and their initial otherwise.

#### Scenario: Someone on a shared todo
- **WHEN** Sam, who has a photo, comments on a todo shared with Lena
- **THEN** the notification in Lena's list shows Sam's photo

### Requirement: Respond to invitation notifications
The system SHALL offer eligible recipients clearly labeled actions to accept or decline pending board and todo invitations in their notifications. A todo decline SHALL require confirmation. Failure SHALL be communicated without falsely presenting a successful response.

#### Scenario: Accept an invitation
- **WHEN** an eligible recipient accepts an available invitation from its notification
- **THEN** they join the board or todo and the notification no longer offers the response actions

#### Scenario: Cancel todo rejection
- **WHEN** a recipient chooses to decline a todo invitation and cancels confirmation
- **THEN** the invitation remains available to accept or decline

#### Scenario: Failed response
- **WHEN** a response cannot be saved
- **THEN** the recipient sees an error and is not told that the response succeeded

#### Scenario: Settled or unauthorized invitation
- **WHEN** an account attempts to respond to an invitation it cannot accept or one that is no longer pending
- **THEN** it does not gain access or change the invitation
