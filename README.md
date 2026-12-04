# Mental Health Detector

**Live app:** https://mental-health-tracker-rosy.vercel.app/

A calm, interactive, one-page mood and reflection experience with a soft three-dimensional visual design. No account, login, signup, or third-party analytics scripts.

## 3D design

- Layered, CSS-rendered hero artwork with a floating gradient orb, orbital rings, and glass-style cards. No image service or WebGL downloads.
- Gentle pointer-driven parallax and card tilt on fine-pointer devices; touch screens stay stable.
- A visible **3D motion: On/Off** preference is saved locally, and operating-system reduced-motion preferences are honored.
- Core mood, journal, breathing, and insight interactions remain independent of the visual effects.

## What's included

- One home page with five responsive mood choices, **instant mood logging**, or optional adaptive follow-up questions.
- Optional questions on rest, stress, energy, connection, and support.
- A personal journal with one-click rotating writing prompts, search, autosaved unfinished drafts, history, entry deletion, and Ctrl/Cmd + Enter to save.
- A time-of-day welcome, optional next-step ideas based on self-reported mood, and a click-to-explore seven-day mood chart.
- Actual seven-day mood history (no fabricated trends or clinical diagnoses).
- A user-activated **30/60/90-second** breathing exercise with pause/resume and reduced-motion support.
- An optional interactive **five-senses grounding exercise**. Nothing from this exercise is saved.
- Export your saved data to JSON, or delete all records from the current browser.
- Works without Supabase or user credentials.

## Privacy and limitations

- Entries are stored using `localStorage` **in this browser profile only**, not in Supabase or a remote server. They are **not encrypted**. Anyone with access to the profile or device may be able to read them. Avoid using shared/public devices for sensitive notes.
- Private browsing or clearing the site's data will remove records. There is no sync between devices. Export a copy if you want a backup.
- Unfinished journal drafts are also saved locally in the browser; they can be read by others using the same device and are cleared after saving or deleting all data.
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

## Interaction QA

The single-page interface is testable with a local static preview and the optional Playwright smoke script. The smoke tests cover both desktop and mobile layouts, quick/deep check-ins, draft recovery, journal search, insight selection, breathing pause/resume and the grounding walkthrough. They do not replace real-user accessibility testing.
