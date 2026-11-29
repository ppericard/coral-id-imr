#!/usr/bin/env python3
"""The Bash guard: a PreToolUse hook (.claude/settings.json) that refuses, at once and with the way out, a shell command
that carries code or edits files in place (docs/INTEGRATOR.md "Habits"; Pierre, 2026-11-18).

Such commands (heredocs, `python -c`, `node -e`, `sed -i`, `bash -c`, code piped into an interpreter) trip the session's
safety checks: Pierre was then asked to approve a command he cannot judge, and an agent once waited two hours on one.
A written rule did not stop them; this hook does: the agent gets the refusal and the right tool in the same second, and
Pierre never sees a prompt for them. It applies to the integrator and to every subagent of the session.

Input: the hook's JSON on stdin (tool_name, tool_input.command). Output: nothing (allowed), or the PreToolUse "deny"
decision with its reason. Text inside quotes is not read as a command (a commit message, a grep for "sed -i"), and
running main's reviewed copy of a project tool through `git show origin/main:tools/X.py | python3 -I -` stays allowed.
The hook gives main's copy of this file with `python3 -I -c` (no file: it must work so), fetching main where the
checkout has no origin/main ref and refusing every command if it cannot (tests/hooks.test.js). Inside the script, any
error lets the command through: the guard never blocks work by failing. One exception, the push rule below, fails closed.

It also refuses a command line with a `git push` unless the whole line is one of three literal forms pushing a claude/*,
codex/*, train/* or ccr-* branch (REE-346, REE-345; the integrator, 2026-11-27): see "A push" below. A seat belt: main and
release are protected server-side.

Two tool rules follow (REE-276, decided as REE-297 C1; Pierre, 2026-11-29), deliberately coarse (see "Two tool rules"
below): a command line that has api.inaturalist.org as a URL host unless it runs a tools/*.py script (rule C7: go through
tools/inat.py), and a `git worktree add` whose destination is not a literal path under the main checkout's
.claude/worktrees (rule W22). Each refusal says what to do instead and is logged to
<git common dir>/claude-guard-refusals.jsonl (GUARD_LOG: another file), so a false refusal can be counted: `--report [DAY]`.

  python3 tools/guard_bash.py --check 'python3 -c "print(1)"'   # prints the reason, exit 1; allowed: nothing, exit 0
  python3 tools/guard_bash.py --report [YYYY-MM-DD]             # the day's logged refusals of those two rules (Manila)
"""
import json
import os
import re
import shlex
import subprocess
import sys
from datetime import datetime, timedelta, timezone

# Quoted text is blanked before matching: a heredoc marker or a pattern inside quotes is data, not a command.
QUOTED = re.compile(r'"(?:\\.|[^"\\])*"|\'[^\']*\'')
# Opt is one option word of an interpreter before its code flag (python3 -I -c, node --no-warnings -e).
OPT = r'(?:-[\w-]+\s+)*'
PATTERNS = [
    (re.compile(r'(?<!<)<<(?!<)-?\s*[A-Za-z_]'), 'a heredoc'),  # a marker is a word; $((1<<3)) is arithmetic
    (re.compile(r'\bpython[\d.]*\s+' + OPT + r'-[A-Za-z]*c\b'), '`python -c`'),
    (re.compile(r'\b(?:node|deno|bun)\s+' + OPT + r'(?:-e|-p|--eval|--print)\b'), '`node -e`'),
    (re.compile(r'\b(?:perl|ruby)\s+' + OPT + r'-[A-Za-z]*e\b'), '`perl -e` / `ruby -e`'),
    (re.compile(r'\bsed\s+(?:-[\w-]+\s+)*(?:-[A-Za-z]*i|--in-place)'), '`sed -i`'),
    (re.compile(r'(?<![\w.-])(?:ba|z|da|k)?sh\s+' + OPT + r'-[A-Za-z]*c\b'), '`bash -c`'),  # not `x.sh -c`
    # An interpreter at the end of a pipe with no script named reads its code from the pipe (`| python3 -`, `| bash`).
    (re.compile(r'\|\s*(?:python[\d.]*|node|perl|ruby|(?:ba|z|da|k)?sh)(?:[ \t]+-[\w-]*)*[ \t]*(?=$|\n|;|&|\||\))'), 'code piped into an interpreter'),
    # A here-string feeds its text to the interpreter's stdin, as a heredoc does (`python3 <<< 'print(1)'`).
    (re.compile(r'(?<![\w.-])(?:python[\d.]*|node|perl|ruby|(?:ba|z|da|k)?sh)\b[^|;&\n]*<<<'), 'a here-string into an interpreter'),
]
# Main's reviewed copy of a project tool, run as the hooks run it: not inline code.
REVIEWED = re.compile(r'\bgit\s+(?:-C\s+\S+\s+)?show\s+\S+:tools/[\w/.-]+\.py\s*\|\s*python[\d.]*\s+-I\s+-(?=\s|$)')

