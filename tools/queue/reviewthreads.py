"""Write the live thread evidence for headfind.py and print the open count, or fail without a count.
Usage: python3 -I reviewthreads.py OWNER/REPO NUMBER HEAD_SHA THREADS_JSON
"""
import json
import re
import subprocess
import sys


# headfind counts only top-level review comments. Read just each root's REST id
# (fullDatabaseId is a decimal string) and leave replies to the paginated REST read.
QUERY = """
query($owner: String!, $name: String!, $number: Int!, $after: String) {
  repository(owner: $owner, name: $name) {
    nameWithOwner
    pullRequest(number: $number) {
      number headRefOid
      reviewThreads(first: 100, after: $after) {
        totalCount
        nodes { id isResolved comments(first: 1) { nodes { fullDatabaseId replyTo { id } } } }
        pageInfo { hasNextPage endCursor }
      }
    }
  }
}
"""


def graphql(repo, number, sha):
    owner, name = repo.split('/')
    cmd = ['gh', 'api', 'graphql', '-f', 'query=' + QUERY, '-f', 'owner=' + owner,
           '-f', 'name=' + name, '-F', 'number=' + str(number)]
    rows, cursors, total = {}, set(), None
    after = []
    while True:
        page = json.loads(subprocess.check_output(cmd + after, timeout=60))
        repository = page['data']['repository']
        pr = repository['pullRequest']
        if 'errors' in page or repository['nameWithOwner'].lower() != repo.lower():
            raise ValueError('incomplete response or different repository')
        if pr['number'] != number or pr['headRefOid'] != sha:
            raise ValueError('different PR or head')
        threads = pr['reviewThreads']
        nodes = threads['nodes']
        if total is None:
            total = threads['totalCount']
        if type(threads['totalCount']) is not int or threads['totalCount'] != total or not isinstance(nodes, list):
            raise ValueError('missing or changing thread list')
        for thread in nodes:
            key = thread['id']
            if not isinstance(key, str) or not key or key in rows:
                raise ValueError('missing or repeated thread id')
            root, = thread['comments']['nodes']
            cid = root['fullDatabaseId']
            if root['replyTo'] is not None or not re.fullmatch('[1-9][0-9]*', cid):
                raise ValueError('invalid root comment')
            rows[key] = {'resolved': thread['isResolved'], 'comment_ids': [int(cid)]}
        info = threads['pageInfo']
        if info['hasNextPage'] is False and len(rows) == total:
            return list(rows.values())
        if info['hasNextPage'] is not True or not nodes or len(rows) >= total:
            raise ValueError('incomplete thread pagination')
        cursor = info['endCursor']
        if not isinstance(cursor, str) or not cursor or cursor in cursors:
            raise ValueError('missing or repeated cursor')
        cursors.add(cursor)
        after = ['-f', 'after=' + cursor]


def read(repo, number, sha):
    if not re.fullmatch('[0-9a-f]{40}', sha):
        raise ValueError('missing full head SHA')
    result = subprocess.run(['gh', 'api', f'repos/{repo}/pulls/{number}/ccr/review_threads'], capture_output=True, timeout=60)
    rows = json.loads(result.stdout)
    if result.returncode:
        if not isinstance(rows, dict) or rows.get('status') != '404':
            raise ValueError('cannot read CCR threads')
        rows = graphql(repo, number, sha)
    if not isinstance(rows, list) or any(type(t['resolved']) is not bool for t in rows):
        raise ValueError('missing thread resolution')
    return rows


if __name__ == '__main__':
    repo, number, sha, path = sys.argv[1:]
    threads = read(repo, int(number), sha)
    with open(path, 'w', encoding='utf-8') as out:
        json.dump(threads, out)
    print(sum(not t['resolved'] for t in threads))
