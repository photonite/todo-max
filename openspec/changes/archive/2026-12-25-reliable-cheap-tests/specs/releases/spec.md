## ADDED Requirements

### Requirement: Database tests run beside unrelated data
The release SHALL run its database tests on a database that already holds data belonging to other people: users, todos, boards, comments, frames, sizes and notifications. A test SHALL pass or fail the same way whether or not that data is there.

#### Scenario: A test that counts a whole table
- **WHEN** a database test counts every row of a table rather than only its own rows
- **THEN** the unrelated data makes it fail during the release, and the release stops before production is touched

#### Scenario: A developer's local database
- **WHEN** the database tests run on a local database holding earlier data
- **THEN** they give the same result as on a fresh database
