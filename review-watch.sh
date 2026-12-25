#!/bin/bash
#
# review-watch.sh — answer new Google reviews, on a schedule.
#
# Installed as a cron entry, every four hours:
#
#   0 */4 * * * /bin/bash /home/ubuntu/app/review-watch.sh
#
# Run it by hand to test:
#
#   bash ~/app/review-watch.sh
#
#
# ⚠ CRON DOES NOT HAVE YOUR PATH, AND THIS IS HOW THESE JOBS USUALLY FAIL.
#
# An interactive shell sources ~/.bashrc and ~/.profile, which is where nvm
# puts node on the PATH. Cron sources neither: its PATH is typically just
# /usr/bin:/bin. So `node` is not found, the job dies in one line, and
# because cron mails the error to a local mailbox nobody reads, the whole
# thing looks like it is working while answering nothing for weeks.
#
# find_node() below looks in the places node actually lives, and if it finds
# none it writes a loud line to the log rather than failing silently.
#
#
# ⚠ WHY IT WRITES EVERYTHING TO A LOG FILE
#
# Same reason. Cron captures stdout and tries to email it. Redirecting to a
# file is what makes the run inspectable afterwards — without it there is no
# record that the job ran at all, let alone what it posted to a client's
# public profile.

set -uo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LOG_DIR="${APP_DIR}/logs"
LOG="${LOG_DIR}/review-replies.log"
LOCK="${LOG_DIR}/review-replies.lock"

# How many reviews one run may answer. Also bounds the damage of a mistake.
LIMIT="${REVIEW_LIMIT:-40}"

# Keep the log from growing without end.
MAX_LOG_LINES=20000

mkdir -p "$LOG_DIR"

stamp() { date -u '+%Y-%m-%d %H:%M:%S UTC'; }

# Set this to the output of `which node` if the search below ever picks the
# wrong one, or picks none. It wins over everything.
NODE_BIN="${NODE_BIN:-}"

# Where to look when node is not on the PATH. Overridable so the test suite
# can simulate a machine with no node on it.
NODE_FALLBACKS="${NODE_FALLBACKS-/usr/local/bin/node /usr/bin/node /opt/node/bin/node}"

# Find a node binary without relying on the PATH cron gives us.
find_node() {
  if [ -n "$NODE_BIN" ] && [ -x "$NODE_BIN" ]; then
    echo "$NODE_BIN"
    return 0
  fi

  if command -v node >/dev/null 2>&1; then
    command -v node
    return 0
  fi

  local candidate

  # nvm keeps versions here, which is where cron most often fails to look.
  for candidate in "$HOME"/.nvm/versions/node/*/bin/node; do
    [ -x "$candidate" ] && { echo "$candidate"; return 0; }
  done

  for candidate in $NODE_FALLBACKS; do
    [ -x "$candidate" ] && { echo "$candidate"; return 0; }
  done

  return 1
}

NODE="$(find_node)" || {
  {
    echo ""
    echo "=== $(stamp) ==="
    echo "FAILED: no node binary found."
    echo "  cron's PATH is '${PATH}', which does not include node."
    echo "  Run 'which node' in your shell, then add that path to the crontab"
    echo "  line as NODE_BIN=/full/path/to/node before the script."
  } >> "$LOG"
  exit 1
}

# ⚠ One run at a time.
#
# Two overlapping runs would both read the same review as unanswered and
# both post to it — the second reply silently replacing the first, with two
# OpenAI calls paid for and two emails sent to the customer. flock makes the
# second run exit immediately instead.
exec 9>"$LOCK"

if ! flock -n 9; then
  echo "=== $(stamp) === skipped: a previous run is still going" >> "$LOG"
  exit 0
fi

cd "$APP_DIR" || exit 1

{
  echo ""
  echo "=== $(stamp) ==="
} >> "$LOG"

# --post is deliberate and explicit here; this is the one place it belongs.
# --min-stars is NOT passed, so the default of 4 applies and one-, two- and
# three-star reviews are drafted for a person to read, never auto-posted.
NODE_ENV=production "$NODE" answer-reviews.js --post --limit "$LIMIT" >> "$LOG" 2>&1
STATUS=$?

if [ $STATUS -ne 0 ]; then
  echo "=== $(stamp) === run exited with status ${STATUS}" >> "$LOG"
fi

# Trim the log in place, keeping the most recent lines.
if [ -f "$LOG" ]; then
  LINES=$(wc -l < "$LOG")

  if [ "$LINES" -gt "$MAX_LOG_LINES" ]; then
    tail -n "$MAX_LOG_LINES" "$LOG" > "${LOG}.tmp" && mv "${LOG}.tmp" "$LOG"
  fi
fi

exit $STATUS
