"""The merge queue's durable order (REE-121): the open PRs that carry a queue label on GitHub, oldest first, and whether a
queue script on this machine still waits for each.

Usage: python3 -I queued.py     (QUEUE_REPO overrides the repository, default ppericard/coral-id-imr)

One line per queued PR:  STAMP KIND N QUEUED_AT STATE
  STAMP      the time the label was put on, as a fifoq.sh ticket (19-digit epoch nanoseconds; PRs labelled in the same
             second keep the order of their label events)
  KIND       version (label `queued-version`: the sheet VERSION step first, seqver.sh) or normal (label `queued`)
  QUEUED_AT  that time in UTC (ISO 8601)
  STATE      waiter (a queue script on this machine names the PR) or no-waiter
The time is the first time the label was put on since it was last taken off, by the account the queue runs as (`gh api
user`): a label anyone else put on is named on stderr and left out. Labels need triage access, so no outsider can put one.
Status 1, with nothing on stdout, when GitHub or the process list cannot be read: nothing is resumed from a partial list.
"""
import json
import os
import re
import subprocess
import sys
from datetime import datetime, timezone

REPO = os.environ.get('QUEUE_REPO', 'ppericard/coral-id-imr')
LABELS = (('version', 'queued-version'), ('normal', 'queued'))  # a PR with both is a version PR
PER = 100
# a queue script itself (`bash tools/queue/fifoq.sh 1 2`), never a shell whose command line merely names one
WAITER = re.compile(r'^\S*\bbash (?:\S*/)?(?:fifoq|nightq|seqver|chainq|afterver|afterall)\.sh((?: \d+)+)$')


class Unread(Exception):
    pass


def gh(path):
    r = subprocess.run(['gh', 'api', path], capture_output=True, text=True, timeout=60)
    if r.returncode:
        raise Unread('%s: %s' % (path, (r.stderr or r.stdout).strip()[:200]))
    return json.loads(r.stdout or 'null')


def pages(path):
    """Every page of an array, by hand (&page=N until a short page): `gh api --paginate` follows a Link header that this
    environment's proxy refuses (tools/brief.py)."""
    out, page = [], 1
    while True:
        got = gh('%s%sper_page=%d&page=%d' % (path, '&' if '?' in path else '?', PER, page))
        out += got
        if len(got) < PER:
            return out
        page += 1


def waiters():
    """The PR numbers named by the queue scripts running on this machine."""
    try:
        r = subprocess.run(['pgrep', '-af', r'(fifoq|nightq|seqver|chainq|afterver|afterall)\.sh'],
                           capture_output=True, text=True, timeout=10)
    except (OSError, subprocess.TimeoutExpired) as e:
        raise Unread('pgrep: %s' % e)
    if r.returncode not in (0, 1):  # 1: no process matched
        raise Unread('pgrep: status %d' % r.returncode)
    prs = set()
    for line in r.stdout.splitlines():
        m = WAITER.match(line.partition(' ')[2])  # pgrep -a: "PID command line"
        if m:
            prs.update(int(n) for n in m.group(1).split())
    return prs


def queued_at(events, label, me):
    """The (created_at, id) of the first `labeled` event of `label` by `me` since that label was last taken off, or None;
    and the logins of anyone else who put it on in that span."""
    evs = sorted((e for e in events if (e.get('label') or {}).get('name') == label), key=lambda e: (e['created_at'], e['id']))
    last_off = max((i for i, e in enumerate(evs) if e.get('event') == 'unlabeled'), default=-1)
    first, others = None, set()
    for e in evs[last_off + 1:]:
        if e.get('event') != 'labeled':
            continue
        who = (e.get('actor') or {}).get('login')
        if who == me:
            first = first or (e['created_at'], e['id'])
        else:
            others.add(who or '?')
    return first, others


def main():
    try:
        me = (gh('user') or {}).get('login')
        if not me:
            raise Unread('user: no login')
        found = {}
        for kind, label in LABELS:
            for it in pages('repos/%s/issues?state=open&labels=%s' % (REPO, label)):
                if 'pull_request' in it and it['number'] not in found:
                    found[it['number']] = (kind, label)
        rows = []
        for n, (kind, label) in found.items():
            first, others = queued_at(pages('repos/%s/issues/%d/events' % (REPO, n)), label, me)
            if others:
                print('#%d: %s put on by %s, not the queue\'s account (%s): ignored' % (n, label, ', '.join(sorted(others)), me),
                      file=sys.stderr)
            if first:
                rows.append((first, kind, n))
        live = waiters()
    except (Unread, ValueError, KeyError, TypeError, subprocess.TimeoutExpired) as e:
        print('queued.py: cannot read the queue: %s' % e, file=sys.stderr)
        return 1
    rows.sort()
    prev, rank = None, 0
    for (at, _), kind, n in rows:
        sec = int(datetime.strptime(at, '%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=timezone.utc).timestamp())
        rank = rank + 1 if sec == prev else 0
        prev = sec
        print('%019d %s %d %s %s' % (sec * 10**9 + rank, kind, n, at, 'waiter' if n in live else 'no-waiter'))
    return 0


if __name__ == '__main__':
    sys.exit(main())
