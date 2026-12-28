# MoodNest

MoodNest is an account-free mood tracker and journal. Log a quick check-in, add optional context, and revisit the last seven days. Entries are saved in the browser you use.

[Open MoodNest](https://mental-health-tracker-rosy.vercel.app/)

## What you can do

| Feature | How it works |
| --- | --- |
| Mood check-ins | Choose from five moods and optionally add emotions, activities, and answers about rest, stress, energy, connection, and support |
| Seven-day view | Select a date to see every check-in. The chart shows the latest entry for each day. |
| Journal | Use rotating prompts, search past entries, recover unfinished drafts, or save with Ctrl/Cmd + Enter |
| Breathing and grounding | Start a 30/60/90-second breathing timer or a five-senses exercise |
| Your data | Export your records to JSON or use **Delete all data** in the current browser |

## Run locally

Use Python 3.12. The Django app serves the page and static assets. Supabase and user credentials are optional legacy settings and can be left blank for the current UI.

~~~bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python manage.py test detector.tests
python manage.py runserver
~~~

Open [localhost:8000](http://localhost:8000). Check `/health/` to confirm that Django is responding.

| Path | Purpose |
| --- | --- |
| [detector/templates/detector/home.html](detector/templates/detector/home.html) | Main page and controls |
| [detector/static/detector/](detector/static/detector/) | Mood, journal, and exercise interactions |
| [detector/tests.py](detector/tests.py) | Django route and page tests |
| [.env.example](.env.example) | Example Django settings |

## Privacy and data retention

Mood entries and unfinished journal drafts are stored in this browser profile's `localStorage` without encryption. Other people using the same browser profile may be able to read them. Clearing site data or exiting private browsing can erase the records. Export JSON if you want a backup.

Older browser entries may be copied to the new format on first use. **Delete all data** also clears the earlier storage key. Historic Supabase records remain in their original database and the current account-free page does not access them. The journal and exercises support reflection and do not produce a clinical assessment.
