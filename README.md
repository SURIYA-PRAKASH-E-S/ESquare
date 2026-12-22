# ESquare Shop — Full-Stack E-commerce Application

ESquare Shop is a full-stack store demonstration with a React storefront and a Django REST API. Customers can browse products, register and activate an account, maintain a cart, submit shipping details, and place Cash on Delivery (COD) orders. Staff users manage products, orders, and customer accounts.

## Project overview

### Problem statement

Small stores need a straightforward way to present a catalog, accept customer orders, and manage inventory without relying on an external marketplace. This project demonstrates that workflow using a browser-based storefront backed by a REST API and a relational database.

### Objectives and target audience

- Demonstrate a complete frontend-to-backend commerce workflow.
- Enforce authentication and role-based access on the server.
- Keep order totals and stock decisions authoritative on the server.
- Provide a learning/demo foundation for students, evaluators, and developers.

## Features and modules

### Customer

- Product catalog and product detail pages with image, stock, price, category, and brand information.
- Account registration with email activation, JWT login, and profile updates.
- Persistent browser cart, shipping details, and COD checkout.
- Customer-only order history and ownership-checked order details.
- Loading, error, and empty-state feedback.

### Staff administration

- Product creation, listing, editing, deletion, and image uploads.
- Order listing and delivery-status updates.
- Customer listing, profile updates, role updates, and deletion.
- Admin routes are hidden/guarded in the UI and all admin APIs enforce staff permissions independently.

### Current constraints

- COD is the only supported payment method; no online payment provider is integrated.
- Ratings and reviews have database models, but there is no complete review API/UI workflow.
- SQLite and local filesystem media are used for development; production uses PostgreSQL and Cloudinary.

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, React Router, Redux, Axios |
| UI | React Bootstrap, Bootstrap 5 |
| Backend | Python 3.10+, Django 5.2, Django REST Framework, Gunicorn |
| Authentication | Simple JWT |
| Database | SQLite (development), PostgreSQL (production) |
| Media/static files | Local media (development), Cloudinary and WhiteNoise (production) |

## Project layout

```text
backend/
  requirements.txt
  build.sh
  ecommerce/project/
    project/       Django settings and URL routing
    app/           Models, serializers, API views, tests, and migrations
    templates/     Account activation pages and email template
    db.sqlite3     Existing local database (preserve and back up)
frontend/app/
  src/
    actions/       Axios/Redux API actions
    components/    Shared UI, route guard, and screens
    reducers/      Redux state
```

## Architecture

```mermaid
flowchart LR
  Browser[React storefront] -->|Axios /api requests, Bearer JWT| API[Django REST API]
  API --> Auth[Django users and Simple JWT]
  API --> DB[(SQLite)]
  API --> Media[Product media files]
  API --> Mail[SMTP or console email backend]
```

### Database structure

- `User` is Django's built-in user model. Products may reference their creator; orders reference their customer.
- `Product` stores catalog details and current stock.
- `Order` belongs to a customer and has a one-to-one `ShippingAddress`.
- `OrderItem` records product, quantity, and the product price captured at order time.
- `Review` stores a product/customer review record; review operations are not currently exposed.

### API communication and authorization

The React app uses relative `/api/...` URLs in development. The development server proxy in `frontend/app/package.json` forwards them to `http://127.0.0.1:8000`; production requests use `REACT_APP_API_URL` and do not depend on that proxy. Protected requests send `Authorization: Bearer <access-token>`. Product reads and account registration are public; profile and order reads require a valid JWT; administrative operations require an authenticated Django staff user.

| Endpoint | Access | Purpose |
|---|---|---|
| `GET /api/products/`, `GET /api/product/{id}/` | Public | Product list and detail |
| `POST /api/users/register/`, `POST /api/users/login` | Public | Register and obtain JWT |
| `GET /api/activate/{uid}/{token}/` | Activation link | Activate account |
| `GET /api/users/profile/`, `PUT /api/users/profile/update/` | Authenticated | Read/update own profile |
| `POST /api/orders/add/` | Authenticated | Place a COD order |
| `GET /api/orders/myorders/`, `GET /api/orders/{id}/` | Authenticated, own order | Customer history/details |
| `GET /api/orders/`, `PUT /api/orders/{id}/deliver/` | Staff | Manage orders |
| `/api/products/create/`, `/api/products/update/{id}/`, `/api/products/delete/{id}/` | Staff | Product CRUD |
| `POST /api/upload/` | Staff | Upload a product image (max 5 MB) |
| `/api/users/getallusers/`, `/api/users/update/{id}/`, `/api/users/delete/{id}/` | Staff | User management |

