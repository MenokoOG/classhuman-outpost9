---
kind: lesson
id: pcea-6
title: Run the night shift
order: 6
section: Scheduling, notifications, and reporting
weight: 17.5%
---

## The big idea

The best automation is the kind nobody has to remember. Tonight the station will wake itself, run its checks, write a report the crew can read over breakfast, and shout only when something's wrong.

## Trainer notes

Finish the track with a demo day. Each trainee shows the chore they automated: before, after, and hours saved a month using the lesson 1 formula. Then take the PCEA practice exam.

## What you need to know

### Why schedule

Objectives: 6.1.1

Backups, reports and clean-up should happen whether or not anyone remembers. A schedule makes them regular and lets them run at quiet hours. Keep a manual way to run the same job, for testing and emergencies.

### The schedule library

Objectives: 6.1.2

Install it with `pip install schedule`. Describe jobs in near-English, then loop. It runs only while your program runs.

```python
import schedule
runs = []
schedule.every(10).minutes.do(runs.append, "oxygen check")
schedule.every().day.at("06:00").do(runs.append, "daily report")
schedule.every().monday.do(runs.append, "weekly backup")
print(len(schedule.get_jobs()), "jobs waiting")
schedule.run_all(delay_seconds=0)      # run everything once, for testing
print(runs)
# In real use:
# while True:
#     schedule.run_pending()
#     time.sleep(1)
```

```output
3 jobs waiting
['oxygen check', 'daily report', 'weekly backup']
```

### cron and Task Scheduler

Objectives: 6.2.1

A cron line has five time fields and then a command: minute, hour, day of month, month, day of week. `*` means every. Windows Task Scheduler does the same job with windows, or with the `schtasks` command.

```text
┌ minute  ┌ hour  ┌ day  ┌ month  ┌ weekday (0 = Sunday)
0         6       *      *        *     /home/teo/outpost9/.venv/bin/python /home/teo/outpost9/tools/night_shift.py
*/15      *       *      *        *     every 15 minutes
30        2       *      *        1     Mondays at 02:30
```

```console
crontab -e          # edit your jobs (Linux, macOS)
crontab -l          # list them
schtasks /Create /SC DAILY /ST 06:00 /TN Outpost /TR "C:\outpost9\.venv\Scripts\python.exe C:\outpost9\tools\night_shift.py"
```

### Strengths and risks

Objectives: 6.2.2

System schedulers survive restarts and need no open program, so prefer them for anything important. Watch for wrong paths, missing environment settings, the computer being asleep at run time, and a slow job overlapping its next run. A lock file stops overlaps.

### Email alerts

Objectives: 6.3.1

`smtplib` sends mail through a server, and `EmailMessage` builds it. Use an app password from an environment variable, never your real password in the code. Log that you sent it, not what the password was.

```python
from email.message import EmailMessage
message = EmailMessage()
message["Subject"], message["From"], message["To"] = "Cave oxygen low", "wren@outpost9.example", "crew@outpost9.example"
message.set_content("Oxygen in the cave is 12%. Please check it.")
print(message)
# import os, smtplib
# with smtplib.SMTP_SSL("smtp.example.com", 465) as server:
#     server.login(os.environ["MAIL_USER"], os.environ["MAIL_APP_PASSWORD"])
#     server.send_message(message)
```

```output
Subject: Cave oxygen low
From: wren@outpost9.example
To: crew@outpost9.example
Content-Type: text/plain; charset="utf-8"
Content-Transfer-Encoding: 7bit
MIME-Version: 1.0

Oxygen in the cave is 12%. Please check it.
```

### Desktop pop-ups

Objectives: 6.3.2

`plyer` shows a notification on Windows, macOS and Linux. Use a pop-up when the person is at that computer now. Use email when they're elsewhere, or when you need a record.

```text
from plyer import notification
notification.notify(title="Outpost 9", message="Backup finished", timeout=5)
```

### Reports people read

Objectives: 6.4.1

Plain text is fine for quick summaries. HTML adds headings and tables, and opens in any browser. Put the date in the file name, sort into folders by month, and put the most important line first.

### Log the reporting too

Objectives: 6.4.2

Log when a report starts, where it was saved, and any failure. An auditor should be able to see that Tuesday's report ran, or exactly why it didn't.

## Mission

```python file="tools/night_shift.py" new
"""One command for the whole night: check, report, and alert only if needed."""
import html
import sys
from datetime import date
from pathlib import Path

from outpost.errors import SensorFault
from outpost.life_support import status
from outpost.logbook import open_logbook
from outpost.storage import load_sectors, oxygen_of

LOCK = Path("night_shift.lock")
COLORS = {"OK": "#0c7a3d", "WARNING": "#b36b00", "EVACUATE": "#b3123a", "SENSOR FAULT": "#5b2a86"}


def gather():
    """Return (sector, word) pairs for the whole station."""
    result = []
    for row in load_sectors():
        try:
            word = status(oxygen_of(row))
        except SensorFault:
            word = "SENSOR FAULT"
        result.append((row["sector"], word))
    return result


def as_html(results, day):
    problems = sum(word != "OK" for _, word in results)
    rows = "\n".join(
        f'<tr><td>{html.escape(sector)}</td><td style="color:{COLORS[word]}"><b>{word}</b></td></tr>'
        for sector, word in results
    )
    return f"""<!doctype html><meta charset="utf-8"><title>Outpost 9, {day}</title>
<h1>{problems} of {len(results)} sectors need attention</h1>
<p>Report for {day}</p><table>{rows}</table>"""


def main(day):
    log = open_logbook("night-shift", clock=False)
    try:
        LOCK.touch(exist_ok=False)            # stops two runs overlapping
    except FileExistsError:
        log.warning("another run is still going, stopping")
        return 1
    try:
        results = gather()
        target = Path("reports") / f"{day:%Y-%m}" / f"{day}-station.html"
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(as_html(results, day), encoding="utf-8")
        log.info("report saved: %s", target.as_posix())
        for sector, word in results:
            if word == "EVACUATE":
                log.critical("ALERT to crew: evacuate %s", sector)
        return 0
    except OSError as error:
        log.error("report failed: %s", error)
        return 1
    finally:
        LOCK.unlink()


if __name__ == "__main__":
    sys.exit(main(date.fromisoformat(sys.argv[1]) if len(sys.argv) > 1 else date.today()))
```

```console run
python -m tools.night_shift 2087-01-12; ls reports/2087-01
```

```output
INFO    night-shift: report saved: reports/2087-01/2087-01-12-station.html
CRITICAL night-shift: ALERT to crew: evacuate airlock
2087-01-12-station.html
```

## Pro tips

- Alert on what needs action. Ten "all fine" emails a day train people to ignore the eleventh.
- Read a cron line right to left: which weekday, which month, which day, then the time.
- Send yourself a "still alive" message once a day. Silence can mean all is well, or that the scheduler died.
- Pass the date in as an argument. Then you can rerun last Tuesday, and test without waiting for midnight.

## When it breaks

- It works by hand and fails in cron: use full paths, and point at the Python inside `.venv`.
- `schedule` does nothing: you forgot the loop with `run_pending()`.
- The lock file stays after a crash. Delete it by hand, or store the time in it and ignore old ones.
