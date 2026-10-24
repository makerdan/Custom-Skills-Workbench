"""Conservative exact-signature classification; unknown report formats never pass."""
import hashlib
import re

from common import Blocked


def validate_catalog(catalog, declarations):
    if catalog.get("schema") != 1 or not isinstance(catalog.get("records"), list):
        raise Blocked("malformed baseline catalog")
    records = {}
    for row in catalog["records"]:
        if (not isinstance(row, dict) or
                set(row) != {"id", "suite", "test", "signature", "active"} or
                not all(isinstance(row[k], str) and row[k] for k in ("id", "suite", "test")) or
                not re.fullmatch(r"[a-f0-9]{64}", str(row["signature"])) or
                type(row["active"]) is not bool or row["id"] in records):
            raise Blocked("invalid or duplicate baseline record")
        records[row["id"]] = row
    if not isinstance(declarations, list):
        raise Blocked("baseline declarations must be a list")
    selected = {}
    for row in declarations:
        if (not isinstance(row, dict) or set(row) != {"id", "disposition"} or
                row["id"] not in records or row["id"] in selected or
                row["disposition"] not in ("Ignored baseline", "Owned baseline repair")):
            raise Blocked("exact known baseline declaration required")
        selected[row["id"]] = row["disposition"]
    return records, selected


def failures(step, text):
    """Only recognized complete failed reports permit an ignored classification.

    A compiler/exit check is one named command check. Python unittest failures
    use their exact test identifier plus complete traceback block. Node failures
    remain unresolved until an unambiguous per-test parser is available.
    """
    signature = lambda value: hashlib.sha256(value.encode("utf-8")).hexdigest()
    if step["parser"] == "exit":
        return [(step["name"], "command", signature(text))] if text.strip() else None
    if step["parser"] != "gate":
        return None
    summary = re.findall(r"(?m)^FAILED \(([^)]+)\)$", text)
    ran = re.findall(r"(?m)^Ran (\d+) tests? in ", text)
    if len(summary) != 1 or len(ran) != 1 or int(ran[0]) == 0:
        return None
    counts = re.fullmatch(r"(?:failures=(\d+))?(?:, )?(?:errors=(\d+))?", summary[0])
    if not counts:
        return None
    expected = sum(int(n or 0) for n in counts.groups())
    blocks = re.findall(
        r"(?ms)^(?:FAIL|ERROR): ([^\n]+)\n-{10,}\n(.*?)(?=^={10,}\n|^-{10,}\nRan )", text)
    if not expected or len(blocks) != expected:
        return None
    return [(step["name"], name, signature(detail)) for name, detail in blocks]


def classify(step, text, catalog, declarations):
    records, selected = validate_catalog(catalog, declarations)
    observed = failures(step, text)
    if not observed:
        return {"disposition": "POTENTIAL_REGRESSION", "reason": "unrecognized/incomplete failure report"}
    matches = []
    for suite, test, signature in observed:
        found = [row for row in records.values() if
                 (row["suite"], row["test"], row["signature"]) == (suite, test, signature)]
        # Ambiguous duplicate signatures fail closed, even if IDs differ.
        if len(found) != 1:
            return {"disposition": "POTENTIAL_REGRESSION", "reason": "unlisted/ambiguous exact failure"}
        row = found[0]
        disposition = selected.get(row["id"])
        if disposition == "Owned baseline repair":
            return {"disposition": "OWNED_REPAIR_FAILED", "baseline": row["id"]}
        if disposition != "Ignored baseline" or not row["active"]:
            return {"disposition": "POTENTIAL_REGRESSION", "reason": "not an active declared ignore"}
        matches.append(row["id"])
    return {"disposition": "IGNORED_BASELINE", "baselines": matches,
            "observed": [list(row) for row in observed]}