WAY_OUT = (
    "Refused by the project's Bash guard (tools/guard_bash.py; docs/INTEGRATOR.md \"Habits\"): %s in a "
    'shell command makes Pierre approve a prompt he cannot judge. Create or change files with the Write and Edit tools; '
    'search with Grep and Glob, read with Read; for a script, write it to a file (your scratchpad) with Write and run it '
    'by name (python3 path/to/script.py). Do not work around this refusal with another shell form, wrapper or tool: '
    'if none of these fits, say so in your report.'
)


HEREDOC_MARK = re.compile(r'<<-?[ \t]*([\'"]?)([A-Za-z_]\w*)\1')


def skip_single(s, j):
    """The index after the single-quoted span opening at s[j]."""
    k = s.find("'", j + 1)
    return len(s) if k < 0 else k + 1


def skip_backtick(s, j):
    """The index after the backtick span opening at s[j]."""
    k = s.find('`', j + 1)
    return len(s) if k < 0 else k + 1


def skip_double(s, j):
    """The index after the double-quoted span whose opening quote is just before s[j]: an apostrophe is a character
    there, a `$(…)` or a backtick still runs."""
    n = len(s)
    while j < n:
        c = s[j]
        if c == '\\':
            j += 2
        elif c == '"':
            return j + 1
        elif s.startswith('$(', j):
            j = skip_command(s, j + 2)
        elif c == '`':
            j = skip_backtick(s, j)
        else:
            j += 1
    return n


def skip_command(s, j):
    """The index after the `)` that closes a `$(` whose body starts at s[j]. Inside it the shell quotes normally again
    (also when the `$(` sits in the body of a bare heredoc). The body of a heredoc opened inside is skipped, so an
    apostrophe or a bracket in a commit message does not derail the scan."""
    n, depth, skip = len(s), 1, None  # skip: (newline, end) of the body of a heredoc opened on this line
    while j < n and depth:
        c = s[j]
        if skip and j == skip[0]:
            j, skip = skip[1], None
        elif c == '\\':
            j += 2
        elif c == "'":
            j = skip_single(s, j)
        elif c == '"':
            j = skip_double(s, j + 1)
        elif c == '`':
            j = skip_backtick(s, j)
        else:
            mark = HEREDOC_MARK.match(s, j) if c == '<' and s[j - 1] != '<' else None
            if mark and not skip:
                nl = s.find('\n', mark.end())
                end = re.compile(r'\n[ \t]*' + re.escape(mark.group(2)) + r'[ \t]*(?=\n|\Z)').search(s, mark.end())
                if nl >= 0 and end:
                    skip = (nl, end.end())
            depth += {'(': 1, ')': -1}.get(c, 0)
            j += 1
    return j


def substitutions(command, quotes=True):
    """The commands inside $(…) and `…` that the shell runs: outside single quotes, and inside double quotes (where an
    apostrophe is only a character). `quotes=False` for the body of an unquoted heredoc, where no quote means anything."""
    out, i, n, double = [], 0, len(command), False
    while i < n:
        c = command[i]
        if quotes and c == '\\':
            i += 2
        elif quotes and c == "'" and not double:
            i = skip_single(command, i)  # a single-quoted span: no substitution inside
        elif quotes and c == '"':
            double, i = not double, i + 1
        elif command.startswith('$(', i):
            j = skip_command(command, i + 2)
            out.append(command[i + 2:j - 1 if command[j - 1] == ')' else j])
            i = j
        elif c == '`':
            j = skip_backtick(command, i)
            out.append(command[i + 1:j - 1 if j - 1 > i and command[j - 1] == '`' else j])
            i = j
        else:
            i += 1
    return out


