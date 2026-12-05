"""Decode base-36 time prefixes of ids to Manila time. python3 -I ids.py id1 id2 ..."""
import sys, datetime

for i in sys.argv[1:]:
    ms = int(i[:8], 36)
    print(i, datetime.datetime.utcfromtimestamp(ms / 1000 + 8 * 3600).strftime('%Y-%m-%d %H:%M:%S'), 'Manila')
