#!/usr/bin/env python3
"""The hourly health check and the infrastructure numbers (.github/workflows/health.yml; docs/PAGES.md "Infrastructure
health"; Pierre, 2026-11-18 11:21, "lance 1, 2, 3 et 4").

    python3 tools/health.py [--md FILE]

Checks, each read-only and with no name, code or secret in anything it prints (a public repository's Actions log is public):

1. the live site answers: index.html (200, every `file.js?v=` stamped with 10 hex: an unstamped `?v=N` means the deploy's
   stamping did not run) and the data.json its preload names, with that stamp (200, JSON, not empty);
2. the sync sheet script answers the app's own public read-only request (`?stats=1&av=health`: an av that is no build
   number, so the script logs nothing for it) with ok and its `v`; behind `main`'s VERSION is a notice inside the
   self-update window (BEHIND_MIN after the Code.gs commit) and a failure after it (the 15-minute `autoUpdate` is stuck);
   the reply's `vers` (the Apps Script versions the project keeps, served only from 170 on: Code.gs SELF_VERSIONS) is a
   note naming the limit, and at VERSIONS_MAX while behind a failure at once (the script cannot update itself until old
   versions are deleted by hand);
3. the twice-weekly pCloud backup: nothing public tells when it last ran (the Deploy log is read only with the admin token), so
   without INFRA_TOKEN the line says so and passes; with it, `readInfra` says when the last backup saved, and one older
   than BACKUP_DAYS fails. The workflow does not pass the token (an access decision for Pierre: docs/PAGES.md).

4. the live build against main (REE-279, option 3: Deploy Pages failed about every second run from 2026-11-23 20:43Z, first seen 2026-11-15, 'Found 0
   artifact(s)', leaving the site on an older build with nobody looking): the `<meta name="build">` of the live index.html is
   a Deploy Pages run number; the commit that run archived (its `published-source` notice) says which commits of main it held,
   and the commits after it are not live (a run from before the notice is read by its start time and the commits' dates). The
   oldest not-live commit waiting more than
   STALE_MIN (45) minutes fails the check (the job fails, its issue and e-mail follow) and names the commits; fewer minutes is a
   note. A gap on GitHub's side (no build number, the API refusing, the run out of the last 300 successes) is a note naming
   the HTTP status, never a failure. The snapshot keeps a small `deploy` entry for `tools/brief.py`'s Infra line.

The infrastructure numbers (what to watch before the platform outgrows its free tiers), in the run's summary and, as one
`::notice title=infra::{json}` annotation, for `tools/brief.py` to read: the published site's size against GitHub Pages' 1 GB
(the tracked files of `main` the deploy does not leave out: `.gitattributes` export-ignore; before minifying), R2's storage
against its 50 GB alert limit (the free tier is 10 GB; no token that can read it exists in CI: the figure is `tools/infra.json`, measured by hand), and,
with INFRA_TOKEN only, the spreadsheet's cells against Google's 10 million and the slowest 90th percentile of the Timings tab
against 5 s. A number past WARN (70 %) of its limit is a warning, never a failure.

Exit 1 when a check failed (the job fails, which GitHub e-mails; the workflow opens an issue if none is open). Stdlib only.
"""

