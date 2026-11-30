# Mental Health Detector

**Live app:** https://mental-health-tracker-rosy.vercel.app/

A clean, welcoming, one-page mood and reflection experience. No account, login, signup, or third-party analytics scripts.

## What's included

- One home page with a five-option mood picker and adaptive follow-up questions.
- Optional questions on rest, stress, energy, connection, and support.
- A personal journal with prompt suggestions, history, and entry deletion.
- Actual seven-day mood history (no fabricated trends or clinical diagnoses).
- A user-activated, one-minute breathing exercise, responsive to reduced-motion preferences.
- Export your saved data to JSON, or delete all records from the current browser.
- Works without Supabase or user credentials.

## Privacy and limitations

- Entries are stored using `localStorage` **in this browser profile only**, not in Supabase or a remote server. They are **not encrypted**. Anyone with access to the profile or device may be able to read them. Avoid using shared/public devices for sensitive notes.
- Private browsing or clearing the site's data will remove records. There is no sync between devices. Export a copy if you want a backup.
- Older browser-only journal entries may be copied into the new format on first use. The previous storage key is preserved unless the user explicitly chooses **Delete all data**.
- Existing Supabase records are not deleted or migrated by this frontend change; they are inaccessible in the no-account UI. The older version remains in Git history for recovery.
- This is a reflection tool, **not** a clinical screening or crisis intervention service. The questions do not calculate a diagnostic score.

## Project setup

Django (Python 3.12) on Vercel. The app uses Django templates with plain JavaScript and CSS. Static files are collected by Django/WhiteNoise. The frontend has no external API calls. No third-party fonts or scripts are loaded; the interface uses system-font fallbacks.

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python3 manage.py test detector.tests
python3 manage.py runserver
```

Historical paths such as `/demo/`, `/signup/`, and `/accounts/login/` redirect to the home page for existing bookmarks, but **do not implement authentication**. Their POST endpoints return HTTP 405.

## Deployment

The production deployment uses the existing Vercel project and URL. To redeploy after a change, deploy the `main` commit from GitHub. Never add real journal or user records to the repository.
