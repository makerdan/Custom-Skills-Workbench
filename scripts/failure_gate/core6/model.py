"""Pure validation boundaries; fixture numbers are not approved host budgets."""
from dataclasses import dataclass
import hashlib
import json
import os
import stat


class Denied(Exception):
    """No permission implied; uncertain owned work retains exclusion."""


def require(condition, reason):
    if not condition:
        raise Denied(reason)


def encoded(value):
    return json.dumps(value, sort_keys=True, separators=(",", ":"), allow_nan=False)


def digest(value):
    return hashlib.sha256(encoded(value).encode()).hexdigest()


def positive(value, maximum=2147483647):
    require(type(value) is int and 0 < value <= maximum, "unsafe finite value")
    return value


def text(value):
    require(type(value) is str and 0 < len(value.encode()) <= 4096, "invalid identity")
    return value


BINDING_FIELDS = {
    "project", "namespace", "local_id", "root", "plan_version", "plan_digest",
    "tier", "tier_digest", "parameters_digest", "policy_version", "policy_digest",
    "authorization_version", "graph_digest", "contract_digest",
}
LIMIT_FIELDS = {
    "input_ms", "queue_ms", "step_ms", "startup_ms", "test_ms", "hook_ms",
    "teardown_ms", "termination_ms", "verification_ms", "capture_ms", "parent_ms",
    "registration_ms", "owner_loss_ms", "supervisor_loss_ms", "attempts",
    "input_bytes", "capture_bytes", "children", "resources", "steps",
}
COUNTERS = {"attempts", "work_ms", "capture_bytes", "children", "resources"}


def binding(value):
    require(type(value) is dict and set(value) == BINDING_FIELDS, "incomplete binding")
    for key, item in value.items():
        if key.endswith("_version"):
            positive(item)
        elif key.endswith("_digest"):
            require(type(item) is str and len(item) == 64
                    and all(c in "0123456789abcdef" for c in item), "invalid digest")
        else:
            text(item)
    require(os.path.isabs(value["root"]), "nonabsolute root")
    return digest(value)


def limits(effective, approved):
    require(type(effective) is dict and type(approved) is dict
            and set(effective) == set(approved) == LIMIT_FIELDS, "incomplete limits")
    for key in LIMIT_FIELDS:
        positive(approved[key])
        require(positive(effective[key]) <= approved[key], "enlarged limit")
    cleanup = sum(effective[k] for k in
                  ("teardown_ms", "termination_ms", "verification_ms", "capture_ms"))
    per_step = sum(effective[k] for k in ("startup_ms", "test_ms", "hook_ms"))
    require(per_step <= effective["step_ms"], "step aggregate overflow")
    total = (effective["input_ms"] + effective["queue_ms"] + effective["registration_ms"]
             + effective["steps"] * effective["step_ms"] + cleanup)
    require(total <= effective["parent_ms"] <= 2147483647, "parent aggregate overflow")
    return cleanup


def registered_scope(value):
    """Validate the exact owned entry before reservation and private gate release."""
    require(type(value) is dict and set(value) == {
        "entry", "graph", "binding", "grant", "effective_limits", "approved_limits",
        "snapshot", "resources", "kind", "operation",
    }, "incomplete registered scope")
    binding(value["binding"])
    require(digest(value["graph"]) == value["binding"]["graph_digest"],
            "expanded command graph")
    limits(value["effective_limits"], value["approved_limits"])
    for field in ("entry", "grant", "snapshot"):
        text(value[field])
    require(type(value["resources"]) is list, "invalid resources")
    for resource in value["resources"]:
        text(resource)
    require(len(value["resources"]) == len(set(value["resources"]))
            and len(value["resources"]) <= value["effective_limits"]["resources"],
            "invalid resources")
    require(value["kind"] in ("task", "bootstrap", "planning", "recovery"),
            "unknown operation")
    if value["kind"] == "task":
        require(value["operation"] is None, "task operation alias")
    else:
        text(value["operation"])
    return value