### CRUD coverage

Product list/detail and staff create/update/delete endpoints are implemented. Users can register and update their own profile; staff can read/update/delete accounts. Orders are created by customers, read by their owner or staff, and staff can update delivery status. Order items are created with an order and returned in order details; there is no standalone order-item update endpoint.

### Cash on Delivery checkout

1. The browser submits product IDs, quantities, payment method, and shipping details.
2. The API reloads each product and price from the database, rejects missing/invalid products or insufficient stock, and only accepts COD.
3. The server calculates subtotal, 3% tax, shipping (₹50 up to and including ₹10,000; free above ₹10,000), and total.
4. Within one database transaction, the API creates the order, address, and line items and decrements inventory. A failed stock update rolls back the transaction.
5. The customer can view their order and staff can mark it delivered.

Client-supplied prices and totals are not used to calculate the persisted order.

## Installation and run instructions (Windows PowerShell)

Requirements: Python 3.10 or later, Node.js/npm, and Git (optional).

### Backend

From the repository root:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
cd ecommerce\project
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

The existing SQLite database is `backend\ecommerce\project\db.sqlite3`. Back it up before applying schema changes; do not delete or reset it. Run migrations without deleting the database or resetting migration history.

Local settings are loaded from the ignored `backend/.env` file. It contains a generated local `SECRET_KEY`, `DEBUG=True`, and localhost host/CORS origins; leaving `DATABASE_URL` unset uses the existing SQLite database. Django also accepts the legacy `DJANGO_SECRET_KEY` and `DJANGO_DEBUG` variables. Do not replace a key after issuing JWTs: tokens signed with a previous key become invalid. Without SMTP credentials, Django prints activation messages to the backend console. To send real local activation email, add SMTP values to `backend/.env`; alternatively, export them in the current terminal:

```powershell
$env:DJANGO_DEBUG = "True"
$env:DJANGO_ALLOWED_HOSTS = "localhost,127.0.0.1"
$env:CORS_ALLOWED_ORIGINS = "http://localhost:3000"
$env:EMAIL_HOST = "smtp.gmail.com"
$env:EMAIL_PORT = "587"
$env:EMAIL_USE_TLS = "True"
$env:EMAIL_HOST_USER = "<SMTP account>"
$env:EMAIL_HOST_PASSWORD = "<SMTP app password>"
```

Set `SECRET_KEY` to a new, private random value for deployments. Set `DEBUG=False`, `ALLOWED_HOSTS`, and `CORS_ALLOWED_ORIGINS` for the deployment. Never commit secrets or place them in frontend configuration. Rotate any SMTP credential or Django key that was previously committed to source control.

The root and backend `.gitignore` files exclude environment files, local databases, local virtual environments, uploaded media, and frontend build/dependency output. The frontend's `frontend/app/.env` is loaded automatically by Create React App and points Axios to the local Django server. These local files are not deployed; configure Render and Vercel environment variables separately.

### Frontend

In another terminal from the repository root:

```powershell
cd frontend\app
npm ci
npm start
```

Create React App loads `frontend/app/.env` automatically. The development storefront opens at `http://localhost:3000`; the API is at `http://127.0.0.1:8000/api/`. Create a staff account with `createsuperuser` for admin features.

## Testing and production build

Backend tests and migration checks (from `backend\ecommerce\project`):

```powershell
python manage.py test
python manage.py makemigrations --check --dry-run
```

Frontend checks (from `frontend\app`):

```powershell
npm test -- --watchAll=false
npm run build
```

## Production deployment (Render + Vercel)

Deployment is configured for a Django API on Render and the React app in `frontend/app` on Vercel. No live deployment URLs are committed: create the services first, then use their actual URLs in the environment variables below. Django deliberately refuses to start in production without PostgreSQL, Cloudinary, and SMTP credentials.

### 1. Prepare Render PostgreSQL and backend

