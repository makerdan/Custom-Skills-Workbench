"""Read-only modular-contract identity. No task admission or native lifecycle checks."""
import hashlib
from pathlib import Path

from common import Blocked, inside, read_bytes, read_json

SELECTED = "cc3b6bf33682701a17e89288bc1afe64d6440ac7856d0b5d6eb1ba5a2dfff15c"
FILES = ("SKILL.md", "references/gate-maintenance.md",
         "references/planning-and-publication.md")
PACKAGE = ".agents/skills/failure-gate-unified"
SNAPSHOT = f"docs/validation/unified-contracts/{SELECTED}"


def verify_package(root, relative, expected):
    """The caller supplies a recorded pin, never trusts a manifest to select one."""
    if not isinstance(expected, str) or len(expected) != 64 or any(
            ch not in "0123456789abcdef" for ch in expected):
        raise Blocked("invalid recorded contract identity")
    manifest = read_json(inside(root, f"{relative}/PACKAGE-MANIFEST.json"))
    if (manifest.get("skill") != "failure-gate-unified" or
            manifest.get("normativeFiles") != sorted(FILES)):
        raise Blocked("wrong normative package")
    hashes = {}
    for name in sorted(FILES):
        hashes[name] = hashlib.sha256(
            read_bytes(inside(root, f"{relative}/{name}"), 128 * 1024)).hexdigest()
    actual = hashlib.sha256("".join(
        f"{name}\0{value}\n" for name, value in hashes.items()).encode()).hexdigest()
    if actual != expected or manifest.get("normativeContractSha256") != expected:
        raise Blocked("normative contract drift")
    return {"digest": actual, "files": hashes}


def inspect_unified(root):
    current = verify_package(root, PACKAGE, SELECTED)
    recorded = verify_package(root, SNAPSHOT, SELECTED)
    if current != recorded:
        raise Blocked("selected snapshot mismatch")
    return {
        "status": "STAGED_NOT_ADMITTED",
        "content": current,
        "nativeAuthorizationObserved": "NOT_OBSERVED",
        "ordinaryAdmission": "BLOCKED",
        "reason": "Unified provisioner, amendment and bound runner integration not accepted",
        "legacy": "Retained handlers and records; no automatic rebinding",
    }
