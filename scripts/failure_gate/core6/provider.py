"""Real-provider adapter boundary. No provider installed and no shell fallback.

Host integration must supply and independently prove a carrier outside the
workload event loop. No timers, signals, PID scans or legacy/v4 fixture imports
here can manufacture independent supervision.
"""
from typing import Protocol
from .model import Clock, digest, require, text


class Authority(Protocol):
    """Each call verifies genuine host records; none accepts agent-written flags."""
    def verify(self, kind, subject, payload): ...
    def decision(self, decision, exact_binding): ...
    def graph(self, exact_binding): ...
    def original_grant(self, grant, project, epoch): ...
    def budget(self, grant, effective, approved, exact_binding): ...
    def operation(self, kind, operation, exact_binding): ...
    def registration(self, receipt, row): ...
    def start(self, receipt, row): ...
    def stop(self, receipt, row): ...
    def storage(self, receipt, row): ...
    def nonlaunch(self, receipt, row): ...
    def recovery(self, decision, row, stop, storage): ...
    def lookup(self, project, maximum): ...
    def inventory(self, inventory, project, namespace, epoch): ...
    def reconciliation(self, receipt, namespace): ...
    def post_backup(self, inventory, namespace): ...
    def restore_scope(self, kind, scope, source, destination): ...
    def frozen_snapshot(self, source, scope): ...
    def durable_backup(self, destination, scope): ...


class Carrier(Protocol):
    """Trusted independently supervised whole-entry containment/storage provider.

    enter is acquired by the host BEFORE constructing Foundation or doing reads.
    Covers queue, DB/approval stalls, setup/hooks/tests, capture and teardown.
    Owner/carrier loss stops new launches and cleans the exact transitive tree
    under ORIGINAL grant; an independent guardian covers carrier loss.
    Unknown scope/escaped child denies. No unrelated process may be signalled.
    Typed acknowledgements are independently verified by Authority, not this ABI.
    """
    def verify_entry(self, entry_receipt, scope): ...
    def clock(self) -> Clock: ...
    def register_private_gate(self, run, scope, deadline): ...
    def release_gate(self, registration, scope): ...
    def wait_and_capture(self, registration, scope): ...
    def stop_owned(self, registration, original_scope, reason): ...
    def store_capture(self, registration, original_scope): ...
    def retain_uncertainty(self, run, registration, original_scope, reason): ...


class CheckedAdapter:
    def __init__(self, foundation, carrier, entry_receipt, scope):
        require(carrier is not None, "missing independent carrier")
        require(type(scope) is dict and set(scope) == {
            "entry", "graph", "binding", "grant", "effective_limits", "approved_limits",
            "snapshot", "resources", "kind", "operation",
        }, "incomplete registered scope")
        carrier.verify_entry(entry_receipt, scope)
        require(digest(scope["graph"]) == scope["binding"]["graph_digest"],
                "expanded command graph")
        # Exact argv/roots/hooks/config/children are an authenticated graph, not passthrough.
        self.foundation, self.carrier, self.scope = foundation, carrier, scope

    def dispatch(self, request, run, local=None, revision=None):
        """One finite entry. No retry, budget reset, direct or remote dispatch."""
        text(request)
        s, f, carrier = self.scope, self.foundation, self.carrier
        registered = None
        reserved = False
        try:
            reservation = f.reserve(request + ":reserve", run, local, revision, s["binding"],
                                    s["grant"], s["effective_limits"], s["approved_limits"],
                                    carrier.clock(), s["resources"], s["snapshot"],
                                    s["kind"], s["operation"])
            reserved = True
            f.revalidate(request + ":revalidate", run, carrier.clock())
            # Independent pre-registration/private gate keeps workload undispatched.
            registered = carrier.register_private_gate(run, s, reservation["deadline"])
            f.registered(request + ":registered", run, registered, carrier.clock())
            f.attempt(request + ":attempt", run, carrier.clock())
            # Transaction success is required before user gate release.
            f.dispatch_gate(request + ":dispatch", run, carrier, s)
            raw = carrier.wait_and_capture(registered, s)
            stop = carrier.stop_owned(registered, s, "entry_finished")
            storage = carrier.store_capture(registered, s)
            return f.finish(request + ":finish", run, stop, storage, raw)
        except BaseException:
            # Cleanup cannot depend on healthy logging, current admission expiry,
            # DB availability, the owner's event loop, or unexpired new permission.
            # Carrier/guardian must enforce it independently, including pre-register failures.
            if reserved:
                try:
                    carrier.stop_owned(registered, s, "entry_error")
                finally:
                    carrier.retain_uncertainty(run, registered, s, "entry_error")
            raise
