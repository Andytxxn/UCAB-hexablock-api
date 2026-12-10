# Test plan

The suites of this repository and the tests of each one, written the way `docs/TESTING.md` describes. A
ticked test is implemented.

- **One suite is one file** with one `describe`. Folders are flat.
- **Unit suites belong to aggregates and use cases.** Value objects have no suite; section 7 says which
  suite covers each of them.
- A line marked **each** is one `it.each`.
- Names follow `should_[expected_result]_when_[condition]`.
- The requirement ids are those of `docs/SPEC.md`.

## Summary

| Type | Suites | Tests | State |
| --- | --- | --- | --- |
| 1. Unit, domain | 4 | 37 | Rewritten behind Testing APIs |
| 2. Unit, application | 5 | 59 | Rewritten behind Testing APIs |
| 3. Integration | 14 | 76 | Moved under `tests/`, named after what they cover and trimmed |
| 4. End-to-end | 7 | 48 | Trimmed to what only HTTP can prove |
| 5. Contract | 1 | 1 | New: the 14 interactions of the game client, replayed in one test |
| 6. Architecture | 2 | 14 | New |

An `it.each` counts as one test. Implemented on 2026-12-09: the 9 unit suites replaced the 22 spec files
that were under `src/domain/` and `src/application/`; the 10 spec files of `src/infrastructure/` and
`src/main/` moved to `tests/integration/`; the specs of `SystemClock`, `UuidIdGenerator` and the scaffold
`AppController` were deleted. `src/` holds no test file.

The suite was then trimmed (team decision, 2026-12-09: fewer tests, none redundant). What went, because a
unit suite already states the rule or because it is not worth a test, is listed in section 8.

---

## 1. Unit, domain

Each suite drives its aggregate through its own factory. No fakes: the domain needs none.

### 1.1 User account

`tests/unit/domain/user-account.spec.ts` · `UserAccountTestAPI` · `User` with `Username`, `Email` and `Password` (API-01)

- [x] `should_be_a_player_when_someone_registers`
- [x] `should_keep_the_case_of_the_username_when_it_is_valid`
- [x] `should_drop_the_spaces_around_the_username_when_it_has_padding`
- [x] **each** `should_accept_the_username_when_it_has_%i_characters`
- [x] **each** `should_refuse_the_username_when_it_$problem`
- [x] `should_store_the_email_in_lowercase_without_spaces_when_it_has_uppercase_and_padding`
- [x] `should_accept_the_email_when_it_has_254_characters`
- [x] **each** `should_refuse_the_email_when_it_$problem`
- [x] `should_refuse_the_email_when_it_has_255_characters`
- [x] **each** `should_accept_the_password_when_it_has_%i_characters`
- [x] `should_keep_the_spaces_of_the_password_when_it_has_padding`
- [x] **each** `should_refuse_the_password_when_it_has_%i_characters`
- [x] `should_keep_its_role_when_a_stored_user_is_loaded`
- [x] `should_be_the_same_user_with_the_new_role_when_the_role_changes`

### 1.2 Progress

`tests/unit/domain/progress.spec.ts` · `ProgressTestAPI` · `PlayerProgress` with `LevelRecord`: what a valid progress is and the merge that resolves a sync (API-02, API-03)

- [x] `should_list_the_records_by_level_when_they_come_unordered`
- [x] `should_have_no_high_score_and_no_records_when_the_progress_is_empty`
- [x] **each** `should_refuse_the_progress_when_$problem`
- [x] `should_keep_the_highest_high_score_when_two_progresses_are_merged`
- [x] `should_keep_the_highest_stars_and_the_highest_best_score_when_a_level_is_on_both_sides`
- [x] `should_mark_the_level_completed_when_it_is_completed_on_either_side`
- [x] `should_keep_the_level_when_it_is_on_one_side_only`
- [x] `should_not_change_the_progress_when_it_is_merged_with_an_empty_one`
- [x] `should_give_the_progress_itself_when_an_empty_one_is_merged_with_it`
- [x] `should_give_the_same_result_when_the_two_sides_are_swapped`
- [x] `should_not_change_the_result_when_the_same_progress_is_merged_again`
- [x] `should_refuse_the_merge_when_the_two_progresses_are_of_different_games`
- [x] `should_find_the_record_when_the_level_was_played`
- [x] `should_find_no_record_when_the_level_was_never_played`