# `$(cat <<'EOF' … EOF)` only turns the heredoc's text into an argument (a commit message): text, not code. With a quoted
# delimiter the body is literal; with a bare one (`<<EOF`) the shell still runs the `$(…)` and backticks inside it, so
# those are read as commands too (Codex, #1117).
TEXT_HEREDOC = re.compile(r'\s*cat\s+<<-?\s*([\'"]?)([A-Za-z_]\w*)\1[ \t]*\n(.*?)\n\s*\2\s*$', re.S)


def inner_reason(inner):
    """Why a command substitution is refused, or None."""
    m = TEXT_HEREDOC.fullmatch(inner)
    if not m:
        return reason(inner)
    if m.group(1):  # quoted delimiter: the body is literal text
        return None
    for body_inner in substitutions(m.group(3), quotes=False):
        why = inner_reason(body_inner)
        if why:
            return why
    return None


# --- A push (REE-346 mitigation (a)5, REE-345; the integrator, 2026-11-27) --------------------------------------------------
# main and release feed the sheet script's auto-update, the hourly Analyses job and the Pages deploy, so a push credential
# that reaches them reaches player data (REE-346). Only the merge train moves them, and tools/train.py pushes from its own
# process (`git push` through subprocess, never through this shell): a `python3 tools/train.py ...` command contains no push
# and needs no exception.
#
# The rule is a strict allowlist, not a reading of the destination (round 2 of the Codex review of #1631: every attempt to
# resolve where a push goes -- refspecs, tracking, remote.*.push, remote.*.mirror, --repo, aliases, what an earlier command
# of the line did, quoted options, a push in an `if` -- left another way round; the integrator cut that part, W27). A
# command line that has `push` or `send-pack` as a word anywhere (any position, wrapper, conditional or quoting: it is
# fine to over-refuse) is refused unless the whole line is exactly
#   [cd <literal path> && ]git push [-q] [-u] origin <branch>
#   [cd <literal path> && ]git push [-q] [-u] origin HEAD:refs/heads/<branch>
#   [cd <literal path> && ]git push [-q] [-u] origin <branch>:refs/heads/<branch>
# with <branch> a literal claude/*, codex/*, train/* or ccr-* name, and the repository's configuration holds no
# remote.origin.push, remote.origin.mirror or (local) push.default. A configuration that cannot be read refuses.
# This is a seat belt: the protection of main and release is server-side (REE-72's release ruleset, REE-345's deny rules).
BRANCH = r'(?:(?:claude|codex|train)/[A-Za-z0-9._/-]+|ccr-[A-Za-z0-9-]+)'
ALLOWED_PUSH = re.compile(
    r'(?:cd (?P<dir>[A-Za-z0-9._/-]+) && )?git push(?: -q)?(?: -u)? origin '
    r'(?:(?P<a>' + BRANCH + r')|HEAD:refs/heads/(?P<b>' + BRANCH + r')|(?P<c>' + BRANCH + r'):refs/heads/(?P<d>' + BRANCH + r'))'
)
PUSH_WAY_OUT = (
    "Refused by the project's Bash guard (tools/guard_bash.py; REE-346, REE-345): %s. A command line with a git push is "
    'allowed only as exactly `git push [-q] [-u] origin <branch>`, `git push [-q] [-u] origin HEAD:refs/heads/<branch>` or '
    '`git push [-q] [-u] origin <branch>:refs/heads/<branch>`, alone or after `cd <path> && `, with <branch> a literal '
    'claude/..., codex/..., train/... or ccr-... name; write the git command literally, with no variable, substitution, '
    'glob or brace in it. main and release are moved only by the merge train '
    '(python3 tools/train.py), which pushes from its own process. Do not work around this refusal with another shell form, '
    'wrapper or tool: if you need another push, say so in your report.'
)
PUSH_WORD = re.compile(r'(?<![\w-])(?:push|send-pack)(?![\w-])')


