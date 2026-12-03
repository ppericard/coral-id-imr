"""Strict command-line parsing for the tools whose bare call writes data/ (REE-385).

A tool whose default action is a write (the judging imports) must never reach it by accident: `--help`, `-h` or a mistyped
flag used to fall through to that default and rewrite data/suggest.json. `parse` knows exactly the flags a tool declares:

- `-h` / `--help` print the usage on stdout and exit 0;
- any other word starting with `-` that the tool did not declare, or a declared value flag with no value, prints the usage
  on stderr and exits 2;
- the rest are the positional arguments (subcommand, ids), for the tool to check with `usage_error` the same way.

Nothing is read or written here. Tests: tests/toolargs.test.js.
"""
import sys


def usage_error(usage, message=None):
    """Prints the message and the usage on stderr and exits 2 (a command-line error, nothing done)."""
    if message:
        print(message, file=sys.stderr)
    print(usage.rstrip(), file=sys.stderr)
    sys.exit(2)


def parse_none(argv, usage):
    """For a tool that takes no argument at all (its bare call is its only action): -h / --help exit 0, anything else
    (a flag or a word) prints the usage on stderr and exits 2, before the tool does anything."""
    rest, _, _ = parse(argv, usage)
    if rest:
        usage_error(usage, f"Unexpected argument {rest[0]!r}")


def parse(argv, usage, flags=(), valued=()):
    """(positionals, flags given, {valued flag: its value}) of argv (sys.argv[1:]).

    flags: the switches the tool takes (e.g. "--check"); valued: the flags that take the next argument as their value
    (e.g. "--by"), never a positional. Help is answered before anything else is looked at."""
    if any(a in ("-h", "--help") for a in argv):
        print(usage.rstrip())
        sys.exit(0)
    rest, given, values, i = [], set(), {}, 0
    while i < len(argv):
        a = argv[i]
        if a in valued:
            if i + 1 >= len(argv) or argv[i + 1].startswith("-"):
                usage_error(usage, f"{a} needs a value")
            values[a] = argv[i + 1]
            i += 2
            continue
        if a.startswith("-") and a != "-":
            if a not in flags:
                usage_error(usage, f"Unknown argument {a!r}")
            given.add(a)
        else:
            rest.append(a)
        i += 1
    return rest, given, values
