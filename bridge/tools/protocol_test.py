#!/usr/bin/env python3
"""Offline protocol test for RoomDeck Bridge.

Starts local mock servers (Samsung TV WebSocket in four modes, Samsung REST, ntfy,
Wake-on-LAN UDP), compiles the pure-Java bridge classes with the JDK from .toolchain,
runs bridge/tools/MockTest.java and checks both the Java results and what the mocks saw.

    python3 bridge/tools/protocol_test.py
"""
import base64
import hashlib
import json
import os
import shutil
import socket
import struct
import subprocess
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, unquote, urlparse

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
JAVA_HOME = os.path.join(ROOT, "..", ".toolchain", "jdk")
JAVAC = os.path.join(JAVA_HOME, "bin", "javac")
JAVA = os.path.join(JAVA_HOME, "bin", "java")
OUT = "/tmp/rdproto"
PURE = ["Json.java", "TvProtocol.java", "TvLink.java", "SamsungRest.java", "Ntfy.java", "NtfyStream.java", "TvMouse.java"]

WS_LOG = os.path.join(OUT, "ws.log")
UDP_LOG = os.path.join(OUT, "udp.log")
ws_lock = threading.Lock()


def log_ws(line):
    with ws_lock:
        with open(WS_LOG, "a") as f:
            f.write(line + "\n")


def recv_exact(conn, n):
    buf = b""
    while len(buf) < n:
        chunk = conn.recv(n - len(buf))
        if not chunk:
            return buf
        buf += chunk
    return buf


def ws_send(conn, opcode, payload):
    b = bytearray([0x80 | opcode])
    n = len(payload)
    if n < 126:
        b.append(n)
    elif n <= 65535:
        b += bytes([126]) + struct.pack(">H", n)
    else:
        b += bytes([127]) + struct.pack(">Q", n)
    b += payload
    conn.sendall(bytes(b))


def ws_recv(conn):
    h = recv_exact(conn, 2)
    if len(h) < 2:
        return None
    b0, b1 = h[0], h[1]
    op = b0 & 0x0F
    masked = b1 & 0x80
    ln = b1 & 0x7F
    if ln == 126:
        ln = struct.unpack(">H", recv_exact(conn, 2))[0]
    elif ln == 127:
        ln = struct.unpack(">Q", recv_exact(conn, 8))[0]
    mask = recv_exact(conn, 4) if masked else None
    data = recv_exact(conn, ln) if ln else b""
    if mask:
        data = bytes(c ^ mask[i & 3] for i, c in enumerate(data))
    return op, data