### 1.3 Ranking

`tests/unit/domain/ranking.spec.ts` · `RankingTestAPI` · `rankScores` (API-06)

- [x] `should_number_the_players_from_1_by_descending_score_when_the_scores_differ`
- [x] `should_share_the_rank_and_skip_the_next_one_when_two_players_tie`
- [x] `should_list_tied_players_by_username_ignoring_case_when_their_scores_tie`
- [x] `should_be_empty_when_nobody_has_a_score`

### 1.4 Level definition

`tests/unit/domain/level-definition.spec.ts` · `LevelDefinitionTestAPI` · `LevelDefinition` (API-04, API-05)

- [x] `should_take_its_id_from_the_game_and_the_number_when_a_level_is_defined`
- [x] **each** `should_accept_the_level_when_its_difficulty_is_%s`
- [x] `should_accept_the_level_when_the_section_of_its_game_is_an_empty_object`
- [x] `should_keep_the_data_it_was_defined_with_when_the_caller_changes_what_it_sent`
- [x] **each** `should_refuse_the_level_when_$problem`

---

## 2. Unit, application

Every use case is the `when…` of at least one test. Ports are fakes held by the Testing API. A use case is
asynchronous, so every `when…` is awaited.

### 2.1 Accounts

`tests/unit/application/accounts.spec.ts` · `AccountsTestAPI` · `RegisterUserUseCase`, `LoginUseCase`, `ChangeUserRoleUseCase` (API-01)

- [x] `should_sign_the_new_player_in_when_the_data_is_valid`
- [x] `should_store_a_player_with_the_password_hashed_and_the_email_in_lowercase_when_the_data_is_valid`
- [x] `should_refuse_the_account_when_the_email_is_registered_with_another_case`
- [x] `should_refuse_the_account_when_the_username_is_taken_with_another_case`
- [x] **each** `should_refuse_the_account_and_store_nothing_when_it_breaks_the_rules_of_the_$field`
- [x] `should_sign_the_player_in_when_the_credentials_are_right`
- [x] `should_give_an_admin_a_token_of_an_admin_when_an_admin_logs_in`
- [x] `should_sign_the_player_in_when_the_email_has_another_case_and_padding`
- [x] **each** `should_refuse_the_login_the_same_way_when_$problem`
- [x] `should_refuse_the_login_as_invalid_data_when_the_email_is_malformed`
- [x] `should_make_the_player_an_admin_when_an_operator_promotes_it`
- [x] `should_make_the_admin_a_player_when_an_operator_demotes_it`
- [x] `should_refuse_the_change_when_no_user_has_the_email`
- [x] `should_refuse_the_change_and_keep_the_role_when_the_role_is_unknown`
- [x] `should_refuse_the_change_when_the_email_is_malformed`

### 2.2 Progress sync

`tests/unit/application/progress-sync.spec.ts` · `ProgressSyncTestAPI` · `GetProgressUseCase`, `SyncProgressUseCase` (API-02, API-03)

- [x] `should_give_an_empty_progress_when_the_player_never_synced_the_game`
- [x] `should_give_the_stored_progress_when_the_player_synced_the_game`
- [x] `should_give_an_empty_progress_when_only_another_player_synced_the_game`
- [x] **each** `should_report_the_game_as_not_found_when_the_player_asks_for_$game`
- [x] `should_store_the_progress_of_the_device_when_nothing_was_stored`
- [x] `should_store_the_merge_when_the_player_already_had_progress`
- [x] `should_give_the_same_progress_when_the_same_sync_is_repeated`
- [x] `should_accept_the_progress_when_it_names_the_game_it_is_synced_as`
- [x] **each** `should_report_the_game_as_not_found_and_store_nothing_when_the_player_syncs_$game`
- [x] **each** `should_refuse_the_progress_and_store_nothing_when_$problem`

