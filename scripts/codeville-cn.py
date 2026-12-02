"""Convert APNIC's delegated statistics on stdin to an Nginx geo include."""

import ipaddress
import sys


def mainland_networks(records):
    ipv4, ipv6 = [], []
    for record in records:
        fields = record.strip().split("|")
        if len(fields) < 7 or fields[:2] != ["apnic", "CN"]:
            continue
        _, _, family, start, value, _, status, *_ = fields
        if status not in {"allocated", "assigned"}:
            continue
        if family == "ipv4":
            first = ipaddress.IPv4Address(start)
            last = first + int(value) - 1
            ipv4.extend(ipaddress.summarize_address_range(first, last))
        elif family == "ipv6":
            ipv6.append(ipaddress.IPv6Network(f"{start}/{value}"))
    if not ipv4 or not ipv6:
        raise ValueError("APNIC records are missing mainland China IPv4 or IPv6 allocations")
    yield from ipaddress.collapse_addresses(ipv4)
    yield from ipaddress.collapse_addresses(ipv6)


if __name__ == "__main__":
    for network in mainland_networks(sys.stdin):
        print(f"{network} CN;")
