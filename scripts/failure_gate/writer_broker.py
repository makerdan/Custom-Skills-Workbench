"""Pass the held writer descriptor across tools that close inherited FDs."""
import array
from contextlib import contextmanager
import os
from pathlib import Path
import socket
import struct
import tempfile
import threading

from common import Blocked, inherited_writer_lock

SOCKET_ENV = "FAILURE_GATE_WRITER_SOCKET"
ROOT_ENV = "FAILURE_GATE_WRITER_ROOT"


def same_user(connection):
    _, uid, _ = struct.unpack("3i", connection.getsockopt(
        socket.SOL_SOCKET, socket.SO_PEERCRED, struct.calcsize("3i")))
    if uid != os.getuid():
        raise Blocked("writer broker peer mismatch")


@contextmanager
def broker(state, fd):
    """Keep the existing lock; never acquire a new lease or unlock the owner."""
    with inherited_writer_lock(state, fd), tempfile.TemporaryDirectory(prefix="fg-writer-") as directory:
        address = str(Path(directory) / "lock.sock")
        server = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
        stop = threading.Event()
        errors = []
        try:
            server.bind(address)
            os.chmod(address, 0o600)
            server.listen(8)
            server.settimeout(0.1)

            def serve():
                while not stop.is_set():
                    try:
                        connection, _ = server.accept()
                    except socket.timeout:
                        continue
                    try:
                        with connection:
                            connection.settimeout(1)
                            same_user(connection)
                            connection.sendmsg([b"L"], [(socket.SOL_SOCKET, socket.SCM_RIGHTS,
                                                       array.array("i", [fd]))])
                    except (OSError, Blocked) as error:
                        errors.append(str(error))

            thread = threading.Thread(target=serve, daemon=True)
            thread.start()
            try:
                yield address
            finally:
                stop.set()
                thread.join(timeout=2)
                if thread.is_alive() or errors:
                    raise Blocked("writer broker did not release cleanly")
        finally:
            server.close()


@contextmanager
def receive_lock(state, address, timeout):
    descriptors = []
    try:
        with socket.socket(socket.AF_UNIX, socket.SOCK_STREAM) as connection:
            connection.settimeout(timeout)
            connection.connect(address)
            same_user(connection)
            data, messages, flags, _ = connection.recvmsg(
                1, socket.CMSG_SPACE(array.array("i").itemsize), socket.MSG_CMSG_CLOEXEC)
            for level, kind, value in messages:
                if level == socket.SOL_SOCKET and kind == socket.SCM_RIGHTS:
                    received = array.array("i")
                    received.frombytes(value)
                    descriptors.extend(received)
            if data != b"L" or flags & socket.MSG_CTRUNC or len(descriptors) != 1:
                raise Blocked("invalid writer broker descriptor")
            with inherited_writer_lock(state, descriptors[0]) as fd:
                yield fd
    finally:
        for fd in descriptors:
            os.close(fd)
