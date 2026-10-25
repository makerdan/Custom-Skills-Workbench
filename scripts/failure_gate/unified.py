"""Unified adapter over the existing coordinator and supervised runner.

No native approval provider. Ordinary authorization remains the executing Agent's
duty. Source policy readiness is not a caller override or an approval receipt.
"""
import hashlib
import json
import re
import subprocess
from pathlib import Path

from common import Blocked, atomic_json, digest, encoded, inside, read_bytes, read_json, writer_lock
from gate import Gate, snapshot
from store import Store
from supervisor import validate_limits
from unified_contract import SELECTED, PACKAGE, SNAPSHOT, contract_snapshot, verify_package
from unified_readiness import require_environment
from unified_baselines import classify, validate_catalog

POLICY = "docs/validation/unified-policy.json"
BASELINE = "docs/validation/failure-baseline.json"
TIERS = {"test-fast", "test-standard", "test-standard-plus", "test-heavy"}


def policy_for(root, contract=SELECTED):
    location = POLICY if contract == SELECTED else f"{contract_snapshot(contract)}/EXECUTION-POLICY.json"
    policy = read_json(inside(root, location))
    if policy.get("schema") != 1 or policy.get("contract") != contract:
        raise Blocked("unsupported Unified policy")
    if set(policy.get("tiers", {})) != TIERS:
        raise Blocked("four explicit tier registrations required")
    validate_limits(policy["limits"])
    return policy


def prepare(root, spec):
    """Read-only draft validation; no coordinator, allocation or lock creation."""
    policy = policy_for(root)
    verify_package(root, PACKAGE, policy["contract"])
    verify_package(root, SNAPSHOT, policy["contract"])
    catalog = read_json(inside(root, BASELINE))
    if catalog.get("schema") != 1 or not isinstance(catalog.get("records"), list):
        raise Blocked("baseline catalog unavailable or malformed")
    required = {"scope", "changes", "tier", "coverage", "regression_guard", "baselines"}
    if not isinstance(spec, dict) or set(spec) != required:
        raise Blocked("complete draft specification required")
    tier = policy["tiers"].get(spec["tier"], {})
    if tier.get("available") is not True or not tier.get("steps"):
        raise Blocked("requested workload unavailable")
    for key in ("scope", "coverage", "regression_guard"):
        if not isinstance(spec[key], str) or len(spec[key].strip()) < 20:
            raise Blocked(f"concrete {key} required; Agent must assess semantic coverage")
    guard = spec["regression_guard"]
    if re.search(r"\b(TODO|TBD|PLACEHOLDER|deferred to)\b", guard, re.I):
        raise Blocked("placeholder or unsupported deferral")
    excluded = guard.startswith("Excluded:") and len(guard) >= 60
    if excluded and re.search(r"(?m)^(?:\*\*|##\s|Excluded:)", guard[len("Excluded:"):]):
        raise Blocked("Excluded rationale cannot contain a second or mixed Regression Guard declaration")
    if not isinstance(spec["changes"], list) or not spec["changes"]:
        raise Blocked("explicit affected paths required")
    for relative in spec["changes"]:
        inside(root, relative, must_exist=False)
        if relative.startswith((".failure-gate/", ".local/", ".git/", "node_modules/")):
            raise Blocked("not a deliverable path")
        if spec["tier"] == "test-fast" and (
                not relative.endswith((".md", ".txt")) or
                relative.startswith((".agents/", "docs/validation/")) or relative == "replit.md"):
            raise Blocked("test-fast covers only non-governing documentation")
    records, declared = validate_catalog(catalog, spec["baselines"])
    baseline_text = (
        "\n".join(f"**{kind}:** {identifier} — "
                  f"{records[identifier]['suite']} / {records[identifier]['test']} / "
                  f"{records[identifier]['signature']}"
                  for identifier, kind in declared.items())
        if declared else
        "None known at plan time. Treat every failure as a potential regression."
        if not records else "Catalog records exist; no baseline is claimed as ignored or owned here.")
    markdown = (
        "<!-- regression-guard: " + ("not-applicable" if excluded else "required") + " -->\n"
        "# " + spec["scope"] + "\n\nUNADMITTED_NATIVE_DRAFT\n\n"
        "## What & Why\n" + spec["scope"] +
        "\n\n## Pre-existing failures to ignore\n"
        + baseline_text + "\n\n"
        "**Flaky-test rule:** A passing retry establishes intermittency, not pre-existing provenance.\n\n"
        "## Validation\n**Intended command (not bound):** `" + spec["tier"] + "`\n"
        "**Why:** " + spec["coverage"] + "\n**Coverage evidence:** " + POLICY +
        "\n**First action:** execution admission through unified-admit, then sealed-context "
        "validation through unified-run. Do not switch tiers without a supported amendment.\n\n"
        + (guard if excluded else "## Regression Guard\n" + guard) + "\n\n## Relevant files\n" +
        "\n".join("- " + p for p in spec["changes"]) + "\n")
    validate_regression_guard(root, markdown)
    return {"status": "UNADMITTED_NATIVE_DRAFT", "spec": spec,
            "contract": policy["contract"], "policy_digest": digest(policy),
            "baseline_digest": digest(catalog), "markdown": markdown,
            "warnings": [f"Inactive baseline: {key}" for key, row in records.items() if not row["active"]],
            "nativeAuthorizationObserved": "NOT_OBSERVED"}


