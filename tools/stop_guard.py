#!/usr/bin/env python3
"""The stop guard: a Stop hook (.claude/settings.json) that keeps the integrator's turn open in mode auto while no agent
was launched, or no sweep ran, within one check-in interval (REE-244, REE-302). Three nights of check-ins launched
nothing and ran no sweep although tools/checkin.md steps 3 and 4 require both; the brief's printed warning could be
read past, so this one holds the turn instead.

It reuses tools/brief.py's own logic, nothing parsed twice: the work mode (`mode_name`, the git-ignored
`.claude/work-mode` that tools/mode.py writes), the agent guard's launch log (`launch_log`), and the warnings `launch_signals` prints, which compare
the last allowed launch and the last sweep (a launch whose description starts "Sweep") with the interval read from
tools/checkin.md. The guard blocks exactly when the brief warns.

It lets the stop through:
- on any event other than the main agent's Stop (a subagent's own stop is SubagentStop, never held);
- in mode pilote, or with no `.claude/work-mode` (pilote); a switch is read at the next stop, no PR needed;
- in a session that has launched no agent from its main thread (no entry with its session id and no `by` in the log):
  only the integrator launches agents, and another session in this checkout is not its check-in;
- when a tool it needs is missing: the launch log cannot be read, brief.py cannot be loaded, or tools/checkin.md
  states no interval (fail open on a missing tool, never on a stale log);
- when both the last launch and the last sweep are within one interval;
- after a block in this turn (`stop_hook_active`), when the last message holds a line starting "No launch possible:"
  and a reason: the integrator says, where Pierre reads it, why it cannot launch.

Otherwise it blocks, `stop_hook_active` or not, and names what remains: the log is read again at every stop, so a
launch and a sweep clear it, and a launch of work without a sweep leaves only the sweep named. It keeps no counter of
its own; Claude Code ends a turn that a stop hook has continued eight times in a row without a tool call.

The hook runs main's reviewed copy (`git show origin/main:tools/stop_guard.py` given with `python3 -I -c`, the JSON on
stdin), and that copy loads main's tools/brief.py the same way; run as a file, it loads the brief.py beside it. The
checkout is CLAUDE_PROJECT_DIR. Standard library only. Any error lets the stop through: a Stop hook that blocked on its
own failure would send the integrator back to work it cannot finish.
"""

import json
import os
import re
import subprocess
import sys

BRIEF = 'tools/brief.py'
ESCAPE = re.compile(r'^[ \t]*No launch possible:[ \t]*\S', re.M)

WHY = ('Held by the stop guard (tools/stop_guard.py), mode auto (.claude/work-mode):\n%s\n'
       'Do steps 3 and 4 of tools/checkin.md now, before ending this turn: list every open issue, whatever its column; '
       'launch the ready work, toward about 4 agents at work; launch the step-4 Sonnet agent with a description '
       'starting "%s". If no launch is possible, write one line starting "No launch possible:" with the reason, then '
       'stop.')


def load_brief(root):
    """tools/brief.py's functions as a namespace, or None when it cannot be loaded. Run as a file, the copy beside this
    one; fed with -c (the hook), origin/main's copy, as the hook runs this guard."""
    here = globals().get('__file__', '')
    try:
        if here.endswith('.py'):
            with open(os.path.join(os.path.dirname(os.path.abspath(here)), 'brief.py'), encoding='utf8') as f:
                src = f.read()
        else:
            r = subprocess.run(['git', '-C', root, 'show', 'origin/main:' + BRIEF], capture_output=True, text=True,
                               timeout=3, stdin=subprocess.DEVNULL)
            if r.returncode != 0 or not r.stdout.strip():
                return None
            src = r.stdout
        ns = {'__name__': 'reef_brief'}  # no __file__: brief.py finds the checkout through CLAUDE_PROJECT_DIR
        exec(compile(src, BRIEF, 'exec'), ns)
        return ns
    except Exception:
        return None


def decide(ev, b):
    """The block reason for a Stop event, or None to let it through. `b` is brief.py's namespace (None: missing)."""
    if not isinstance(ev, dict) or ev.get('hook_event_name') != 'Stop' or ev.get('agent_id'):
        return None
    if b is None or b['mode_name']() != 'auto':
        return None
    rows = b['launch_log']()
    if rows is None:
        return None
    sid = ev.get('session_id')
    if not sid or not any(e.get('sid') == sid and not e.get('by') for _, e in rows):
        return None
    warns = b['launch_signals'](None, 'auto')[1]
    if not warns:
        return None
    if ev.get('stop_hook_active') and ESCAPE.search(str(ev.get('last_assistant_message') or '')):
        return None
    return WHY % ('\n'.join(warns), b['SWEEP_MARK'])


def main(argv):
    if argv and argv[0] in ('-h', '--help'):
        print(__doc__)
        return 0
    try:
        ev = json.loads(sys.stdin.read())
        if not isinstance(ev, dict) or ev.get('hook_event_name') != 'Stop':
            return 0
        root = os.environ.get('CLAUDE_PROJECT_DIR') or ev.get('cwd') or os.getcwd()
        why = decide(ev, load_brief(root))
    except Exception as e:  # never hold a turn because the guard failed
        print('stop guard: skipped (%s)' % type(e).__name__, file=sys.stderr)
        return 0
    if why:
        print(json.dumps({'decision': 'block', 'reason': why}))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
