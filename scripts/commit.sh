#!/usr/bin/env bash
# Commit with a build stamp that matches the commit's own date.
#
# Pins the commit's author and committer dates to the same timestamp
# written into src/version.js, so the stamp on the page is exactly the
# date of the commit that produced it.
#
# Usage: scripts/commit.sh -m "your message"
set -euo pipefail

cd "$(dirname "$0")/.."
TS="$(date -u +%Y-%m-%dT%H:%M:%SZ)"

node scripts/stamp.js "$TS"
git add -A
GIT_AUTHOR_DATE="$TS" GIT_COMMITTER_DATE="$TS" git commit "$@"

echo
echo "stamp written : $TS"
echo "commit date   : $(git log -1 --format=%cI)"
