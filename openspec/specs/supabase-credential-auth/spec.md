# supabase-credential-auth Specification

## Purpose
Give email sign-up its own registration page, keep the visitor's intent across sign-in and registration, and offer a way out when the confirmation mail does not arrive.

## Requirements

### Requirement: Dedicated registration page

The system SHALL provide a public registration page at `/signup` that offers Google (when configured) and registration with name and e-mail address, confirmed by a mailed code. No password is chosen there; one can be set later under Settings > Access. Signed-in visitors SHALL be redirected to the start flow instead of seeing the form.

#### Scenario: New visitor registers with e-mail

- **WHEN** a visitor submits a name and a valid e-mail address
- **THEN** the system mails a code and asks for it, without presenting the visitor as signed in before the code is confirmed

#### Scenario: Signed-in visitor opens the page

- **WHEN** a visitor with a valid session opens `/signup`
- **THEN** the system redirects to `/login` with the validated intent

### Requirement: Intent survives moving between sign-in and registration

The system SHALL carry only a validated create/join intent (`action=create` or a safe `next` path; an invitation travels as `next=/invite/<token>`) between `/login` and `/signup` and through e-mail confirmation. Unknown query parameters, absolute URLs, and `/login` or `/signup` as `next` target MUST NOT be forwarded.

#### Scenario: Join intent from an invitation

- **WHEN** a visitor opens `/login?next=/invite/<token>` and follows "Konto erstellen"
- **THEN** the registration page opens with the same `next` and after registering the visitor returns to `/login?next=/invite/<token>`

### Requirement: Missing confirmation mail has a recovery path

The system SHALL let a visitor resend the sign-up confirmation mail from the inbox state and, after a sign-in rejected for an unconfirmed address, from the sign-in form. Resend MUST be throttled in the client and MUST NOT reveal whether the address has an account.

#### Scenario: Resend is throttled

- **WHEN** a visitor requests a resend
- **THEN** the action is disabled for 60 seconds and a neutral confirmation is shown

#### Scenario: Unconfirmed address signs in

- **WHEN** Supabase rejects sign-in with `email_not_confirmed`
- **THEN** the system shows the existing unconfirmed message together with a resend action