@dataclass(frozen=True)
class Clock:
    lineage: str
    now_ms: int

    def before(self, lineage, deadline):
        text(self.lineage)
        require(type(self.now_ms) is int and self.now_ms >= 0, "invalid clock")
        require(self.lineage == lineage, "restart clock uncertainty")
        require(type(deadline) is int and self.now_ms < deadline, "deadline expired")


def counters(value):
    require(type(value) is dict and set(value) == COUNTERS, "incomplete accounting")
    for amount in value.values():
        require(type(amount) is int and 0 <= amount <= 2147483647, "unsafe accounting")
    return value


def typed_stop(value, run, registration, recovery=False):
    require(type(value) is dict and value.get("schema") == "core6-stop/v1",
            "unknown stop acknowledgement")
    require(value.get("run") == run and value.get("registration") == registration,
            "wrong stop binding")
    require(value.get("finalized") is True and value.get("quiescent") is True
            and value.get("recovery_required") is False, "uncertain stop")
    require(value.get("disposition") in ("stopped", "quarantined"),
            "unknown disposition")
    require(value.get("owned_tree_complete") is True
            and type(value.get("incarnations")) is list, "unknown children")
    for child in value["incarnations"]:
        require(type(child) is dict and set(child) == {"pid", "start", "boot"}
                and type(child["pid"]) is int and child["pid"] > 0
                and type(child["start"]) is int and child["start"] > 0
                and type(child["boot"]) is str and bool(child["boot"]), "unknown incarnation")
    if recovery:
        text(value.get("recovery_decision"))
    return value


def typed_storage(value, run):
    require(type(value) is dict and value.get("schema") == "core6-storage/v1"
            and value.get("run") == run and value.get("durable") is True
            and value.get("complete") is True
            and value.get("truncated") is False, "unconfirmed storage")
    text(value.get("reference"))
    require(type(value.get("sha256")) is str and len(value["sha256"]) == 64
            and all(c in "0123456789abcdef" for c in value["sha256"]), "unknown capture digest")
    require(type(value.get("bytes")) is int and value["bytes"] >= 0, "unknown capture size")
    return value


def successful_result(value, deadline):
    require(type(value) is dict and value.get("exit") == 0
            and type(value.get("exit")) is int and value.get("signal") is None,
            "raw failure")
    require(type(value.get("observed_ms")) is int and value["observed_ms"] < deadline,
            "late zero")
    require(value.get("cancelled") is False and value.get("timed_out") is False
            and value.get("mutated") is False and value.get("complete") is True,
            "incomplete outcome")
    require(type(value.get("steps")) is list and bool(value["steps"]), "missing reports")
    for step in value["steps"]:
        require(type(step) is dict and type(step.get("expected")) is int
                and step["expected"] > 0 and type(step.get("discovered")) is int
                and step["discovered"] == step["expected"]
                and type(step.get("skipped")) is int and step["skipped"] == 0
                and type(step.get("exit")) is int and step["exit"] == 0
                and step.get("signal") is None and step.get("complete") is True,
                "incomplete native report")
    return value


def bounded_read(root, relative, maximum):
    """No symlinks in any component; fd-bounded regular-file read, never secrets."""
    positive(maximum)
    require(type(relative) is str and relative and not os.path.isabs(relative),
            "invalid input path")
    parts = relative.split("/")
    require(all(p not in ("", ".", "..") for p in parts), "escaping input path")
    # Caller supplies a verified root. Walk by descriptors to avoid link races.
    fd = os.open(root, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    try:
        for part in parts[:-1]:
            child = os.open(part, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW, dir_fd=fd)
            os.close(fd)
            fd = child
        file_fd = os.open(parts[-1], os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=fd)
        try:
            require(stat.S_ISREG(os.fstat(file_fd).st_mode), "nonregular input")
            content = bytearray()
            while len(content) <= maximum:
                chunk = os.read(file_fd, min(65536, maximum + 1 - len(content)))
                if not chunk:
                    break
                content.extend(chunk)
            require(len(content) <= maximum, "input overflow")
            return bytes(content)
        finally:
            os.close(file_fd)
    finally:
        os.close(fd)
