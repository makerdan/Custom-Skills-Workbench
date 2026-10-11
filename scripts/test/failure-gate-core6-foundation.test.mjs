/**
 * Prospective source-stage guard, authored NOT_RUN in Pair 02.
 * Real owning-boundary cases live in core6/tests_foundation.py. This file never
 * imports Python, opens a store, launches a child or grants bootstrap authority.
 * A later approved graph must explicitly include the Python suite; this guard
 * cannot substitute for it or for real supervisor/restore/caller proof.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";

const source = (relative) =>
  readFileSync(fileURLToPath(new URL(relative, import.meta.url)), "utf8");

test("foundation boundary suite remains authored without automatic host dispatch", () => {
  const cases = source("../failure_gate/core6/tests_foundation.py");
  for (const scenario of [
    "permanent_tombstone_restart_and_idempotency",
    "concurrent_unique_reservations",
    "atomic_audit_failure_rolls_back_identity",
    "binding_forged_stale_wrong_project_and_new_tier",
    "terminal_and_suspended_deny",
    "single_flight_resource_conflict_and_accounting_rollback",
    "queue_revocation_and_transition_race",
    "queue_expiry_and_restart_clock_deny",
    "missing_registration_and_consumption_no_refund",
    "failed_cancelled_attempts_retain_original_charge",
    "unknown_stop_storage_and_exact_recovery_deny_release",
    "cleanup_after_admission_expiry_does_not_renew_grant",
    "restored_store_is_fenced_and_post_backup_ids_preserved",
    "positive_limits_and_targeted_invalid_values",
    "late_zero_skipped_missing_native_and_signal_reject",
    "capture_overflow_and_missing_eof",
    "bounded_input_traversal_link_and_overflow",
    "missing_independent_provider_never_dispatches",
    "dispatch_gate_rejects_scope_not_matching_durable_reservation",
    "post_backup_accounting_and_uncertain_ownership_union",
    "adapter_owns_scope_and_rechecks_mutation_before_reservation",
    "unknown_reservation_commit_attempts_exact_cleanup_and_retains",
  ]) {
    assert.ok(cases.includes(`def test_${scenario}(`), scenario);
  }
  const provider = source("../failure_gate/core6/provider.py");
  assert.ok(provider.includes('require(carrier is not None, "missing independent carrier")'));
  assert.ok(provider.includes("f.dispatch_gate("));
  assert.ok(!provider.includes("subprocess"));
});
