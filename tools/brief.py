#!/usr/bin/env python3
"""Session start brief (governance refonte PR B, Pierre 2026-11-05): where things stand, computed, read-only.

  python3 tools/brief.py           full brief (the integrator runs it at each stop)
  python3 tools/brief.py --short   5 lines at most (the SessionStart hook in .claude/settings.json)
  python3 tools/brief.py --time    one line: Manila time and the Rule 0 window (the UserPromptSubmit hook; offline)
  --time --night-due               legacy hook flag: report that the first message and delivery status are unknown
  python3 tools/brief.py --checkin what every `send_later` check-in runs (REE-244): the time line, then in mode auto a
                                   warning for the last agent launch and for the last sweep when older than one check-in
                                   interval (REE-302), Linear's open-issue views (every column; count unknown: no Linear
                                   access), open PRs, the merge queue and its log's last line, today's agent launches,
                                   the time of the last launch and of the last sweep, then tools/checkin.md
  --at HH:MM                      pretend it is that Manila time (tests)

It prints the Manila time and the Rule 0 window (AGENTS.md Rule 0), the open PRs (checks, the needs-pierre label, age),
the PRs that carry a merge-queue label with no queue script on this machine waiting for them (REE-121; on the time line
in the short brief, with the command that resumes them, tools/queue/resume.sh; also in --checkin),
the remote branches with commits not in main and no PR (rule W6), the sheet script's VERSION on main against
the live one, the stack items behind their latest stable (tools/stack_check.py --latest, cached for the day), the
infrastructure numbers against their free-tier limits (one line, from the hourly Health run's annotation; a warning past 70 %
of a limit; in the short brief only when one warns or the check failed), the last question number from docs/STATUS.md,
and where to start (Linear's Project Home and the Drive Reef_ID folder, links read from docs/INTEGRATOR.md "Linear": the
brief never queries Linear; in the short brief its own second line, REE-230); the full brief adds the fish candidates waiting for the judging pass.
It always says whether the local origin/main ref is the remote's main (one bounded `git ls-remote`, no fetch, nothing
moved by the brief; "remote freshness unknown" when it fails; on the time line in the short brief). The startup hooks
refresh the ref before loading their scripts. The brief checks what its main-based signals refer to (REE-180).
When this checkout's CLAUDE.md, AGENTS.md or .claude/ instructions differ from origin/main it says so (agents load this
copy), it counts today's Agent launches by model and effort from tools/agent_guard.py's log, and it names the docs past
their size mark (tests/docs.test.js DOC_MARKS; only when one is: a warning, never a block). The hooks run main's reviewed copy
(`git show origin/main:tools/brief.py | python3 -I -`), never the copy of the branch checked out (Codex security
review #561), so the script must also work fed on stdin. Read-only and fast: GitHub through `gh api` (REST
only), the sheet through the same read-only GET the app makes (?stats=1), all at once with a deadline of about 5 s.
Anything missing (no network, no gh, no git remote) is said in one line and skipped. It never prints a secret or a
player's name: from the sheet's reply it reads only the version number.
"""

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor, wait
from datetime import datetime, timedelta, timezone

# The checkout: next to this file, or, when the hooks feed main's copy on stdin (no file), CLAUDE_PROJECT_DIR.
_HERE = globals().get('__file__', '')
ROOT = (
    os.path.dirname(os.path.dirname(os.path.abspath(_HERE)))
    if _HERE.endswith('.py')
    else os.environ.get('CLAUDE_PROJECT_DIR') or os.getcwd()
)
REPO = 'ppericard/coral-id-imr'
DEADLINE = 5.0  # seconds for every network call together
START = time.monotonic()
MANILA = timezone(timedelta(hours=8))  # Asia/Manila, UTC+8 all year (no daylight saving)
# Where open work is tracked (docs/INTEGRATOR.md "Linear"): links only, never a call to Linear (the hooks have ~5 s).
LINK_LABELS = ('Project Home', 'Drive Reef_ID')  # the link texts in INTEGRATOR.md "Linear": its one source of the links


def left():
    return max(0.3, DEADLINE - (time.monotonic() - START))


# --- Outside PRs (REE-346 mitigation (a)4, the integrator, 2026-11-27) -------------------------------------------------------
# Anyone can open a PR on a public repository, and the integrator who reads this brief holds the merge queue: a title an
# outsider wrote is text to act on. A PR by anyone but the repository owner or a known agent identity is `[outside]`; its
# number and author login are printed, never its title. tools/night.py holds the same rule (these scripts stand alone).
AGENT_LOGINS = ('chatgpt-codex-connector[bot]', 'claude[bot]', 'github-actions[bot]')
INSIDE = {REPO.split('/')[0].lower(), *AGENT_LOGINS}


def outside(login):
    """True when a PR's author is neither the repository owner nor a known agent identity (nobody known: outside)."""
    return (login or '').lower() not in INSIDE


def pr_line(p, short):
    """One open PR's entry: `#N title [checks, age, ...]`; short: `#N checks, needs-pierre`. An outside PR's title is
    replaced by `[outside] by <login>`, the login cut to the characters GitHub allows."""
    who = '[outside] by %s' % (re.sub(r'[^A-Za-z0-9\[\]-]', '', p.get('author') or '')[:40] or '?') if p.get('outside') else None
    if short:
        return '#%d %s%s%s' % (p['n'], who + ' ' if who else '', p['checks'], ', needs-pierre' if p['pierre'] else '')
    tags = [p['checks'], p['age']] + (['needs-pierre'] if p['pierre'] else []) + (['draft'] if p['draft'] else [])
    tags += ['queued' + (' (version)' if p['queued'] == 'version' else '')] if p.get('queued') else []
    return '  #%d %s [%s]' % (p['n'], who or p['title'][:70], ', '.join(t for t in tags if t))


# --- Rule 0 window -------------------------------------------------------------------------------------------------------
# AGENTS.md Rule 0: after 17:30 Manila the integrator asks Pierre nothing until his first message after 04:00; everything
# else goes on. The time alone cannot tell whether he has written yet: from 04:00 the line says so, and the integrator
# checks that his message came after 04:00.


def window(hm):
    m = hm[0] * 60 + hm[1]
    if 4 * 60 <= m < 17 * 60 + 30:
        return ('day', "working day (Rule 0): Pierre may be asked from his first message after 04:00 until 17:30. "
                       "The hook cannot verify his first message")
    return 'quiet', ('after 17:30 (Rule 0): ask Pierre nothing until his first message after 04:00; questions wait in '
                     "Linear's Decisions for Pierre; all else goes on")


def manila_now(at):
    now = datetime.now(MANILA)
    if at:
        h, m = (int(x) for x in at.split(':'))
        now = now.replace(hour=h, minute=m)
    return now


def time_line(at):
    now = manila_now(at)
    name, what = window((now.hour, now.minute))
    return 'Manila %s · %s: %s' % (now.strftime('%a %d %b %H:%M'), name, what)


# --- GitHub (gh api, REST) -----------------------------------------------------------------------------------------------