1. Back up `backend\ecommerce\project\db.sqlite3` and the local images before changing environments. The Render PostgreSQL database is separate: `migrate` creates its schema and does not copy, delete, or reset the SQLite database.
2. Create a PostgreSQL database in Render. In the Django Web Service, set `DATABASE_URL` to that database's **internal** connection URL (or link the database using Render's environment-variable reference). Render supplies `RENDER_EXTERNAL_HOSTNAME`; the settings add it to `ALLOWED_HOSTS`.
3. Create a Render Web Service from this repository and set its **Root Directory** to `backend`. The repository `.python-version` pins the service to Python `3.14.10`.
4. Set **Build Command** to `bash build.sh` and **Start Command** to `cd ecommerce/project && gunicorn project.wsgi:application --bind 0.0.0.0:$PORT`.
5. Add the environment variables below in the Render service dashboard before the first build. Use the exact Vercel production origin, with no trailing slash, for the CORS/CSRF origins.

| Variable | Value |
|---|---|
| `SECRET_KEY` | A private, randomly generated Django key. Keep it stable after launch because it signs JWTs. |
| `DEBUG` | `False` |
| `DATABASE_URL` | Render PostgreSQL **internal** connection URL; do not use SQLite in production. |
| `ALLOWED_HOSTS` | Optional comma-separated custom backend hostnames. Render's `RENDER_EXTERNAL_HOSTNAME` is added automatically. |
| `CORS_ALLOWED_ORIGINS` | `https://e-square-ashen.vercel.app` and any additional exact frontend origins, comma-separated. |
| `CSRF_TRUSTED_ORIGINS` | `https://e-square-ashen.vercel.app` (defaults to `CORS_ALLOWED_ORIGINS`). |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary account cloud name. |
| `CLOUDINARY_API_KEY` | Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret; store only in Render's secret environment settings. |
| `EMAIL_HOST` | SMTP host (defaults to `smtp.gmail.com`). |
| `EMAIL_PORT` | SMTP port (defaults to `587`). |
| `EMAIL_USE_TLS` | `True` for STARTTLS on port 587. |
| `EMAIL_HOST_USER` | SMTP account used for activation email. |
| `EMAIL_HOST_PASSWORD` | SMTP password/app password; store only in Render's secret environment settings. |
| `DEFAULT_FROM_EMAIL` | Sender address accepted by the SMTP provider. |

The existing `DJANGO_SECRET_KEY`, `DJANGO_DEBUG`, and `DJANGO_ALLOWED_HOSTS` names remain supported for compatibility; use `SECRET_KEY`, `DEBUG`, and `ALLOWED_HOSTS` for new deployments. Production enables HTTPS redirects, secure cookies, HSTS, and PostgreSQL SSL. The frontend URL is public and belongs in CORS settings; none of these backend secrets belong in Vercel.

`bash build.sh` installs `backend/requirements.txt`, applies the existing Django migrations with `migrate --noinput`, and runs `collectstatic --noinput`. The start command serves `project.wsgi` with Gunicorn. WhiteNoise serves collected Django static files; Cloudinary stores new product uploads persistently. Staff APIs continue to rely on the existing Django `IsAdminUser` permissions.

### 2. Preserve existing SQLite data and images

Keep the SQLite file and local image directory as backups. Do not copy SQLite over PostgreSQL or delete/reset migration files. To transfer the current records, first export a fixture locally before setting `DATABASE_URL`:

```powershell
cd backend\ecommerce\project
$env:DJANGO_DEBUG = "True"
python manage.py dumpdata --natural-foreign --natural-primary --exclude=contenttypes --exclude=auth.permission --indent 2 > ..\..\..\esquare-data.json
```

The root `.gitignore` excludes `esquare-data.json` because it contains customer data and password hashes; keep it private and delete it securely after migration. After Render has run its migrations, load that fixture against PostgreSQL using its external connection URL (if the database allows your IP) from the same project directory:

```powershell
$env:DATABASE_URL = "<Render PostgreSQL external connection URL>"
$env:DJANGO_DEBUG = "True"
python manage.py loaddata ..\..\..\esquare-data.json
Remove-Item Env:DATABASE_URL
```

The external URL is a database credential: do not commit it, paste it into logs, or leave it set for normal development. If direct external connections are unavailable, securely transfer the fixture to a one-off Render Shell session and run `python manage.py loaddata <fixture-path>` there. Run the export/import once only; loading it repeatedly can create duplicate records. If it contains no staff account, create one with `python manage.py createsuperuser` in the Render service shell.

