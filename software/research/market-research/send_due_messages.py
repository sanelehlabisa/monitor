"""Send eligible CSV contacts using research .env, at most seven per channel/day, paced and call-aware."""

import argparse
import base64
from collections import Counter, deque
from itertools import zip_longest
from datetime import date, datetime, timedelta, timezone
from email.message import EmailMessage
from email.policy import SMTP as SMTP_POLICY
from email.utils import format_datetime
import hashlib
import http.client
from http.server import BaseHTTPRequestHandler, HTTPServer
import json
import ipaddress
import os
from pathlib import Path
import random
import smtplib
import re
import ssl
import time
import uuid
from typing import Any, Callable
from urllib.parse import urlsplit

import phonenumbers

from pipeline import (CONTACT_FIELDS, WORKSPACE, RegisterError, atomic_write, csv_bytes, guarded_write,
                      load_contacts, normalize_email, normalize_phone, single_writer, workspace_path)


UTC = timezone.utc
LOCAL = timezone(timedelta(hours=2), "Africa/Johannesburg")
CHANNELS = ("email", "sms")
STATUSES = {"new", "scheduled", "sending", "sent", "failed", "skipped"}
DAILY_CAP = 7
PAUSE_SECONDS = (60, 240)  # random wait between real messages
CALL_NOTE = re.compile(r"\bcall\s*=", re.IGNORECASE)  # owner marks phoned contacts in details
Row = dict[str, str]


def mock_smtp(values: dict[str, str]) -> bool:
    return values.get("SMTP_HOST", "").lower() in {"127.0.0.1", "localhost", "::1"}


def validate_smtp(values: dict[str, str]) -> None:
    try:
        port = int(values.get("SMTP_PORT", "0"))
    except ValueError:
        raise ValueError("SMTP_PORT must be a number.") from None
    host = values.get("SMTP_HOST", "")
    if (not host or (not mock_smtp(values) and not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9.-]*", host))
            or not 1 <= port <= 65535 or values.get("SMTP_SECURE") not in {"true", "false"}):
        raise ValueError("Set a valid SMTP_HOST, SMTP_PORT and SMTP_SECURE in research .env.")
    if not mock_smtp(values) and not (values.get("SMTP_USER") and values.get("SMTP_PASSWORD")):
        raise ValueError("Non-loopback SMTP requires this research account's username/password and verified TLS.")


def load_config(*, email: bool = True) -> dict[str, str]:
    from dotenv import dotenv_values
    values = {k: v or "" for k, v in dotenv_values(WORKSPACE / ".env", interpolate=False).items()}
    if email:
        validate_smtp(values)
        if not normalize_email(values.get("RESEARCH_EMAIL_FROM", "")):
            raise ValueError("Set RESEARCH_EMAIL_FROM in market-research/.env.")
    if not values.get("CONTACTS_CSV"):
        raise ValueError("Set CONTACTS_CSV in market-research/.env.")
    return values


