# HexaBlock Suite — API specification

Requirements of the backend, taken from the project statement (v1.0, 2026-10-23).

This file says **what** must be built. **How** it is built is decided elsewhere:

| Document | Holds |
| --- | --- |
| `CLAUDE.md` | Stack, commands and working rules (TDD, git workflow, AI usage) |
| `README.md` | What is actually built: architecture, structure, patterns in use |
| `docs/SOLUTION_FIRST_APPROACH.md` | A non-binding design proposal. Nothing in it is decided |
| `docs/SPEC.md` in `UCAB-hexablock-game` | Requirements of the mobile client, with the full rules of each variant |

How to read it:

- **must** is required by the statement. **Recommended** is suggested by it. Section 14 lists what the
  statement leaves to the team.
- Class and interface names are the statement's own and are **indicative**: the team may rename them.
- Every requirement has an id (`API-03`, `TST-07`). Cite the ids in plans and pull requests. Ids are
  local to this repository: the game specification numbers its own.
- `§` refers to a section of the statement.

## Index

1. [Product](#1-product-2)
2. [The four variants, seen from the backend](#2-the-four-variants-seen-from-the-backend-1)
3. [Functional requirements](#3-functional-requirements-52)
4. [Clean Architecture](#4-clean-architecture-34)
5. [SOLID](#5-solid-32)
6. [Design patterns](#6-design-patterns-33)
7. [AOP](#7-aop-35)
8. [Testing](#8-testing-36)
9. [Diagrams](#9-diagrams-4)
10. [README](#10-readme-61)
11. [Git](#11-git-2-62)
12. [AI usage](#12-ai-usage-7)
13. [Deliverables and team](#13-deliverables-and-team-8-9)
14. [Left to the team](#14-left-to-the-team)
15. [References](#15-references-10)

## 1. Product (§2)

HexaBlock Suite is a mobile application with four casual puzzle games played on boards of hexagonal
cells, built on one generic game engine. This repository is its backend.

| Id | Requirement |
| --- | --- |
| PRD-01 | A REST API that manages **users, progress, scores and level definitions for all the variants** |
| PRD-02 | Two independent repositories: this backend and the game (mobile client with the generic engine, the four variants and the screens) |
| PRD-03 | Both repositories are on GitHub, with protected branches, pull requests and a clean, semantic commit history |
| PRD-04 | The language must support generic programming (generics / templates) |
| PRD-05 | **One engine, not four games.** The client models what is common once, and a new variant is added without modifying existing code. The backend must not undo that: nothing in it is duplicated per game (API-08) |

## 2. The four variants, seen from the backend (§1)

The full rules are in the game specification. What the backend needs to know:

| | Hexa Lines | Hexa Fit | Hexa Sort | Hexa Merge |
| --- | --- | --- | --- | --- |
| Match mode | Endless | Levels (at least 15) | Levels (at least 10) | Endless |
| Progress model | High score | Levels with stars | Levels | High score |
| Leaderboard | Per `gameId` | Per `gameId` and per level | Per `gameId` and per level | Per `gameId` |
| Level definition | — | A closed figure (an arbitrary set of hexagonal cells) and a fixed set of pieces whose total area equals the area of the figure | Board of radius 2 (19 cells) and the number of goals to reach | — |
| Score | Cells placed + bonus per line + multiplier for combo and streak | Stars according to the number of moves and the time | Not defined by the statement | Sum of the values produced by each merge |

The client keeps, per variant, the completed levels, the stars and the scores. That is the progress it
synchronises with the server.

## 3. Functional requirements (§5.2)

Minimum functionality of the API.

| Id | Requirement |
| --- | --- |
| API-01 | **Authentication:** user registration and login with JWT |
| API-02 | **Progress:** an endpoint to synchronise the player's progress with the server. `gameId` is a mandatory dimension: one progress entry per user and per variant |
| API-03 | **Leaderboard:** a global ranking per `gameId` and, for the level-based variants (Hexa Fit and Hexa Sort), per level |
| API-04 | **Levels:** an endpoint to get and to update the level definitions of Hexa Fit and Hexa Sort, so levels can be added without updating the app |
| API-05 | **Generic level format:** one single schema, with a section specific to each `gameId` |
| API-06 | **Documentation:** the API is documented with Swagger / OpenAPI |
| API-07 | **Errors:** proper handling of HTTP errors and consistent responses |
| API-08 | **Nothing duplicated per game:** no use case, endpoint or table exists once per variant. The variant is always the `gameId` dimension (§3.4, §5.2) |

## 4. Clean Architecture (§3.4)

| Id | Requirement |
| --- | --- |
| ARC-01 | The project follows Clean Architecture (Robert C. Martin): concentric layers |
| ARC-02 | **Dependency rule:** dependencies always point inward, toward the domain. No inner layer knows anything about an outer layer |
| ARC-03 | Frameworks, databases and user interfaces are details whose choice can be deferred |
| ARC-04 | The domain has no external dependencies and can be tested in total isolation, with no framework and no database |
| ARC-05 | Use cases depend only on interfaces (ports) defined in their own layer, never on concrete implementations |
| ARC-06 | Use cases are generic or parameterised by variant. **No use case is duplicated per game** |
| ARC-07 | The outermost layer can be replaced without affecting the inner ones |

| Layer | Contains |
| --- | --- |
| 1. Entities (domain) | The fundamental business objects, independent of any framework or library |
| 2. Use cases (application) | Application logic. Orchestrates the flow between entities and defines what the system does. The statement names `SaveProgressUseCase`, `SyncLeaderboardUseCase` and `GetLeaderboardUseCase` as examples |
| 3. Interface adapters | Converts data between the domain format and the format of external frameworks: controllers, repository implementations (adapting the data layer to the port defined by the use cases) and mappers between domain entities and DTOs |
| 4. Frameworks and infrastructure | The most volatile, replaceable details: the web framework, the database, network libraries, authentication services and external APIs |

## 5. SOLID (§3.2)

| Id | Requirement |
| --- | --- |
| SOL-01 | All the code of the project shows the SOLID principles |
| SOL-02 | Each principle used is documented in the README with at least one concrete example taken from **this repository's** code, naming the class or module and justifying its use |

| Principle | Meaning |
| --- | --- |
| SRP | Each class or module has one reason to change |
| OCP | Open to extension, closed to modification. A new variant must not force changes in existing code |
| LSP | Any implementation can replace its abstraction without changing the program's behaviour. No conditionals on the variant type |
| ISP | No class depends on methods it does not use |
| DIP | High-level and low-level modules both depend on abstractions. Use cases depend on ports such as `IProgressRepository`, not on a concrete database |

## 6. Design patterns (§3.3)

| Id | Requirement |
| --- | --- |
| PAT-01 | The project implements several Gang of Four patterns, spread over the three categories (creational, structural, behavioural) |
| PAT-02 | For each pattern used, the team justifies the choice in context, shows a representative code fragment and documents it in the README |

The statement makes Strategy and Abstract Factory mandatory because they hold up the variability of the
game engine; that requirement is met in the game repository. Which patterns the backend implements is a
team decision. The uses the statement proposes that fit a backend:

| Category | Pattern | Use proposed by the statement |
| --- | --- | --- |
| Creational | Builder | Build Hexa Fit and Hexa Sort levels from JSON or YAML, assembling the figure, the pieces and the goals step by step |
| Creational | Singleton (or single-scope dependency injection) | Managers with a single life cycle, such as a session manager |
| Structural | Adapter | Wrap external database or network libraries so they satisfy the project's internal interfaces |
| Structural | Decorator | Add behaviour at run time without modifying the base class |
| Structural | Facade | A simplified interface over a subsystem such as persistence or network |
| Behavioural | Strategy | Swap a policy at run time |
| Behavioural | Observer | Notify listeners of events automatically |

## 7. AOP (§3.5)

| Id | Requirement |
| --- | --- |
| AOP-01 | Cross-cutting concerns are separated from business code with Aspect-Oriented Programming, so infrastructure logic does not leak into the domain and application layers |
| AOP-02 | **At least one** aspect from the list below is implemented |
| AOP-03 | It is implemented with a SOLID-based strategy, for example **decorators or proxies over the use cases**. An AOP library is not required |
| AOP-04 | The strategy is documented in the README |
| AOP-05 | An aspect that works over a generic use case applies automatically to the four variants. This is taken as evidence of good design |

| Aspect | What it does |
| --- | --- |
| Logging and traceability | Record entry, exit and duration of the critical use case methods without logger calls in business code |
| Centralised exception handling | Catch and manage exceptions of network or persistence operations in one place, applying retries or fallbacks without the use case knowing |
| Performance metrics / profiling | Measure the run time of expensive operations without instrumenting each method by hand |
| Security and authorisation | Check that the user has an active session before running use cases that need authentication, such as saving progress or reading the global ranking |
| Result cache | Memoise expensive queries such as `GetLeaderboardUseCase` while the data has not changed within a time interval |

## 8. Testing (§3.6)

The suite must be complete and automated. `CLAUDE.md`, "Testing", adds the team's own rule on top of
these: TDD is mandatory.

| Id | Requirement |
| --- | --- |
| TST-01 | **Unit:** every entity, use case and service is tested in isolation |
| TST-02 | **Unit:** mocks or stubs replace external dependencies (repositories, network services) |
| TST-03 | Every test follows AAA (Arrange – Act – Assert) |
| TST-04 | Test names follow `should_[expected_result]_when_[condition]` |
| TST-05 | Tests are not fragile: they test behaviour, not implementation details |
| TST-06 | **Integration:** use cases work with real repositories, on an in-memory database |
| TST-07 | **Integration:** the REST endpoints are tested with HTTP test clients, **including filtering by `gameId`** |
| TST-08 | **Integration:** saving and retrieving progress works end to end **for each variant** |
| TST-09 | **Contract (recommended):** Pact or an equivalent tool verifies that the contract between the game client and the backend holds when either changes (https://docs.pact.io/) |
| TST-10 | Tests run in the CI/CD pipeline (GitHub Actions or equivalent), automatically on every pull request |

## 9. Diagrams (§4)

| Id | Requirement |
| --- | --- |
| DIA-01 | Each diagram is included as a high-resolution image in the README and as an editable source file (`.drawio`, `.puml`…) in `docs/` |
| DIA-02 | **Class diagram:** all the main classes (entities, use cases, repositories, services). Generic types and their parameters shown explicitly where they are used. Inheritance, interface implementation, association, aggregation and composition. The Clean Architecture layer of each class (colour or stereotype). The design patterns implemented |
| DIA-03 | **Layer diagram:** the four concentric layers with their main components. Dependency arrows pointing to the centre. A legend mapping layers to colours. The ports (interfaces) and adapters between layers. Made with draw.io, PlantUML, Lucidchart or an equivalent tool |

The extensibility diagram and `docs/EXTENSIBILITY.md` describe the game engine and belong to the game
repository.

## 10. README (§6.1)

`README.md` is written in English: clear, complete and professional. Minimum sections:

| Id | Section | Content |
| --- | --- | --- |
| DOC-01 | Project Title & Badges | Project name; badges for build status (CI/CD), test types and licence |
| DOC-02 | Description | What it is, what it is for, which technologies it uses |
| DOC-03 | Architecture | The Clean Architecture applied, with the layer diagram embedded |
| DOC-04 | Generic Engine | Listed by the statement for both repositories. See section 14 |
| DOC-05 | Design Patterns | Table or list of the patterns implemented, with a short description and a link to the code file |
| DOC-06 | SOLID Principles | How each principle is applied, with a code example |
| DOC-07 | AOP | The aspects implemented and the SOLID-based strategy used |
| DOC-08 | Getting Started | Prerequisites, step-by-step installation and the command to run the project locally |
| DOC-09 | Running Tests | The command to run the tests |
| DOC-10 | AI Usage Documentation | Mandatory section documenting the use of AI tools (section 12) |
| DOC-11 | Contributing | Commit conventions (Conventional Commits), branch workflow and pull request process |
| DOC-12 | License | The licence of the project |

The "Demo / Screenshots" section applies to the game repository only.

## 11. Git (§2, §6.2)

| Id | Requirement |
| --- | --- |
| GIT-01 | The history follows Conventional Commits, for example `feat(auth): add login use case` |
| GIT-02 | Commit messages are in English |
| GIT-03 | Protected branches and pull requests (PRD-03) |
| GIT-04 | Recommended: a hook that validates the commit format automatically |

The working rules that implement these are in `CONTRIBUTING.md` and are enforced by `.githooks/` and CI.

## 12. AI usage (§7)

AI tools are allowed, on the condition that their use is documented rigorously and transparently.

| Id | Requirement |
| --- | --- |
| AI-01 | The team is responsible for all the code delivered, generated with AI or not. "The AI generated it" does not justify errors, technical debt or unmet requirements |
| AI-02 | The team understands, reviews, validates and can explain any fragment of the code |
| AI-03 | `AI_USAGE.md` at the repository root lists the **tools used**: name, version or model when identifiable, and the role of each in the team's workflow |
| AI-04 | `AI_USAGE.md` has a **usage log** with one entry per significant use: task or problem, tool, prompt (literal or faithful paraphrase), result obtained, modifications made by the team, and lessons learned or limitations found |
| AI-05 | `AI_USAGE.md` has a **critical evaluation**: approximate percentage of code that had AI assistance; cases where the AI produced incorrect or suboptimal results and how they were detected and fixed; the team's reflection on the impact of AI on productivity and code quality |
| AI-06 | Effective prompting: clear prompts with enough context, explicit constraints and examples when needed. The prompts that gave the best results are documented |
| AI-07 | Critical review: AI-generated code is never accepted without review. It must comply with SOLID, the design patterns and the Clean Architecture of the project |
| AI-08 | All AI-generated code is covered by unit tests, preferably written by the team |
| AI-09 | Granular version control: frequent commits, so it is possible to trace what was introduced with AI assistance and what was changed afterwards |
| AI-10 | No blind dependence: decisions on architecture, generics, patterns and principles are taken by the team. The AI is a tool for implementation or consultation |
| AI-11 | No confidential information in prompts: credentials, user data or API keys |
| AI-12 | Non-trivial algorithms, explanations or fragments provided by the AI are referenced in code comments or in the documentation |

Note on AI-04: the entry template of `AI_USAGE.md` does not have the "lessons learned or limitations"
field yet. The team records it separately and will add it later.

## 13. Deliverables and team (§8, §9)

Delivery date: Monday 2026-12-14.

| Id | Deliverable | Where |
| --- | --- | --- |
| DEL-01 | The backend repository on GitHub | — |
| DEL-02 | Class diagram (image + source file) | `docs/` |
| DEL-03 | Clean Architecture layer diagram (image + source file) | `docs/` |
| DEL-04 | Complete README | `main` branch |
| DEL-05 | `AI_USAGE.md` | `main` branch |

| Id | Requirement |
| --- | --- |
| TEAM-01 | Code copied from other teams or from public projects must cite its source |
| TEAM-02 | Every member contributes actively. The commit history must show meaningful commits from each member |

## 14. Left to the team

The statement leaves these open. They are team decisions: lay out the options and ask, do not decide
silently. Once decided, record them in the README.

- The values of `gameId` and the exact content of a progress entry for each progress model.
- What happens when the progress on the server and on the device differ (the synchronisation rule).
- Who may update level definitions (API-04) and how that is authorised.
- The level schema (API-05): the common part and the section of each `gameId`.
- How Hexa Sort is scored and which score each leaderboard ranks.
- Leaderboard size, ordering of ties and pagination.
- Token lifetime and renewal.
- The format of error responses (API-07).
- Which aspects (AOP-02) and which patterns (section 6) are implemented.
- Whether contract tests are adopted (TST-09). `CLAUDE.md` currently requires them.
- What the "Generic Engine" README section (DOC-04) contains in a repository that has no game engine.
- Whether this repository carries its own class diagram (DIA-02): the statement asks for the diagrams
  "in the corresponding repository" without saying which.

## 15. References (§10)

- R. C. Martin, *Clean Architecture* (2017) and the Clean Architecture post:
  https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html
- Gamma, Helm, Johnson, Vlissides, *Design Patterns* (1994); pattern catalogue:
  https://refactoring.guru/design-patterns
- R. C. Martin, *Clean Code* (2008).
- Conventional Commits: https://www.conventionalcommits.org
- Pact, contract testing: https://docs.pact.io/
- OWASP best practices: https://owasp.org
- GitHub Actions: https://docs.github.com/en/actions