class Word(tuple):
    """One shell word: (text with its quotes removed, dynamic, quoted). Dynamic: a `$` or a backtick outside single quotes,
    so the value is not in the text."""
    __slots__ = ()
    text = property(lambda w: w[0])
    dynamic = property(lambda w: w[1])
    quoted = property(lambda w: w[2])


class Unreadable(Exception):
    """A configuration this guard cannot read: the push is refused."""


def shell_commands(s):
    """The simple commands of a shell line as lists of Words: split on ; & | newline and brackets outside quotes."""
    cmds, words, buf = [], [], None  # buf: [text pieces, dynamic, quoted] of the word being read
    i, n = 0, len(s)

    def flush():
        nonlocal buf
        if buf is not None:
            words.append(Word((''.join(buf[0]), buf[1], buf[2])))
            buf = None

    def endcmd():
        nonlocal words
        flush()
        if words:
            cmds.append(words)
            words = []

    while i < n:
        c = s[i]
        if c in ' \t':
            flush()
            i += 1
        elif c in ';&|\n()':
            endcmd()
            i += 1
        elif c == '#' and buf is None:
            j = s.find('\n', i)
            i = n if j < 0 else j
        else:
            if buf is None:
                buf = [[], False, False]
            if c == '\\':
                if s[i + 1:i + 2] != '\n':
                    buf[0].append(s[i + 1:i + 2])
                    buf[2] = True
                i += 2
            elif c == "'":
                j = skip_single(s, i)
                buf[0].append(s[i + 1:j - 1])
                buf[2] = True
                i = j
            elif c == '"':
                j = skip_double(s, i + 1)
                body = s[i + 1:j - 1]
                buf[0].append(re.sub(r'\\([\\"$`])', r'\1', body))
                buf[1] = buf[1] or '$' in body or '`' in body
                buf[2] = True
                i = j
            elif s.startswith('$(', i):
                j = skip_command(s, i + 2)
                buf[0].append(s[i:j])
                buf[1] = True
                i = j
            elif c == '`':
                j = skip_backtick(s, i)
                buf[0].append(s[i:j])
                buf[1] = True
                i = j
            else:
                buf[0].append(c)
                buf[1] = buf[1] or c == '$'
                i += 1
    endcmd()
    return cmds


def push_aliases(cwd):
    """The names of the git aliases whose value mentions a push (none when the configuration cannot be read)."""
    try:
        r = subprocess.run(['git', 'config', '--get-regexp', r'^alias\.'], cwd=cwd, capture_output=True, text=True, timeout=5)
    except Exception:
        return set()
    names = set()
    for line in r.stdout.split('\n'):
        key, _, value = line.partition(' ')
        if PUSH_WORD.search(value):
            names.add(key.lower()[len('alias.'):])
    return names


MESSAGE_FLAG = re.compile(r'-[A-Za-z]*m|--message|-F|--file')  # its value is text: `git commit -m "$(cat <<EOF ...)"`


def expands_in_git(cmd):
    """True when a simple command that runs git has a word the shell expands, wherever it stands: a `$` expansion, a
    backtick, `$(`, or an unquoted glob or brace. It may name the subcommand (`SUB=push; git "$SUB" ...`), so the line is
    read as a push. Not: the value of -m or -F, and a commit message that is a text-only heredoc (`$(cat <<'EOF' ...)`)."""
    for k, w in enumerate(cmd):
        if w.dynamic:
            subs = substitutions(w.text)
            text_only = len(subs) == 1 and w.text == '$(%s)' % subs[0] and TEXT_HEREDOC.fullmatch(subs[0]) is not None
            if not text_only and not (k and MESSAGE_FLAG.fullmatch(cmd[k - 1].text)):
                return True
        elif not w.quoted and re.search(r'[*?\[{]', w.text):
            return True
    return False


