# wg-access-entry Specification

## Purpose
Make creating, joining and recovering access to a WG predictable.

## Requirements

### Requirement: Member limit counts active members

The member limit SHALL count only active members, evaluated under the WG row lock.

#### Scenario: Moved-out members
- **WHEN** a WG is at its limit including moved-out members
- **THEN** a new member SHALL be able to join if active members are below the limit

### Requirement: A new flat has a currency

Creating a WG SHALL accept a supported currency and default to EUR without one; an unsupported code SHALL be refused with `currency_invalid`. The form SHALL suggest a currency from the language and time zone, keep the choice in the start draft, and let the person change it.

#### Scenario: Unsupported code
- **WHEN** a create request names a code that is not supported
- **THEN** the server SHALL answer `currency_invalid` and create nothing

### Requirement: Sign-in and recovery are consistent

Signed-in users SHALL NOT see the sign-in callback error, and the parameter SHALL be removed from the URL. Signed-in users on an unusable reset link SHALL be offered to sign out and request a new link.

#### Scenario: Signed-in user on a sign-in callback error
- **WHEN** a signed-in user opens the sign-in page with a callback error parameter
- **THEN** the error SHALL NOT be shown and the parameter SHALL be removed from the URL

### Requirement: Rate limit and routes behave honestly

The WG-create rate limit SHALL be consumed only after the body and authentication are valid, with its own message. Public module routes SHALL return 404 for names such as `constructor` and `__proto__`.

#### Scenario: Invalid body
- **WHEN** a create request has an invalid body
- **THEN** no rate-limit budget SHALL be consumed

### Requirement: Invitation links and moved-out members are handled

A moved-out member opening a WG SHALL be sent to `/login` with `reason=moved_out` and an explanation. Pasting an invitation link or token SHALL be recognised; other text SHALL be refused as not an invitation link.

#### Scenario: Moved-out member
- **WHEN** a deactivated member opens the WG
- **THEN** the member SHALL see the moved-out notice instead of "no access"