### 2.3 Leaderboards

`tests/unit/application/leaderboard.spec.ts` · `LeaderboardTestAPI` · `GetLeaderboardUseCase` (API-06)

- [x] `should_rank_the_players_by_their_high_score_when_the_game_is_endless`
- [x] `should_rank_the_players_by_their_best_score_on_the_level_when_a_level_is_asked`
- [x] `should_rank_the_players_by_the_sum_of_their_best_scores_when_a_level_game_is_asked_without_a_level`
- [x] `should_list_only_the_players_of_the_game_asked_when_others_scored_in_another_game`
- [x] `should_list_the_best_ten_when_no_limit_is_given`
- [x] `should_list_no_more_players_than_the_limit_when_a_limit_is_given`
- [x] `should_be_empty_when_nobody_has_a_score_on_the_level`
- [x] **each** `should_refuse_the_query_when_$problem`
- [x] **each** `should_report_the_game_as_not_found_when_the_leaderboard_is_asked_of_$game`

### 2.4 Levels

`tests/unit/application/levels.spec.ts` · `LevelsTestAPI` · `GetLevelsUseCase`, `GetLevelUseCase`, `SaveLevelUseCase` (API-04, API-05)

- [x] `should_list_only_the_levels_of_the_game_by_number_when_several_games_have_levels`
- [x] `should_list_no_levels_when_the_game_has_none_yet`
- [x] **each** `should_report_the_game_as_not_found_when_the_levels_are_asked_of_$game`
- [x] `should_give_the_level_when_the_game_has_one_with_that_number`
- [x] `should_report_the_level_as_not_found_when_the_game_has_none_with_that_number`
- [x] `should_refuse_the_number_when_a_level_below_1_is_asked`
- [x] **each** `should_report_the_game_as_not_found_when_a_level_is_asked_of_$game`
- [x] `should_create_the_level_and_give_it_back_when_its_number_is_new`
- [x] `should_replace_the_level_when_one_with_that_number_exists`
- [x] `should_refuse_the_level_and_store_nothing_when_it_breaks_the_rules_of_a_level`
- [x] **each** `should_report_the_game_as_not_found_when_a_level_is_saved_for_$game`

### 2.5 Aspects

`tests/unit/application/aspects.spec.ts` · `AspectsTestAPI` · `AuthorizationDecorator`, `RequireRoleDecorator`, `CachingDecorator` over a fake use case (AOP)

- [x] `should_hand_the_use_case_the_actor_of_the_token_when_the_token_is_valid`
- [x] **each** `should_refuse_the_caller_without_running_the_use_case_when_it_sends_%s`
- [x] `should_let_the_error_through_when_the_protected_use_case_fails`
- [x] `should_run_the_use_case_with_the_input_alone_when_the_actor_has_the_role`
- [x] `should_refuse_the_actor_without_running_the_use_case_when_it_lacks_the_role`
- [x] `should_let_the_error_through_when_the_admin_only_use_case_fails`
- [x] `should_serve_the_cached_answer_without_running_the_use_case_when_it_is_asked_again_in_time`
- [x] `should_run_the_use_case_again_when_the_answer_is_too_old`
- [x] `should_run_the_use_case_for_each_input_when_the_inputs_differ`
- [x] `should_share_one_answer_when_two_inputs_mean_the_same`
- [x] `should_not_keep_a_failure_when_the_use_case_fails`
- [x] `should_let_the_error_through_when_the_cached_use_case_fails`
- [x] `should_run_the_use_case_once_when_the_same_input_is_asked_twice_at_the_same_time`
- [x] `should_forget_the_oldest_answer_when_the_cache_is_full`