def mentions_push(command, cwd=None):
    """True when the line may run a git push: `push` or `send-pack` is a word (quotes removed) of any simple command,
    beside a `git` word or a word the shell expands; or a git alias for a push, or a git command with a word the shell
    expands anywhere in it. Text inside one quoted word (a commit message, a grep pattern) is not. Generous: an `eval` or
    an alias definition in the line counts a push named inside a quoted word too."""
    cmds = shell_commands(command)
    words = [w for cmd in cmds for w in cmd]
    texts = [w.text for w in words]
    isgit = lambda w: w.text.rsplit('/', 1)[-1] == 'git'  # noqa: E731
    joined = ' '.join(texts)
    if not (any(isgit(w) for w in words) or any(w.dynamic for w in words) or ('eval' in texts and re.search(r'\bgit\b', joined))):
        return False
    if any(t in ('push', 'send-pack') for t in texts):
        return True
    if any(expands_in_git(cmd) for cmd in cmds if any(isgit(w) for w in cmd)):  # `git -C . "$SUB" origin HEAD:main`
        return True
    if PUSH_WORD.search(joined) and ('eval' in texts or re.search(r'(?<![\w-])alias\.', joined) is not None):
        return True
    return any(isgit(w) for w in words) and bool(push_aliases(cwd or os.getcwd()) & set(texts))


def repo_config_reason(cwd):
    """Why the repository's configuration forbids the allowed push forms, or None. Unreadable: refused."""
    if cwd is None:
        raise Unreadable('the directory is not known')
    try:
        r = subprocess.run(['git', 'config', '--list', '--show-scope'], cwd=cwd, capture_output=True, text=True, timeout=5)
    except Exception as e:
        raise Unreadable('git could not be queried (%s)' % type(e).__name__)
    if r.returncode:
        raise Unreadable('git could not be queried (exit %d)' % r.returncode)
    for line in r.stdout.split('\n'):
        scope, _, rest = line.partition('\t')
        key = rest.partition('=')[0].lower()
        if key in ('remote.origin.push', 'remote.origin.mirror'):
            return 'the repository configures %s, which can send a push elsewhere' % key
        if key == 'push.default' and scope in ('local', 'worktree'):
            return 'the repository sets push.default'
    return None


def push_reason(command, cwd=None):
    """Why the command line is refused for a git push, or None."""
    try:
        if not mentions_push(command, cwd):
            return None
        m = ALLOWED_PUSH.fullmatch(command.strip())
        if not m:
            return PUSH_WAY_OUT % 'this line is not one of the allowed push forms'
        for g in 'abcd':
            ref = m.group(g)
            if ref and (re.search(r'\.\.|//|\.lock(?:/|$)', ref) or ref.endswith(('/', '.'))):
                return PUSH_WAY_OUT % ('%r is not a plain branch name' % ref)
        if m.group('dir'):
            cwd = os.path.normpath(os.path.join(cwd or os.getcwd(), m.group('dir')))
        why = repo_config_reason(cwd or os.getcwd())
        return PUSH_WAY_OUT % why if why else None
    except Unreadable as e:
        return PUSH_WAY_OUT % ('the repository configuration cannot be checked here: %s' % e)
    except Exception:  # a bug in this rule: refuse what mentions a push
        return PUSH_WAY_OUT % 'this command could not be read and mentions a push' if PUSH_WORD.search(command) else None


CWD = None  # the directory the hooked command runs in (the event's `cwd`); None: this process's


# --- Two tool rules with a log (REE-276, decided as REE-297 C1; Pierre, 2026-11-29 06:27 Manila: «C1 à C4, ça me va») -------
# The lapses of 2026-11-24: a curl to iNaturalist outside tools/inat.py (rule C7) and a worktree outside .claude/worktrees
# (rule W22), both in an agent's brief and still missed. Both rules are deliberately COARSE: they read the command line as
# text and refuse whenever it is not plainly the allowed form, with no reading of wrappers, options, quoting, `cd` or
# symlinks (the integrator, 2026-11-29: three rounds of the Codex review of #1653 each found another shell form a finer
# reading missed, rule W27). The guard catches a slip, it is not a security boundary; a refusal that stopped legitimate
# work is logged, so it can be counted (`--report`) and the rule loosened. Text that merely names the host or the words
# may now be refused too. An error in either check lets the command through. Each refusal says what to do instead and is
# logged: <git common dir>/claude-guard-refusals.jsonl, GUARD_LOG for tests.
class Refusal(str):
    """A refusal of one of these two rules: the text, and which rule (logged)."""
    rule = None


