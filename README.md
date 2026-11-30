# AI-Powered Beauty AR Platform

Real-time virtual try-on, personalized beauty recommendations and salon booking. This is the implementation of the Dilla University B.Sc. Computer Science final project *"AI-Powered Beauty AR Platform: Real-Time Virtual Try-On, Personalized Beauty Recommendation, and Salon Booking"*.

| Layer | Technology | Folder |
|---|---|---|
| Front end | Next.js 14 (React, TypeScript), Tailwind CSS | `frontend/` |
| Computer vision | MediaPipe Face Landmarker (BlazeFace + Face Mesh, 468 landmarks), runs in the browser | `frontend/src/lib/ai` |
| AR rendering | Canvas 2D blending (lips, blush, eyeshadow, brows), Three.js / WebGL (glasses, earrings) | `frontend/src/lib/ar` |
| AI / ML | Face-shape MLP (8-64-32-5, 2,821 parameters) run with TensorFlow.js; ITA skin-tone estimator | `frontend/src/lib/ai`, `ml/` |
| Back end | Node.js, Express, JWT auth, zod validation | `backend/` |
| Database | PostgreSQL | `backend/src/db/schema.sql` |
| Storage | Cloudinary (optional), local `uploads/` folder otherwise | `backend/src/routes/uploads.js` |
| Model training | Python, scikit-learn, NumPy, Matplotlib | `ml/` |
| Testing | Jest + Supertest (API), Vitest (AI logic), pytest (ML) | `*/tests` |
| CI | GitHub Actions | `.github/workflows/ci.yml` |

Camera frames never leave the device. Only labels (face shape, skin-tone group) and look parameters (products, shades, intensity) go to the server, and only when a logged-in user saves them (NFR-03).

## Features (Report Table 3.4)

| ID | Feature | Where |
|---|---|---|
| FR-01/02 | Register, log in/out, reset password; roles Guest, User, Salon Owner, Admin | `/login`, `/register`, `/forgot-password` |
| FR-03–08 | Privacy notice, live camera, landmark tracking, lipstick/blush/eyeshadow with shade and intensity, brow styles, 3D glasses and earrings | `/try-on` |
| FR-09/10 | Photo upload fallback (processed on the device), snapshot capture and download | `/try-on` |
| FR-11–14 | Face shape (5 classes) with confidence, skin tone (6 ITA groups), recommendations, manual correction | `/try-on` → `/analysis` |
| FR-15–17 | Save looks, collections, share link (revocable) | `/looks`, `/share/[token]` |
| FR-18/19 | Catalog search/filter; admin add/edit/deactivate products | `/catalog`, `/admin` |
| FR-20 | Recommendation rule editor | `/admin` → Recommendation rules |
| FR-21/22 | Salon directory, profile with portfolio and prices, appointment request | `/salons`, `/salons/[id]` |
| FR-23/24 | Owner profile, services, portfolio; accept, decline or propose a new time | `/owner`, `/owner/appointments`, `/appointments` |
| FR-25 | Approve/suspend salons, manage users | `/admin` |

Other behaviour:
- Analysis follows the pseudocode in Fig. 4.11. It averages 15 valid frames, rejects frames with bad pose or lighting, and asks the user to confirm when confidence is below 55%.
- The app degrades gracefully. If the camera is denied it offers photo upload. If WebGL or the model fails it offers manual selection. If FPS drops below 20 it lowers render quality.
- Users, salon owners and admins receive in-app notifications for appointment events.

## Quick start (Docker)

```bash
docker compose up --build
docker compose exec api node src/db/seed.js   # demo data
```

Open http://localhost:3000. Every demo account uses the password `Password123!`:

| Role | E-mail |
|---|---|
| Registered user | `user@beautyar.et` |
| Salon owner | `owner@beautyar.et` (second owner: `owner2@beautyar.et`) |
| Administrator | `admin@beautyar.et` |

## Local development

Prerequisites: Node.js 20+, PostgreSQL 14+, Python 3.10+.

```bash
# 1. Database
docker run -d --name beauty-pg -e POSTGRES_USER=beauty -e POSTGRES_PASSWORD=beauty \
  -e POSTGRES_DB=beauty_ar -p 5432:5432 postgres:16-alpine

# 2. API (http://localhost:4000)
cd backend
cp .env.example .env
npm install
npm run seed          # creates the tables and loads the demo data
npm run dev

# 3. Web app (http://localhost:3000)
cd ../frontend
cp .env.example .env.local
npm install
npm run dev           # also copies the MediaPipe WASM and downloads the face model into public/mediapipe
```

The camera only works on `localhost` or over HTTPS, which is a browser rule.

## AI module (`ml/`)

```bash
cd ml
pip install -r requirements.txt
python -m beauty_ml.train          # trains, compares, evaluates and exports the model
pytest -q
```

- **Features F1–F8** (Report Table 3.2) are ratios and angles computed from Face Mesh landmarks. They are implemented identically in `ml/beauty_ml/features.py` and `frontend/src/lib/ai/features.ts`, and a shared fixture keeps the two in sync.
- **Models compared:** geometric rule baseline, logistic regression, SVM, random forest and MLP (64, 32). The data is split 70/15/15 by person, and class weights and light augmentation are applied to the training set only.
- **Export:** `artifacts/face_shape_mlp.json` holds the scaler and weights. It is copied to `frontend/public/models/` and loaded by TensorFlow.js.
- **Outputs:** `artifacts/metrics.json`, `confusion_matrix.png` and `confusion_matrix_baseline.png`.