import argparse
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO = 'ppericard/coral-id-imr'
SITE = 'https://ppericard.github.io/coral-id-imr/'
WARN = 0.70  # a warning past 70 % of a limit (the same in tools/brief.py and admin.js)
# The limits: GitHub Pages' published site 1 GB, Cloudflare R2's 50 GB (the free tier is 10 GB; Pierre accepts paid storage
# up to 50 GB; both taken as 10^9 bytes a GB, the less generous reading), Google Sheets' 10 million cells a spreadsheet (the figure of the infrastructure request; docs/SECURITY.md
# also gives 20 million: to confirm against Google's current limits page), and the Timings tab's 5 s (Code.gs
# TIM.SLOW: an operation the script keeps whole whenever it is that slow; our own budget, not a platform quota).
LIMITS = {'cells': 10_000_000, 'pages': 10**9, 'r2': 50 * 10**9, 'slow': 5000}
BACKUP_DAYS = 8  # the backup runs Sundays and Wednesdays about 02:00 Manila (4 days apart at most); 8 days is loose but still valid
STALE_MIN = 45  # a commit on main not live after 45 minutes: the site is stale (REE-279; the 30 latest successful deploys took 46-82 s, 2026-11-24, a bot commit about 6 min)
DEPLOY_PAGES = 'pages.yml'  # the only deployer (docs/PAGES.md); its run number is the live build number
BEHIND_MIN = 60  # the script updates itself every 15 minutes: an hour behind main is stuck
VERSIONS_MAX = 200  # Apps Script keeps 200 versions a project (Code.gs SELF_VERSIONS.MAX): at 200 the self-update stops
INFRA_STALE_DAYS = 30  # the hand-measured R2 figure is old after a month
HEX10 = re.compile(r'^[0-9a-f]{10}$')
REF = re.compile(r'(?<![\w./-])([\w][\w./-]*\.(?:js|css|json))\?v=([0-9a-z]+)(?![\w])')


def level(used, limit):
    """(share of the limit, whether it is past WARN)."""
    p = used / limit if limit else 0.0
    return p, p > WARN


def human(unit, n):
    if unit == 'bytes':
        return '%.2f GB' % (n / 1e9) if n >= 1e8 else '%.0f MB' % (n / 1e6)
    if unit == 'cells':
        return '%.2f M' % (n / 1e6) if n >= 1e5 else '%d' % n
    return '%.1f s' % (n / 1000)  # ms


# --- HTTP, injectable: every check takes `get`/`post`, so the tests run on fixtures and never reach the network ---------------


def http(url, data=None, headers=None, timeout=15):
    """(status, body bytes); (0, error name) when nothing answered. Follows redirects (Apps Script answers through one)."""
    req = urllib.request.Request(url, data=data, headers=dict({'User-Agent': 'reefid-health-check'}, **(headers or {})))
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, b''
    except Exception as e:  # noqa: BLE001 (DNS, timeout, TLS: all one answer)
        return 0, type(e).__name__.encode()


def twice(get, url, pause=3, good=None, **kw):
    """One more try after a pause when the first reply is not `good(status, body)` (default: HTTP 200): a hiccup, or an HTML
    error page Apps Script serves with a 200, is not an outage."""
    good = good or (lambda s, b: s == 200)
    s, b = get(url, **kw)
    if not good(s, b):
        time.sleep(pause)
        s, b = get(url, **kw)
    return s, b


def json_ok(s, b):
    try:
        return s == 200 and bool(json.loads(b))
    except ValueError:
        return False


def sheet_ok(s, b):
    """The script's reply is JSON with ok (a login or error page served with a 200 is not)."""
    try:
        j = json.loads(b) if s == 200 else None
    except ValueError:
        return False
    return isinstance(j, dict) and bool(j.get('ok'))


def res(name, ok, note, level_='ok'):
    return {'name': name, 'ok': ok, 'note': note, 'level': level_ if ok else 'fail'}


# --- 1. the site ---------------------------------------------------------------------------------------------------------


def build_of(html):
    """The deploy's run number, from `<meta name="build" content="N">` (tools/stamp_versions.py), or None."""
    m = re.search(r'<meta name="build" content="(\d+)">', html)
    return int(m.group(1)) if m else None


