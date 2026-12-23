## Backend setup (.env)

The Django settings load `backend/.env` automatically through `python-dotenv`. The file is ignored by Git; keep real keys and credentials there locally, and configure production values in Render's environment settings.

### Local environment file

The checked-out local `backend/.env` uses these names:

```dotenv
SECRET_KEY=<generated-private-django-key>
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1,[::1]
CORS_ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
CLOUDINARY_CLOUD_NAME=<cloudinary-cloud-name>
CLOUDINARY_API_KEY=<cloudinary-api-key>
CLOUDINARY_API_SECRET=<cloudinary-api-secret>
GMAIL_SCRIPT_URL=<google-apps-script-web-app-https-url>
GMAIL_SCRIPT_SECRET=<private-shared-secret>
```

Replace the placeholders with your values; do not copy credentials into this README or commit `.env`. Generate a Django key with:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(50))"
```

The three `CLOUDINARY_*` names must match the Cloudinary account values in its dashboard. The angle-bracket values above are examples, not working credentials. Enter the real Cloud name, API Key, and API Secret in the ignored local `.env` to enable Cloudinary; until then, local development uses filesystem storage. The API secret is private and must never be placed in the React app or its `REACT_APP_*` variables. Do not send credentials in chat or commit them.

Leave `DATABASE_URL` unset for local development to use the existing `ecommerce/project/db.sqlite3` file. Do not delete or reset that database or the app migrations. If local products already reference image files, upload those assets to Cloudinary using matching public IDs before switching their storage to Cloudinary; product field names alone do not upload the files.

### Install and run

From the repository root:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
cd ecommerce\project
python manage.py migrate
python manage.py runserver
```

Create a staff account when needed:

```powershell
python manage.py createsuperuser
```

For activation emails, set `GMAIL_SCRIPT_URL` to the deployed HTTPS Google Apps Script web app URL and `GMAIL_SCRIPT_SECRET` to its shared secret in the ignored backend `.env`. Without both values, local activation messages (including their links) are printed to the Django console. The backend sends the HTML email to the script through HTTPS with a bounded timeout.

### Production

Render supplies environment variables directly; it does not use the local `.env`. Set `DEBUG=False`, `SECRET_KEY`, `DATABASE_URL`, exact `CORS_ALLOWED_ORIGINS`, all three Cloudinary variables, `GMAIL_SCRIPT_URL`, and `GMAIL_SCRIPT_SECRET` in Render. The settings enable PostgreSQL SSL and Cloudinary storage in production and reject startup when required production values are missing; production email never falls back to the console backend. See the repository [README](../README.md) for Render build/start commands, Vercel configuration, and safe SQLite data migration instructions.