def sms_mode(values: dict[str, str]) -> str:
    value = values.get("SMS_GATEWAY_URL", "").strip()
    if not value:
        return "offline"
    try:
        parsed = urlsplit(value)
        port = parsed.port
        if parsed.username or parsed.password or parsed.query or parsed.fragment or (port is not None and not 1 <= port <= 65535):
            raise ValueError
        if (parsed.scheme == "http" and parsed.hostname in {"127.0.0.1", "localhost", "::1"}
                and parsed.path == "/messages" and port is not None):
            return "mock"
        address = ipaddress.ip_address(parsed.hostname or "")
        if (parsed.scheme not in {"http", "https"} or parsed.path not in {"", "/", "/message", "/messages"}
                or not any(address in ipaddress.ip_network(n) for n in ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16"))):
            raise ValueError
    except ValueError:
        raise ValueError("Use the phone's private Wi-Fi IP/port and /messages, or the existing loopback mock URL.") from None
    username, password = values.get("SMS_GATEWAY_USERNAME", ""), values.get("SMS_GATEWAY_PASSWORD", "")
    if not username or not password or ":" in username or any(c in username + password for c in "\r\n\x00"):
        raise ValueError("SMSGate Local Server needs SMS_GATEWAY_USERNAME and SMS_GATEWAY_PASSWORD; no API key or Device ID.")
    return "smsgate"


def sms_mock_port(values: dict[str, str]) -> int | None:
    value = values.get("SMS_GATEWAY_URL", "")
    if not value:
        return None
    parsed = urlsplit(value)
    if (parsed.scheme != "http" or parsed.hostname not in {"127.0.0.1", "localhost", "::1"}
            or parsed.path != "/messages" or parsed.username or parsed.password or parsed.query or parsed.fragment
            or parsed.port is None or not 1 <= parsed.port <= 65535):
        raise ValueError("SMS is mock-only: use a loopback http://host:port/messages URL or leave it blank.")
    return parsed.port


def load_templates(folder: Path | None = None) -> tuple[str, str, str]:
    folder = folder or WORKSPACE / "templates"
    values: dict[str, str] = {}
    for name in ("email.txt", "sms.txt"):
        path = folder / name
        if path.resolve().parent != folder.resolve():
            raise ValueError("Template paths must stay inside their template directory.")
        try:
            with path.open("rb") as source:
                content = source.read(32769)
            if len(content) > 32768:
                raise ValueError("Message templates must be at most 32 KiB each.")
            values[name] = content.decode("utf-8-sig").replace("\r\n", "\n").rstrip("\n")
        except (OSError, UnicodeError):
            raise ValueError("Both editable UTF-8 templates must exist under templates/.") from None
    header, separator, body = values["email.txt"].partition("\n\n")
    subject = header.removeprefix("Subject:").strip()
    if not header.startswith("Subject:") or not separator or not subject or any(ord(c) < 32 for c in subject):
        raise ValueError("email.txt needs a Subject: line, a blank line, then the email body.")
    sms = values["sms.txt"]
    if not body.strip() or not sms.strip() or "\x00" in body + sms:
        raise ValueError("Email/SMS message text must be nonempty plain text.")
    return subject, body, sms


def timestamp(value: datetime) -> str:
    if value.tzinfo is None or value.utcoffset() is None:
        raise ValueError("An aware timestamp is required.")
    return value.astimezone(UTC).isoformat(timespec="seconds")


def parse_timestamp(value: str) -> datetime | None:
    if not value:
        return None
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
        timestamp(parsed)
        return parsed.astimezone(UTC)
    except ValueError:
        raise RegisterError("Invalid or timezone-free delivery timestamp; CSV preserved.") from None


def local_day(value: str) -> date | None:
    parsed = parse_timestamp(value)
    return parsed.astimezone(LOCAL).date() if parsed else None


def validate_rows(rows: list[Row]) -> None:
    ids: set[int] = set()
    pairs: set[tuple[str, str]] = set()
    for row in rows:
        try:
            identity = int(row["id"])
            kind, value = row["contact_type"], row["contact_value"]
            pair = (kind, value)
            normalized = normalize_email(value) if kind == "email" else normalize_phone(value, True)[0]
            if identity < 1 or identity in ids or pair in pairs or kind not in {"email", "phone"} or not normalized or value != normalized:
                raise ValueError
            if row["email"] != (value if kind == "email" else "") or row["phone"] != (value if kind == "phone" else ""):
                raise ValueError
            ids.add(identity)
            pairs.add(pair)
            for channel in CHANNELS:
                if row[f"{channel}_status"] not in STATUSES or int(row[f"{channel}_attempts"]) < 0:
                    raise ValueError
                for suffix in ("scheduled_at", "sent_at", "last_attempt_at"):
                    parse_timestamp(row[f"{channel}_{suffix}"])
                if row[f"{channel}_status"] == "sent" and not row[f"{channel}_sent_at"]:
                    raise ValueError
                if row[f"{channel}_status"] == "sending" and (not row[f"{channel}_last_attempt_at"] or not int(row[f"{channel}_attempts"])):
                    raise ValueError
        except (ValueError, KeyError):
            raise RegisterError("Invalid contact/delivery state; CSV preserved for review.") from None


class ContactFile:
    """Caller holds the existing shared contacts lock for the complete transaction."""

    def __init__(self, path: Path) -> None:
        self.path = workspace_path(str(path))
        if not self.path.is_file():
            raise RegisterError("Contact CSV does not exist.")
        self.rows, self.original = load_contacts(self.path)
        validate_rows(self.rows)

    def check_unchanged(self) -> None:
        if self.path.read_bytes() != self.original:
            raise RegisterError("CSV changed outside this run; stop and review.")

    def save(self) -> None:
        validate_rows(self.rows)
        self.original = guarded_write(self.path, csv_bytes(CONTACT_FIELDS, self.rows), self.original)


def group_rows(row: Row, rows: list[Row]) -> list[Row]:
    group = row["contact_group"].strip()
    return [candidate for candidate in rows if candidate["contact_group"].strip() == group] if group else [row]


def held_reason(row: Row, channel: str, rows: list[Row]) -> str:
    kind = "email" if channel == "email" else "phone"
    if row["contact_type"] != kind:
        return "other_channel"
    if channel == "email":
        domain = row["email"].rsplit("@", 1)[-1]
        if domain == "ac.za" or domain.endswith(".ac.za"):
            return "academic_email"
    peers = group_rows(row, rows)
    if any(CALL_NOTE.search(peer["details"]) for peer in peers):
        return "already_called"
    if any(peer["contacted"].lower() == "true" or peer["response_status"].strip()
           or peer["status"].lower() in {"sent", "suppressed", "skipped", "do_not_contact", "opted_out"}
           or any(peer[f"{other}_status"] in {"sent", "sending"} for other in CHANNELS) for peer in peers):
        return "contacted_replied_or_unresolved"
    if channel == "sms":
        if not row["contact_group"].strip():
            return "unconfirmed_phone_only"
        if any(peer["contact_type"] == "email" for peer in peers):
            return "email_has_priority"
        number = phonenumbers.parse(row["phone"], "ZA")
        if not phonenumbers.is_valid_number(number) or phonenumbers.number_type(number) not in {
                phonenumbers.PhoneNumberType.MOBILE, phonenumbers.PhoneNumberType.FIXED_LINE_OR_MOBILE}:
            return "unconfirmed_sms_capability"
    return ""








class DeliveryError(Exception):
    """kind: temporary (retry later), permanent (bad address/number), setup (account/provider
    problem: stop the channel, keep the contact), uncertain (maybe sent; manual review)."""

    def __init__(self, message: str, kind: str = "permanent") -> None:
        super().__init__(message)
        self.kind = kind


def append_log(path: Path, event: dict[str, object]) -> None:
    path = workspace_path(str(path))
    with path.open("a", encoding="utf-8") as output:
        output.write(json.dumps(event, ensure_ascii=False) + "\n")
        output.flush()
        os.fsync(output.fileno())


def send_sms(phone_number: str, message: str, *, capture: Path | None = None,
             outcome: str = "success", mock_port: int | None = None,
             gateway: dict[str, str] | None = None) -> str:
    """Use the configured SMSGate Local Server, or an explicitly isolated mock."""
    if gateway is not None:
        return send_sms_smsgate(phone_number, message, gateway)
    if outcome not in {"success", "temporary", "permanent", "uncertain"}:
        raise ValueError("Unknown mock outcome.")
    if mock_port is not None:
        return send_sms_local_http(phone_number, message, mock_port, outcome)
    if outcome != "success":
        raise DeliveryError("Local SMS mock: " + outcome, outcome)
    receipt = "mock-" + hashlib.sha256((phone_number + message).encode()).hexdigest()[:20]
    if capture is not None:
        append_log(capture, {"mode": "offline_mock", "receipt": receipt, "phone": phone_number, "message": message})
    return receipt


def smsgate_connection(values: dict[str, str]) -> tuple[http.client.HTTPConnection, dict[str, str], str]:
    if sms_mode(values) != "smsgate":
        raise ValueError("A private SMSGate Local Server endpoint is required.")
    parsed = urlsplit(values["SMS_GATEWAY_URL"].strip())
    port = parsed.port if parsed.port is not None else 8080
    client = (http.client.HTTPSConnection(parsed.hostname, port, timeout=10, context=ssl.create_default_context())
              if parsed.scheme == "https" else http.client.HTTPConnection(parsed.hostname, port, timeout=10))
    credentials = (values["SMS_GATEWAY_USERNAME"] + ":" + values["SMS_GATEWAY_PASSWORD"]).encode("utf-8")
    headers = {"Authorization": "Basic " + base64.b64encode(credentials).decode("ascii"), "Content-Type": "application/json"}
    return client, headers, parsed.path if parsed.path not in {"", "/"} else "/messages"


def send_sms_smsgate(phone: str, message: str, values: dict[str, str]) -> str:
    if normalize_phone(phone, True)[0] != phone or not message.strip() or len(message.encode("utf-8")) > 32768:
        raise ValueError("Invalid SMS phone number or message.")
    client, headers, path = smsgate_connection(values)
    identity = uuid.uuid5(uuid.NAMESPACE_URL, "roventics-research-sms:" + phone + "\n" + message).hex
    payload = json.dumps({"id": identity, "textMessage": {"text": message}, "phoneNumbers": [phone]})
    submitted = False
    try:
        client.connect()
        submitted = True
        client.request("POST", path, payload.encode("utf-8"), headers)
        response = client.getresponse()
        if response.status in {400, 401, 403, 404, 405, 415, 422, 429, 503}:
            raise DeliveryError(f"SMSGate rejected request ({response.status})",
                                "temporary" if response.status in {429, 503} else "permanent" if response.status in {400, 422} else "setup")
        if response.status != 202:
            raise DeliveryError(f"SMSGate acceptance unconfirmed ({response.status}); review the phone queue.", "uncertain")
        content = response.read(16385)
        if len(content) > 16384:
            raise ValueError
        result = json.loads(content)
        if not isinstance(result, dict) or result.get("id") != identity or not isinstance(result.get("deviceId"), str) or not result["deviceId"]:
            raise ValueError
        recipients = result.get("recipients")
        if not isinstance(recipients, list) or len(recipients) != 1 or not isinstance(recipients[0], dict):
            raise ValueError
        returned_phone = recipients[0].get("phoneNumber", "")
        if not isinstance(returned_phone, str) or returned_phone.lstrip("+") != phone.lstrip("+"):
            raise ValueError
        states = {result.get("state"), recipients[0].get("state")}
        if "Failed" in states:
            raise DeliveryError("SMSGate reported a failed message; review the phone.", "permanent")
        if not states <= {"Pending", "Processed", "Sent", "Delivered"}:
            raise ValueError
        return identity  # Queued/accepted by Android, not proof of handset delivery.
    except ssl.SSLError:
        raise DeliveryError("SMSGate TLS verification/connection failed.", "uncertain" if submitted else "setup") from None
    except (ValueError, TypeError, UnicodeError):
        raise DeliveryError("SMSGate receipt is unconfirmed; review the phone queue.", "uncertain") from None
    except (OSError, http.client.HTTPException):
        raise DeliveryError("SMSGate connection interrupted.", "uncertain" if submitted else "temporary") from None
    finally:
        client.close()


def check_sms_setup(values: dict[str, str]) -> int:
    if sms_mode(values) != "smsgate":
        print("SMS mock selected; no real phone request made.")
        return 0
    client, headers, path = smsgate_connection(values)
    try:
        # Swagger assets can be public; verify auth on a read-only device route.
        client.request("GET", "/devices", headers=headers)
        authentication = client.getresponse()
        if authentication.status != 200 or len(authentication.read(131073)) > 131072:
            raise ValueError
        client.request("GET", "/docs/swagger.json", headers=headers)
        response = client.getresponse()
        content = response.read(2000001)
        if response.status != 200 or len(content) > 2000000:
            raise ValueError
        schema = json.loads(content)
        # Legacy /message may be an alias; current installed schemas use /messages.
        operation = schema.get("paths", {}).get(path, {}).get("post")
        if operation is None and path == "/message":
            operation = schema.get("paths", {}).get("/messages", {}).get("post")
        if not isinstance(operation, dict) or "202" not in operation.get("responses", {}):
            raise ValueError
    except (OSError, ValueError, http.client.HTTPException):
        raise ValueError("Could not verify SMSGate docs/auth; check Local Server, Wi-Fi, port and credentials.") from None
    finally:
        client.close()
    print("SMSGate Local Server documentation/auth verified. Username/password only; no API key/Device ID. No SMS sent.")
    return 0


def send_sms_local_http(phone: str, message: str, port: int, outcome: str = "success") -> str:
    if not 1 <= port <= 65535:
        raise ValueError("Invalid local SMS mock port.")
    client = http.client.HTTPConnection("127.0.0.1", port, timeout=5)
    submitted = False
    try:
        client.connect()
        submitted = True
        client.request("POST", "/messages", json.dumps({"phone": phone, "message": message,
                       "source_domain": "example.invalid", "outcome": outcome}),
                       {"Content-Type": "application/json"})
        response = client.getresponse()
        raw = response.read(4097)
        if len(raw) > 4096:
            raise ValueError("Oversized SMS mock response.")
        result = json.loads(raw)
        if isinstance(result, dict) and result.get("mode") == "http_mock":
            receipt = result.get("receipt", "")
            if response.status == 201 and result.get("accepted") is True and isinstance(receipt, str) and re.fullmatch(r"mock-[0-9a-f]{32}", receipt):
                return receipt
            if result.get("accepted") is False and response.status in {400, 403, 404, 413, 415, 422, 503}:
                raise DeliveryError(f"Local SMS API rejected request ({response.status})",
                                    "temporary" if response.status == 503 else "permanent")
        raise DeliveryError("Unconfirmed SMS API acceptance; review mock captures.", "uncertain")
    except (OSError, http.client.HTTPException, ValueError):
        raise DeliveryError("Local SMS API connection/response interrupted",
                            "uncertain" if submitted else "temporary") from None
    finally:
        client.close()


def serve_mock_sms(port: int = 8086, bind: str = "127.0.0.1") -> None:
    """Capture-only API; no account configuration, forwarding or real SMS adapter."""
    if not 1 <= port <= 65535 or bind not in {"127.0.0.1", "0.0.0.0"}:
        raise ValueError("Invalid SMS mock binding.")
    capture = workspace_path("data/local-test/compose/sms-api/messages.jsonl")
    capture.parent.mkdir(parents=True, exist_ok=True)

    class Handler(BaseHTTPRequestHandler):
        def setup(self) -> None:
            super().setup()
            self.connection.settimeout(5)

        def log_message(self, format: str, *args: Any) -> None:
            pass  # Never echo request bodies, phone numbers or arbitrary paths.

        def reply(self, code: int, payload: dict[str, Any]) -> None:
            content = json.dumps({"mode": "http_mock", **payload}).encode()
            self.send_response(code)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(content)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.end_headers()
            self.wfile.write(content)

        def allowed(self) -> bool:
            hosts = {f"{host}:{p}" for host in ("localhost", "127.0.0.1", "mock-sms") for p in (port, 8086)}
            if self.headers.get("Origin") or self.headers.get("Host") not in hosts:
                self.reply(403, {"accepted": False, "error": "Local mock clients only."})
                return False
            return True

        def do_GET(self) -> None:
            if not self.allowed():
                return
            if self.path == "/health":
                self.reply(200, {"healthy": True, "real_delivery": False})
            elif self.path == "/messages":
                try:
                    recent: deque[dict[str, Any]] = deque(maxlen=100)
                    count = 0
                    if capture.exists():
                        with capture.open(encoding="utf-8") as source:
                            for line in source:
                                recent.append(json.loads(line))
                                count += 1
                    self.reply(200, {"count": count, "messages": list(recent)})
                except (OSError, ValueError):
                    self.reply(503, {"error": "Capture unavailable; review local files."})
            else:
                self.reply(404, {"accepted": False, "error": "Use /health or /messages."})

        def do_POST(self) -> None:
            if not self.allowed():
                return
            if self.path != "/messages":
                self.reply(404, {"accepted": False, "error": "Use /messages."})
                return
            if self.headers.get_content_type() != "application/json":
                self.reply(415, {"accepted": False, "error": "JSON required."})
                return
            try:
                size = int(self.headers.get("Content-Length", "0"))
                if self.headers.get("Transfer-Encoding") or not 0 < size <= 65536:
                    self.reply(413, {"accepted": False, "error": "Body must be 1-65536 bytes."})
                    return
                value = json.loads(self.rfile.read(size))
                if not isinstance(value, dict) or set(value) - {"phone", "message", "source_domain", "outcome"}:
                    raise ValueError
                phone, message, outcome = value.get("phone"), value.get("message"), value.get("outcome", "success")
                if (value.get("source_domain") != "example.invalid" or not isinstance(phone, str)
                        or normalize_phone(phone, True)[0] != phone or not isinstance(message, str)
                        or not message.strip() or "\x00" in message or len(message.encode()) > 32768
                        or outcome not in {"success", "temporary", "permanent", "uncertain"}):
                    raise ValueError
            except (ValueError, TypeError, UnicodeError):
                self.reply(400, {"accepted": False, "error": "Invalid fictional mock payload."})
                return
            if outcome in {"temporary", "permanent"}:
                self.reply(503 if outcome == "temporary" else 422, {"accepted": False, "error": "Controlled mock rejection."})
                return
            receipt = "mock-" + uuid.uuid4().hex
            try:
                append_log(capture, {"mode": "http_mock", "receipt": receipt, "phone": phone,
                                    "message": message, "at": timestamp(datetime.now(UTC))})
            except OSError:
                # Partial persistence is possible; do not claim safe rejection/retry.
                self.reply(500, {"error": "Capture persistence uncertain; review manually."})
                return
            if outcome == "uncertain":
                self.close_connection = True  # Accept then drop the response for restart-safety checks.
                return
            self.reply(201, {"accepted": True, "receipt": receipt})

    with HTTPServer((bind, port), Handler) as server:
        print(f"SMS capture-only API on {bind}:{port}; no real delivery.", flush=True)
        server.serve_forever()


def reject_kind(code: int, stage: str) -> str:
    """Only a refused recipient is the contact's fault; other refusals concern our account/message."""
    return "temporary" if 400 <= code < 500 else "permanent" if stage == "rcpt" else "setup"


def send_email_local(recipient: str, sender: str, identity: str, port: int,
                     *, template: tuple[str, str] | None = None) -> str:
    return send_email(recipient, sender, identity,
                      {"SMTP_HOST": "127.0.0.1", "SMTP_PORT": str(port), "SMTP_SECURE": "false"}, template=template)


def send_email(recipient: str, sender: str, identity: str, values: dict[str, str],
               *, template: tuple[str, str] | None = None) -> str:
    validate_smtp(values)
    local = mock_smtp(values)
    if (not normalize_email(sender) or normalize_email(recipient) != recipient
            or (local and not recipient.endswith(".invalid"))):
        raise ValueError("Invalid email address; loopback SMTP accepts fictional recipients only.")
    subject, body = template or load_templates()[:2]
    message = EmailMessage()
    message["From"], message["To"], message["Subject"] = sender, recipient, subject
    message["Date"] = format_datetime(datetime.now(UTC))
    digest = hashlib.sha256((identity + recipient + subject + body).encode()).hexdigest()[:24]
    receipt = f"<research-{digest}@{sender.rsplit('@', 1)[1]}>"
    message["Message-ID"] = receipt
    message.set_content(body)
    client: smtplib.SMTP | None = None
    stage = "connect"
    try:
        # Supply host at construction so TLS hostname/SNI verification uses it.
        client = (smtplib.SMTP_SSL(values["SMTP_HOST"], int(values["SMTP_PORT"]), timeout=10, context=ssl.create_default_context())
                  if values["SMTP_SECURE"] == "true" else smtplib.SMTP(values["SMTP_HOST"], int(values["SMTP_PORT"]), timeout=10))
        client.ehlo_or_helo_if_needed()
        if not local:
            if values["SMTP_SECURE"] == "false":
                if not client.has_extn("starttls"):
                    raise DeliveryError("SMTP requires STARTTLS; credentials were not submitted.", "setup")
                client.starttls(context=ssl.create_default_context())
                client.ehlo()
            client.login(values["SMTP_USER"], values["SMTP_PASSWORD"])
        for stage, command, value in (("mail", client.mail, sender), ("rcpt", client.rcpt, recipient)):
            code, _ = command(value)
            if not 200 <= code < 300:
                raise DeliveryError(f"SMTP envelope rejected ({code})", reject_kind(code, stage))
        stage = "data"
        code, _ = client.data(message.as_bytes(policy=SMTP_POLICY))
        if code != 250:
            raise DeliveryError(f"SMTP DATA rejected ({code})", reject_kind(code, stage))
        return receipt
    except smtplib.SMTPResponseException as error:
        code = error.smtp_code
        raise DeliveryError(f"SMTP rejected ({code})", reject_kind(code, stage)) from None
    except ssl.SSLError:
        raise DeliveryError("SMTP TLS connection failed; no downgrade permitted.", "uncertain" if stage == "data" else "setup") from None
    except UnicodeError:
        raise DeliveryError("SMTP text/credential encoding failed.", "uncertain" if stage == "data" else "setup") from None
    except (OSError, smtplib.SMTPException):
        raise DeliveryError("SMTP connection interrupted", "uncertain" if stage == "data" else "temporary") from None
    finally:
        # A failed QUIT must never turn confirmed DATA acceptance into a resend.
        if client is not None:
            try:
                client.quit()
            except (OSError, smtplib.SMTPException):
                pass
            client.close()


def require_test_csv(path: Path, rows: list[Row]) -> None:
    test_root = workspace_path("data/local-test")
    canonical = workspace_path("data/contacts.csv")
    if not path.is_relative_to(test_root) or (canonical.exists() and path.samefile(canonical)):
        raise RegisterError("Delivery is test-only; use a synthetic CSV under data/local-test/.")
    for row in rows:
        if row["source_domain"] != "example.invalid" or (row["email"] and not row["email"].endswith(".invalid")):
            raise RegisterError("Local delivery requires fictional example.invalid fixture provenance.")


def due(row: Row, channel: str, rows: list[Row], now: datetime, *, allow_unscheduled: bool = False) -> bool:
    scheduled = parse_timestamp(row[f"{channel}_scheduled_at"])
    scheduled_day = scheduled.astimezone(LOCAL).date() if scheduled else None
    schedule_ok = (scheduled_day is not None and scheduled_day <= now.astimezone(LOCAL).date()
                   or allow_unscheduled and channel == "email" and scheduled_day is None)
    return (row[f"{channel}_status"] in {"new", "scheduled"}
            and schedule_ok
            and not held_reason(row, channel, rows))


def day_usage(rows: list[Row], channel: str, now: datetime) -> int:
    today = now.astimezone(LOCAL).date()
    # Retry-later failures restore the row to unsent, so they do not use the cap.
    return sum(row[f"{channel}_status"] in {"sent", "failed", "sending"}
               and today in (local_day(row[f"{channel}_last_attempt_at"]), local_day(row[f"{channel}_sent_at"])) for row in rows)


def counters(rows: list[Row], now: datetime, sent_run: Counter[str] | None = None,
             failed_run: Counter[str] | None = None) -> dict[str, int]:
    sent_run = sent_run or Counter()
    if failed_run is None:
        failed_run = Counter({channel: sum(row[f"{channel}_status"] == "failed" for row in rows) for channel in CHANNELS})
    result: dict[str, int] = {}
    today = now.astimezone(LOCAL).date()
    for channel, plural in (("email", "Emails"), ("sms", "SMS")):
        result[f"{plural} sent today"] = sum(row[f"{channel}_status"] == "sent"
                                               and local_day(row[f"{channel}_sent_at"]) == today for row in rows)
        result[f"{plural} sent this run"] = sent_run[channel]
        result[f"{'Email' if channel == 'email' else 'SMS'} failures"] = failed_run[channel]
        result[f"Remaining {'email' if channel == 'email' else 'SMS'} contacts"] = sum(
            row[f"{channel}_status"] in {"new", "scheduled"} and not held_reason(row, channel, rows) for row in rows)
    result["Skipped: call noted"] = sum(bool(CALL_NOTE.search(row["details"])) for row in rows)
    result["Unconfirmed phone contacts"] = sum(row["contact_type"] == "phone" and not row["contact_group"].strip() for row in rows)
    result["Manual-review sending states"] = sum(row[f"{channel}_status"] == "sending" for row in rows for channel in CHANNELS)
    return result


def print_counters(result: dict[str, int], mode: str) -> None:
    print("Mode: " + mode)
    for label in ("Emails sent today", "SMS sent today", "Emails sent this run", "SMS sent this run",
                  "Email failures", "SMS failures", "Remaining email contacts", "Remaining SMS contacts",
                  "Skipped: call noted", "Unconfirmed phone contacts", "Manual-review sending states"):
        print(f"{label}: {result[label]}")


def parse_bias(values: list[list[str]] | None) -> tuple[str, ...]:
    if not values:
        return ()
    terms = [term.strip().casefold() for group in values for value in group
             for term in value.split(",") if term.strip()]
    if not terms:
        raise ValueError("--bias needs nonempty details terms.")
    return tuple(dict.fromkeys(terms))


def matches_bias(row: Row, bias: tuple[str, ...]) -> bool:
    details = row["details"].casefold()
    return all(term in details for term in bias)


def run_messages(path: Path, *, port: int = 1026, sender: str = "research@example.invalid",
              clock: Callable[[], datetime] | None = None, channels: tuple[str, ...] = CHANNELS,
              sms_port: int | None = None, smtp: dict[str, str] | None = None,
              sms_gateway: dict[str, str] | None = None, bias: tuple[str, ...] = (),
              pause: Callable[[], None] | None = None) -> dict[str, int]:
    if (not channels or any(channel not in CHANNELS for channel in channels)
            or ("email" in channels and (not normalize_email(sender) or not 1 <= port <= 65535))):
        raise ValueError("Invalid local delivery configuration.")
    if sms_port is not None and not 1 <= sms_port <= 65535:
        raise ValueError("Invalid local SMS mock port.")
    if smtp is not None and "email" in channels:
        validate_smtp(smtp)
    sms_real = sms_gateway is not None and sms_mode(sms_gateway) == "smsgate"
    real = {"email": smtp is not None and not mock_smtp(smtp), "sms": sms_real}
    any_real = any(real[c] for c in channels)
    if any_real and clock is not None:
        raise ValueError("Real delivery requires the actual clock.")
    if any_real and any(not real[c] for c in channels):
        raise ValueError("Do not mix real delivery with mock status updates in one CSV.")
    clock = clock or (lambda: datetime.now(UTC))
    path = workspace_path(str(path))
    sent_run: Counter[str] = Counter()
    failed_run: Counter[str] = Counter()
    retry_run: Counter[str] = Counter()
    with single_writer(workspace_path("data/contacts.lock")):
        store = ContactFile(path)
        if not any_real:
            require_test_csv(path, store.rows)
        elif (not path.samefile(workspace_path("data/contacts.csv"))
                or any(r["source_domain"] == "example.invalid" or r["email"].endswith(".invalid") for r in store.rows)):
            raise ValueError("Real delivery requires the canonical real CONTACTS_CSV=data/contacts.csv; mock history is refused.")
        subject, email_body, sms_body = load_templates()
        # Random picks per channel, alternated (email, SMS, email...) with a random pause between.
        picks = [due_candidates(store.rows, channel, clock(), bias=bias) for channel in channels]
        queue = [(channel, row) for group in zip_longest(*picks) for channel, row in zip(channels, group) if row is not None]
        stopped: dict[str, str] = {}
        streak: Counter[str] = Counter()
        sends = 0
        for channel, row in queue:
            if channel in stopped:
                continue
            if sends and pause:
                pause()
            sends += 1
            now = clock()
            store.check_unchanged()
            before = {key: row[key] for key in (f"{channel}_status", f"{channel}_attempts", f"{channel}_scheduled_at",
                                                f"{channel}_last_attempt_at", f"{channel}_last_error")}
            if channel == "email" and not row["email_scheduled_at"]:
                row["email_scheduled_at"] = timestamp(now)
            row[f"{channel}_status"] = "sending"
            row[f"{channel}_attempts"] = str(int(row[f"{channel}_attempts"]) + 1)
            row[f"{channel}_last_attempt_at"] = timestamp(now)
            row[f"{channel}_last_error"] = "Submission in progress; if interrupted, review manually before resetting."
            store.save()
            event: dict[str, object] = {"id": row["id"], "channel": channel, "at": timestamp(now), "state": "sending"}
            append_log(path.parent / "attempts.jsonl", event)
            try:
                if channel == "sms":
                    receipt = send_sms(row["phone"], sms_body, capture=path.parent / "sms-capture.jsonl", mock_port=sms_port,
                                       gateway=sms_gateway if sms_real else None)
                elif smtp is None:
                    receipt = send_email_local(row["email"], sender, row["id"], port, template=(subject, email_body))
                else:
                    receipt = send_email(row["email"], sender, row["id"], smtp, template=(subject, email_body))
            except DeliveryError as error:
                message = str(error)[:300]
                if error.kind in {"temporary", "setup"}:
                    row.update(before)  # Back to unsent, exactly as before; a later run tries again.
                    row[f"{channel}_last_error"] = message
                    streak[channel] += 1
                    retry_run[channel] += 1
                    if error.kind == "setup" or streak[channel] >= 2:
                        stopped[channel] = message
                elif error.kind == "uncertain":
                    row[f"{channel}_last_error"] = "Delivery uncertain; manual review required. " + message[:200]
                    failed_run[channel] += 1
                    stopped[channel] = "delivery uncertain; review the sending row before rerunning"
                else:
                    row[f"{channel}_status"], row[f"{channel}_last_error"] = "failed", message  # bad address/number
                    streak[channel] = 0
                    failed_run[channel] += 1
                event.update(state=row[f"{channel}_status"], error_kind=error.kind)
            else:
                row[f"{channel}_status"] = "sent"
                row[f"{channel}_sent_at"] = timestamp(clock())
                row[f"{channel}_last_error"] = ""
                row["contacted"] = "true"
                row["contacted_at"] = row[f"{channel}_sent_at"]
                row["status"] = "sent"
                streak[channel] = 0
                sent_run[channel] += 1
                event.update(state="sent", receipt=receipt)
                if channel == "sms" and sms_real:
                    event.update(transport="smsgate", acceptance="queued; not handset delivery confirmation")
            store.save()
            append_log(path.parent / "attempts.jsonl", event)
        result = counters(store.rows, clock(), sent_run, failed_run)
        print_counters(result, "CONFIGURED REAL DELIVERY" if any_real else "MAILPIT / SMS MOCK")
        for channel in channels:
            print(f"{channel}: left unsent for a later run: {retry_run[channel]}; failed: {failed_run[channel]}"
                  + (f"; stopped early: {stopped[channel]}" if channel in stopped else ""))
        return result


def pause_between() -> None:
    seconds = random.randint(*PAUSE_SECONDS)
    print(f"Waiting {seconds}s before the next message...", flush=True)
    time.sleep(seconds)


run_local = run_messages  # Existing local walkthroughs share the same state machine.


def txt_records(name: str) -> dict[str, object]:
    import dns.exception
    import dns.resolver
    try:
        resolver = dns.resolver.Resolver()
        resolver.timeout, resolver.lifetime = 3, 6
        answer = resolver.resolve(name, "TXT")
        return {"status": "published", "records": [b"".join(record.strings).decode("utf-8", errors="replace") for record in answer]}
    except (dns.resolver.NXDOMAIN, dns.resolver.NoAnswer):
        return {"status": "absent", "records": []}
    except (dns.exception.DNSException, OSError) as error:
        return {"status": "unverified", "reason": type(error).__name__, "records": []}


def inspect_dns(domain: str, selector: str) -> dict[str, object]:
    result: dict[str, object] = {}
    for label, name, prefix in (("spf", domain, "v=spf1"), ("dmarc", "_dmarc." + domain, "v=DMARC1")):
        lookup = txt_records(name)
        selected = [record for record in lookup["records"] if record.startswith(prefix)]
        if lookup["status"] == "published" and len(selected) != 1:
            lookup.update(status="missing_or_multiple_policy_records")
        lookup["policy_records"] = selected
        result[label] = lookup
    result["dkim"] = txt_records(selector + "._domainkey." + domain) if selector else {
        "status": "unverified", "reason": "No confirmed selector supplied; actual signing also requires message evidence."}
    return result


def inspect_tls(host: str, port: int, implicit: bool) -> dict[str, object]:
    context = ssl.create_default_context()
    client: smtplib.SMTP | None = None
    try:
        client = (smtplib.SMTP_SSL(host, port, timeout=8, context=context) if implicit
                  else smtplib.SMTP(host, port, timeout=8))
        client.ehlo()
        if not implicit:
            if not client.has_extn("starttls"):
                return {"status": "blocked", "reason": "STARTTLS is not advertised; no downgrade/authentication attempted."}
            client.starttls(context=context)
            client.ehlo()
        return {"status": "tls_verified", "mode": "implicit_tls" if implicit else "required_starttls",
                "protocol": client.sock.version(), "authenticated": False, "mail_submitted": False}
    except (OSError, smtplib.SMTPException) as error:
        return {"status": "unverified", "reason": type(error).__name__, "authenticated": False, "mail_submitted": False}
    finally:
        if client is not None:
            client.close()


def readiness_blockers(report: dict[str, Any]) -> list[str]:
    result = ["Research-sender permission is unverified; confirm the configured SMTP account may send as this address.",
              "DKIM selector/signing is unverified; obtain provider setup evidence before production."]
    if not report.get("credentials_present"):
        result.append("Independent research SMTP username/password are missing or incomplete.")
    if report["tls"]["status"] != "tls_verified":
        result.append("SMTP TLS verification must pass without a downgrade.")
    for label in ("spf", "dmarc"):
        status = report["dns"][label]["status"]
        if status != "published":
            result.append(f"{label.upper()} policy needs review: {status}.")
    return result


def check_setup() -> int:
    values = load_config()
    if mock_smtp(values):
        print("Mailpit configuration selected; fictional CSV only. No authentication or mail submitted.")
        return 0
    sender = normalize_email(values["RESEARCH_EMAIL_FROM"] or "")
    port = int(values["SMTP_PORT"] or "0")
    secure = (values["SMTP_SECURE"] or "").lower()
    selector = values.get("RESEARCH_DKIM_SELECTOR", "") or ""
    if not sender or not 1 <= port <= 65535 or secure not in {"true", "false"}:
        raise ValueError("Invalid sender, SMTP port or SMTP_SECURE flag.")
    if selector and not re.fullmatch(r"[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*", selector):
        raise ValueError("Invalid DKIM selector.")
    report = {"checked_at": datetime.now(timezone.utc).isoformat(), "sender": sender,
              "config_source": "software/research/market-research/.env",
              "smtp_host": values["SMTP_HOST"], "smtp_port": port,
              "credentials_present": bool(values.get("SMTP_USER") and values.get("SMTP_PASSWORD")),
              "sender_authorization": "unverified; this inspection performs no authentication or sending",
              "tls": inspect_tls(values["SMTP_HOST"] or "", port, secure == "true"),
              "dns": inspect_dns(sender.rsplit("@", 1)[1], selector),
              "smtp_delivery_implemented": True,
              "notes": ["Published policies are not proof of alignment, valid authorization or actual DKIM signing.",
                        "Review all unverified/missing policies and sender permission before production approval."]}
    report["blockers"] = readiness_blockers(report)
    target = workspace_path("data/email-readiness.json")
    atomic_write(target, json.dumps(report, indent=2).encode())
    print("Read-only readiness report: data/email-readiness.json")
    print("TLS: " + report["tls"]["status"])
    for label, result in report["dns"].items():
        print(label.upper() + ": " + result["status"])
    print("Sender authorization/actual signing unverified. This inspection submitted no mail.")
    return 0


def due_candidates(rows: list[Row], channel: str, now: datetime, *, bias: tuple[str, ...] = ()) -> list[Row]:
    remaining = max(0, DAILY_CAP - day_usage(rows, channel, now))
    if not remaining:
        return []
    eligible = [row for row in rows if matches_bias(row, bias) and due(row, channel, rows, now)]
    if channel == "email" and not eligible:
        eligible = [row for row in rows if matches_bias(row, bias) and not row["email_scheduled_at"]
                    and due(row, channel, rows, now, allow_unscheduled=True)]
    random.shuffle(eligible)
    selected: list[Row] = []
    groups: set[str] = set()
    for row in eligible:
        if len(selected) >= remaining:
            break
        group = row["contact_group"].strip()
        if not group or group not in groups:
            selected.append(row)
            if group:
                groups.add(group)
    return selected


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--report", action="store_true", help="read-only totals")
    mode.add_argument("--preview", action="store_true", help="read-only due selection, no delivery")
    mode.add_argument("--local-test", action="store_true", help="fictional CSV under data/local-test/ only")
    mode.add_argument("--check-setup", action="store_true", help="read-only SMTP or SMSGate setup check; no messages")
    mode.add_argument("--mock-sms-api", action="store_true", help="run a capture-only SMS HTTP service")
    parser.add_argument("--csv", help="override .env CONTACTS_CSV; blank-date fallback may schedule eligible emails")
    parser.add_argument("--channel", choices=("all", *CHANNELS), default="all")
    parser.add_argument("--bias", nargs="+", action="append", metavar="TERM",
                        help="match every comma- or space-separated term in contact details, ignoring case")
    parser.add_argument("--mailpit-port", type=int, default=1026)
    parser.add_argument("--mock-sms-port", type=int, help="explicit loopback SMS API port; otherwise offline mock")
    parser.add_argument("--mock-sms-bind", choices=("127.0.0.1", "0.0.0.0"), default="127.0.0.1",
                        help="server binding only; Compose publishes exclusively on loopback")
    parser.add_argument("--sender", default="research@example.invalid", help="local-test From header only")
    parser.add_argument("--now", help="aware simulation timestamp for local tests/read-only checks")
    args = parser.parse_args(argv)
    try:
        bias = parse_bias(args.bias)
        if bias and (args.report or args.check_setup or args.mock_sms_api):
            raise ValueError("--bias applies to sending or --preview; use --preview to see selected counts.")
        if args.mock_sms_api:
            if args.now:
                raise ValueError("Server mode uses the real clock.")
            serve_mock_sms(8086 if args.mock_sms_port is None else args.mock_sms_port, args.mock_sms_bind)
            return 0
        if args.check_setup:
            if args.now:
                raise ValueError("--now is only for reports/local fixtures.")
            if args.channel == "sms":
                return check_sms_setup(load_config(email=False))
            return check_setup()
        fixed = parse_timestamp(args.now) if args.now else None
        channels = CHANNELS if args.channel == "all" else (args.channel,)
        if args.local_test:
            if not args.csv:
                raise ValueError("The explicit --local-test walkthrough requires --csv.")
            path = workspace_path(args.csv)
            run_local(path, port=args.mailpit_port, sender=args.sender,
                      clock=(lambda: fixed) if fixed else None, channels=channels, sms_port=args.mock_sms_port,
                      bias=bias)
            return 0
        if args.mock_sms_port is not None:
            raise ValueError("Normal sending reads SMS_GATEWAY_URL from research .env.")
        values = load_config(email="email" in channels)
        path = workspace_path(args.csv or values["CONTACTS_CSV"])
        if args.report or args.preview:
            store = ContactFile(path)
            now = fixed or datetime.now(UTC)
            print_counters(counters(store.rows, now), "READ-ONLY REPORT" if args.report else "READ-ONLY PREVIEW")
            if args.preview:
                for channel in channels:
                    print(f"Due {channel} contacts: {len(due_candidates(store.rows, channel, now, bias=bias))}")
            return 0
        mode = sms_mode(values) if "sms" in channels else "offline"
        if args.channel == "all" and path.samefile(workspace_path("data/contacts.csv")):
            channels = tuple(c for c in channels if (not mock_smtp(values) if c == "email" else mode == "smsgate"))
            if not channels:
                raise ValueError("Canonical contacts require real SMTP/SMSGate; use a fictional CSV for mocks.")
        run_messages(path, sender=values.get("RESEARCH_EMAIL_FROM", "research@example.invalid"), smtp=values, channels=channels,
                     sms_port=sms_mock_port(values) if mode == "mock" and "sms" in channels else None,
                     sms_gateway=values if mode == "smsgate" and "sms" in channels else None,
                     clock=(lambda: fixed) if fixed else None, bias=bias,
                     pause=pause_between if path.samefile(workspace_path("data/contacts.csv")) else None)
        return 0
    except (OSError, ValueError) as error:
        print(f"Outreach stopped: {error}")
        return 1
    except KeyboardInterrupt:
        print("Interrupted. Review any sending state manually before resetting; no automatic resend.")
        return 130


if __name__ == "__main__":
    raise SystemExit(main())