def check_site(get, base=SITE, pause=3, info=None):
    """info, when given, receives `build`: the live build number (None when index.html was not read or names none)."""
    out = []
    if info is not None:
        info['build'] = None
    s, b = twice(get, base + 'index.html', pause, lambda s, b: s == 200 and b'?v=' in b)
    if s != 200:
        return [res('site: index.html', False, 'HTTP %s' % s if s else 'no answer (%s)' % b.decode('ascii', 'replace')[:40])]
    html = b.decode('utf8', 'replace')
    if info is not None:
        info['build'] = build_of(html)
    refs = REF.findall(html)
    bad = sorted({'%s?v=%s' % r for r in refs if not HEX10.match(r[1])})
    if not refs:
        out.append(res('site: index.html', False, 'no versioned file in it'))
    elif bad:
        out.append(res('site: index.html', False, 'unstamped versions: ' + ', '.join(bad[:3])))
    else:
        out.append(res('site: index.html', True, '200, %d stamped references' % len(refs)))
    data = [r for r in refs if r[0] == 'data.json']
    if not data:
        out.append(res('site: data.json', False, 'index.html no longer names data.json'))
        return out
    s, b = twice(get, '%sdata.json?v=%s' % (base, data[0][1]), pause, json_ok)
    try:
        j = json.loads(b) if s == 200 else None
    except ValueError:
        j = None
    out.append(
        res('site: data.json', bool(j), '200, %d bytes' % len(b) if j else ('HTTP %s' % s if s != 200 else 'not JSON or empty'))
    )
    return out


# --- 1b. the live build against main (REE-279) --------------------------------------------------------------------------------