def refusal(text, rule):
    r = Refusal(text)
    r.rule = rule
    return r


# api.inaturalist.org as the host of a URL (`://` before it, an optional userinfo, a port or path after it), in any
# position, an option's value or not; or a scheme-less `api.inaturalist.org/...` word. Not a longer host or a userinfo.
INAT_URL = re.compile(
    r'(?i)://(?:[^/\s\'"@?#]*@)?api\.inaturalist\.org\.?(?=[:/?#\s\'"`)\\;&|<>]|$)|(?<![\w.@/-])api\.inaturalist\.org\.?/'
)
# A line that runs a project tool by name (`python3 tools/fetch_local.py ...`): the tool goes through tools/inat.py.
RUNS_TOOL = re.compile(r'\bpython[\d.]*\s+(?:-[\w-]+\s+)*(?:\S*/)?tools/[\w./-]+\.py(?=\s|$)')
INAT_WAY_OUT = (
    "Refused by the project's Bash guard (tools/guard_bash.py; REE-276, REE-297 C1; rule C7): this command line has "
    'api.inaturalist.org as a URL host and does not run a tools/*.py script. The check is coarse on purpose (any word, '
    "option value or text); a refusal is logged. Every iNaturalist API read goes through tools/inat.py, which paces (about "
    'one request a second), batches, retries and sends the project User-Agent. Use an existing tool (python3 '
    'tools/fetch_local.py --plan, tools/fetch_fish.py, tools/presence.py), or write a short script to your scratchpad with '
    "Write that puts the checkout's tools directory on sys.path, does `import inat` and calls `inat.get(url)` for each "
    'request (one process for a whole batch: inat.leaf_counts and inat.observer_counts batch the counts), and run it by '
    'name (python3 path/to/script.py), the URL inside the script and not in the command line. Do not work around this '
    'refusal with another shell form, wrapper or tool: if none of these fits, say so in your report.'
)


def inat_reason(command):
    """The refusal for a command line with api.inaturalist.org as a URL host that runs no tools/*.py script, or None."""
    if INAT_URL.search(command) and not RUNS_TOOL.search(command):
        return refusal(INAT_WAY_OUT, 'inat')
    return None


WORKTREE_ADD = re.compile(r'\bworktree\s+add\b')
GIT_WORD = re.compile(r'(?<![\w.-])(?:\S*/)?git(?![\w.-])')
CD_WORD = re.compile(r'(?<![\w./-])(?:cd|pushd|popd)(?![\w./-])')
GIT_ENV = re.compile(r'\bGIT_(?:DIR|WORK_TREE|COMMON_DIR)\s*=')
NOT_LITERAL = '$`*?[{~\\'
WORKTREE_WAY_OUT = (
    "Refused by the project's Bash guard (tools/guard_bash.py; REE-276, REE-297 C1; rule W22): this `git worktree add` %s. "
    "The check is coarse on purpose, and a refusal is logged: the destination must be a literal absolute path under %s, or "
    '`.claude/worktrees/<name>` run from the main checkout\'s root (%s), with no `cd`, `-C`, variable, glob or other option '
    'before `worktree`. Use: `git worktree add -b claude/<name> %s/<name> origin/main` (a fresh branch from origin/main, one '
    'worktree each, rule W22). Do not work around this refusal with another shell form, wrapper or tool: if you have a '
    'reason for another place, say so in your report.'
)


def primary_checkout(directory):
    """The real path of the main (first) worktree of the repository `directory` is in; None when it is no repository, not a
    checkout (bare) or git cannot say."""
    try:
        r = subprocess.run(['git', '-C', directory, 'worktree', 'list', '--porcelain'], capture_output=True, text=True, timeout=2)
        block = r.stdout.split('\n\n', 1)[0].split('\n')
        if r.returncode or not block[0].startswith('worktree ') or 'bare' in block:
            return None
        return os.path.realpath(block[0][len('worktree '):])
    except Exception:
        return None