---

## 3. Integration

The real adapters, called directly (`docs/TESTING.md`, section 7). These suites existed: the ones that were
in `tests/integration/` were renamed after what they cover, and the specs of `src/infrastructure/` and
`src/main/` moved here. Their tests were not rewritten, only their fixtures, which are now Object Mothers.

| Suite (`tests/integration/`) | Tests |
| --- | --- |
| `access-tokens.spec.ts` | 9 |
| `allowed-origins.spec.ts` | 3 |
| `configured-games.spec.ts` | 3 |
| `database-connection.spec.ts` | 5 |
| `database-settings.spec.ts` | 3 |
| `level-files.spec.ts` | 6 |
| `loading-levels.spec.ts` | 4 |
| `official-levels.spec.ts` | 5 |
| `password-hashing.spec.ts` | 5 |
| `rankings-from-the-database.spec.ts` | 9 |
| `required-settings.spec.ts` | 2 |
| `stored-levels.spec.ts` | 5 |
| `stored-progress.spec.ts` | 9 |
| `stored-users.spec.ts` | 8 |

What each one covers: `stored-users`, `stored-progress`, `stored-levels` and `rankings-from-the-database`
are the Drizzle repositories and the leaderboard query over PGlite; `database-connection` and
`database-settings` are how the database is opened and chosen; `password-hashing` and `access-tokens` are
argon2 and JWT; `level-files`, `loading-levels` and `official-levels` are the level folder and its loader;
`configured-games` is the game catalog; `allowed-origins` and `required-settings` are what the API reads
from the environment.

---

## 4. End-to-end

The HTTP endpoints of the real app over PGlite, with supertest. They assert on status codes and bodies, and
keep what only a request can prove: that each endpoint is wired, who may call it, how an error becomes a
response, what the request validation refuses before a use case runs, and that progress and rankings are
kept apart by game. The rules a unit suite already states are not repeated over HTTP.

| Suite (`tests/e2e/`) | Tests |
| --- | --- |
| `auth.e2e-spec.ts` | 9 |
| `cors.e2e-spec.ts` | 2 |
| `health.e2e-spec.ts` | 1 |
| `leaderboard.e2e-spec.ts` | 9 |
| `levels.e2e-spec.ts` | 12 |
| `progress.e2e-spec.ts` | 11 |
| `swagger.e2e-spec.ts` | 4 |

---

## 5. Contract

`tests/contract/game-client.pact.spec.ts` · provider side of the Pact contract with the game client (TST-09).
The game publishes one interaction per call it makes (`UCAB-hexablock-game`,
`tests/contract/api.pact.test.ts`); its pact file is copied to `tests/contract/pacts/`. Pact replays every
request against the real app, listening on a local port over PGlite in memory, and checks each answer
against what the game relies on. It is one Jest test, because Pact verifies the whole file in one run.

- [x] `should_answer_as_the_game_client_expects_when_every_interaction_of_its_contract_is_replayed`

The 14 interactions it replays: register (the account is created, a field breaks its rules, the email is
already registered), log in (right, rejected), sync progress (an endless game, a level game, no session),
leaderboard (of a game, of a level) and levels (Hexa Fit, Hexa Sort, a game with none yet, an unknown game).

Before each interaction the database is emptied; then the states it names are set up through the API
itself:

| Provider state | How it is set up |
| --- | --- |
| `no account uses the email ana@example.com or the username ana` | Nothing: the database is empty |
| `an account with the email ana@example.com exists` | `POST /auth/register` |
| `an account with the email ana@example.com and the password "correct horse battery" exists` | `POST /auth/register` |
| `the player is signed in` | Registers the player; every request that carries a token gets this player's |
| `hexa-lines has ranked players` | Another player registers and syncs a high score |
| `level 1 of hexa-fit has ranked players` | Another player registers and syncs a record of level 1 |
| `hexa-fit has levels`, `hexa-sort has levels` | The official level files of `levels/`, loaded with the level loader |
| `hexa-sort has no levels yet` | Nothing: the database is empty |

