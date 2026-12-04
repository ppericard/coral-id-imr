#!/usr/bin/env python3
"""Switch the integrator's work mode at once, with no PR (docs/INTEGRATOR.md "Work modes", "Switching").

    python3 tools/mode.py auto "Pierre, 2026-12-04 21:05 Manila: «mode auto»"
    python3 tools/mode.py pilote
    python3 tools/mode.py            # print the mode now in force

It writes `.claude/work-mode` in this checkout (git-ignored, never committed): the first line is the mode, `auto` or
`pilote`, and an optional second line holds Pierre's dated words. tools/brief.py `mode_name` reads it, and so do the
brief, the check-in and the stop guard (tools/stop_guard.py). No file, or one that says anything else, means pilote.
The integrator runs this the moment Pierre writes "mode auto" or "mode pilote", then records his words as a comment on
the handover issue (REE-312). Standard library only.
"""

import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATH = os.path.join(ROOT, '.claude', 'work-mode')
MODES = ('auto', 'pilote')


def current():
    """(mode, words) as the file says, or (None, '') with no valid file."""
    try:
        lines = open(PATH, encoding='utf8').read().split('\n')
    except (OSError, UnicodeDecodeError):
        return None, ''
    mode = lines[0].strip()
    return (mode, '\n'.join(lines[1:]).strip()) if mode in MODES else (None, '')


def write(mode, words=''):
    """Write the file whole, through a temporary file, so a reader never sees half of it."""
    words = ' '.join(words.split())  # one line: the file's second line is his words, nothing else
    os.makedirs(os.path.dirname(PATH), exist_ok=True)
    tmp = PATH + '.tmp'
    with open(tmp, 'w', encoding='utf8') as f:
        f.write(mode + '\n' + (words + '\n' if words else ''))
    os.replace(tmp, PATH)


def main(argv):
    if argv and argv[0] in ('-h', '--help'):
        print(__doc__)
        return 0
    if not argv:
        mode, words = current()
        print('Mode: %s (%s)%s' % (mode or 'pilote', '.claude/work-mode' if mode else 'no .claude/work-mode: pilote',
                                   ' · ' + words if words else ''))
        return 0
    if argv[0] not in MODES:
        print('usage: python3 tools/mode.py auto|pilote [Pierre\'s dated words]', file=sys.stderr)
        return 2
    write(argv[0], ' '.join(argv[1:]))
    mode, words = current()
    print('Mode: %s (.claude/work-mode)%s' % (mode, ' · ' + words if words else ''))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