def ws_handler(conn, mode):
    try:
        data = b""
        while b"\r\n\r\n" not in data:
            chunk = conn.recv(4096)
            if not chunk:
                return
            data += chunk
        head = data.split(b"\r\n\r\n")[0].decode("latin1")
        key = ""
        for line in head.split("\r\n"):
            if line.lower().startswith("sec-websocket-key:"):
                key = line.split(":", 1)[1].strip()
        if mode == "silent":
            time.sleep(20)
            return
        accept = base64.b64encode(hashlib.sha1((key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").encode()).digest()).decode()
        conn.sendall(("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: "
                      + accept + "\r\n\r\n").encode())
        if mode == "connect":
            ws_send(conn, 1, json.dumps({"event": "ms.channel.connect",
                                         "data": {"clients": [], "id": "mock-id", "token": "tok-12345678"}}).encode())
            ws_send(conn, 9, b"hi")  # ping: the client must answer pong
        elif mode == "unauth":
            ws_send(conn, 1, b'{"event":"ms.channel.unauthorized"}')
        # "noevent": 101 upgrade, then silence
        conn.settimeout(5)
        while True:
            try:
                fr = ws_recv(conn)
            except Exception:
                break
            if fr is None:
                break
            op, payload = fr
            if op == 1:
                log_ws("TEXT " + payload.decode("utf-8", "replace"))
            elif op == 10:
                log_ws("PONG " + payload.decode("utf-8", "replace"))
            elif op == 9:
                log_ws("PING")
            elif op == 8:
                log_ws("CLOSE")
                break
    except Exception as e:
        log_ws("SERVER-ERR " + repr(e))
    finally:
        try:
            conn.close()
        except Exception:
            pass


def start_ws(mode):
    srv = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    srv.bind(("127.0.0.1", 0))
    srv.listen(5)
    port = srv.getsockname()[1]

    def loop():
        while True:
            try:
                conn, _ = srv.accept()
            except Exception:
                return
            threading.Thread(target=ws_handler, args=(conn, mode), daemon=True).start()

    threading.Thread(target=loop, daemon=True).start()
    return port


class Mock:
    lock = threading.Lock()
    messages = []
    apps = []
    joins = []
    n = 0


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _send(self, code, body, ctype="application/json"):
        b = body.encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def do_GET(self):
        u = urlparse(self.path)
        if u.path == "/api/v2/":
            self._send(200, json.dumps({
                "device": {"PowerState": "on", "name": "Mock TV", "wifiMac": "aa:bb:cc:dd:ee:ff",
                           "modelName": "QE55MOCK", "TokenAuthSupport": "true"},
                "id": "uuid-mock", "isSupport": "{}"
            }))
            return
        parts = u.path.strip("/").split("/")
        if len(parts) == 2 and parts[0] == "v1" and parts[1] == "ios":
            self._send(404, "{}")
            return
        if len(parts) == 2 and parts[1] == "json":
            q = parse_qs(u.query)
            since = q.get("since", ["0"])[0]
            if "poll" not in q:
                # Live stream like ntfy: keep the response open and send new lines as they come.
                self.send_response(200)
                self.send_header("Content-Type", "application/x-ndjson")
                self.end_headers()
                self.wfile.write(b'{"id":"open1","event":"open"}\n')
                self.wfile.flush()
                n0 = Mock.n
                end = time.time() + 6
                while time.time() < end:
                    with Mock.lock:
                        new = [m for m in Mock.messages if m["n"] > n0 and m["topic"] == parts[0]]
                    for m in new:
                        self.wfile.write((json.dumps({"id": m["id"], "time": 123, "event": "message",
                                                      "topic": m["topic"], "message": m["message"]}) + "\n").encode())
                        self.wfile.flush()
                        n0 = m["n"]
                    time.sleep(0.1)
                return
            since_n = None
            if since.isdigit():
                since_n = int(since)
            elif since.startswith("m") and since[1:].isdigit():
                since_n = int(since[1:])   # message id, as returned by ntfy
            out = []
            with Mock.lock:
                for m in Mock.messages:
                    if parts[0] != m["topic"]:
                        continue
                    if since_n is not None and m["n"] <= since_n:
                        continue
                    out.append(json.dumps({"id": m["id"], "time": 123, "event": m.get("event", "message"),
                                           "topic": m["topic"], "message": m["message"]}))
            self._send(200, "\n".join(out) + ("\n" if out else ""), "application/x-ndjson")
            return
        self._send(404, "{}")

    def do_POST(self):
        u = urlparse(self.path)
        n = int(self.headers.get("Content-Length") or 0)
        body = self.rfile.read(n).decode("utf-8")
        parts = u.path.strip("/").split("/")
        if parts == ["v1", "ios", "verify"]:
            # ntfy "join": the phone registers its topic as an iOS-app topic. Reply with an "open" event.
            ep = json.loads(body).get("endpoint", "")
            tp = urlparse(ep).path.strip("/")
            with Mock.lock:
                Mock.n += 1
                Mock.messages.append({"id": "o%d" % Mock.n, "n": Mock.n, "topic": tp, "message": body, "event": "open"})
                Mock.joins.append(body)
            self._send(200, json.dumps({"id": "o%d" % Mock.n, "event": "open", "message": body}), "application/x-ndjson")
            return
        if parts and parts[0] == "api":
            aid = unquote(parts[-1])
            with Mock.lock:
                Mock.apps.append(aid)
            self._send(200, "true" if aid in ("111299001912", "3201907018807", "org.tizen.browser") else "false", "text/plain")
            return
        if len(parts) == 1:
            with Mock.lock:
                Mock.n += 1
                m = {"id": "m%d" % Mock.n, "n": Mock.n, "topic": parts[0], "message": body}
                Mock.messages.append(m)
            self._send(200, json.dumps({"id": m["id"], "event": "message", "message": body}))
            return
        self._send(404, "{}")


def start_udp():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    s.bind(("127.0.0.1", 0))
    port = s.getsockname()[1]

    def loop():
        while True:
            try:
                data, _ = s.recvfrom(2048)
            except Exception:
                return
            with open(UDP_LOG, "a") as f:
                f.write(data.hex() + "\n")

    threading.Thread(target=loop, daemon=True).start()
    return port


def main():
    if os.path.isdir(OUT):
        shutil.rmtree(OUT)
    os.makedirs(OUT)
    for f in (WS_LOG, UDP_LOG):
        open(f, "w").close()

    p_connect = start_ws("connect")
    p_unauth = start_ws("unauth")
    p_noevent = start_ws("noevent")
    p_silent = start_ws("silent")
    udp_port = start_udp()
    mock_port = start_ws("connect")
    http = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    http_port = http.server_address[1]
    threading.Thread(target=http.serve_forever, daemon=True).start()

    srcs = [os.path.join(ROOT, "bridge/src/main/java/de/roomdeck/bridge", f) for f in PURE]
    srcs.append(os.path.join(ROOT, "bridge/tools/MockTest.java"))
    c = subprocess.run([JAVAC, "-encoding", "UTF-8", "-d", OUT] + srcs, capture_output=True, text=True)
    if c.returncode != 0:
        print("JAVAC FAILED\n" + c.stdout + c.stderr)
        return 1

    topic = "rdbtest-" + str(int(time.time()))
    p = subprocess.run([JAVA, "-cp", OUT, "MockTest", str(p_connect), str(p_unauth), str(p_noevent), str(p_silent),
                        str(http_port), str(http_port), topic, str(udp_port), str(mock_port), "rdbmap-" + topic],
                       capture_output=True, text=True, timeout=120)
    print(p.stdout.strip())
    if p.stderr.strip():
        print("STDERR:", p.stderr.strip())

    problems = []
    if "ALL OK" not in p.stdout:
        problems.append("MockTest did not report ALL OK")
    time.sleep(0.4)
    wslog = open(WS_LOG).read()
    expect = [
        'TEXT {"method":"ms.remote.control","params":{"Cmd":"Click","DataOfCmd":"KEY_VOLUP","Option":"false","TypeOfRemote":"SendRemoteKey"}}',
        '"Cmd":"SGFsbG8gV2VsdA==","DataOfCmd":"base64","TypeOfRemote":"SendInputString"',
        '"TypeOfRemote":"SendInputEnd"',
        '"event":"ed.apps.launch"',
        '"appId":"111299001912"',
        "PONG hi",
    ]
    for e in expect:
        if e not in wslog:
            problems.append("mock TV did not receive: " + e)
    texts = [l for l in wslog.split("\n") if l.startswith("TEXT ")]
    chat_texts = [l for l in texts if "ProcessMouseDevice" not in l]
    if len(chat_texts) != 4:
        problems.append("expected exactly 4 chat text frames, saw %d" % len(chat_texts))
    moves = [l for l in texts if '"Cmd":"Move"' in l]
    clicks = [l for l in texts if '"Cmd":"LeftClick"' in l]
    wheels = [l for l in texts if '"Cmd":"Right"' in l or '"Cmd":"Left"' in l]
    if not moves:
        problems.append("mock TV received no mouse moves from the phone's mouse")
    if not any('"x":650,"y":420' in l for l in moves):
        problems.append("mock TV did not receive the newest move (650,420)")
    if len(clicks) < 2:
        problems.append("mock TV did not receive the clicks of both mouse sessions (%d)" % len(clicks))
    if len(wheels) < 1:
        problems.append("mock TV received no mouse wheel")
    if '"send":"' in "".join(clicks):
        problems.append("mouse click carried a position; it must be a plain LeftClick")
    udp = open(UDP_LOG).read()
    magic = ("ff" * 6 + "aabbccddeeff" * 16)
    if magic not in udp:
        problems.append("Wake-on-LAN magic packet not received")
    with Mock.lock:
        if Mock.apps != ["111299001912", "000000"]:
            problems.append("REST app launches: %r" % (Mock.apps,))
        chat_msgs = [m for m in Mock.messages if m.get("event", "message") == "message"]
        if len(chat_msgs) != 5:
            problems.append("ntfy mock messages: %r" % (Mock.messages,))
        if len(Mock.joins) != 1:
            problems.append("ntfy join calls: %r" % (Mock.joins,))
    if problems:
        print("PROBLEMS:")
        for pr in problems:
            print(" -", pr)
        print("--- ws.log ---\n" + wslog)
        return 1
    print("MOCK CHECKS OK (4 chat WS text frames, %d mouse moves + %d clicks + %d wheel, pong, 2 REST launches, 5 ntfy messages incl. live stream, 1 join, WoL packet, 3 WS failure modes)"
          % (len(moves), len(clicks), len(wheels)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