def when(s):
    """A GitHub timestamp (2026-11-24T07:21:34Z) as an aware datetime, or None."""
    try:
        return datetime.strptime(s, '%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=timezone.utc)
    except (TypeError, ValueError):
        return None


def deploy_run(get, build, token):
    """(the successful Deploy Pages run on main whose run number is `build`, why not): the build number stamped in the live
    index.html is that run's `github.run_number` (pages.yml, `tools/build_site.py --build`). Looks in the latest 300 successes."""
    for page in (1, 2, 3):
        s, j = api_status(get, 'repos/%s/actions/workflows/%s/runs?branch=main&status=success&per_page=100&page=%d' % (REPO, DEPLOY_PAGES, page), token)
        if not isinstance(j, dict) or not isinstance(j.get('workflow_runs'), list):
            hint = ' (this job\'s token may need actions: read)' if s in (401, 403) else ''
            return None, 'the Deploy Pages runs: %s%s' % ('HTTP %s' % s if s else 'no answer', hint)
        runs = j['workflow_runs']
        for r in runs:
            if r.get('run_number') == build:
                return r, None
        if len(runs) < 100:
            break
    return None, 'build %d is not among the latest successful Deploy Pages runs on main' % build


def published_sha(get, run_id, token):
    """The commit a Deploy Pages run archived: the `published-source` notice its job wrote (pages.yml, "Stage the static site"),
    read like tools/brief.py reads the Health run's annotation (the run's job, then its check-run annotations). None when the
    run recorded none (a run from before REE-279) or a read failed: the caller falls back to dates."""
    if not isinstance(run_id, int):
        return None
    j = api(get, 'repos/%s/actions/runs/%d/jobs?per_page=1' % (REPO, run_id), token)
    jobs = j.get('jobs') if isinstance(j, dict) else None
    if not jobs or not isinstance(jobs[0], dict) or not isinstance(jobs[0].get('id'), int):
        return None
    notes = api(get, 'repos/%s/check-runs/%d/annotations' % (REPO, jobs[0]['id']), token)
    for a in notes if isinstance(notes, list) else []:
        if isinstance(a, dict) and a.get('title') == 'published-source':
            m = str(a.get('message') or '').strip()
            return m if re.fullmatch(r'[0-9a-f]{40}', m) else None
    return None


def check_deploy(get, build, token, now, stale_min=STALE_MIN):
    """(result, what the snapshot keeps or None): is main's tip live, and if not, for how long has it waited?

    The live site is the Deploy Pages run whose number is the stamped build. A deploy publishes main as it stands when its
    job starts (pages.yml checks out `main`), so what it held is the commit it recorded (the `published-source` notice of its
    job): the commits of main after it, by `compare`, are **not live**. A run that recorded none (from before REE-279) is read
    by dates: a commit is live when its committer date is not after the run's `run_started_at` (for a squash merge, the bot
    commits and the admin's Publish, the date is when it reached main; this misjudges a commit that landed between the job's
    start and its checkout, which is why the recorded commit is preferred). The oldest commit not live decides: waiting
    more than `stale_min` minutes fails (REE-279 option 3: Health's issue and e-mail), inside it is a note. Every gap on
    GitHub's side (no build number, the API down or refusing, a run out of the list) is a "not read" note naming the
    status, never a failure: this check must not fail for what it cannot see."""
    name = 'site: live build vs main'

    def unread(why):
        return res(name, True, why, 'notice'), None

    if build is None:
        return unread('not read: index.html names no build number')
    run, why = deploy_run(get, build, token)
    if run is None:
        return unread('not read: ' + why)
    started = when(run.get('run_started_at') or run.get('created_at'))
    if started is None:
        return unread('not read: Deploy Pages run %d has no start time' % build)
    # The commit this deploy archived, when it recorded it (an annotation of its job since REE-279: the checkout is main as it
    # stands when the job starts, which can be later than the run's start): the commits of main after it are the ones not live,
    # by ancestry. A run from before the annotation, or one whose read failed, falls back to the committer dates.
    sha = published_sha(get, run.get('id'), token)
    j = None
    if sha:
        s, j = api_status(get, 'repos/%s/compare/%s...main?per_page=100' % (REPO, sha), token)
        if isinstance(j, dict) and isinstance(j.get('commits'), list):
            commits = [c for c in j['commits'] if isinstance(c, dict)]
            total = j.get('ahead_by') if isinstance(j.get('ahead_by'), int) else len(commits)
            more = total > len(commits)
            basis = 'commit %s' % sha[:7]
        else:
            sha = None
    if not sha:
        s, j = api_status(get, 'repos/%s/commits?sha=main&since=%s&per_page=100' % (REPO, started.strftime('%Y-%m-%dT%H:%M:%SZ')), token)
        if not isinstance(j, list):
            return unread("not read: main's commits: %s" % ('HTTP %s' % s if s else 'no answer'))
        commits = [c for c in j if isinstance(c, dict) and (when(((c.get('commit') or {}).get('committer') or {}).get('date')) or started) > started]
        more = len(j) >= 100
        basis = 'run start'
    ahead = []
    for c in commits:
        d = when(((c.get('commit') or {}).get('committer') or {}).get('date'))
        if d:
            subject = ((c.get('commit') or {}).get('message') or '').split('\n')[0].strip()
            ahead.append((d, '%s %s' % (str(c.get('sha', ''))[:7], subject[:60])))
    at = started.strftime('%H:%MZ')
    if not ahead:
        return res(name, True, 'build %d (run started %s) has every commit on main (by %s)' % (build, at, basis)), {'build': build, 'ahead': 0}
    ahead.sort()
    waited = max(0, int((now - ahead[0][0]).total_seconds() // 60))
    n = '%d%s' % (len(ahead), '+' if more else '')
    shown = [t for _, t in ahead[:5]]
    names = '; '.join(shown) + (' (and %d more)' % (len(ahead) - 5) if len(ahead) > 5 else '')
    snap = {'build': build, 'ahead': len(ahead), 'min': waited, 'stale': waited > stale_min, 'commits': shown}
    if waited > stale_min:
        return res(name, False, 'main is %s commit(s) ahead of the live build %d (run started %s, by %s); the oldest has waited %d min (limit %d). Not live: %s' % (n, build, at, basis, waited, stale_min, names)), snap
    return res(name, True, '%s commit(s) on main since the live build %d (run started %s, by %s), the oldest %d min ago: a deploy is expected. Not live: %s' % (n, build, at, basis, waited, names), 'notice'), snap


# --- 2. the sheet script -------------------------------------------------------------------------------------------------


def main_version(root=ROOT):
    try:
        m = re.search(r'^const VERSION = (\d+);', open(os.path.join(root, 'tools/sync/Code.gs'), encoding='utf8').read(), re.M)
    except OSError:
        return None
    return int(m.group(1)) if m else None


def sync_url(root=ROOT):
    try:
        m = re.search(r"const SYNC_URL = '([^']+)'", open(os.path.join(root, 'app.js'), encoding='utf8').read())
    except OSError:
        return None
    return m.group(1) if m else None


def check_sheet(get, url, v_main, age_of, pause=3):
    """The public read the app makes. age_of(): minutes since main's Code.gs last changed (None: not known), asked only when behind."""
    if not url:
        return res('sheet script: answers', False, 'SYNC_URL not found in app.js'), None
    t0 = time.monotonic()
    s, b = twice(get, url + '?stats=1&av=health', pause, sheet_ok, timeout=20)
    ms = round((time.monotonic() - t0) * 1000)
    try:
        j = json.loads(b) if s == 200 else None
    except ValueError:
        j = None
    v = j.get('v') if isinstance(j, dict) else None
    if not (isinstance(j, dict) and j.get('ok') and isinstance(v, int)):
        return res('sheet script: answers', False, 'HTTP %s, no ok reply with a version' % s if s else 'no answer'), None
    note = 'v%d, %.1f s' % (v, ms / 1000)
    n = j.get('vers')
    full, limit = isinstance(n, int) and n >= VERSIONS_MAX, None
    if full:
        limit = 'Apps Script version limit reached (%d of %d): delete old versions in the Apps Script editor (Project history)' % (n, VERSIONS_MAX)
    elif isinstance(n, int):
        limit = '%d of %d Apps Script versions kept: delete old versions in the Apps Script editor (Project history) before the limit' % (n, VERSIONS_MAX)
    if v_main and v < v_main:
        if full:  # the script cannot update itself until versions are deleted: no need to wait the hour
            return res('sheet script: answers', False, '%s, behind main (v%d): %s' % (note, v_main, limit)), v
        age_min = age_of()
        if age_min is not None and age_min > BEHIND_MIN:
            return res('sheet script: answers', False, '%s, behind main (v%d) for %d min: autoUpdate is stuck%s' % (note, v_main, age_min, '; ' + limit if limit else '')), v
        note += ', behind main (v%d): updating itself (about 15 min)' % v_main
        return res('sheet script: answers', True, note + ('; ' + limit if limit else ''), 'notice'), v
    if limit:
        return res('sheet script: answers', True, note + '; ' + limit, 'notice'), v
    return res('sheet script: answers', True, note), v


# --- 3. the backup, and the admin-only numbers ----------------------------------------------------------------------------


def read_infra(post, url, token):
    """The sheet's readInfra (admin token; sheet v180), the reply or None. The token goes only in the request's body."""
    s, b = post(url, data=json.dumps({'readInfra': 1, 'token': token}).encode(), timeout=30)
    try:
        j = json.loads(b) if s == 200 else None
    except ValueError:
        j = None
    return j if isinstance(j, dict) else None


def check_backup(infra, now=None):
    """infra: the readInfra reply, None (no token) or {} (asked, no usable reply)."""
    if infra is None:
        return res('pCloud backup', True, 'not exposed without the admin token: admin To do > Alerts shows it (nothing public says when it ran)', 'notice')
    if not infra.get('ok') or 'backup' not in infra:
        return res('pCloud backup', True, 'not read (the script has no readInfra yet, or refused the token)', 'notice')
    now = now or time.time()
    bk = infra['backup']
    if bk.get('saved'):
        days = (now - bk['saved'] / 1000) / 86400
        if days > BACKUP_DAYS:
            last = (bk.get('last') or {}).get('text', '')
            return res('pCloud backup', False, 'last saved %d days ago (twice a week); last line: %s' % (days, last[:100]))
        return res('pCloud backup', True, 'saved %.1f days ago' % days)
    last = bk.get('last')
    if not last:
        return res('pCloud backup', True, 'no backup line in the Deploy log: not set up yet?', 'notice')
    if 'not configured' in last.get('text', ''):
        return res('pCloud backup', True, 'not configured', 'notice')
    return res('pCloud backup', False, 'never saved; last line: %s' % last.get('text', '')[:100])


# --- the infrastructure numbers --------------------------------------------------------------------------------------------


def exports_ignored(root=ROOT):
    """The paths .gitattributes leaves out of the published site (export-ignore), as (dirs with a trailing /, files)."""
    d, f = [], []
    try:
        lines = open(os.path.join(root, '.gitattributes'), encoding='utf8').read().splitlines()
    except OSError:
        return [], []
    for ln in lines:
        p = ln.split()
        if len(p) >= 2 and 'export-ignore' in p[1:] and p[0].startswith('/'):
            (d if p[0].endswith('/') else f).append(p[0][1:])
    return d, f


def pages_size(tree, ignored):
    """The published site's size from git's tree of main: the blobs the deploy does not leave out (the build then minifies the
    scripts, so the real figure is a little smaller)."""
    dirs, files = ignored
    return sum(
        e.get('size', 0)
        for e in tree
        if e.get('type') == 'blob' and not any(e['path'].startswith(x) for x in dirs) and e['path'] not in files
    )


def api_status(get, path, token=None):
    """(HTTP status, the parsed JSON or None): the status is kept for the checks whose "not read" note names it."""
    h = {'Accept': 'application/vnd.github+json'}
    if token:
        h['Authorization'] = 'Bearer ' + token
    s, b = get('https://api.github.com/' + path, headers=h)
    try:
        return s, (json.loads(b) if s == 200 else None)
    except ValueError:
        return s, None


def api(get, path, token=None):
    return api_status(get, path, token)[1]


def code_gs_age_min(get, token, now=None):
    j = api(get, 'repos/%s/commits?path=tools/sync/Code.gs&per_page=1' % REPO, token)
    try:
        t = datetime.strptime(j[0]['commit']['committer']['date'], '%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=timezone.utc)
    except (TypeError, KeyError, IndexError, ValueError):
        return None
    return int(((now or datetime.now(timezone.utc)) - t).total_seconds() // 60)


def r2_item(hand, today):
    """R2 has no reading in CI: the figure measured by hand (tools/infra.json), with its date, stale after a month."""
    r = (hand or {}).get('r2') or {}
    if not isinstance(r.get('bytes'), (int, float)):
        return {'k': 'r2', 'label': 'R2 storage', 'unit': 'bytes', 'limit': LIMITS['r2'], 'used': None, 'note': 'to measure by hand (tools/infra.json)'}
    note = 'by hand %s' % r.get('at', '?')
    try:
        age = (today - datetime.strptime(r['at'], '%Y-%m-%d').date()).days
        if age > INFRA_STALE_DAYS:
            note += ', %d days old: measure again' % age
    except (KeyError, ValueError):
        note += ', date unknown'
    return {'k': 'r2', 'label': 'R2 storage', 'unit': 'bytes', 'limit': LIMITS['r2'], 'used': r['bytes'], 'note': note}


def items_of(pages, hand, infra, today):
    out = []
    if infra and infra.get('ok') and isinstance(infra.get('cells'), dict):
        out.append({'k': 'cells', 'label': 'Sheet cells', 'unit': 'cells', 'limit': infra['cells'].get('limit') or LIMITS['cells'], 'used': infra['cells'].get('total'), 'note': ''})
        ops = (infra.get('tim') or {}).get('ops') or []
        if ops:
            out.append({'k': 'slow', 'label': 'Slowest p90', 'unit': 'ms', 'limit': LIMITS['slow'], 'used': ops[0].get('p90'), 'note': str(ops[0].get('op', ''))[:30]})
    out.append({'k': 'pages', 'label': 'Pages site', 'unit': 'bytes', 'limit': LIMITS['pages'], 'used': pages, 'note': 'tracked files, before minifying' if pages is not None else 'not read'})
    out.append(r2_item(hand, today))
    for it in out:
        if isinstance(it['used'], (int, float)):
            it['pct'], it['warn'] = level(it['used'], it['limit'])
    return out


# --- the run ----------------------------------------------------------------------------------------------------------------


def snapshot(results, items, now, deploy=None):
    """The `infra` annotation tools/brief.py reads. `deploy` (REE-279): the live build against main, kept small (at most 5 commits)."""
    snap = {'at': now.strftime('%Y-%m-%dT%H:%M:%SZ'), 'ok': all(r['ok'] for r in results), 'items': items}
    if deploy:
        snap['deploy'] = deploy
    return snap


def markdown(results, items):
    L = ['## Health', '', '| Check | Result |', '|---|---|']
    for r in results:
        L.append('| %s | %s: %s |' % (r['name'], {'ok': 'ok', 'notice': 'note', 'fail': 'FAILED'}[r['level']], r['note']))
    L += ['', '## Infrastructure (warning past %d %% of a limit)' % round(WARN * 100), '', '| Number | Used | Limit | Share | |', '|---|---|---|---|---|']
    for i in items:
        u = i.get('used')
        if u is None:
            L.append('| %s | not measured | %s | | %s |' % (i['label'], human(i['unit'], i['limit']), i['note']))
        else:
            L.append('| %s | %s | %s | %.0f %% | %s%s |' % (i['label'], human(i['unit'], u), human(i['unit'], i['limit']), i['pct'] * 100, 'WARNING ' if i['warn'] else '', i['note']))
    return '\n'.join(L) + '\n'


def esc(s):
    """A workflow command's message: % and line breaks escaped."""
    return s.replace('%', '%25').replace('\r', '%0D').replace('\n', '%0A')


def run(get, post, env, root=ROOT, today=None, now=None, pause=3):
    """(results, items, snapshot): every check at once, none able to stop the others."""
    now = now or datetime.now(timezone.utc)
    today = today or now.date()
    gh, itok = env.get('GITHUB_TOKEN'), env.get('INFRA_TOKEN')
    url, vm = sync_url(root), main_version(root)
    try:
        hand = json.load(open(os.path.join(root, 'tools/infra.json'), encoding='utf8'))
    except (OSError, ValueError):
        hand = None

    def sheet():
        return check_sheet(get, url, vm, lambda: code_gs_age_min(get, gh, now), pause)

    def tree():
        j = api(get, 'repos/%s/git/trees/main?recursive=1' % REPO, gh)
        return pages_size(j['tree'], exports_ignored(root)) if j and not j.get('truncated') else None

    def infra():
        return read_infra(post, url, itok) if itok and url else None

    live = {}  # check_site leaves the live build number here
    with ThreadPoolExecutor(max_workers=4) as pool:
        f = {'site': pool.submit(check_site, get, SITE, pause, live), 'sheet': pool.submit(sheet), 'tree': pool.submit(tree), 'infra': pool.submit(infra)}
        got = {}
        for k, fut in f.items():
            try:
                got[k] = fut.result(timeout=90)
            except Exception as e:  # noqa: BLE001 (one check must not stop the others)
                got[k] = [res('health: ' + k, False, type(e).__name__)] if k == 'site' else ((res('sheet script: answers', False, type(e).__name__), None) if k == 'sheet' else None)
    sheet_res = got['sheet'][0]
    infra_reply = got['infra'] if itok else None
    if itok and infra_reply is None:
        infra_reply = {}
    try:  # after the site check, which reads the build number; one more GitHub read or two, never able to stop the rest
        dep, deploy = check_deploy(get, live.get('build'), gh, now)
    except Exception as e:  # noqa: BLE001
        dep, deploy = res('site: live build vs main', True, 'not read: ' + type(e).__name__, 'notice'), None
    results = got['site'] + [dep, sheet_res, check_backup(infra_reply, now.timestamp())]
    items = items_of(got['tree'], hand, got['infra'] if isinstance(got['infra'], dict) else None, today)
    return results, items, snapshot(results, items, now, deploy)


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--md', help='also write the report (Markdown) to this file: the workflow opens its issue from it')
    a = ap.parse_args()
    results, items, snap = run(http, http, os.environ)
    md = markdown(results, items)
    print(md)
    if a.md:
        open(a.md, 'w', encoding='utf8').write(md)
    if os.environ.get('GITHUB_STEP_SUMMARY'):
        open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf8').write(md)
    for r in results:
        if not r['ok']:
            print('::error title=%s::%s' % (esc(r['name']), esc(r['note'])))
    for i in items:
        if i.get('warn'):
            print('::warning title=%s::%.0f %% of the limit' % (esc(i['label']), i['pct'] * 100))
    print('::notice title=infra::' + esc(json.dumps(snap, separators=(',', ':'))))
    sys.exit(0 if snap['ok'] else 1)


if __name__ == '__main__':
    main()