def validate_regression_guard(root, markdown):
    """Same read-only structural decision as explicit Markdown validation.

    No plan file, coordinator or workload is created. The child is finite even
    outside the bound runner (draft publication is intentionally read-only).
    """
    if len(markdown.encode("utf-8")) > 1024 * 1024:
        raise Blocked("Regression Guard candidate exceeds the 1048576-byte read limit")
    checker = inside(root, "scripts/check-regression-guard.mjs")
    try:
        result = subprocess.run(
            ["node", str(checker), "--stdin"], cwd=root, input=markdown,
            encoding="utf-8", capture_output=True, timeout=15, check=False)
    except (OSError, subprocess.TimeoutExpired) as error:
        raise Blocked(f"Regression Guard structural validator unavailable: {error}") from error
    if result.returncode != 0:
        raise Blocked("Regression Guard candidate rejected: " + (result.stderr or result.stdout).strip())


class UnifiedGate:
    """Reuse one ledger, allocator numbering, writer lock and bounded supervisor."""
    def __init__(self, root, initialize=False, task_id=None):
        self.root = Path(root).resolve()
        self.state = self.root / ".failure-gate"
        contract = SELECTED
        if task_id is not None:
            # Read a real local binding, not a caller-selected historical policy.
            with writer_lock(self.state):
                previous = Store(self.state, read_only=True)
                try:
                    row = previous.task(task_id)
                    if row["mode"] != "unified":
                        raise Blocked("historical non-Unified record: use retained handler")
                    contract = json.loads(row["plan"])["draft"]["contract"]
                finally:
                    previous.close()
        self.policy = policy_for(self.root, contract)
        # Fail before opening/initializing a coordinator. Fixture roots carry
        # fixture policies; production policy is never flipped by this adapter.
        if self.policy.get("ordinaryReady") is not True:
            raise Blocked(self.policy.get("readiness", "ordinary admission unavailable"))
        verify_package(self.root, PACKAGE, SELECTED)
        verify_package(self.root, contract_snapshot(contract), contract)
        if contract == SELECTED:
            require_environment(self.root, self.policy)
        with writer_lock(self.state, self.policy["limits"]["queue_seconds"]):
            self.store = Store(self.state, initialize=initialize)

    def close(self):
        self.store.close()

    def bindings(self):
        # Reused execution machinery calls this before each step. Do not inherit
        # legacy interactive review/bootstrap or its installation approval record.
        contract = self.policy["contract"]
        if policy_for(self.root, contract) != self.policy or self.policy.get("ordinaryReady") is not True:
            raise Blocked("Unified workload/readiness context changed")
        verify_package(self.root, PACKAGE, SELECTED)
        if contract == SELECTED:
            require_environment(self.root, self.policy)
        return verify_package(self.root, contract_snapshot(contract), contract)

    def _quiescent(self):
        if self.store.db.execute(
                "SELECT 1 FROM runs WHERE recovery_required=1 LIMIT 1").fetchone():
            raise Blocked("retained run uncertainty; no amendment or dispatch")

    def provision(self, spec, retry_key):
        with writer_lock(self.state, self.policy["limits"]["queue_seconds"]):
            return self._provision(spec, retry_key)

    def _provision(self, spec, retry_key):
        if not isinstance(retry_key, str) or not 1 <= len(retry_key) <= 200:
            raise Blocked("bounded retry association required, not approval proof")
        with self.store.transaction():
            self._quiescent()
            if self.store.meta("allocation") != "live":
                raise Blocked("allocator fenced")
            rows = self.store.db.execute(
                "SELECT * FROM tasks WHERE mode='unified'").fetchall()
            if len(rows) > 10000:
                raise Blocked("bounded reservation lookup exceeded")
            existing = [dict(r) for r in rows
                        if json.loads(r["plan"])["retry_key"] == retry_key]
            if existing:
                row = existing[0]
                saved = json.loads(row["plan"])
                if saved["draft"]["spec"] != spec:
                    raise Blocked("retry content changed; use supported amendment")
                self.policy = policy_for(self.root, saved["draft"]["contract"])
                self.bindings()
                if row["status"] != "reserved":
                    if row["status"] != "active":
                        raise Blocked("terminal identity cannot be reused")
                    self.check_authorization(row["public_id"],
                                             f".local/tasks/{row['public_id']}.unified.json")
                    return {"task_id": row["public_id"], "revision": row["auth"],
                            "plan": f".local/tasks/{row['public_id']}.unified.json"}
                task_id = row["public_id"]
            else:
                self.policy = policy_for(self.root)
                self.bindings()
                draft = prepare(self.root, spec)
                number = self.store.db.execute("INSERT INTO tasks DEFAULT VALUES").lastrowid
                task_id = f"FG-{number:08d}"
                saved = {"retry_key": retry_key, "draft": draft, "revision": 1,
                         "namespace": self.store.meta("namespace"), "contract_snapshot": SNAPSHOT}
                saved["markdown"] = self.admitted_markdown(task_id, saved)
                self.store.db.execute(
                    "UPDATE tasks SET public_id=?,mode='unified',status='reserved',plan=? WHERE id=?",
                    (task_id, encoded(saved), number))
                self.store.event("unified_reserved", task_id)
        # Reservation is durable before plan publication; interruption consumes
        # the ID. The same retry key resumes it rather than minting another.
        return self._seal(task_id, saved)

    def _seal(self, task_id, saved):
        if saved["draft"]["contract"] == SELECTED:
            # Interrupted reservations must satisfy today's structural decision
            # before publication too; never rewrite a retained historical seal.
            prepare(self.root, saved["draft"]["spec"])
            validate_regression_guard(self.root, saved["markdown"])
        with self.store.transaction():
            self._quiescent()
            row = self.store.task(task_id)
            if (row["mode"] == "unified" and row["status"] == "active" and
                    json.loads(row["plan"]) == saved):
                return {"task_id": task_id, "revision": row["auth"],
                        "plan": f".local/tasks/{task_id}.unified.json"}
            if row["mode"] != "unified" or row["status"] != "reserved":
                raise Blocked("reservation changed")
            if json.loads(row["plan"]) != saved:
                raise Blocked("stale reservation content")
            relative = f".local/tasks/{task_id}.unified.json"
            atomic_json(inside(self.root, relative, must_exist=False), saved)
            tier = saved["draft"]["spec"]["tier"]
            self.store.decision("unified_seal", task_id, saved)
            self.store.db.execute(
                "UPDATE tasks SET status='active',plan=?,plan_digest=?,tier=?,tier_digest=?,"
                "policy_digest=?,auth=? WHERE public_id=?",
                (encoded(saved), digest(saved), tier, digest(self.policy["tiers"][tier]),
                 digest(self.policy), saved["revision"], task_id))
            self.store.event("unified_sealed", task_id,
                             payload={"revision": saved["revision"], "relative": relative})
        return {"task_id": task_id, "revision": saved["revision"], "plan": relative}

    def check_authorization(self, task_id, relative, requested=None):
        # Method name inherited by the runner; this is local validity, not native approval.
        row = self.store.task(task_id)
        if row["mode"] != "unified":
            raise Blocked("historical contract: use retained handler; no automatic rebinding")
        if row["status"] != "active" or row["suspended"]:
            raise Blocked("inactive or terminal record")
        plan = read_json(inside(self.root, relative))
        recorded = json.loads(row["plan"])
        if plan != recorded or digest(plan) != row["plan_digest"]:
            raise Blocked("stale local plan context")
        if recorded["contract_snapshot"] != contract_snapshot(recorded["draft"]["contract"]):
            raise Blocked("wrong historical contract snapshot")
        self.policy = policy_for(self.root, recorded["draft"]["contract"])
        self.bindings()
        verify_package(self.root, recorded["contract_snapshot"], recorded["draft"]["contract"])
        if (row["policy_digest"] != digest(self.policy) or
                row["tier_digest"] != digest(self.policy["tiers"][row["tier"]]) or
                (requested is not None and requested != row["tier"])):
            raise Blocked("wrong tier or changed workload; amendment required")
        if digest(read_json(inside(self.root, BASELINE))) != recorded["draft"]["baseline_digest"]:
            raise Blocked("baseline context changed")
        if recorded["draft"]["contract"] == SELECTED:
            validate_regression_guard(self.root, recorded["markdown"])
        return row

    def amend(self, task_id, spec, expected_revision):
        with writer_lock(self.state, self.policy["limits"]["queue_seconds"]):
            return self._amend(task_id, spec, expected_revision)

    def _amend(self, task_id, spec, expected_revision):
        self.policy = policy_for(self.root)
        self.bindings()
        draft = prepare(self.root, spec)  # rejected candidates never alter the seal
        with self.store.transaction():
            self._quiescent()
            row = self.store.task(task_id)
            if row["mode"] != "unified" or row["status"] != "active" or row["auth"] != expected_revision:
                raise Blocked("stale amendment or historical record")
            saved = json.loads(row["plan"])
            saved.update(draft=draft, revision=expected_revision + 1,
                         contract_snapshot=SNAPSHOT)
            saved["markdown"] = self.admitted_markdown(task_id, saved)
            self.store.db.execute(
                "UPDATE tasks SET status='reserved',plan=? WHERE public_id=?",
                (encoded(saved), task_id))
            self.store.event("unified_amendment_reserved", task_id,
                             payload={"previous_revision": expected_revision})
        return self._seal(task_id, saved)

    @staticmethod
    def admitted_markdown(task_id, saved):
        text = saved["draft"]["markdown"]
        text = text.replace("UNADMITTED_NATIVE_DRAFT",
                            f"Task: {task_id}\nRevision: {saved['revision']}", 1)
        text = text.replace("**Intended command (not bound):**", "**Command:**", 1)
        return text.replace(
            "**First action:** execution admission through unified-admit, then sealed-context "
            "validation through unified-run. Do not switch tiers without a supported amendment.",
            "**Do not switch tiers:** This ID is strictly bound to this tier. Other tiers "
            "block execution; changes require a supported amendment. Dispatch with unified-run.", 1)

    def required_run(self, task_id, relative, requested=None):
        with writer_lock(self.state, self.policy["limits"]["queue_seconds"]):
            self._quiescent()
            row = self.check_authorization(task_id, relative, requested)
            # Scope the Markdown checker to this verified seal rather than letting
            # the sanitized child environment fall back to every historical plan.
            saved = json.loads(row["plan"])
            plan_file = inside(self.root, f".local/tasks/{task_id}.validation.md", must_exist=False)
            plan_file.parent.mkdir(parents=True, exist_ok=True)
            plan_file.write_text(saved["markdown"], encoding="utf-8")
            self.validation_plan_file = str(plan_file)
            before = self.affected_snapshot(row)
            try:
                result = Gate.execute(self, task_id, row["tier"], "required_tier_validation",
                                      row["auth"], self.policy["limits"]["run_seconds"])
            finally:
                self.validation_plan_file = None
            after = self.affected_snapshot(row)
            result["unified_affected_before"] = before
            result["unified_affected_after"] = after
            spec = json.loads(row["plan"])["draft"]["spec"]
            catalog = read_json(inside(self.root, BASELINE))
            all_accepted = True
            for step, definition in zip(result["steps"], self.policy["tiers"][row["tier"]]["steps"]):
                if step.get("outcome", {}).get("healthy_release") is not True:
                    all_accepted = False
                if step["status"] != "PASSED":
                    outcome = step.get("outcome", {})
                    if (outcome.get("healthy_release") is True and outcome.get("reason") == "finished"
                            and type(outcome.get("raw_exit")) is int and outcome["raw_exit"] > 0):
                        text = read_bytes(inside(self.state, step["raw_log"])).decode("utf-8", "replace")
                        step["baseline_classification"] = classify(definition, text, catalog, spec["baselines"])
                    if step.get("baseline_classification", {}).get("disposition") != "IGNORED_BASELINE":
                        all_accepted = False
            result["assessment"] = ("PASSED" if all_accepted and before == after and
                                    result["snapshot"]["digest"] == result["final_snapshot"]["digest"]
                                    else "FAILED")
            with self.store.transaction():
                self.store.db.execute("UPDATE runs SET payload=? WHERE id=?",
                                      (encoded(result), result["run_id"]))
                self.store.event("unified_target_bound", task_id, result["run_id"],
                                 {"unchanged": before == after, "target": after})
            return result

    def affected_snapshot(self, row):
        spec = json.loads(row["plan"])["draft"]["spec"]
        files = {}
        for relative in spec["changes"]:
            target = inside(self.root, relative, must_exist=False)
            files[relative] = (hashlib.sha256(read_bytes(target)).hexdigest()
                               if target.exists() else "missing")
        return digest(files)

    def complete(self, task_id, relative, run_id):
        with writer_lock(self.state, self.policy["limits"]["queue_seconds"]):
            self._quiescent()
            task = self.check_authorization(task_id, relative)
            run = self.store.db.execute(
                "SELECT * FROM runs WHERE id=? AND task_id=?", (run_id, task_id)).fetchone()
            if (run is None or run["auth"] != task["auth"] or run["tier"] != task["tier"] or
                    run["purpose"] != "required_tier_validation" or run["status"] != "finished" or
                    run["recovery_required"]):
                raise Blocked("missing or stale bound run")
            value = json.loads(run["payload"])
            definitions = self.policy["tiers"][task["tier"]]["steps"]
            if (value.get("assessment") != "PASSED" or
                    value.get("policy_digest") != digest(self.policy) or
                    value.get("tier_digest") != task["tier_digest"] or
                    value.get("unified_affected_before") != value.get("unified_affected_after") or
                    value.get("unified_affected_after") != self.affected_snapshot(task) or
                    value.get("final_snapshot", {}).get("digest") != snapshot(self.root)["digest"] or
                    len(value.get("steps", [])) != len(definitions)):
                raise Blocked("nonpassing, incomplete or stale evidence")
            for actual, expected in zip(value["steps"], definitions):
                if (actual.get("name") != expected["name"] or
                        actual.get("outcome", {}).get("healthy_release") is not True):
                    raise Blocked("incomplete required step")
                log = inside(self.state, actual["raw_log"])
                if hashlib.sha256(read_bytes(log)).hexdigest() != actual["log_digest"]:
                    raise Blocked("run evidence changed")
                if actual.get("status") != "PASSED" or actual.get("report", {}).get("complete") is not True:
                    spec = json.loads(task["plan"])["draft"]["spec"]
                    classification = classify(expected, read_bytes(log).decode("utf-8", "replace"),
                                              read_json(inside(self.root, BASELINE)), spec["baselines"])
                    if (classification["disposition"] != "IGNORED_BASELINE" or
                            classification != actual.get("baseline_classification")):
                        raise Blocked("unresolved failure/owned repair")
            self.store.check_journal()
            with self.store.transaction():
                # Preserve original repair rows; current full workload evidence
                # records their resolution/active-ignore disposition separately.
                self.store.decision("unified_repair_disposition", task_id,
                                    {"run": run_id, "revision": task["auth"],
                                     "steps": value["steps"]})
                self.store.db.execute(
                    "UPDATE tasks SET status='completed',assessment='PASS' WHERE public_id=?",
                    (task_id,))
                self.store.event("unified_completed", task_id, run_id,
                                 {"revision": task["auth"], "assessment": "PASS"})
            return {"task_id": task_id, "assessment": "PASS",
                    "nativeAuthorizationObserved": "NOT_OBSERVED"}
