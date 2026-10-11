"""Bounded combined-output spool under an already supervised independent entry."""
import hashlib
import os
from .model import positive, require, text


class Capture:
    def __init__(self, fd, run, maximum):
        self.fd, self.run, self.maximum = fd, text(run), positive(maximum)
        self.bytes = 0
        self.hash = hashlib.sha256()
        self.overflow = False
        self.failed = False
        self.closed = False

    def append(self, chunk):
        require(not self.closed and type(chunk) is bytes, "invalid capture append")
        if self.failed or self.overflow:
            return False
        keep = chunk[:max(0, self.maximum - self.bytes)]
        self.overflow = len(keep) != len(chunk)
        try:
            offset = 0
            while offset < len(keep):
                count = os.write(self.fd, keep[offset:])
                require(count > 0, "capture write stalled")
                offset += count
            self.bytes += len(keep)
            self.hash.update(keep)
        except BaseException:
            self.failed = True
            raise
        return not self.overflow

    def finish(self, reference, stdout_eof, stderr_eof, durable_ack):
        require(not self.closed, "capture already finalized")
        self.closed = True
        try:
            os.fsync(self.fd)
        except BaseException:
            self.failed = True
            raise
        require(stdout_eof is True and stderr_eof is True
                and not self.failed and not self.overflow, "incomplete capture")
        # Real storage provider verifies file and parent directory sync/identity.
        require(durable_ack is True, "missing durable storage acknowledgement")
        return {"schema": "core6-storage/v1", "run": self.run, "durable": True,
                "complete": True, "truncated": False, "reference": text(reference),
                "sha256": self.hash.hexdigest(), "bytes": self.bytes}