> **Important: the bundled model is trained on synthetic data.** No labeled face dataset is included in this repository. To make the system runnable end to end, `beauty_ml/synthetic.py` generates faces by deforming MediaPipe's canonical face mesh according to the class definitions in Report Table 3.1. On that data the MLP reaches about 95% test accuracy, against about 80% for the geometric baseline. **These are not real-world results.** Before reporting accuracy in Part II, train on real landmarks:
>
> ```bash
> pip install -r requirements-extract.txt
> # labels.csv: image_path,label,person_id   (label = oval|round|square|heart|oblong)
> python -m beauty_ml.extract_features data/labels.csv data/features.csv
> python -m beauty_ml.train --features data/features.csv
> ```
>
> Only derived features are written. Raw photos are never copied, as the consent requirements in Report 3.2.1 demand.

Skin tone is estimated by sampling cheeks and forehead, applying a mild gray-world white balance, converting to CIELAB and computing ITA = atan((L* − 50) / b*). The result is mapped to the six groups of Del Bino & Bernerd (2013). Strong studio or flash lighting raises L* and can shift the result towards lighter groups. Validate the estimator on your labeled lighting samples (Report Table 3.3), and users can always correct the result manually.

## Testing

| Suite | Command | Covers |
|---|---|---|
| API | `cd backend && npm test` | Needs `TEST_DATABASE_URL`. Covers auth, roles, catalog, rules, looks, collections, sharing, salons, the appointment lifecycle and admin (19 tests). |
| Front-end AI logic | `cd frontend && npm test` | Feature parity with Python, ITA, analysis aggregation, head pose. |
| ML | `cd ml && pytest -q` | Feature invariance, person split, baseline, skin tone, training target (at least 75%), export parity with scikit-learn. |
| Lint and types | `npm run lint` in each JS package, plus `npm run typecheck` in `frontend` | |

## REST API summary

All routes are under `/api`. Protected routes need `Authorization: Bearer <token>`.

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/forgot-password`, `POST /auth/reset-password` |
| Catalog | `GET /products?q&category`, `GET /products/:id`; admin: `POST /products`, `PUT /products/:id`, `DELETE /products/:id` (deactivates) |
| Recommendations | `GET /recommendations?faceShape&skinTone`; admin: `GET/POST /rules`, `PUT/DELETE /rules/:id` |
| Analyses | `POST /analyses`, `GET /analyses`, `GET /analyses/latest`, `DELETE /analyses/:id` |
| Looks | `GET/POST /looks`, `GET/PUT/DELETE /looks/:id`, `POST/DELETE /looks/:id/share`, `GET /looks/shared/:token` (public) |
| Collections | `GET/POST /collections`, `PUT/DELETE /collections/:id`, `POST /collections/:id/looks`, `DELETE /collections/:id/looks/:lookId` |
| Salons | `GET /salons?q&serviceType&area`, `GET /salons/areas`, `GET /salons/:id`, `GET /salons/mine`, `POST /salons`, `PUT /salons/:id`, `POST/PUT/DELETE /salons/:id/services[/:serviceId]`, `POST/DELETE /salons/:id/portfolio[/:imageId]` |
| Appointments | `POST /appointments`, `GET /appointments/mine`, `GET /appointments/salon`, `PATCH /appointments/:id/respond` (accept, decline or reschedule), `PATCH /appointments/:id/accept-proposal`, `PATCH /appointments/:id/cancel` |
| Admin | `GET /admin/stats`, `GET /admin/users`, `PATCH /admin/users/:id`, `GET /admin/salons`, `PATCH /admin/salons/:id/status` |
| Other | `GET /notifications`, `PATCH /notifications/read-all`, `POST /uploads` (multipart field `image`) |

## Deployment (Report Fig. 4.6)

- **Front end on Vercel:** set the root directory to `frontend` and set `API_PROXY_TARGET` to the API's URL. The browser calls `/api` on the web origin and Next.js proxies the request. Alternatively, set `NEXT_PUBLIC_API_URL` to call the API directly.
- **API on Railway (or any Node host):** set the root directory to `backend`. Set `DATABASE_URL`, `DATABASE_SSL=true` for a managed database, a long random `JWT_SECRET`, `CORS_ORIGIN` and `FRONTEND_URL` to the Vercel URL, and optionally `CLOUDINARY_URL`. Tables are created automatically on start. Run `npm run seed` once for demo data.
- **Password reset e-mails:** no e-mail provider is configured. Outside production the reset link is returned in the API response and shown on the page. In production, connect an e-mail service in `backend/src/routes/auth.js`.

## Project structure

```
backend/   Express API, PostgreSQL schema, seed data, Jest tests
frontend/  Next.js app: try-on studio, analysis, catalog, looks, salons, owner and admin dashboards
ml/        Feature extraction, synthetic bootstrap data, baseline, training, export, pytest
```

## Out of scope (Report 1.5)

Payments, marketplace, creator economy, 3D hair simulation, smart-mirror or wearable integrations, and an LLM stylist chat.
