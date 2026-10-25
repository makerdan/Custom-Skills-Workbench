"""Local maintenance evidence and current availability, never host/approval identity.

The Agent must check each execution destination. A copied report does not prove
task-worker, workspace restart or restore behavior. No native task calls occur.
"""
import hashlib
import shutil
from pathlib import Path

from common import Blocked, digest, inside, read_bytes, read_json

EVIDENCE = "docs/validation/unified-portable-readiness.json"
CHECKS = ("provisioner", "guarded_plans", "bound_runner", "durable_records", "safe_continuation")
BOUNDARIES = {"process_restart", "task_worker", "workspace_restart", "restore"}


def runtime_digest(root):
    base = Path(root) / "scripts/failure_gate"
    paths = sorted(p for p in base.rglob("*")
                   if p.is_file() and p.suffix in (".py", ".mjs", ".sh")
                   and not p.name.startswith("tests"))
    if not paths or len(paths) > 200:
        raise Blocked("complete bounded gate runtime unavailable")
    # Candidate admission now depends on these read-only Node entry points too.
    paths += [Path(root) / "scripts" / name for name in
              ("check-regression-guard.mjs", "regression-guard-contract.mjs")]
    return digest({str(p.relative_to(root)): hashlib.sha256(
        read_bytes(inside(root, str(p.relative_to(root))))).hexdigest() for p in paths})


def require_environment(root, policy):
    if policy.get("ordinaryReady") is not True:
        raise Blocked(policy.get("readiness", "ordinary admission unavailable"))
    requirements = policy.get("environment")
    if not isinstance(requirements, dict):
        raise Blocked("execution-environment requirements unavailable")
    for command in requirements.get("commands", []):
        if not isinstance(command, str) or not shutil.which(command):
            raise Blocked("required execution command unavailable")
    for relative in requirements.get("requiredFiles", []):
        inside(root, relative)
    observed = read_json(inside(root, EVIDENCE))
    if (observed.get("schema") != 1 or observed.get("contract") != policy["contract"] or
            observed.get("runtimeDigest") != runtime_digest(root) or
            observed.get("requirementsDigest") != digest(requirements)):
        raise Blocked("stale or mismatched environment maintenance evidence")
    if any(observed.get("checks", {}).get(check) != "PASSED" for check in CHECKS):
        raise Blocked("execution-environment checks incomplete")
    boundaries = requirements.get("requiredBoundaries")
    if not isinstance(boundaries, list) or not set(boundaries) <= BOUNDARIES:
        raise Blocked("unsupported lifecycle requirements")
    for boundary in boundaries:
        if observed.get("lifecycle", {}).get(boundary) != "PASSED":
            raise Blocked(f"required lifecycle safety observation unverified: {boundary}")
    return observed


def inspect_environment(root, policy):
    try:
        observation = require_environment(root, policy)
        return {"ready": True, "reason": policy["readiness"],
                "observationScope": observation.get("environment", "not specified"),
                "availability": "CHECKED_IN_CURRENT_FILESYSTEM",
                "lifecycle": observation["lifecycle"]}
    except (Blocked, OSError) as error:
        return {"ready": False, "reason": str(error),
                "availability": "INCOMPLETE_OR_UNVERIFIED"}
