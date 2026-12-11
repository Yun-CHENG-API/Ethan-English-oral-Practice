/**
 * Firestore Security Rules Test Matrix Specification (LingoSpark)
 *
 * Positive Tests (Expected: ALLOW):
 * 1. Verified owner can create/get/update their own /users/{uid} profile with valid serverTimestamp.
 * 2. Verified owner can create/list their own /users/{uid}/videoSummaries/{summaryId}.
 * 3. Verified user can create /squads/{SQUAD6} where ownerId == auth.uid and 6-char uppercase code.
 * 4. Any signed-in user knowing the 6-char invite code can get /squads/{SQUAD6} and create their own /squads/{SQUAD6}/members/{uid}.
 * 5. Active squad members can list /squads/{SQUAD6}/members to compare daily check-in progress.
 * 6. Member can update their own check-in stats and delete their own membership to leave the squad.
 *
 * Negative / Adversarial Tests (Expected: DENY):
 * 1. Unauthenticated users are denied all read/write operations across all collections.
 * 2. Signed-in user A cannot get, list, or update user B's /users/{uidB} or /users/{uidB}/videoSummaries.
 * 3. Signed-in user cannot list /squads (prevents scraping all invite codes).
 * 4. Non-member cannot list or read other members in /squads/{SQUAD6}/members.
 * 5. Member A cannot spoof or update member B's check-in count or XP in /squads/{SQUAD6}/members/{uidB}.
 * 6. Creating a member doc for a non-existent squad code is denied.
 * 7. Mutating immutable fields (ownerId, uid, createdAt, joinedAt, squadId) or injecting extra keys is denied.
 */
export const SECURITY_TEST_CASES = [
  "deny_unauthenticated_all",
  "deny_cross_user_profile_read",
  "deny_squad_collection_list_scrape",
  "deny_non_member_squad_roster_read",
  "deny_member_spoofing_other_member_progress",
  "allow_owner_profile_crud",
  "allow_invite_code_join_and_progress_sync",
] as const;
