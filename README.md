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
- The database is SQLite and intended for development/demo scale.

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, React Router, Redux, Axios |
| UI | React Bootstrap, Bootstrap 5 |
| Backend | Python 3.10+, Django 5.2, Django REST Framework |
| Authentication | Simple JWT |
| Database | SQLite |
| Media | Pillow and Django media storage |

## Project layout

```text
backend/
  requirements.txt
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

The React app uses relative `/api/...` URLs. The development server proxy in `frontend/app/package.json` forwards them to `http://127.0.0.1:8000`. Protected requests send `Authorization: Bearer <access-token>`. Product reads and account registration are public; profile and order reads require a valid JWT; administrative operations require an authenticated Django staff user.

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
$env:DJANGO_DEBUG = "True"
$secret = [Environment]::GetEnvironmentVariable("DJANGO_SECRET_KEY", "User")
if (-not $secret) {
    $secret = python -c "import secrets; print(secrets.token_urlsafe(50))"
    [Environment]::SetEnvironmentVariable("DJANGO_SECRET_KEY", $secret, "User")
}
$env:DJANGO_SECRET_KEY = $secret
cd ecommerce\project
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

The existing SQLite database is `backend\ecommerce\project\db.sqlite3`. Back it up before applying schema changes; do not delete or reset it. Run migrations without deleting the database or resetting migration history.

For local development, `DJANGO_DEBUG` defaults to `True`. The setup command creates a random Django secret once in your Windows user environment, then reuses it across terminal and server restarts. Do not regenerate or change this key after issuing JWTs: tokens signed with a previous key become invalid. If the key has already changed, sign in again after the frontend clears the stale session. Configure SMTP credentials in the environment to send real activation email. Without SMTP credentials, Django prints activation messages to the backend console:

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

Set `DJANGO_SECRET_KEY` to a new, private random value for deployments. Set `DJANGO_DEBUG=False`, `DJANGO_ALLOWED_HOSTS`, and `CORS_ALLOWED_ORIGINS` for the deployment. Never commit secrets or place them in frontend configuration. Rotate any SMTP credential or Django key that was previously committed to source control.

The root `.gitignore` excludes environment files, local databases, local virtual environments, uploaded media, and frontend build/dependency output.

### Frontend

In another terminal from the repository root:

```powershell
cd frontend\app
npm ci
npm start
```

The development storefront opens at `http://localhost:3000`; the API is at `http://127.0.0.1:8000/api/`. Create a staff account with `createsuperuser` for admin features.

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

- Add a production database, deployment-managed media storage, HTTPS, rate limiting, monitoring, and a production web server before public launch.
- Add a frontend token-refresh flow and shorten the current access-token lifetime before production use.
- Add automated review management, product search/pagination, order cancellation/return policies, and richer order status transitions.
- Add end-to-end browser tests and deployment/CI configuration.

## Security notes

The API validates JWTs using Simple JWT and does not trust UI route guards as authorization. Development defaults are not production defaults: set a private `DJANGO_SECRET_KEY`, disable debug, restrict hosts/origins, configure HTTPS, and rotate any credentials previously present in source. Browser JWTs are stored in local storage, so production deployments should pair this with a robust XSS prevention strategy and evaluate an HttpOnly-cookie token architecture.


>>**Note:** This application was developed for learning purposes as part of my full-stack development journey. AI tools were used for assistance with the frontend theme and UI design.
