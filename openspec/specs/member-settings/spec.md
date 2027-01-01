# member-settings Specification

## Purpose
Keep profile, member management and notification settings clear and durable.

## Requirements

### Requirement: Members and admins rename members

A member SHALL be able to rename themselves and an admin SHALL be able to rename any active member; others SHALL receive `403 not_owner`, and renaming a moved-out member SHALL answer `409 member_deactivated`. Names SHALL be unique case-insensitively among active members (`409 name_taken`); a moved-out member holding the requested name SHALL be renamed to a numbered name ("Name (2)") instead of blocking it. The change SHALL be audited as `member.renamed`. The members list SHALL show admin badges.

#### Scenario: Name taken
- **WHEN** a member renames to the name of another active member in another case
- **THEN** the server SHALL answer `409 name_taken`

#### Scenario: Name held by a moved-out member
- **WHEN** a member renames to a name a moved-out member holds
- **THEN** the rename SHALL succeed and the moved-out member SHALL become "Name (2)"

### Requirement: Push opt-out is respected

Turning push off on a device SHALL set a local opt-out that survives sign-out and prevents automatic resubscription until the member turns push on again. The settings SHALL show when push is not active on this device or blocked by the browser. An endpoint owned by another account SHALL be replaced by a fresh subscription.

#### Scenario: Sign out and back in
- **WHEN** a member opted out, signs out and signs in
- **THEN** push SHALL stay off

### Requirement: Quiet hours are explained

Quiet hours SHALL follow the flat's time zone, SHALL explain urgent exceptions and SHALL reject equal start and end.

#### Scenario: Equal start and end
- **WHEN** a member picks the same hour as start and end of the quiet hours
- **THEN** the settings SHALL reject it and explain why

### Requirement: Images are converted and queues confirmed

HEIC/HEIF and large photos SHALL be converted to JPEG (at most 2048 px) before upload; undecodable HEIC SHALL be refused with a message. Uploads SHALL time out after 60 seconds and stop on permanent 4xx errors. Discarding queued offline actions SHALL require confirmation and remove the pending image.

#### Scenario: Discard
- **WHEN** a member discards the queue
- **THEN** a confirmation with a summary SHALL appear first

### Requirement: Members choose their language

The profile settings SHALL offer a language choice between every language of the register and "System", the languages shown in their own language. "System" SHALL clear the stored choice so the device language decides again, and it SHALL be selected while no choice is stored. The account language for push and mail SHALL follow the language shown, also when it was chosen while signed out or could not be saved at first. The choice SHALL be disabled while offline. Changing it SHALL apply to the whole app after a reload.

#### Scenario: Switch to English in settings
- **WHEN** a member selects "English" in the profile settings
- **THEN** the app SHALL reload in English and the settings SHALL show "English" as selected

#### Scenario: Offline
- **WHEN** the device is offline
- **THEN** the language choice SHALL be disabled with the offline hint

#### Scenario: Back to the device language
- **WHEN** a member who chose "English" on a German device selects "System"
- **THEN** the stored choice SHALL be cleared and the app SHALL reload in German

### Requirement: The admin chooses the flat's currency

The settings SHALL show the flat's currency and that entered amounts keep theirs. Only an admin SHALL be able to change it, to a supported currency; the change SHALL be audited with the old and new code and SHALL NOT alter any stored amount.

#### Scenario: Member without admin rights
- **WHEN** a member who is not an admin opens the settings
- **THEN** the currency SHALL be shown without a way to change it

#### Scenario: Admin changes the currency
- **WHEN** the admin changes a flat from EUR to CHF
- **THEN** new entries SHALL default to CHF and existing ones SHALL stay in EUR