**When the game changes a call**, its contract test regenerates the pact file: copy it again to
`tests/contract/pacts/` and run this suite. A new provider state needs a handler here.

---

## 6. Architecture

They scan the source files, so they do not go through a Testing API.

### 6.1 Dependency rule

`tests/architecture/dependency-rule.spec.ts`

- [x] `should_report_a_violation_when_the_domain_imports_the_application`
- [x] **each** `should_report_a_violation_when_a_use_case_imports_%s`
- [x] **each** `should_report_a_violation_when_an_inner_ring_imports_%s`
- [x] `should_accept_the_imports_when_they_point_inward_or_stay_in_their_ring`
- [x] `should_find_no_violation_when_scanning_the_real_src_directory`

### 6.2 Test separation

`tests/architecture/test-separation.spec.ts`

- [x] **each** `should_report_the_file_when_the_test_%s_is_next_to_the_code`
- [x] `should_report_the_import_when_production_code_imports_the_tests_folder`
- [x] `should_accept_the_imports_when_production_code_imports_only_production_code`
- [x] **each** `should_report_the_test_when_a_unit_test_$breach`
- [x] `should_accept_the_test_when_it_imports_only_its_testing_api`
- [x] `should_accept_the_test_when_it_is_an_integration_test_that_calls_the_adapters`
- [x] `should_find_no_test_file_when_scanning_the_src_directory`
- [x] `should_find_no_import_of_the_tests_folder_when_scanning_the_src_directory`
- [x] `should_find_only_testing_api_imports_and_no_assertions_when_scanning_the_unit_tests`

---

## 7. What has no suite, and what covers it

| Not tested on its own | Covered by |
| --- | --- |
| `Username`, `Email`, `Password` | 1.1, through registering, and 2.1 through the register use case |
| `LevelRecord` | 1.2, through the progress that holds it |
| `GameId`, `isGameId`, `toGameId` | 2.2, 2.3 and 2.4 (an id that is not a game id is a game not found) and `configured-games` (the catalog refuses to start with one) |
| `toLevelNumber`, `Difficulty` | 1.4 and 2.4 |
| `registeredGame`, `levelBasedGame` | 2.2, 2.3 and 2.4, through every "game not found" case |
| The domain errors | The suite of the rule that raises each one |
| `SystemClock`, `UuidIdGenerator` | Nothing: wrappers of the platform with no rule of their own |
| `AppController`, `AppService` | Nothing: the scaffold's hello endpoint |
| Controllers, DTOs, the error filter, the modules of `src/main/` | The end-to-end suites |

---

## 8. What was removed as redundant or not worth a test

| Removed | Why |
| --- | --- |
| `users-table`, `progress-tables`, `levels-table`, `ranking-indexes` (integration) | What the tables reject or index. The domain refuses the same data first (1.1, 1.2, 1.4), and the repositories are tested on the real schema |
| `progress-save-and-load` (integration) | Saving and loading the progress of each of the four variants is in `tests/e2e/progress.e2e-spec.ts`, end to end |
| `registered-games`, `set-role-command`, the arguments of the level loader (integration) | A constant list and two argument parsers of command-line tools |
| `app.e2e-spec`, `official-levels.e2e-spec` | The scaffold's hello endpoint; the official levels are covered by `official-levels` (files and loader) and `levels.e2e-spec` (the endpoint) |
| Most of `swagger.e2e-spec` | The responses, bodies and parameters each endpoint documents. Kept: the bearer scheme, which endpoints need no token, and that the documentation page is served |
| Rules repeated over HTTP in `auth`, `progress`, `leaderboard` and `levels` e2e | Ties, limits, the default of ten, repeated syncs, concurrent syncs and the field rules of the domain: each is stated once, in its unit or integration suite |
| Rows of the `it.each` tables that added no new rule | Several invalid values for one same rule; one or two of each are kept |
