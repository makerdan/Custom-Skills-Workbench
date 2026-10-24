"""Real-provider adapter boundary. No provider installed and no shell fallback.

Host integration must supply and independently prove a carrier outside the
workload event loop. No timers, signals, PID scans or legacy/v4 fixture imports
here can manufacture independent supervision.
"""
from copy import deepcopy
from typing import Protocol
from .model import Clock, registered_scope, require, text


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
    # With unknown reservation/registration, reconcile exact run/entry ownership;
    # absence of a receipt is not evidence of non-launch. Never stop unrelated work.
    def stop_owned(self, run, registration, original_scope, reason): ...
    def store_capture(self, registration, original_scope): ...
    def retain_uncertainty(self, run, registration, original_scope, reason): ...


class CheckedAdapter:
    def __init__(self, foundation, carrier, entry_receipt, scope):
        require(carrier is not None, "missing independent carrier")
        owned_scope = deepcopy(scope)
        registered_scope(owned_scope)
        carrier.verify_entry(entry_receipt, deepcopy(owned_scope))
        # Exact argv/roots/hooks/config/children are an authenticated graph, not passthrough.
        self.foundation, self.carrier = foundation, carrier
        self.scope, self.entry_receipt = owned_scope, deepcopy(entry_receipt)

    def dispatch(self, request, run, local=None, revision=None):
        """One finite entry. No retry, budget reset, direct or remote dispatch."""
        text(request)
        # Neither the constructor caller nor provider callbacks can edit this entry.
        s, f, carrier = deepcopy(self.scope), self.foundation, self.carrier
        registered_scope(s)
        carrier.verify_entry(self.entry_receipt, deepcopy(s))
        registered = None
        reservation_attempted = False
        try:
            # An exception cannot establish non-commit. The independent carrier
            # reconciles possible ownership under the same original entry/grant.
            reservation_attempted = True
            reservation = f.reserve(request + ":reserve", run, local, revision, s["binding"],
                                    s["grant"], s["effective_limits"], s["approved_limits"],
                                    carrier.clock(), s["resources"], s["snapshot"],
                                    s["kind"], s["operation"])
            f.revalidate(request + ":revalidate", run, carrier.clock())
            # Independent pre-registration/private gate keeps workload undispatched.
            registered = carrier.register_private_gate(run, deepcopy(s), reservation["deadline"])
            f.registered(request + ":registered", run, registered, carrier.clock())
            f.attempt(request + ":attempt", run, carrier.clock())
            # Transaction success is required before user gate release.
            f.dispatch_gate(request + ":dispatch", run, carrier, s)
            raw = carrier.wait_and_capture(registered, deepcopy(s))
            stop = carrier.stop_owned(run, registered, deepcopy(s), "entry_finished")
            storage = carrier.store_capture(registered, deepcopy(s))
            return f.finish(request + ":finish", run, stop, storage, raw)
        except BaseException:
            # Cleanup cannot depend on healthy logging, current admission expiry,
            # DB availability, the owner's event loop, or unexpired new permission.
            # Carrier/guardian must enforce it independently, including pre-register failures.
            if reservation_attempted:
                try:
                    carrier.stop_owned(run, registered, deepcopy(s), "entry_error")
                finally:
                    carrier.retain_uncertainty(run, registered, deepcopy(s), "entry_error")
            raise
