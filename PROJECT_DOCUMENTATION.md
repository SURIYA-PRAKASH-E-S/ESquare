# ES Shop — Academic Project Documentation

## Abstract

ES Shop is a full-stack e-commerce demonstration built with React and Django REST Framework. It provides public product discovery, customer registration and activation, JWT-based authentication, a shopping cart, Cash on Delivery checkout, order history, and staff management interfaces. The backend remains authoritative for access control, pricing, stock checks, and order persistence.

## 1. Introduction

Online storefronts connect product discovery with order processing and inventory management. This project implements those core flows as a browser application backed by a REST API and a relational database. It is designed as a demonstrable academic project and a foundation for further development, not as a fully deployed retail service.

## 2. Problem statement

A small store needs a consistent way to publish products, collect customer and shipping information, create orders, and prevent stock from being oversold. The application addresses this by separating the presentation layer from API and database responsibilities and requiring the server to validate order data.

## 3. Objectives

1. Build a responsive product browsing and checkout interface.
2. Provide account registration, activation, login, and profile management.
3. Use JWT authentication and staff permissions for protected operations.
4. Support COD order creation, order retrieval, and delivery status management.
5. Persist products, users, orders, order items, and shipping addresses in SQLite.
6. Document reproducible installation and verification steps.

## 4. Target audience

The application targets customers using the storefront, store staff managing catalog/orders/users, and students/evaluators reviewing a full-stack web application.

## 5. Modules and functionality

### Customer-facing modules

- Product listing and product details.
- Registration with email activation and JWT login.
- Redux-backed shopping cart with browser persistence.
- Shipping form and COD payment selection.
- Order confirmation, customer order history, and order details.
- Customer profile update.

### Staff modules

- Product create, read, update, and delete.
- Product image upload with image validation and a 5 MB upload limit.
- Order list and delivery-status update.
- User list, account update, admin-role change, and deletion.

### Known module gaps

Review entities exist in the database, but no complete review API or interface is implemented. No external payment gateway, product search, or pagination is included.

## 6. Technology stack

| Concern | Technology |
|---|---|
| User interface | React 19, React Bootstrap, Bootstrap 5 |
| Routing | React Router |
| Client state | Redux / Redux Thunk |
| HTTP | Axios |
| API | Python 3.10+, Django 5.2, Django REST Framework |
| Authentication | Simple JWT |
| Database | SQLite |
| Image handling | Pillow |
| Email | Django SMTP backend when configured; console backend otherwise |

## 7. System architecture

```mermaid
flowchart TB
  subgraph Client
    Pages[React screens and components]
    State[Redux actions and reducers]
    Pages <--> State
  end
  State -->|JSON, multipart uploads, JWT Bearer header| REST[Django REST API]
  REST --> Auth[User authentication and staff permissions]
  REST --> Models[Django models and serializers]
  Models --> DB[(SQLite)]
  REST --> Images[Media image storage]
  REST --> Email[Activation email]
```

The React client communicates with the API using relative `/api/` paths. During development, the frontend development server proxies API requests to Django. Django serializers shape model data for API responses; API views enforce endpoint permissions and application rules.

## 8. Database structure

| Entity | Purpose and relationships |
|---|---|
| User | Django account; may create products and owns orders |
| Product | Catalog information, price, image, and available stock |
| Order | Customer order, payment/delivery state, totals, timestamp |
| OrderItem | Product snapshot, ordered quantity, and purchase-time price; belongs to an order |
| ShippingAddress | One-to-one shipping destination for an order |
| Review | Product/customer review record; API workflow not implemented |

SQLite data is stored in `backend/ecommerce/project/db.sqlite3`. Existing database records must be backed up and preserved; migrations should be run without deleting the database or resetting migration history.

## 9. Authentication and authorization

Registration creates an inactive account and sends an activation link. After activation, Simple JWT authenticates login and returns access/refresh tokens alongside the user summary. Protected frontend pages redirect unauthenticated users, while the API independently applies `IsAuthenticated` or `IsAdminUser`. Customers can retrieve their own profile and orders; staff-only operations include product management, user administration, order listing/delivery updates, and image uploads.

## 10. API and CRUD operations

The API exposes public product reads and registration/login, authenticated profile and order operations, and staff-protected administrative operations. Product CRUD is implemented through list/detail and staff create/update/delete endpoints. User operations include registration, self-profile update, and staff account administration. Orders support customer creation and reading, staff listing and delivery updates. Order items are created and read as part of order workflows.

## 11. COD checkout workflow

1. The client submits line-item product IDs and quantities plus shipping details.
2. The API validates the input, accepts only Cash on Delivery, fetches current products, and checks their prices and stock.
3. The server computes subtotal, 3% tax, ₹50 shipping for totals up to ₹10,000, and free shipping above that threshold.
4. The order, shipping address, order items, and stock decrements execute in one transaction. If an inventory update fails, the transaction rolls back.
5. The server returns the persisted order; customers can later request their own order history and details.

Frontend-submitted item prices, tax, shipping, and total are ignored when calculating stored values.

## 12. Installation and execution

### Backend (PowerShell)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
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

### Frontend (second terminal)

```powershell
cd frontend\app
npm ci
npm start
```

The UI runs on `http://localhost:3000`; Django runs on `http://127.0.0.1:8000`. Local activation emails are printed to the backend console unless SMTP credentials are set through environment variables. Production runs require `DJANGO_DEBUG=False`, a private `DJANGO_SECRET_KEY`, restricted allowed hosts and CORS origins, SMTP configuration as needed, HTTPS, and a production media-serving configuration.

The setup commands save a random development key in the current Windows user's environment and reuse it across restarts. Changing the key invalidates existing JWTs; users must sign in again after the frontend clears a stale session.

## 13. Testing and verification

From `backend/ecommerce/project`:

```powershell
python manage.py test
python manage.py makemigrations --check --dry-run
```

From `frontend/app`:

```powershell
npm test -- --watchAll=false
npm run build
```

Backend tests cover registration/activation, JWT login and rejection of invalid credentials, product access and staff permissions, user privacy boundaries, server-calculated order totals, stock handling, and order history/detail access.

## 14. Challenges and solutions

- **Maintaining trusted totals:** Checkout calculation moved to the backend using database product prices.
- **Inventory consistency:** Order creation and conditional stock decrements use a database transaction.
- **Role security:** Staff permissions are enforced server-side for administrative APIs.
- **Cross-origin setup:** CORS origins are explicit configuration rather than globally permissive.
- **Client/server integration:** Admin upload, delivery-status, route, and API error contracts are aligned.

## 15. Limitations

This is a demo application using SQLite and local media storage. It does not provide online payments, a complete reviews workflow, rate limiting, a token-refresh UI, production monitoring, or deployment automation. JWT access tokens are stored in browser local storage. Production use requires further security hardening, HTTPS, operational backups, and appropriate database/media infrastructure.

## 16. Future enhancements

- Deploy using PostgreSQL and managed object storage for images.
- Add refresh-token handling, safer browser token storage, API throttling, and security monitoring.
- Implement reviews, product search, filtering, pagination, and order cancellation/refund policy.
- Add end-to-end tests, CI checks, deployment manifests, and accessibility review.