def worktree_destination(tokens):
    """The first positional word of `git worktree add`'s arguments (options skipped, `-b` and `-B` and `--reason` with their
    value, a short cluster read left to right, redirections ignored); None when there is none."""
    i = 0
    while i < len(tokens):
        t = tokens[i]
        if t == '--':
            return tokens[i + 1] if i + 1 < len(tokens) else None
        if t.startswith('--'):
            i += 2 if t == '--reason' else 1
        elif t.startswith('-') and len(t) > 1:
            k = next((j for j in range(1, len(t)) if t[j] in 'bB'), None)
            i += 2 if k == len(t) - 1 else 1  # `-b name`, `-fb name`; `-bname` carries its value
        elif re.match(r'\d*[<>]', t):
            i += 1
        else:
            return t
    return None


def worktree_problem(command, m, root, cwd):
    """Why the `worktree add` found at match m is not the allowed form, or None. The destination must be a literal absolute
    path under <root>/.claude/worktrees, or `.claude/worktrees/<name>` with the event's directory the checkout's root."""
    if CD_WORD.search(command):
        return 'comes in a line with a `cd` (or pushd, popd)'
    if GIT_ENV.search(command):
        return 'comes with GIT_DIR, GIT_WORK_TREE or GIT_COMMON_DIR set'
    start = max(command.rfind(c, 0, m.start()) for c in ';&|\n') + 1
    before = shlex.split(command[start:m.start()])
    git = [k for k, t in enumerate(before) if t.rsplit('/', 1)[-1] == 'git']
    if not git:
        return None  # `worktree add` in a command that is no git command
    mid = before[git[-1] + 1:]
    k = 0
    while k < len(mid):  # only `-c name=value` and --no-pager may stand between git and worktree
        if mid[k] == '-c' and k + 1 < len(mid):
            k += 2
        elif mid[k] == '--no-pager':
            k += 1
        else:
            return 'has an option before `worktree` (%s)' % mid[k]
    rest = command[m.end():]
    cut = min([i for i in (rest.find(c) for c in ';&|\n') if i >= 0] or [len(rest)])
    dest = worktree_destination(shlex.split(rest[:cut]))
    if dest is None:
        return None  # no destination: git refuses it itself
    if any(c in dest for c in NOT_LITERAL):
        return 'has a destination the guard cannot read as a literal path (%s)' % dest
    parts = dest.split('/')
    base = os.path.join(root, '.claude', 'worktrees')
    if '..' in parts:
        return 'has a destination with `..` (%s)' % dest
    if dest.startswith('/'):
        if os.path.normpath(dest).startswith(base + os.sep):
            return None
        return 'puts the worktree at %s, outside %s' % (dest, base)
    if dest.startswith('.claude/worktrees/') and dest != '.claude/worktrees/':
        if os.path.realpath(cwd) == root:
            return None
        return 'has a relative destination (%s) but the command does not run in the main checkout\'s root' % dest
    return 'has the destination %s, not a path under %s' % (dest, base)


def worktree_reason(command, cwd):
    """The refusal for a line with a `git worktree add` whose destination is not the allowed form, or None. The main
    checkout is the one of CLAUDE_PROJECT_DIR (else the event's directory); one git cannot give leaves the command alone."""
    hits = [m for m in WORKTREE_ADD.finditer(command) if GIT_WORD.search(command[:m.start()])]
    if not hits:
        return None
    root = primary_checkout(os.environ.get('CLAUDE_PROJECT_DIR') or cwd)
    if not root:
        return None
    base = os.path.join(root, '.claude', 'worktrees')
    for m in hits:
        try:
            problem = worktree_problem(command, m, root, cwd)
        except ValueError:  # a quote the guard cannot read
            problem = 'is in a line the guard cannot read'
        if problem:
            return refusal(WORKTREE_WAY_OUT % (problem, base, root, base), 'worktree')
    return None


def tool_rule_reason(command):
    """The refusal of the iNaturalist or the worktree rule, or None; an error in either lets the command through."""
    for rule in (lambda: inat_reason(command), lambda: worktree_reason(command, CWD or os.getcwd())):
        try:
            why = rule()
        except Exception:
            why = None
        if why:
            return why
    return None


GUARD_LOG = 'claude-guard-refusals.jsonl'
MANILA = timezone(timedelta(hours=8))  # Asia/Manila, UTC+8 all year


