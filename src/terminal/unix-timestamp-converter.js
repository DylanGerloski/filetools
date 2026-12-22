'use strict';

module.exports = {
  slug: 'unix-timestamp-converter',
  intro: 'Every conversion here says UTC out loud. Leave it out and you get your own time zone, which is where the answers that are off by a few hours come from.',
  commands: [
    {
      shell: 'bash',
      needs: [],
      code: String.raw`date -u -d @1767225600 '+%Y-%m-%d %H:%M:%S UTC'
date -u -d '2026-01-01 00:00:00' +%s
date +%s`,
      note: 'Timestamp to date, date to timestamp, and right now, for Linux and Git Bash. The date command on a Mac takes different options for the first two, so use the Python version there.',
    },
    {
      shell: 'powershell',
      needs: [],
      code: String.raw`[DateTimeOffset]::FromUnixTimeSeconds(1767225600).ToString('u')
([DateTimeOffset]'2026-01-01T00:00:00Z').ToUnixTimeSeconds()
[DateTimeOffset]::UtcNow.ToUnixTimeSeconds()`,
      note: 'For a 13-digit timestamp, use FromUnixTimeMilliseconds.',
    },
    {
      shell: 'python',
      needs: [],
      code: String.raw`from datetime import datetime, timezone

print(datetime.fromtimestamp(1767225600, tz=timezone.utc).isoformat())
print(int(datetime(2026, 1, 1, tzinfo=timezone.utc).timestamp()))
print(int(datetime.now(timezone.utc).timestamp()))`,
      note: 'For a 13-digit timestamp, divide it by 1000 first.',
    },
  ],
  gotcha: 'Leave out tzinfo in Python and datetime(2026, 1, 1).timestamp() means midnight where your computer is, so the same line gives a different number on your laptop and on the server. In Windows PowerShell 5.1, Get-Date -UFormat %s is off by your distance from UTC for a similar reason.',
};