Product `ImageField` values in SQLite refer to local files, not embedded image data. Back up `backend\ecommerce\project\static\images` and upload every referenced image to Cloudinary before importing/using those products. Preserve each image's existing `ImageField` filename as its Cloudinary public ID (without the file extension), at the account root; for example, `fasttrack_watch.jpg` resolves from public ID `fasttrack_watch`. The production storage prefix is intentionally empty so stored names resolve to that same public ID. Existing order items store an image URL snapshot; if those snapshots point to local `/images/...` URLs, migrate those referenced assets and snapshots too. Newly uploaded product images are stored in Cloudinary automatically.

### 3. Deploy the frontend to Vercel

1. Import the same repository into Vercel and set **Root Directory** to `frontend/app`.
2. Keep the detected Create React App framework, build command `npm run build`, and output directory `build` (also specified in `vercel.json`).
3. Set the Vercel project environment variable `REACT_APP_API_URL` to `https://esquare.onrender.com` (no `/api` suffix or trailing slash). Set it for Production and for Preview only if preview deployments should call the live API.
4. Set the Render service's `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS` to `https://e-square-ashen.vercel.app` (no trailing slash), then redeploy/restart the backend. Redeploy the frontend after changing `REACT_APP_API_URL`; Create React App embeds it at build time.
5. Verify the Render API at `/api/` and `/api/products/`, and open a nested frontend route directly or refresh it to check the SPA rewrite.

`src/index.js` sets the shared Axios base URL from `REACT_APP_API_URL` and refuses to start a production bundle if it is missing. API actions append `/api/...`, so the configured base URL is the backend origin. The existing package.json `proxy` remains development-only. Vercel's `vercel.json` serves the React entry point for client-side routes; it does not proxy API requests or hold backend secrets.

### Troubleshooting

- **Render exits before starting:** confirm `SECRET_KEY`, `DATABASE_URL`, all three Cloudinary variables, and SMTP user/password are present; check Render build/start logs and that the service root is `backend`.
- **Database connection fails:** use the PostgreSQL internal URL for Render-to-Render traffic. For a one-off local fixture import, use the external URL and ensure the database/network permits your IP. Never run `migrate` against SQLite expecting it to populate PostgreSQL.
- **Static files or admin styles are missing:** confirm `collectstatic` completed successfully during the Render build.
- **Images are broken:** check Cloudinary credentials, ensure every pre-existing image was uploaded with a matching public ID, and verify that old order-item URL snapshots do not still point to local `/images/` paths.
- **Browser reports CORS errors or API requests hit Vercel:** set the exact `REACT_APP_API_URL` origin (without `/api`), rebuild Vercel, and allow the deployed frontend origin in Render's CORS settings.
- **Activation emails are not delivered:** verify the SMTP host, port, TLS mode, sender, and provider app password. Production requires SMTP credentials; the console email backend is only used in development.
- **Nested routes return 404 after refresh:** confirm Vercel is using `frontend/app` as its root and that its `vercel.json` rewrite was included in the deployment.

## 🎥 Project Demo

Watch the complete application demo below:

[Video Demo](https://github.com/user-attachments/assets/5b9f5e70-d604-47cb-8537-d9d312bb6a43)

## Challenges and solutions

- **Untrusted checkout data:** Prices and totals now come from database products, with validation and atomic stock/order persistence.
- **Broken admin boundaries:** Staff-only operations are enforced in the API, not just by UI visibility.
- **Credential/configuration exposure:** Secret key and SMTP settings are environment-driven; CORS and hosts are explicit.
- **Inconsistent browser state:** Order success now clears both Redux cart state and local storage.
- **Integration mismatches:** Order delivery, upload authorization/response, route protection, and backend error messages are aligned with the API.

## Limitations and future enhancements

- Add rate limiting, monitoring, and a frontend token-refresh flow before public launch.
- Add a frontend token-refresh flow and shorten the current access-token lifetime before production use.
- Add automated review management, product search/pagination, order cancellation/return policies, and richer order status transitions.
- Add end-to-end browser tests and deployment/CI configuration.

## Security notes

The API validates JWTs using Simple JWT and does not trust UI route guards as authorization. Production requires a private `SECRET_KEY`, debug disabled, restricted hosts/origins, HTTPS, PostgreSQL, Cloudinary, and SMTP. Rotate any credentials previously present in source. Browser JWTs are stored in local storage, so production deployments should pair this with a robust XSS prevention strategy and evaluate an HttpOnly-cookie token architecture.


>>**Note:** This application was developed for learning purposes as part of my full-stack development journey. AI tools were used for assistance with the frontend theme and UI design.