def log_path(cwd):
    """The refusal log: GUARD_LOG, else the git common dir of cwd (one file for the checkout and every worktree). None
    outside git."""
    if os.environ.get('GUARD_LOG'):
        return os.environ['GUARD_LOG']
    r = subprocess.run(['git', '-C', cwd, 'rev-parse', '--git-common-dir'], capture_output=True, text=True, timeout=2)
    return os.path.join(os.path.abspath(os.path.join(cwd, r.stdout.strip())), GUARD_LOG) if r.returncode == 0 and r.stdout.strip() else None


def log_refusal(ev, command, why):
    """One JSON line for a refusal of the two rules: UTC time, rule, session, agent, directory, the command cut at 200
    characters (a public iNaturalist URL or a path; the log stays in the git dir, never committed). A log that cannot be
    written never changes the decision."""
    try:
        cwd = ev.get('cwd') if isinstance(ev.get('cwd'), str) else os.getcwd()
        path = log_path(cwd)
        if not path:
            return
        row = {'t': datetime.now(timezone.utc).replace(microsecond=0).isoformat(), 'rule': why.rule, 'ok': False,
               'sid': ev.get('session_id'), 'aid': ev.get('agent_id'), 'cwd': cwd, 'cmd': (command or '')[:200]}
        with open(path, 'a', encoding='utf-8') as f:
            f.write(json.dumps({k: v for k, v in row.items() if v is not None}, ensure_ascii=False) + '\n')
    except Exception:
        pass


def report(day):
    """The day's refusals of the two rules (Manila), counted per rule, then one line each."""
    path = log_path(os.environ.get('CLAUDE_PROJECT_DIR') or os.getcwd())
    rows = []
    try:
        with open(path, encoding='utf-8') as f:
            for line in f:
                try:
                    r = json.loads(line)
                    if datetime.fromisoformat(r['t']).astimezone(MANILA).date().isoformat() == day:
                        rows.append(r)
                except (ValueError, KeyError, TypeError):
                    pass
    except (OSError, TypeError):
        pass
    print('Log: %s' % path)
    if not rows:
        print('No refusal of the iNaturalist or worktree rule logged on %s (Manila).' % day)
        return
    counts = {}
    for r in rows:
        counts[r.get('rule')] = counts.get(r.get('rule'), 0) + 1
    print('Bash guard refusals on %s (Manila): %d (%s)' % (day, len(rows), ', '.join('%s %d' % kv for kv in sorted(counts.items()))))
    for r in rows:
        print('  %s %s %s' % (datetime.fromisoformat(r['t']).astimezone(MANILA).strftime('%H:%M'), r.get('rule'), r.get('cmd', '')))


def reason(command):
    """Why the command is refused, or None."""
    for inner in substitutions(command or ''):
        why = inner_reason(inner)
        if why:
            return why
    why = push_reason(command or '', CWD or os.getcwd())
    if why:
        return why
    why = tool_rule_reason(command or '')
    if why:
        return why
    text = REVIEWED.sub(' ', QUOTED.sub(' Q ', command or ''))
    for pat, what in PATTERNS:
        if pat.search(text):
            return WAY_OUT % what
    return None


def main():
    if len(sys.argv) == 3 and sys.argv[1] == '--check':
        why = reason(sys.argv[2])
        if why:
            print(why)
        return 1 if why else 0
    if len(sys.argv) in (2, 3) and sys.argv[1] == '--report':
        report(sys.argv[2] if len(sys.argv) == 3 else datetime.now(MANILA).date().isoformat())
        return 0
    try:
        data = json.load(sys.stdin)
        if data.get('tool_name') != 'Bash':
            return 0
        global CWD
        CWD = data.get('cwd') if isinstance(data.get('cwd'), str) else None
        command = (data.get('tool_input') or {}).get('command', '')
        why = reason(command)
    except Exception:  # never block work because the guard failed (push_reason fails closed inside reason)
        return 0
    if getattr(why, 'rule', None):
        log_refusal(data, command, why)
    if why:
        print(json.dumps({'hookSpecificOutput': {'hookEventName': 'PreToolUse', 'permissionDecision': 'deny', 'permissionDecisionReason': why}}))
    return 0


if __name__ == '__main__':
    sys.exit(main())