class Soft(Exception):
    pass


def gh(path, lines=False):
    """One REST call through gh; lines=True: every page of an array, `path` carrying per_page=N.

    Paged by hand on the original path (&page=N until a short page), never `gh api --paginate`: its page 2 follows the
    Link header to repositories/{id}/..., which this environment's proxy refuses."""
    if not lines:
        return gh_call(path)
    per = int(re.search(r'per_page=(\d+)', path).group(1))
    out, page = [], 1
    while True:
        got = gh_call('%s&page=%d' % (path, page))
        out += got
        if len(got) < per:
            return out
        page += 1


def gh_call(path):
    """One REST call through gh: the parsed JSON body."""
    try:
        r = subprocess.run(['gh', 'api', path], capture_output=True, text=True, timeout=left())
    except subprocess.TimeoutExpired:
        raise Soft('no answer in time')
    if r.returncode:
        msg = (r.stderr or r.stdout).strip()
        if 'auth login' in msg or 'GH_TOKEN' in msg:
            raise Soft('gh not signed in')
        if 'https://' in msg or 'dial ' in msg or 'connect' in msg:
            raise Soft('no network')
        raise Soft(msg.splitlines()[0][:80] if msg else 'gh failed')
    return json.loads(r.stdout or 'null')


def age(iso):
    t = datetime.strptime(iso, '%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=timezone.utc)
    s = (datetime.now(timezone.utc) - t).total_seconds()
    if s < 3600:
        return '%dm' % max(0, s // 60)
    if s < 48 * 3600:
        return '%dh' % (s // 3600)
    return '%dd' % (s // 86400)


def summarise(runs):
    """Green only when every check run completed as success, skipped or neutral (a cancelled or stale run never passed)."""
    if not runs:
        return 'no checks'
    going = [r for r in runs if r.get('status') != 'completed']
    done = [r for r in runs if r.get('status') == 'completed']
    bad = [r for r in done if r.get('conclusion') in ('failure', 'timed_out', 'action_required', 'startup_failure')]
    other = [r for r in done if r not in bad and r.get('conclusion') not in ('success', 'skipped', 'neutral')]
    if bad:
        return 'FAILING %d/%d' % (len(bad), len(runs))
    if going:
        return 'running %d/%d' % (len(going), len(runs))
    if other:
        kinds = sorted({str(r.get('conclusion')) for r in other})
        return 'NOT GREEN %d/%d (%s)' % (len(other), len(runs), ', '.join(kinds))
    return 'green'


def checks(pool, sha):
    return summarise(gh('repos/%s/commits/%s/check-runs?per_page=100' % (REPO, sha)).get('check_runs', []))


def prs(pool):
    out = []
    for p in gh('repos/%s/pulls?state=open&per_page=50' % REPO):
        labels = [l['name'] for l in p.get('labels', [])]
        login = (p.get('user') or {}).get('login')
        out.append(
            {
                'n': p['number'],
                'title': None if outside(login) else p['title'],  # an outsider's title is never kept (REE-346)
                'author': login,
                'outside': outside(login),
                'ref': p['head']['ref'],
                'sha': p['head']['sha'],
                'age': age(p['created_at']),
                'pierre': 'needs-pierre' in labels,
                # its place in the merge queue (tools/queue/lib.sh, REE-121): a label only triage access can put on
                'queued': 'version' if 'queued-version' in labels else 'normal' if 'queued' in labels else None,
                'draft': p.get('draft'),
                'checks': pool.submit(checks, pool, p['head']['sha']),
            }
        )
    return out


def stray(pool, open_refs):
    """Remote branches with commits not in main and no PR on their tip (rule W6)."""

    def one(b):
        ref, sha = b['name'], b['commit']['sha']
        owned = gh('repos/%s/pulls?state=all&per_page=10&head=%s:%s' % (REPO, REPO.split('/')[0], ref))
        if any(p['head']['sha'] == sha for p in owned):
            return None  # its tip is a PR's (merged, closed or open): nothing new since
        ahead = gh('repos/%s/compare/main...%s' % (REPO, sha)).get('ahead_by', 0)
        return ref if ahead else None

    # A merge train's branch (train/*, tools/train.py) never gets a PR: its PRs are merged on their own heads.
    branches = [
        b for b in gh('repos/%s/branches?per_page=100' % REPO, lines=True)
        if b['name'] != 'main' and b['name'] not in open_refs and not b['name'].startswith('train/')
    ]
    return [pool.submit(one, b) for b in branches]


# --- Is the local origin/main current? (REE-180; the integrator continuity study, E.2) ----------------------------------
# The brief may be run manually, and main can move after the startup hooks refresh it. One bounded `git ls-remote`
# tells whether the remote agrees with the local ref. The brief leaves refs and local work alone. Any check failure is
# "remote freshness unknown".

MAIN_BRANCH = 'refs/heads/main'
MAIN_LOCAL = 'refs/remotes/origin/main'
FETCH_FIX = 'git fetch origin +refs/heads/main:refs/remotes/origin/main'
LS_LIMIT = 3.0  # seconds for `git ls-remote` (the SessionStart hook has 15 s, the brief's deadline is DEADLINE)


def git_text(root, *args):
    """Stdout of a local git command, or None when it fails. Never raises."""
    try:
        r = subprocess.run(['git', '-C', root] + list(args), capture_output=True, text=True, timeout=3, stdin=subprocess.DEVNULL)
    except (OSError, subprocess.TimeoutExpired):
        return None
    return r.stdout.strip() if r.returncode == 0 else None


def ls_remote_main(root, limit):
    """The sha of main on `origin`, by `git ls-remote`: no prompt, killed (with its helpers) past `limit` seconds."""
    env = dict(os.environ, GIT_TERMINAL_PROMPT='0')
    try:
        p = subprocess.Popen(['git', '-C', root, 'ls-remote', 'origin', MAIN_BRANCH], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                             stdin=subprocess.DEVNULL, text=True, env=env, start_new_session=True)
    except OSError:
        raise Soft('no git')
    try:
        out, _ = p.communicate(timeout=max(0.3, limit))
    except subprocess.TimeoutExpired:
        try:
            os.killpg(p.pid, 9)
        except OSError:
            pass
        p.communicate()
        raise Soft('no answer in %g s' % limit)
    if p.returncode:
        raise Soft('origin not reachable')
    for line in out.splitlines():
        sha, _, ref = line.partition('\t')
        if ref == MAIN_BRANCH and re.fullmatch(r'[0-9a-f]{40}', sha):
            return sha
    raise Soft('origin has no main')


def freshness(root):
    """What the local origin/main ref is worth: {'local': sha or None, 'moved': epoch it last changed or None,
    'commit': epoch of its commit when it has no reflog, 'remote': sha or None, 'why': why the remote is unknown or None, 'behind': commits the remote has that the ref lacks,
    when countable (the objects are here), else None}. Never raises."""
    f = {'local': git_text(root, 'rev-parse', '-q', '--verify', MAIN_LOCAL), 'moved': None, 'remote': None, 'why': None, 'behind': None}
    # When the ref last changed (not when last checked): the newest reflog entry's own time, `refs/remotes/origin/main@{<unix>}`
    # (`%ct` would be the commit's date, which is days old after a fetch of an old commit: Codex review #1363).
    stamp = re.search(r'@\{(\d+)\}$', git_text(root, 'reflog', 'show', '-1', '--date=unix', '--format=%gd', MAIN_LOCAL) or '')
    f['moved'] = int(stamp.group(1)) if stamp else None
    if f['local'] and not f['moved']:  # a fresh clone has no reflog for the ref: the age of its commit tells something
        stamp = git_text(root, 'log', '-1', '--format=%ct', MAIN_LOCAL)
        f['commit'] = int(stamp) if stamp and stamp.isdigit() else None
    try:
        f['remote'] = ls_remote_main(root, min(LS_LIMIT, left()))
    except Soft as e:
        f['why'] = str(e)
        return f
    except Exception as e:  # anything else is soft too: a hook must not fail on the network
        f['why'] = type(e).__name__
        return f
    if f['local'] and f['remote'] != f['local'] and git_text(root, 'cat-file', '-e', f['remote'] + '^{commit}') is not None:
        n = git_text(root, 'rev-list', '--count', '%s..%s' % (f['local'], f['remote']))
        f['behind'] = int(n) if n and n.isdigit() else None
    return f


def span(seconds):
    s = max(0, seconds)
    return '%dm' % (s // 60) if s < 3600 else '%dh' % (s // 3600) if s < 48 * 3600 else '%dd' % (s // 86400)


def fresh_line(f, short, now=None):
    """The one clause or line on the local origin/main ref against the remote's main; never says current unless the remote said so."""
    now = time.time() if now is None else now
    loc, rem = (f.get('local') or '')[:7], (f.get('remote') or '')[:7]
    moved = ('ref last moved %s ago' % span(now - f['moved']) if f.get('moved') else
             'no ref reflog, its commit is %s old' % span(now - f['commit']) if f.get('commit') else 'ref age unknown')
    if not f.get('remote'):
        if not loc:
            return 'remote freshness unknown (%s) and no local origin/main ref: %s' % (f.get('why') or '?', FETCH_FIX)
        return 'remote freshness unknown (%s): local origin/main %s, %s' % (f.get('why') or '?', loc, moved)
    if f['remote'] == f.get('local'):
        return ('origin/main %s = remote main' % loc) if short else (
            'Remote freshness: local origin/main %s = remote main (git ls-remote just now); %s' % (loc, moved))
    n = f.get('behind')
    how = ('%d commit%s behind' % (n, '' if n == 1 else 's')) if n else 'differs from' if f.get('local') else 'is missing against'
    head = '⚠ local origin/main %s %s remote main %s (%s)' % (loc or 'none', how, rem, moved)
    return head + '; main-based signals use the local ref: ' + FETCH_FIX


# --- Sheet script version ------------------------------------------------------------------------------------------------


def main_version():
    """VERSION of tools/sync/Code.gs on main (the local origin/main, else the working tree)."""
    src, where = None, 'main'
    try:
        r = subprocess.run(['git', '-C', ROOT, 'show', 'origin/main:tools/sync/Code.gs'], capture_output=True, text=True, timeout=3)
        if r.returncode == 0:
            src = r.stdout
    except (OSError, subprocess.TimeoutExpired):
        pass
    if src is None:
        try:
            src, where = open(os.path.join(ROOT, 'tools/sync/Code.gs'), encoding='utf8').read(), 'this checkout'
        except OSError:
            return None, None
    m = re.search(r'const VERSION = (\d+);', src)
    return (int(m.group(1)) if m else None), where


def sync_url():
    """SYNC_URL from main's app.js (a branch cannot point the brief elsewhere), else from the checkout."""
    src = None
    try:
        r = subprocess.run(['git', '-C', ROOT, 'show', 'origin/main:app.js'], capture_output=True, text=True, timeout=3)
        src = r.stdout if r.returncode == 0 else None
    except (OSError, subprocess.TimeoutExpired):
        pass
    try:
        src = src or open(os.path.join(ROOT, 'app.js'), encoding='utf8').read()
    except OSError:
        return None
    m = re.search(r"const SYNC_URL = '([^']+)'", src)
    return m.group(1) if m else None


# The same read-only GET the app makes for photo statistics (sync.js loadStats), with an app version: without one the
# sync script takes the request for an app before 2026-11-03 and writes an "old" row in its Events tab (Codex review #561).
STATS_QUERY = '?stats=1&av=brief'


def live_version(url):
    # Only the version number is read from the reply.
    with urllib.request.urlopen(url + STATS_QUERY, timeout=left()) as r:
        return json.loads(r.read()).get('v')


# --- Stack (tools/stack_check.py --latest, once a day) -------------------------------------------------------------------
# Pierre, 2026-11-05: the whole stack on the latest stable versions. The brief runs main's reviewed tools/stack_check.py
# (as the hooks run main's brief), at most once a Manila day, within STACK_LIMIT seconds; its result is cached in
# tools/.cache/ (gitignored) and an older cached result is shown when the lookup fails or runs out of time.

STACK_CACHE = os.path.join('tools', '.cache', 'stack-latest.json')
STACK_LIMIT = 3.0  # seconds, git show included
MAIN = 'origin/main'  # where the reviewed tools/stack_check.py and tools/stack.json are read (tests: another ref)


def stack_fresh(c, day, now):
    """Today's result; one with sources not looked up is retried after an hour."""
    return bool(c) and c.get('day') == day and (not c.get('unknown') or now - c.get('t', 0) < 3600)


def stack_refresh(path, day):
    t0 = time.monotonic()
    r = subprocess.run(['git', '-C', ROOT, 'show', MAIN + ':tools/stack_check.py'], capture_output=True, text=True, timeout=STACK_LIMIT)
    if r.returncode:
        raise Soft('not on main')
    rest = STACK_LIMIT - (time.monotonic() - t0)
    args = [sys.executable, '-I', '-', '--latest', '--json', '--git-ref', MAIN, '--root', ROOT, '--timeout', '%.1f' % max(0.3, rest - 0.5)]
    try:
        out = subprocess.run(args, input=r.stdout, capture_output=True, text=True, timeout=max(0.5, rest))
    except subprocess.TimeoutExpired:
        raise Soft('no answer in %g s' % STACK_LIMIT)
    c = json.loads(out.stdout)
    c = {'day': day, 't': time.time(), 'outdated': c['outdated'], 'unknown': c['unknown'], 'checked': c['checked']}
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = '%s.%d' % (path, os.getpid())
    with open(tmp, 'w', encoding='utf8') as f:
        json.dump(c, f)
    os.replace(tmp, path)
    return c


def stack_get():
    """(result or None, why it is not today's or None). Never raises: the hook must not fail."""
    path, day = os.path.join(ROOT, STACK_CACHE), datetime.now(MANILA).date().isoformat()
    try:
        with open(path, encoding='utf8') as f:
            c = json.load(f)
    except (OSError, ValueError):
        c = None
    if stack_fresh(c, day, time.time()):
        return c, None
    try:
        return stack_refresh(path, day), None
    except Soft as e:
        return c, str(e)
    except Exception as e:  # no git, no network, JSON: the cached result if any
        return c, type(e).__name__


def stack_line(c, why):
    if not c and why == 'not on main':
        return None  # before tools/stack_check.py reaches main: nothing to say
    if not c:
        return 'Stack: not checked (%s): python3 tools/stack_check.py --latest' % (why or 'no result')
    n, u = c.get('outdated', []), c.get('unknown', [])
    s = 'Stack: %d outdated%s' % (len(n), ': ' + ', '.join(n) if n else '')
    s += ', %d not looked up' % len(u) if u else ''
    s += ' [as of %s: %s]' % (c.get('day', '?'), why) if why else ''
    return s + ' (python3 tools/stack_check.py --latest)'


# --- Infrastructure (tools/health.py: the hourly Health run, .github/workflows/health.yml) --------------------------------
# What to watch before the platform outgrows its free tiers: Pages' 1 GB, R2's 50 GB (by hand: tools/infra.json), and, when
# the Health run was given the admin token, the sheet's cells (Google's 10 million) and its slowest operation. The run puts
# them in one `infra` annotation of its job; the brief reads it with three REST calls and never computes them itself. A
# warning past INFRA_WARN of a limit (the same 70 % as tools/health.py and admin.js; tests/infra.test.js checks the three).

INFRA_WARN = 0.70


def infra_read():
    """(the `infra` snapshot, when the run started) of the latest completed Health run."""
    runs = gh('repos/%s/actions/workflows/health.yml/runs?per_page=1&status=completed' % REPO).get('workflow_runs') or []
    if not runs:
        raise Soft('no Health run yet')
    jobs = gh('repos/%s/actions/runs/%d/jobs?per_page=1' % (REPO, runs[0]['id'])).get('jobs') or []
    if not jobs:
        raise Soft('the Health run has no job')
    for a in gh('repos/%s/check-runs/%d/annotations' % (REPO, jobs[0]['id'])) or []:
        if a.get('title') == 'infra':
            return json.loads(a.get('message') or 'null'), runs[0]['created_at']
    raise Soft('the Health run left no infra annotation')


def infra_fmt(unit, n):
    if unit == 'bytes':
        return '%.2f GB' % (n / 1e9) if n >= 1e8 else '%.0f MB' % (n / 1e6)
    if unit == 'cells':
        return '%.2f M' % (n / 1e6) if n >= 1e5 else '%d' % n
    return '%.1f s' % (n / 1000)  # ms


def infra_line(snap, ago=None):
    """(the one compact line, whether it asks for a look: a number past INFRA_WARN of its limit, or a failed check)."""
    parts, alert = [], False
    for i in (snap or {}).get('items') or []:
        used, limit = i.get('used'), i.get('limit')
        if not isinstance(used, (int, float)) or not limit:
            if i.get('k') == 'r2':
                parts.append('%s to measure by hand (tools/infra.json)' % i.get('label', '?'))
            else:
                parts.append('%s not read' % i.get('label', '?'))
            continue
        share = used / limit
        warn = share > INFRA_WARN
        alert = alert or warn
        note = ' (%s)' % i['note'] if i.get('note') and i.get('k') in ('r2', 'slow') else ''
        parts.append('%s %s/%s %.0f%%%s%s' % (i.get('label', '?'), infra_fmt(i['unit'], used), infra_fmt(i['unit'], limit), share * 100, ' WARN' if warn else '', note))
    d = (snap or {}).get('deploy') or {}
    if d.get('stale'):  # REE-279: the live site is behind main (tools/health.py check_deploy)
        alert = True
        parts.insert(0, 'Site STALE: %s commit(s) of main not live, the oldest %s min, live build %s (%s)' % (d.get('ahead', '?'), d.get('min', '?'), d.get('build', '?'), '; '.join(str(c) for c in (d.get('commits') or [])[:3])))
    if not (snap or {}).get('ok', True):
        alert = True
        parts.insert(0, 'Health check FAILED (the last run, and its issue, on GitHub)')
    if not any(i.get('k') == 'cells' for i in (snap or {}).get('items') or []):
        parts.append('sheet cells and timings: admin To do > Alerts')
    return 'Infra%s: %s' % (' (Health run %s ago)' % ago if ago else '', ' · '.join(parts)), alert


# --- docs/STATUS.md ------------------------------------------------------------------------------------------------------


def status_notes():
    """The last question number and the last reports and events check, from docs/STATUS.md: the integrator's short
    entry point, which keeps only what Linear cannot hold (REE-389)."""
    try:
        text = open(os.path.join(ROOT, 'docs/STATUS.md'), encoding='utf8').read()
    except OSError:
        return None, None
    last = re.search(r'Last question number: Q(\d+)', text)
    checked = re.search(r'^Last checked: reports and events: (.+)$', text, re.M)
    return (last.group(1) if last else None), (checked.group(1).strip() if checked else None)


MODE_FILE = '.claude/work-mode'  # git-ignored, in the integrator's checkout; written by tools/mode.py


def mode_name():
    """The work mode Pierre set (docs/INTEGRATOR.md "Work modes"), from the first line of the git-ignored
    `.claude/work-mode` of this checkout: 'auto', 'pilote', or None when the file is missing, unreadable or says
    something else (which means pilote). It is local on purpose: a switch takes effect at once, with no PR (Pierre,
    2026-12-04 20:57 Manila)."""
    try:
        text = open(os.path.join(ROOT, MODE_FILE), encoding='utf8').read()
    except (OSError, UnicodeDecodeError):
        return None
    m = re.match(r'[ \t]*(auto|pilote)[ \t]*(?:\n|$)', text)
    return m.group(1) if m else None


def work_mode():
    """The mode line: 'Mode: auto (.claude/work-mode)'; none written, or unreadable, means pilote."""
    name = mode_name()
    if name:
        return 'Mode: %s (%s)' % (name, MODE_FILE)
    return 'Mode: pilote (no %s: pilote until Pierre says otherwise)' % MODE_FILE


def tracker_line():
    """Where to start: Linear's Project Home and the Drive Reef_ID folder, as links read from docs/INTEGRATOR.md "Linear"
    (offline: the brief never queries Linear; REE-230)."""
    try:
        text = open(os.path.join(ROOT, 'docs/INTEGRATOR.md'), encoding='utf8').read()
        sec = re.search(r'^## Linear\n(.*?)(?=^## |\Z)', text, re.M | re.S).group(1)
        links = [re.search(r'\[%s\]\((https://[^)\s]+)\)' % re.escape(k), sec).group(1) for k in LINK_LABELS]
    except (OSError, AttributeError):
        return 'Start: Project Home, Drive Reef_ID, Linear views: docs/INTEGRATOR.md "Linear"'
    return 'Start: Project Home %s · Drive Reef_ID %s · views Now/Next/Decisions/Waiting' % tuple(links)


# --- The check-in (REE-244) ----------------------------------------------------------------------------------------------
# The integrator's `send_later` check-ins drive its nights. Their prompt is one fixed line that runs `--checkin`, which
# prints the live signals and then tools/checkin.md, the reviewed text of what every check-in does. The work's source
# is every open issue of Linear's team REE, whatever its column: the brief has no Linear credentials, so it gives the
# views' links and never a count.

CHECKIN = 'tools/checkin.md'
NEXT_LABEL = 'Next (ready to start)'  # the Next view's link text in INTEGRATOR.md "Linear"
NOW_LABEL = 'Now'
TEAM_VIEWS = ('active', 'backlog')  # the link texts in docs/ROADMAP.md: together, every open issue of team REE


def md_link(path, section, label):
    """The URL of the markdown link `label` in the file `path` (in its `## section` when given), or None."""
    try:
        text = open(os.path.join(ROOT, path), encoding='utf8').read()
        if section:
            text = re.search(r'^## %s\n(.*?)(?=^## |\Z)' % re.escape(section), text, re.M | re.S).group(1)
        return re.search(r'\[%s\]\((https://[^)\s]+)\)' % re.escape(label), text).group(1)
    except (OSError, AttributeError):
        return None


def next_line():
    """Step 3 of tools/checkin.md is every open issue, whatever its column, never the Todo view alone: the team's
    active and backlog views (docs/ROADMAP.md), then the Now and Next saved views (docs/INTEGRATOR.md "Linear")."""
    views = ['%s %s' % (k, md_link('docs/ROADMAP.md', None, k) or '?') for k in TEAM_VIEWS]
    views += ['%s %s' % (k, md_link('docs/INTEGRATOR.md', 'Linear', l) or '?') for k, l in (('Now', NOW_LABEL), ('Next', NEXT_LABEL))]
    return ('Linear open issues: every one, whatever its column (Backlog, Todo, In Progress, In Review), not Todo alone: '
            'step 3 of tools/checkin.md · views %s · count unknown (the brief has no Linear access)' % ' · '.join(views))


# A queue or train process itself, not a shell whose command line merely names it: the program, then the script, then
# the PR numbers last (`bash tools/queue/nightq.sh 1391 1474`, `python3 tools/train.py --sha SHA 1478`).
QUEUE_PROCS = (
    ('nightq.sh', re.compile(r'^\S*\bbash (?:\S*/)?nightq\.sh((?: \d+)+)$')),
    ('train.py', re.compile(r'^\S*\bpython3? (?:\S*/)?train\.py(?: \S+)*?((?: \d+)+)$')),
)


# Any queue script that waits for PRs (tools/queue/queued.py's WAITER): the PRs it names are not orphans.
WAITER = re.compile(r'^\S*\bbash (?:\S*/)?(?:fifoq|nightq|seqver|chainq|afterver|afterall)\.sh((?: \d+)+)$')


def running(rx):
    """The sorted PR numbers of the processes whose command line matches `rx`, or None when pgrep fails. Never raises."""
    try:
        r = subprocess.run(['pgrep', '-af', r'(fifoq|nightq|seqver|chainq|afterver|afterall)\.sh|train\.py'],
                           capture_output=True, text=True, timeout=3)
    except (OSError, subprocess.TimeoutExpired):
        return None
    if r.returncode not in (0, 1):  # 1: no process matched
        return None
    prs = set()
    for line in r.stdout.splitlines():
        m = rx.match(line.partition(' ')[2])  # pgrep -a: "PID command line"
        if m:
            prs.update(int(n) for n in m.group(1).split())
    return sorted(prs)


def queue_line():
    """The queue's processes and the last line of its log (tools/queue/lib.sh: QUEUE_DIR, nightq.log). Never raises."""
    bits = []
    for name, rx in QUEUE_PROCS:
        n = running(rx)
        bits.append('%s %s' % (name, 'unknown' if n is None else 'on ' + ', '.join('#%d' % x for x in n) if n else 'not running'))
    log = os.path.join(os.environ.get('QUEUE_DIR') or os.path.expanduser('~/.cache/reefid-queue'), 'nightq.log')
    try:
        with open(log, encoding='utf8', errors='replace') as f:
            last = [l.strip() for l in f if l.strip()]
        ago = span(time.time() - os.path.getmtime(log))
        bits.append('log %s ago: %s' % (ago, last[-1][:160]) if last else 'log empty')
    except OSError:
        bits.append('no log at %s' % log)
    return 'Queue: ' + ' · '.join(bits)


def orphans_line(pr_list, waiting):
    """The open PRs that carry a queue label (tools/queue/lib.sh, REE-121) and that no queue script on this machine waits
    for: their waiter died with a container or at the 2-hour limit. None when there are none. `waiting`: the PR numbers
    the running queue scripts name, or None when unknown."""
    queued = [p for p in pr_list if p.get('queued')]
    if not queued:
        return None
    name = lambda p: '#%d%s' % (p['n'], ' (version)' if p['queued'] == 'version' else '')
    if waiting is None:
        return 'Queued PRs (labels): %s · live waiters unknown (pgrep failed)' % ', '.join(name(p) for p in queued)
    lost = [p for p in queued if p['n'] not in waiting]
    if not lost:
        return None
    return ('QUEUE: %d queued PR%s with no live waiter (%s): resume them in their order with `bash tools/queue/resume.sh` '
            '(background, 2-hour limit; tools/queue/README.md "Restarts")' % (len(lost), '' if len(lost) == 1 else 's',
                                                                               ', '.join(name(p) for p in lost)))


def checkin(at):
    lines = [time_line(at) + ' · ' + work_mode(), next_line()]
    pr_list = None
    if shutil.which('gh') is None:
        lines.append('PRs: not listed (gh not found)')
    else:
        pool = ThreadPoolExecutor(max_workers=16)
        pr_list, err = result(pool.submit(prs, pool))
        if pr_list is None:
            lines.append('PRs: not listed (%s)' % err)
        else:
            bits = []
            for p in pr_list:
                c, e = result(p['checks'])
                tags = [c or ('checks ?' if e else '')] + (['needs-pierre'] if p['pierre'] else []) + (['draft'] if p['draft'] else [])
                bits.append('#%d %s' % (p['n'], ', '.join(t for t in tags if t)))
            lines.append('PRs: %d open%s' % (len(pr_list), (': ' + '; '.join(bits)) if bits else ''))
        pool.shutdown(wait=False, cancel_futures=True)
    lines.append(queue_line())
    ol = orphans_line(pr_list, running(WAITER)) if pr_list else None
    if ol:
        lines.append(ol)
    lines.append((launches(at) or 'Agent launches today: none logged') + ' · running agents: your task list (not visible here)')
    info, warns = launch_signals(at)
    lines += info
    lines[1:1] = warns  # right after the time line: the omissions they name are the ones that cost a night (REE-302)
    try:
        text = open(os.path.join(ROOT, CHECKIN), encoding='utf8').read().strip()
    except OSError:
        text = '%s not found: follow docs/INTEGRATOR.md "Habits" and "Linear" (drain the Todo column until Pierre says stop)' % CHECKIN
    return lines + ['', text]


# --- What loads here and the agents launched today (the rules core trial; docs/INTEGRATOR.md "Working with Pierre") ---
# Agents load this checkout's CLAUDE.md, AGENTS.md and .claude/, not origin/main's: a stale or changed copy is said in
# one line (the proposal's G13). tools/agent_guard.py logs every Agent launch in the git common dir; the brief counts
# today's (Manila) by model and effort. Counts only: a launch's description is never printed.

INSTR_PATHS = ['CLAUDE.md', 'AGENTS.md', '.claude/settings.json', '.claude/rules', '.claude/agents']
LAUNCH_LOG = 'claude-agent-launches.jsonl'


def drift():
    """The instruction files of this checkout that differ from origin/main; [] when equal or unknown. Never raises."""
    try:
        r = subprocess.run(['git', '-C', ROOT, 'diff', '--name-only', 'origin/main', '--'] + INSTR_PATHS,
                           capture_output=True, text=True, timeout=3)
    except (OSError, subprocess.TimeoutExpired):
        return []
    return r.stdout.split() if r.returncode == 0 else []


def drift_note(files):
    return ('⚠ instructions here differ from origin/main (%s): agents load this checkout\'s copy; merge origin/main '
            'into it unless that is the point (a trial)' % ', '.join(files))


def launch_log():
    """Every logged Agent launch as (Manila datetime, entry), oldest first, or None when the log cannot be read.
    Lines that do not parse are skipped. Never raises."""
    try:
        r = subprocess.run(['git', '-C', ROOT, 'rev-parse', '--git-common-dir'], capture_output=True, text=True, timeout=3)
        path = os.environ.get('AGENT_LOG') or (os.path.join(os.path.abspath(os.path.join(ROOT, r.stdout.strip())), LAUNCH_LOG)
                                               if r.returncode == 0 else None)
        rows = []
        with open(path, encoding='utf8') as f:
            for line in f:
                try:
                    e = json.loads(line)
                    rows.append((datetime.fromisoformat(e['t']).astimezone(MANILA), e))
                except (ValueError, KeyError, TypeError, AttributeError):
                    continue
    except (OSError, TypeError, subprocess.TimeoutExpired):
        return None
    return sorted(rows, key=lambda row: row[0])


def launches(at):
    """Today's Agent launches (Manila) as one line, or None when none was logged. Never raises."""
    rows = launch_log()
    if rows is None:
        return None
    day = manila_now(at).date()
    ok, refused = {}, 0
    for t, e in rows:
        if t.date() != day:
            continue
        if not e.get('ok'):
            refused += 1
            continue
        k = '%s/%s' % (e.get('model') or ('fork' if e.get('type') == 'fork' else '?'), e.get('effort') or '-')
        ok[k] = ok.get(k, 0) + 1
    if not ok and not refused:
        return None
    dist = ', '.join('%s %d' % kv for kv in sorted(ok.items(), key=lambda kv: (-kv[1], kv[0])))
    return 'Agent launches today: %d (%s)%s' % (sum(ok.values()), dist or 'none', '; %d refused' % refused if refused else '')


# The check-in's own period is read from the one place that states it: "every N minutes day and night" in tools/checkin.md.
SWEEP_MARK = 'Sweep'  # a sweep agent's launch description starts with it (tools/checkin.md step 4)


def interval_minutes():
    """The check-in interval in minutes, from tools/checkin.md; None when that file or the phrase is missing."""
    try:
        text = open(os.path.join(ROOT, CHECKIN), encoding='utf8').read()
        return int(re.search(r'every (\d+) minutes day and night', text).group(1))
    except (OSError, AttributeError, ValueError):
        return None


def since(seconds):
    m = int(max(0, seconds) // 60)
    return '%dm' % m if m < 120 else '%dh%02dm' % (m // 60, m % 60) if m < 48 * 60 else '%dd' % (m // 1440)


def launch_signals(at, mode=None):
    """(lines, warnings): the time and age of the last Agent launch and of the last sweep (an allowed launch whose
    description starts with SWEEP_MARK), from the agent guard's log, whatever the day. In mode auto, a warning when one
    is older than a check-in interval, or absent from a readable log: nothing in the printed signals showed the skipped
    steps 3 and 4 of tools/checkin.md on the night of 2026-12-03/04 (REE-302, REE-244). Never raises."""
    mode = mode or mode_name()
    rows = launch_log()
    if rows is None:
        return ['Last agent launch: none logged · last sweep: none logged (no launch log)'], []
    now = manila_now(at)
    ok = [(t, e) for t, e in rows if e.get('ok')]
    interval = interval_minutes()
    lines, warns = [], []
    for name, found, what, fix in (
        ('Last agent launch', ok, 'agent launched',
         'do step 3 of tools/checkin.md now (every open issue, whatever its column) and launch the ready work'),
        ('Last sweep', [(t, e) for t, e in ok if str(e.get('desc') or '').startswith(SWEEP_MARK)], 'sweep',
         'launch the step-4 Sonnet agent now, with a description starting "%s"' % SWEEP_MARK),
    ):
        if found:
            t = found[-1][0]
            age = (now - t).total_seconds()
            lines.append('%s: %s (%s ago)' % (name, t.strftime('%a %d %b %H:%M'), since(age)))
        else:
            age = None
            lines.append('%s: none in the launch log' % name)
        if mode == 'auto' and interval and (age is None or age > interval * 60):
            gap = since(age) if age is not None else 'as long as the launch log goes back'
            warns.append('⚠ No %s for %s, more than one check-in interval (%d min): %s' % (what, gap, interval, fix))
    return lines, warns


MARKS_SRC = 'tests/docs.test.js'  # its DOC_MARKS block, RECORD_MARK and CHANGE_MARK (docs/decisions/2026-11-19-doc-size-marks.md)


def doc_marks():
    """{'marks': {path: [kb or None, line]}, 'record': [kb, line], 'change': [kb, line]} read from tests/docs.test.js;
    empty marks when the file or its block is missing (an older checkout). Never raises."""
    try:
        with open(os.path.join(ROOT, MARKS_SRC), encoding='utf8') as f:
            src = f.read()
    except OSError:
        src = ''
    block = re.search(r'^const DOC_MARKS = \{\n(.*?)^\};', src, re.M | re.S)
    marks = {p: [None if kb == 'null' else int(kb), int(ln)]
             for p, kb, ln in re.findall(r"^  '([^']+)': \[(null|\d+), (\d+)\]", block.group(1) if block else '', re.M)}
    def one(name):
        found = re.search(r'^const %s = \[(\d+), (\d+)\];' % name, src, re.M)
        return [int(x) for x in found.groups()] if found else [0, 0]

    return {'marks': marks, 'record': one('RECORD_MARK'), 'change': one('CHANGE_MARK')}


def past_marks():
    """The docs past their size or line mark, worded as tests/docs.test.js's warnings; [] when none. Never raises."""
    from decimal import Decimal, ROUND_HALF_UP
    m = doc_marks()
    files = dict(m['marks'])
    for folder, mark in (('docs/decisions', m['record']), ('tools/sync/changes', m['change'])):
        try:
            names = os.listdir(os.path.join(ROOT, folder))
        except OSError:
            continue
        for n in names:
            if n.endswith('.md') and folder + '/' + n not in files and mark[1]:  # each README has its own mark
                files[folder + '/' + n] = mark
    out = []
    for p, (kb, line) in sorted(files.items()):
        try:
            with open(os.path.join(ROOT, p), encoding='utf8') as f:
                text = f.read()
        except (OSError, ValueError):
            continue
        size = Decimal(len(text.encode('utf8'))) / 1024
        longest = max(len(x) for x in text.split('\n'))
        if kb is not None and size > kb:
            out.append('%s is %s KB, past its mark of %d KB' % (p, size.quantize(Decimal('0.1'), ROUND_HALF_UP), kb))
        if longest > line:
            out.append('%s has a line of %d characters, past its mark of %d' % (p, longest, line))
    return out


def marks_line(past, short):
    """One line naming the docs past their mark, or None when none is."""
    if not past:
        return None
    names = sorted({re.split(r' (?:is|has) ', x)[0] for x in past})
    if short:
        return 'docs past their size mark: ' + ', '.join(names)
    return ('Docs past their size mark (a warning: is everything in each in its place? then raise its mark in '
            'tests/docs.test.js): ' + '; '.join(past))


def fish_todo():
    """(photos, species) of the fish candidates waiting for the judging pass: not decided by Pierre (curation.json fish
    add, seen, exclude, out) and not judged (data/suggest.json fish), as tools/judging_fish.py todo counts them; the automatic
    refill (tools/fetch_fish.py --refill, Q171) brings new ones after each Publish. None when a file is missing."""
    try:
        rd = lambda f: json.load(open(os.path.join(ROOT, f), encoding='utf8'))  # noqa: E731
        cand, cur, sug = rd('data/fish-cand.json').get('cand') or {}, rd('curation.json').get('fish') or {}, rd('data/suggest.json').get('fish') or {}
    except (OSError, ValueError):
        return None
    done = set().union(*(cur.get(k) or {} for k in ('add', 'seen', 'exclude', 'out')), sug)
    n = {sid: sum(1 for p in L if p.get('f') not in done) for sid, L in cand.items()}
    return sum(n.values()), sum(1 for v in n.values() if v)


def own_todo():
    """(corals, fish): Pierre's own candidate photos (the candidates' "own" field) not yet judged, as `todo --own` of
    tools/judging_cand.py and tools/judging_fish.py counts them (REE-412): read-only, local files only, no network. Corals
    are data/cand.json's (not added, excluded or seen in curation.json, not in data/suggest.json cand). None when a file
    is missing."""
    try:
        rd = lambda f: json.load(open(os.path.join(ROOT, f), encoding='utf8'))  # noqa: E731
        cc, fc = rd('data/cand.json').get('cand') or {}, rd('data/fish-cand.json').get('cand') or {}
        cur, sug = rd('curation.json'), rd('data/suggest.json')
    except (OSError, ValueError):
        return None
    gen, seen, X = cur.get('genera') or {}, cur.get('seen') or {}, cur.get('exclude') or {}
    sc, sf = sug.get('cand') or {}, sug.get('fish') or {}
    waiting_c = [p for g, L in cc.items() for p in L if p['f'] not in sc and p['f'] not in X
                 and p['f'] not in ((gen.get(g) or {}).get('add') or {}) and 'cand:' + p['f'] not in seen]
    fc_cur = cur.get('fish') or {}
    done = set().union(*(fc_cur.get(k) or {} for k in ('add', 'seen', 'exclude', 'out')), sf)
    waiting_f = [p for L in fc.values() for p in L if p.get('f') not in done]
    counts = trusted_flags(waiting_c + waiting_f)
    if counts is None:
        return None
    k = len(waiting_c)
    return counts[:k].count(False), counts[k:].count(False)


def trusted_flags(records):
    """[bool] whether each record counts toward a target (his own photos are the ones that do not): the one rule (rule S1,
    autosort.js towardTarget, through tools/toward.js, what tools/toward.py runs for the other tools), run from the
    reviewed MAIN ref and never from the checkout: this brief runs from the SessionStart hook, where no unreviewed branch
    code may execute (Codex review #1960). The three files are read from the ref into a temporary directory. None when
    the ref, git or node is unavailable."""
    if not records:
        return []
    import tempfile
    try:
        with tempfile.TemporaryDirectory() as tmp:
            os.mkdir(os.path.join(tmp, 'tools'))
            for f in ('tools/toward.js', 'autosort.js', 'core.js'):  # git show: `git archive` honours export-ignore
                g = subprocess.run(['git', '-C', ROOT, 'show', MAIN + ':' + f], capture_output=True, timeout=5,
                                   stdin=subprocess.DEVNULL)
                if g.returncode:
                    return None
                with open(os.path.join(tmp, f), 'wb') as out:
                    out.write(g.stdout)
            r = subprocess.run(['node', os.path.join(tmp, 'tools', 'toward.js')], input=json.dumps({'records': records}),
                               capture_output=True, text=True, timeout=10)
        return json.loads(r.stdout)['flags'] if r.returncode == 0 else None
    except (OSError, ValueError, KeyError, subprocess.TimeoutExpired):
        return None


# --- Output --------------------------------------------------------------------------------------------------------------


def result(f):
    """(value, None) or (None, reason) for a future, within the deadline."""
    try:
        return f.result(timeout=left()), None
    except Soft as e:
        return None, str(e)
    except OSError:  # URLError, timeouts, refused connections
        return None, 'no network'
    except Exception as e:  # JSON, anything else: soft
        return None, type(e).__name__


def brief(short, at):
    lines = [time_line(at) + ' · ' + work_mode()]
    pool = ThreadPoolExecutor(max_workers=16)
    f_fresh = pool.submit(freshness, ROOT)  # the network step runs beside the others, bounded by LS_LIMIT
    drifted = drift()
    if drifted and short:  # the short brief has 5 lines: on the time line
        lines[0] += ' · ' + drift_note(drifted)
    elif drifted:
        lines.append(drift_note(drifted))
    n_head = len(lines)  # the freshness line goes after the time line and the drift note, once the other checks have had their time
    have_gh = shutil.which('gh') is not None
    url = sync_url()
    f_prs = pool.submit(prs, pool) if have_gh else None
    f_live = pool.submit(live_version, url) if url else None
    f_stack = pool.submit(stack_get)
    f_infra = pool.submit(infra_read) if have_gh else None
    v_main, v_where = main_version()
    q_last, checked = status_notes()

    # GitHub: PRs, then the branches (the open PRs' heads are skipped)
    pr_list, gh_err = (None, 'gh not found') if not have_gh else result(f_prs)
    strays, stray_err = None, None
    if pr_list is not None:
        f_br = pool.submit(stray, pool, {p['ref'] for p in pr_list})
        futs, stray_err = result(f_br)
        if futs is not None:
            got = [result(f) for f in futs]
            errs = [e for _, e in got if e]
            strays = [v for v, _ in got if v]
            if errs:
                stray_err = 'partial (%d not checked: %s)' % (len(errs), errs[0])
    if pr_list is None:
        lines.append('GitHub: skipped (%s): no PRs or branches listed.' % gh_err)
    else:
        for p in pr_list:
            c, e = result(p['checks'])
            p['checks'] = c or ('checks ?' if e else '')
        if short:
            bits = [pr_line(p, True) for p in pr_list]
            lines.append('PRs: %d open%s' % (len(pr_list), (': ' + '; '.join(bits)) if bits else ''))
        else:
            lines.append('Open PRs: %d' % len(pr_list))
            lines += [pr_line(p, False) for p in pr_list]
        # PRs queued with no live waiter (REE-121): on the time line in the short brief, which always survives the cut
        orphans = orphans_line(pr_list, running(WAITER))
        if orphans and short:
            lines[0] += ' · ' + orphans
        elif orphans:
            lines.append(orphans)
        if strays is None:
            lines.append('Branches without a PR: not checked (%s).' % stray_err)
        else:
            names = [re.sub(r'^claude/', '', b) for b in strays] if short else strays
            s = ', '.join(names) if names else 'none'
            lines.append('Branches with work and no PR (rule W6): %s%s' % (s, ' [%s]' % stray_err if stray_err else ''))

    # Sheet script
    if f_live is None:
        live, live_err = None, 'SYNC_URL not found in app.js'
    else:
        live, live_err = result(f_live)
    vm = 'v%s on %s' % (v_main, v_where) if v_main else 'VERSION not found'
    vl = 'live v%s' % live if live is not None else 'live v unknown (%s)' % live_err
    warn = ''
    if v_main and live is not None and live < v_main:
        warn = ': behind (it updates itself about 15 min after a merge; see the sheet\'s Deploy log)'
    sheet = 'Sheet script: %s · %s%s' % (vm, vl, warn)

    # Stack: its own line in the full brief; in the short one (5 lines) after the sheet script, only when something is due
    got, err = result(f_stack)
    st = stack_line(*(got if got else (None, err)))
    # Infrastructure: its own line in the full brief; in the short one only when a number is past 70 % of its limit or the
    # Health check failed (appended to the sheet line, as the stack is), never when all is well or unread.
    inf, inf_err = result(f_infra) if f_infra else (None, 'gh not found')
    il, ialert = (infra_line(inf[0], age(inf[1])) if inf and inf[0] else ('Infra: not read (%s)' % inf_err, False))
    if not short:
        lines += [sheet] + ([st] if st else []) + [il]
    elif st and got and got[0] and (got[0].get('outdated') or got[1]):
        lines.append(sheet + ' · ' + st + (' · ' + il if ialert else ''))
    else:
        lines.append(sheet + (' · ' + il if ialert else ''))

    # Questions
    # The players' reports and the app's events live in the sheet, which only the agent's connector reads (AGENTS.md
    # "Integrator startup"): remind of the check, with when it was last done.
    remind = 'reports and events last checked %s: read them (sheet tabs Reports, Events; Sheets connector)' % (checked or 'never')
    # Where to start (Project Home, Drive): in the short brief its own line right after the time line, and the PRs and
    # branches share one line to keep the 5-line cut.
    tl = tracker_line()
    # STATUS holds only the last number; the questions themselves are on their Linear issues (REE-389).
    number = 'last number Q%s' % q_last if q_last is not None else 'last number unknown'
    q = 'Questions for Pierre: Linear Decisions for Pierre · %s (docs/STATUS.md)' % number
    lines += [q + ' · ' + remind] if short else [q, 'Players: ' + remind]
    if short:
        lines.insert(1, tl)
        if len(lines) > 3 and lines[2].startswith('PRs:') and lines[3].startswith('Branches'):
            lines[2:4] = [lines[2] + ' · ' + lines[3]]
    else:
        lines.append(tl)
    al = launches(at)
    if al and short:
        lines[-1] += ' · ' + al
    elif al:
        lines.append(al)
    ls_info, ls_warn = launch_signals(at)
    if short:
        lines[0] += ''.join(' · ' + w for w in ls_warn)  # only the warnings, on the line that always survives the cut
    else:
        lines += ls_info + ls_warn
    # Docs past their size mark (tests/docs.test.js DOC_MARKS): a warning, never a block; in the short brief on the last line.
    ml = marks_line(past_marks(), short)
    if ml and short:
        lines[-1] += ' · ' + ml
    elif ml:
        lines.append(ml)
    ot = own_todo() if short else None  # REE-412: in the short brief, on the last line (the 5-line cut keeps it)
    if ot and any(ot):
        lines[-1] += ' · unjudged own photos: %d corals, %d fish (todo --own)' % ot
    ft = None if short else fish_todo()
    if ft and ft[0]:
        lines.append('Fish candidates waiting for the judging pass: %d in %d species (python3 tools/judging_fish.py todo)' % ft)
    # Is the local origin/main the remote's? Read last: its ls-remote ran beside the checks above, which keep their deadline.
    fresh, fresh_err = result(f_fresh)
    fl = fresh_line(fresh, short) if fresh else 'remote freshness unknown (%s)' % fresh_err
    if short:  # the 5-line cut: the time line always survives it
        lines[0] += ' · ' + fl
    else:
        lines.insert(n_head, fl)
    pool.shutdown(wait=False, cancel_futures=True)
    return lines[:5] if short else lines


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--short', action='store_true', help='5 lines at most')
    ap.add_argument('--time', action='store_true', help='one line: Manila time and the Rule 0 window (offline)')
    ap.add_argument('--night-due', action='store_true', help='with --time: compatibility for older hooks, advisory only')
    ap.add_argument('--checkin', action='store_true', help="the integrator's check-in: live signals, then tools/checkin.md")
    ap.add_argument('--at', metavar='HH:MM', help='pretend it is this Manila time (tests)')
    a = ap.parse_args()
    if a.at and not re.fullmatch(r'([01]\d|2[0-3]):[0-5]\d', a.at):
        ap.error('--at takes HH:MM')
    if a.checkin:
        print('\n'.join(checkin(a.at)))
        sys.stdout.flush()
        os._exit(0)  # do not wait for calls past the deadline
    if a.time:
        print(time_line(a.at))
        # Older checked-out settings may still pass this flag when their trusted brief has already been updated.
        if a.night_due:
            now = manila_now(a.at)
            if window((now.hour, now.minute))[0] == 'day':
                print("Night report: Pierre's first message and today's delivery status are unknown to this hook.")
        return
    print('\n'.join(brief(a.short, a.at)))
    sys.stdout.flush()
    os._exit(0)  # do not wait for calls past the deadline


if __name__ == '__main__':
    main()
