# releases Specification

## Purpose
How a change reaches production: what is checked first, how the database and the code are released in the right order, and what happens when a step fails.

## Requirements

### Requirement: The database is updated before the code
The system SHALL apply the pending database changes to production before it deploys the code of the same release, so the code never runs against a database that lacks what it reads.

#### Scenario: A release with a new migration
- **WHEN** a change that adds a migration is merged to the main branch
- **THEN** the migration is applied to production, and only then is the new version deployed

#### Scenario: A release without a migration
- **WHEN** a change with no new migration is merged
- **THEN** the database is left as it is and the new version is deployed

### Requirement: A failed step stops the release
The system SHALL stop the release when its tests or its database changes fail, and SHALL leave production running the version it had.

#### Scenario: Tests fail
- **WHEN** the tests of a merged change fail
- **THEN** the database is not changed and nothing is deployed

#### Scenario: A migration fails
- **WHEN** applying the database changes fails
- **THEN** the new version is not deployed, and the failure is visible in the release's log

### Requirement: Only the main branch changes production
The system SHALL change the production database only from a release of the main branch, never from a pull request or another branch, and SHALL keep deploying other branches as previews that do not touch production data.

#### Scenario: A pull request
- **WHEN** a pull request is opened or updated
- **THEN** the production database is not changed

### Requirement: Database changes are shown before they are applied
The system SHALL list the pending database changes in the release's log before applying them.

#### Scenario: Reading the log
- **WHEN** someone opens a release's log
- **THEN** it shows which migrations were pending and which were applied

### Requirement: Releases run one at a time and can be run again
The system SHALL run releases of the main branch one after another, never at the same time, and SHALL allow a release to be started again by hand when a step failed for a reason outside the code.

#### Scenario: Two merges in a row
- **WHEN** a second change is merged while a release is running
- **THEN** it waits until the first release has finished

#### Scenario: Starting a release again
- **WHEN** the owner starts the release by hand after fixing a missing secret
- **THEN** it runs from the beginning on the latest version of the main branch

### Requirement: Credentials are kept as secrets
The system SHALL read the database and deploy credentials only from the repository's secrets, and SHALL fail with a message that names the missing one when it is not set.

#### Scenario: A missing secret
- **WHEN** a release starts without one of its secrets
- **THEN** it stops before changing anything and names the secret

### Requirement: Database tests run beside unrelated data
The release SHALL run its database tests on a database that already holds data belonging to other people: users, todos, boards, comments, frames, sizes and notifications. A test SHALL pass or fail the same way whether or not that data is there.

#### Scenario: A test that counts a whole table
- **WHEN** a database test counts every row of a table rather than only its own rows
- **THEN** the unrelated data makes it fail during the release, and the release stops before production is touched

#### Scenario: A developer's local database
- **WHEN** the database tests run on a local database holding earlier data
- **THEN** they give the same result as on a fresh database
