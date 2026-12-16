# Spec Delta

## MODIFIED Requirements

### Requirement: Protected pages
The system SHALL require a valid session for every page and operation that reads or changes todos. The only exceptions are the limited, read-only preview of a share URL defined by the `todo-sharing` capability, and the server-to-server email sender defined by the `notifications` capability, which requires a shared secret and returns no todo data to its caller.

#### Scenario: Signed-out visitor
- **WHEN** a signed-out visitor opens the todo list
- **THEN** they are sent to the sign-in page and no todo data is returned

#### Scenario: Signed-out write
- **WHEN** a signed-out visitor tries to accept or change a shared todo
- **THEN** nothing changes

#### Scenario: Email sender without the secret
- **WHEN** the email sender is called without the correct secret
- **THEN** the request is refused, no email is sent and nothing is returned about any todo
