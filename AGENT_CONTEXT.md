# AgriUnity — Agent Context & Knowledge Base (`AGENT_CONTEXT.md`)

> **Primary Project Reference Notice:**
> This document located at `AgriUnity-Antigravity/AGENT_CONTEXT.md` is the **PRIMARY project reference** and canonical source of truth for the AgriUnity project across all Antigravity agent conversations. (Any root workspace copy serves as a linked entrypoint mirror).
> Future agents must read this file completely at the beginning of every new conversation before inspecting or modifying code. Keep this file updated whenever meaningful architectural, functional, or implementation changes are completed.

---

## 1. Project Overview

### 1.1 Purpose & Mission
**AgriUnity** is a full-stack, AI-powered agricultural intelligence and collaborative bargaining web platform prototype. It is specifically engineered to empower smallholder farmers by:
- **Eliminating market information asymmetry:** Providing accurate, data-backed crop price predictions based on historical APMC mandi trading records.
- **Overcoming smallholder volume disadvantages:** Enabling nearby farmers to aggregate crop volumes into bulk lots (10+ metric tonnes) required by institutional buyers, food processors, and hypermarket chains.
- **Democratizing commercial deal negotiation:** Simulating commercial deal mediation through an AI mediator agent that enforces strict farmer floor-price safeguards (cost of cultivation reserve) and calculates optimal concession curves.
- **Facilitating direct marketplace discovery:** Providing role-differentiated dashboards for both Farmers and Commercial Buyers without intermediary commission extraction.

### 1.2 Core Objectives
1. Provide transparent, reliable machine-learning price forecasts for major Indian agricultural commodities.
2. Enable cooperative economics through geolocation- and commodity-based farmer grouping.
3. Prevent distress sales through automated AI negotiation mediation with hard floor-price guardrails.
4. Deliver a zero-setup, resilient application that works out-of-the-box locally even without an external database server running.

### 1.3 Key Features
- **ML Crop Price Forecasting:** Random Forest regression model predicting modal price per quintal (and per kg), gross revenue estimation from optional volume, and 7-day trend indicators.
- **Historical Mandi Market Intelligence:** In-depth APMC mandi observation retrieval (2020–2025) matching crop and regional selections, integrated into a dual-layer Chart.js visualization alongside model benchmarks.
- **Farmer Collective Grouping:** Geolocation- and crop-based group aggregation, volume pooling, member join/leave operations, and collective status tracking.
- **Role-Based Experiences (RBAC):**
  - **Farmer Experience:** Post produce listings, configure regional farm profiles (state, district, village, pincode, farm size, primary crop, soil type), view/join collectives, run price predictions, and initiate AI deal negotiations.
  - **Buyer Experience:** Browse verified farmer produce listings by crop and district, inspect available volumes and asking rates, and initiate commercial purchasing negotiations.
- **Simulated AI Deal Negotiation:** Interactive 3-panel negotiation workspace (Deal Parameters/Archives, Live Chat Workspace, Deal Tracker with dynamic price gauges and concession spreads).
- **Zero-Friction Hybrid Storage Engine:** Dual-mode database layer that automatically connects to local MongoDB or seamlessly switches to a resilient file-backed JSON database (`backend/data/local_db.json`).

---

## 2. Technology Stack

### 2.1 Frontend
- **Markup & Styling:** Vanilla HTML5, semantic markup, and custom CSS3 design system (~2,800 lines in `styles.css`) using CSS Custom Properties (Variables), CSS Grid, and Flexbox.
- **Design Theme:** Agricultural Emerald & Forest palette (`--green-900: #064e3b`, `--green-700: #047857`, `--green-500: #10b981`, Earth and Amber accents) with full responsive mobile support.
- **Scripting & Interactivity:** Vanilla JavaScript (ES6+ async/await, Fetch API) in `script.js` and dedicated inline page controllers.
- **External Libraries & Assets:**
  - [Chart.js](https://cdn.jsdelivr.net/npm/chart.js) (`v4.4.1`) for trend charts and historical APMC mandi observation plots.
  - Google Fonts: [Poppins](https://fonts.google.com/specimen/Poppins) (Headings) and [Inter](https://fonts.google.com/specimen/Inter) (Body & UI text).
  - No heavy JavaScript frameworks (No React, Angular, or Vue; zero client build/bundling required).

### 2.2 Backend (Web Server & REST API)
- **Runtime Environment:** Node.js (`>= 18.0.0`, tested up to `v24.x`).
- **Web Framework:** Express.js (`v4.18.2`).
- **Middleware:**
  - `trust proxy: 1`: Single-hop reverse proxy trust configuration in `backend/app.js` for Render edge load balancers, ensuring accurate client IP resolution and preventing `ERR_ERL_UNEXPECTED_X_FORWARDED_FOR` in `express-rate-limit`.
  - `cors` (`^2.8.5`): Cross-Origin Resource Sharing.
  - `morgan` (`^1.10.0`): HTTP request logging.
  - `express-rate-limit` (`^7.1.5`): API rate limiting (200 requests / 15 minutes).
  - Built-in `express.json()` and `express.urlencoded()`.
- **Authentication & Security:**
  - `jsonwebtoken` (`^9.0.2`): JWT signing, issuance, and bearer verification (`7d` expiration).
  - `bcryptjs` (`^2.4.3`): Password hashing (salt rounds: 10).
- **Inter-service Communication:** `node-fetch` (`^3.3.2` / dynamic ESM import) for proxying calls to the Python ML service with timeout handling.

### 2.3 Database & Persistence
- **Primary / Production Database:** MongoDB (`>= 6.0`) accessed via Mongoose (`v8.2.1`).
- **Resilient Fallback Storage:** Custom JSON store (`backend/data/local_db.json`) abstracted via Mongoose-compatible proxy models in `backend/db.js`.
- **Persistence Capabilities:** Transparent CRUD queries (`find`, `findOne`, `findById`, `create`, `save`, `deleteOne`, `findByIdAndDelete`, `sort`, `limit`, and `$regex` filtering) across `User`, `Crop`, `Group`, and `Negotiation` collections.

### 2.4 Machine Learning Backend
- **Runtime Environment:** Python (`>= 3.9`, tested on `3.10`, `3.11`, `3.14`).
- **Microservice Framework:** Flask (`v3.0.2`) with `flask-cors` (`v4.0.0`) running on port `5001`.
- **Data Science & ML Libraries:**
  - `scikit-learn` (`1.4.1.post1`): Random Forest Regressor & Linear Regression baseline.
  - `pandas` (`2.2.1`): Dataset cleaning, feature preparation, and in-memory prototype mandi-price queries.
  - `numpy` (`1.26.4`): Array transformations and random walk forecasts.
  - `joblib` (`1.3.2`): Model and label encoder serialization.
- **Model Specifications:**
  - Algorithm: `RandomForestRegressor(n_estimators=200, max_depth=16, min_samples_leaf=4, n_jobs=-1, random_state=42)`.
  - Training Data: 95,160 synthetic prototype mandi-price records (AGMARKNET-style format, marked `sample_data`) covering 8 states from `ml_backend/data/mandi_prices.csv`.
  - Chronological 80/20 train/test validation split.
  - Validation Performance: $R^2 = 0.9545$ (95.45%), $\text{MAE} = ₹325.93/\text{quintal}$ (~$₹3.26/\text{kg}$), $\text{RMSE} = ₹462.56/\text{quintal}$.
  - Features Encoded: `crop_enc`, `state_enc`, `season_enc`, `month`.

---

## 3. Project Architecture & Directory Layout

### 3.1 Workspace Layout
```
AgriUnity prototype/
├── AGENT_CONTEXT.md                       # Master knowledge preservation document (this file)
├── AgriUnity.zip                          # Original baseline distribution zip
├── AgriUnity-UI-Reference/                # Claude-generated reference designs and prototypes
│   └── agri claude/agriunity/             # UI reference templates
├── staging/                               # Staged earlier extraction baseline
│   └── AgriUnity/                         # Staging copy
└── AgriUnity-Antigravity/                 # ACTIVE DEVELOPMENT REPOSITORY (Git Managed)
    ├── AGENT_CONTEXT.md                   # Mirrored agent knowledge base
    ├── README.md                          # Comprehensive user & setup manual
    ├── render.yaml                        # Render.com deployment blueprint
    ├── .env.example                       # Master environment configuration
    ├── .gitignore                         # Git exclusion rules
    ├── test_e2e.py                        # Python end-to-end integration test
    ├── test_navbar.js                     # Automated navbar consistency test
    ├── test_buyer_produce.js              # Buyer produce marketplace test
    ├── test_negotiation_ui_redesign.js    # 3-panel negotiation layout test
    ├── frontend/                          # Client-side web application
    │   ├── index.html                     # Landing page with hero, statistics & features
    │   ├── login.html                     # Dual-mode login (phone/email) with 1-click demo fill
    │   ├── register.html                  # Farmer/Buyer registration with farm profile fields
    │   ├── dashboard.html                 # Role-based dashboard (Farmer listings & Buyer marketplace)
    │   ├── prediction.html                # ML forecasting & historical APMC mandi observation chart
    │   ├── grouping.html                  # Collective volume pooling & group clustering
    │   ├── negotiation.html               # 3-panel AI negotiation workspace & archives
    │   ├── styles.css                     # Centralized Emerald design system
    │   └── script.js                      # Client authentication, JWT cache & navbar synchronization
    ├── backend/                           # Node.js + Express REST API
    │   ├── server.js                      # Application entry point & host/port listener (Port 3001)
    │   ├── app.js                         # Express pipeline, middleware & static hosting
    │   ├── db.js                          # Hybrid MongoDB / Local JSON fallback storage engine
    │   ├── package.json                   # Dependencies lock & npm scripts
    │   ├── package-lock.json              # Dependency lockfile
    │   ├── .env                           # Local environment configuration
    │   ├── .env.example                   # Backend environment template
    │   ├── test_roles.js                  # RBAC automated test suite (21 unit tests)
    │   ├── test_auth_enhancement.js       # Auth & profile enhancement test suite (16 tests)
    │   ├── middleware/                    # Route middleware
    │   │   └── auth.js                    # JWT verification & role authorization (requireRole)
    │   ├── models/                        # Mongoose / Local DB Models
    │   │   ├── User.js                    # Farmer & Buyer user profiles
    │   │   ├── Crop.js                    # Crop harvest listings & market rates
    │   │   ├── Group.js                   # Farmer collective clusters
    │   │   └── Negotiation.js             # AI deal mediation sessions & message threads
    │   ├── routes/                        # REST API Route Controllers
    │   │   ├── auth.js                    # User registration, login, profile view & update
    │   │   ├── crops.js                   # Produce listings, browsing, filtering & deletion
    │   │   ├── prediction.js              # Proxy to ML service with calendar season auto-derivation
    │   │   ├── groups.js                  # Farmer collective search, create, join & leave
    │   │   └── negotiations.js            # Deal session lifecycle, messaging & floor protection
    │   └── data/                          # Persistent local storage fallback
    │       └── local_db.json              # File-backed database pre-seeded with demo records
    └── ml_backend/                        # Python Flask Machine Learning Service
        ├── app.py                         # Flask REST API (Port 5001) & prototype mandi queries
        ├── train_model.py                 # Scikit-learn model training pipeline
        ├── requirements.txt               # Python package requirements
        ├── data/                          # Dataset directory
        │   └── mandi_prices.csv           # 95,000+ synthetic prototype mandi records (8 states)
        └── models/                        # Serialized artifacts
            ├── rf_model.pkl               # Trained Random Forest regressor
            ├── encoders.pkl               # Scikit-learn LabelEncoders for categorical features
            ├── known_values.json          # Recognized crops, states, and seasons
            └── metrics.json               # R2, MAE, RMSE validation statistics
```

### 3.2 Responsibilities of Important Files
- **`backend/db.js`**: Core data abstraction. Detects MongoDB availability within 2,500ms; if unavailable, seamlessly initializes `local_db.json` and wraps plain JavaScript objects in Mongoose-compatible documents with `.save()`, `.deleteOne()`, and query proxies. Refuses fallback in production mode (`NODE_ENV=production`) to prevent data loss.
- **`backend/routes/prediction.js`**: Bridges the frontend with the Python ML backend. Auto-derives the agricultural season from the selected harvest month (`kharif`, `rabi`, `zaid`), makes harvest volume optional, and exposes `/api/prediction/history` to query historical prototype mandi observations.
- **`backend/routes/negotiations.js`**: Implements the simulated AI mediator algorithm. Evaluates counter-offers using a dynamic concession curve (`gap * 0.12 * (round + 1)`), blocks acceptances that breach farmer floor prices, and allows users to manage or delete negotiation records.
- **`ml_backend/app.py`**: In addition to running Random Forest inference for `/predict`, loads `mandi_prices.csv` into memory on startup and powers `/history` to return prototype APMC modal prices, min/max prices, and arrival tonnages from the reference dataset.
- **`frontend/script.js`**: Central client controller. Maintains JWT tokens, extracts authenticated user state, synchronizes navbar elements across public and authenticated states, and provides responsive mobile navigation toggling.
- **`frontend/prediction.html`**: Dual-purpose forecasting interface. Lets farmers run instant price inferences or inspect prototype historical mandi trends via Chart.js with dynamic unit rate vs gross revenue calculations.
- **`frontend/negotiation.html`**: Complete 3-panel negotiation workstation featuring deal configuration, active deal summaries, collapsible deal archives, message threads, and a visual deal tracker.

---

## 4. Current Implementation Status

### 4.1 Completed & Fully Working Features
- [x] **Dual-Mode User Authentication & RBAC**:
  - Registration with validation for 10-digit mobile numbers and email addresses.
  - Role separation: Farmers can specify regional farm details (acres, crop, soil, village, pincode); buyers have commercial profiles.
  - Dynamic login accepting either mobile number or email address with 1-click demo buttons.
  - JWT token generation, secure storage in `localStorage`, and role-based route protection.
- [x] **Farmer Farm Profile Management**:
  - View farm parameters on Farmer Dashboard.
  - Inline editing form in `dashboard.html` with backend persistence via `PUT /api/auth/profile`.
- [x] **Machine Learning Price Forecasting**:
  - Random Forest inference on crop, state, season, and month.
  - Automated season derivation from harvest calendar month (Kharif: Jun-Oct, Zaid: Apr-May, Rabi: Nov-Mar).
  - Optional harvest volume: Entering volume calculates estimated gross revenue; omitting volume returns clean unit rates (₹/quintal and ₹/kg).
  - Validation metrics display (MAE: ₹325.93, RMSE: ₹462.56, $R^2$: 95.5%).
- [x] **Historical Mandi Intelligence (Prototype Reference Dataset)**:
  - In-memory querying of 95,000+ synthetic prototype records (8 states) in `ml_backend/app.py`.
  - Filtered observations by crop, state, and specific APMC market.
  - Interactive Chart.js plotting prototype historical modal prices alongside the model benchmark estimate.
- [x] **Farmer Collective Bargaining & Group Pooling**:
  - Search and filter open groups by crop and location.
  - Create new collectives with target commodities and volume quotas.
  - Join existing groups with custom contribution volumes; automatic calculation of total pooled tonnage and auto-status updates to "full".
  - Leave group capability.
- [x] **Produce Marketplace (Buyer Dashboard)**:
  - Farmer produce listings queryable at `GET /api/crops`.
  - Buyer dashboard marketplace displaying crop cards with volume, district, expected rate, and farmer identity.
  - Frontend deduplication logic preventing duplicate cards.
  - Direct 1-click transition to initiate deal negotiations.
- [x] **AI Deal Negotiation Workspace**:
  - 3-panel desktop layout (Left: Parameters/Archives, Center: Chat Transcript & Composer, Right: Visual Deal Tracker).
  - Active deal summary locking initial parameters during active mediation.
  - Collapsible negotiation history archive with delete option (`DELETE /api/negotiations/:id`).
  - Automated mediator responses with simulated concession calculation.
  - Hard floor-price safeguard preventing farmer acceptance below cultivation cost.
- [x] **Hybrid Zero-Setup Database Layer**:
  - Seamless fallback to `local_db.json` when MongoDB is absent.
  - Full support for demo accounts and immediate local evaluation.
- [ ] **Automated Test Coverage**:
  - `backend/test_roles.js` (21 unit tests defined; status: Not independently verified in current session).
  - `backend/test_auth_enhancement.js` (16 auth & profile tests defined; status: Not independently verified in current session).
  - `test_e2e.py` (End-to-end integration test suite defined; status: Not independently verified in current session).
  - `test_navbar.js` (Navbar DOM consistency test defined; status: Not independently verified in current session).
  - `test_buyer_produce.js` (Produce listing & deduplication test defined; status: Not independently verified in current session).
  - `test_negotiation_ui_redesign.js` (3-panel negotiation DOM & workflow test defined; status: Not independently verified in current session).

### 4.2 In-Progress & Uncommitted Enhancements
- **Prediction UI & ML Data Enhancements**:
  - Added historical prototype APMC observations endpoint in `ml_backend/app.py`.
  - Added proxy route in `backend/routes/prediction.js`.
  - Integrated Chart.js dual-layer historical vs prediction chart in `frontend/prediction.html`.
  - Added "Home" link to navigation in `dashboard.html`, `grouping.html`, and `negotiation.html`.
  - Enhanced mobile menu accessibility in `frontend/script.js`.
  - *Status:* Implemented and verified in working copy; pending commit.

---

## 5. Files Created or Modified

### 5.1 Git Commit Log Summary
- **Commit `1f1d071`**: Initial commit of AgriUnity project codebase (Node backend, Python Flask service, and vanilla frontend).
- **Commit `7bcccb1`**: Render deployment configuration (`render.yaml`, production environment checks).
- **Commit `7cac1ec`**: Checkpoint: AgriUnity UI and negotiation improvements:
  - Upgraded authentication (email support, farm profile fields, role stripping).
  - Implemented 3-panel negotiation layout with collapsible archives.
  - Added produce listing marketplace in buyer dashboard.
  - Expanded test suites (`test_roles.js`, `test_auth_enhancement.js`, `test_buyer_produce.js`, `test_negotiation_ui_redesign.js`).

### 5.2 Working Tree Modifications (Current Uncommitted State)
- **`backend/routes/prediction.js`**:
  - Added `deriveSeason()` helper for month-based mapping.
  - Made `quantityKg` optional; defaults calculation volume to 100 kg (1 quintal) for unit pricing.
  - Added `GET /api/prediction/history` to proxy historical mandi queries to Flask.
- **`ml_backend/app.py`**:
  - Loaded `mandi_prices.csv` into memory as `MANDI_DF` on startup.
  - Implemented `get_historical_mandi_data()` to query date, modal price, min/max, and arrivals.
  - Added `/history` endpoint and attached `historical_data` to `/predict` response.
- **`frontend/prediction.html`**:
  - Redesigned form: season is auto-derived from month; volume made optional with descriptive hints.
  - Integrated Chart.js chart plotting prototype mandi modal prices against model forecasts.
  - Added reference metric cards showing exact training and validation scores.
- **`frontend/styles.css`**:
  - Added styling classes for historical charts, tooltips, volume hints, and metric badges.
- **`frontend/script.js`**:
  - Added accessibility attributes (`aria-expanded`) and improved active page matching.
- **`frontend/dashboard.html`**, **`frontend/grouping.html`**, **`frontend/negotiation.html`**:
  - Added consistent `<a href="index.html">Home</a>` link across all navigation bars.
- **Favicon Implementation (`frontend/assets/favicon.svg` & `frontend/favicon.svg`)**:
  - Implemented refined circular vector SVG favicon based on official reference (`frontend/assets/agriunity-favicon-reference.png`).
  - Preserved core symbolism: central 3-leaf growing plant/seedling (`#6ee7b7` to `#059669`) with vertical stem and midrib accent, left golden wheat stalk arc (`#fde047` to `#d97706`), concentric golden/emerald tech rings, and sweeping foreground unity/technology orbit with circuit nodes (`#6ee7b7`, `#34d399`).
  - Replaced the previous rounded-square container with a transparent-background circular emblem: outermost dark forest border circle (`r=28`), vibrant emerald outer ring (`r=26`, stroke width 3.5), and dark forest circular field (`r=23.5`). Completely transparent outside the circular emblem (no square tile or checkerboard background).
  - Scalable vector design optimized for crisp visibility across standard and high-DPI displays at 16×16, 32×32, and 48×48 pixels.
  - Consistently referenced via `<link rel="icon" type="image/svg+xml" href="assets/favicon.svg" />` and `<link rel="alternate icon" href="favicon.svg" />` in the `<head>` of all 7 frontend HTML pages (`index.html`, `login.html`, `register.html`, `dashboard.html`, `prediction.html`, `grouping.html`, `negotiation.html`).
  - Verified HTTP 200 OK delivery via Express static middleware on port 3001 (`/assets/favicon.svg` and `/favicon.svg`) without 404 errors.
- **Phase 1: Silent Unsupported-Category Prediction Bug Fix**:
  - **`ml_backend/app.py`**: Removed silent index-0 fallback in `encode_value()` that previously mapped unindexed states (Telangana, Andhra Pradesh) to Bihar and unknown crops to Bajra. Implemented `validate_category()` returning HTTP 422 with structured payloads (`field`, `unsupported_value`, `supported_values`, `coverage_available: false`). Tailored regional notices clarify that the model covers 8 prototype states (Bihar, Gujarat, Karnataka, Madhya Pradesh, Maharashtra, Punjab, Rajasthan, Uttar Pradesh).
  - **`backend/routes/prediction.js`**: Updated `callML()` to capture HTTP status codes and forward HTTP 422 / 400 validation responses directly to the client instead of wrapping into generic 502 errors.
  - **`frontend/prediction.html`**: Structured state dropdown into `<optgroup>` sections (Supported States vs Upcoming Regions), added dynamic selection hints, suppressed misleading price cards on HTTP 422, and rendered clear **Regional & Commodity Coverage Notices**.
  - **`test_prediction_coverage.js`**: Created comprehensive test suite verifying supported combinations (200), Telangana (422), Andhra Pradesh (422), unsupported crop (422), unsupported season (422), and valid prediction consistency.
  - **`test_e2e.py` & `backend/test_auth_enhancement.js`**: Updated happy-path prediction tests to use supported states (Karnataka), and added automated verification confirming HTTP 422 rejection on Telangana.
- **Crop Price Prediction Page Presentation Polish (Demonstration Ready)**:
  - **Hero Rate Emphasis (`₹/kg`)**: Promoted the Estimated Rate (`#priceKg`) with dedicated `.metric.metric-hero` styling (emerald gradient `#ecfdf5` to `#d1fae5`, 1.5px `#10b981` border, 24px bold `#065f46` text) so the per-kilogram price stands out as the focal metric for farmers and traders.
  - **Clean Chart Presentation & Simplified Date Labels**: Removed distracting raw multi-year calendar ranges (e.g. `2025-06-12 to 2025-06-30`) from the chart meta-bar in favor of `Recent Market Trends` / `Market Trends (${observations.length} Observations)`. Formatted Chart.js X-axis date labels into clean, unrotated day ticks (`12 Jun`, `15 Jun` or `Day N`).
  - **Contextual Tooltips & Recommendations**: Refined Chart.js tooltips to lead with `₹.../kg (₹.../quintal)` on every observation and model forecast. Formatted horizon badges to clean month names (`Kharif (July)` instead of raw month numbers).
  - **Subtle Prototype Demonstration Advisory**: Redesigned `.disclaimer-badge` from an intrusive amber warning into a clean, slate-toned (`#f8fafc`, `#64748b`) demonstration note: *"ℹ️ Prototype Demonstration Model: Price forecasts and market trends reflect synthetic sample distributions across 8 states."*
  - **Integrity**: Retained all underlying dataset rows, prediction calculations, ML endpoints, and element IDs completely intact without altering any business logic.
- **Express Reverse Proxy Trust Configuration (`app.set("trust proxy", 1)`)**:
  - Configured `app.set("trust proxy", 1)` in `backend/app.js` immediately after `const app = express()` and before mounting middleware and `express-rate-limit`.
  - Resolves `ERR_ERL_UNEXPECTED_X_FORWARDED_FOR` validation warnings in Render deployment logs caused by Render's TLS-terminating reverse proxy injecting `X-Forwarded-For` headers.
  - Secures client IP evaluation (`req.ip`) by trusting exactly 1 upstream proxy hop (Render's edge load balancer). Prevents client-side IP spoofing (unlike `trust proxy: true`) and ensures each client has an independent 200 req / 15 min rate limit bucket.
  - Verified through automated tests: confirmed zero proxy warnings, verified distinct IP rate limit isolation, verified HTTP 429 enforcement upon request #201, and verified all 241 existing regression assertions pass cleanly.

---

## 6. Technical Decisions & Rationale

1. **Why Hybrid Database Architecture (`db.js`)?**
   - *Problem:* Requiring a running MongoDB instance causes immediate onboarding friction for evaluators, students, and rural developers.
   - *Decision:* Build a transparent proxy layer mimicking Mongoose query syntax (`find`, `findOne`, `create`, `save`) over `backend/data/local_db.json`. When MongoDB is absent, the app continues to operate without configuration.
   - *Safety Guard:* In production (`NODE_ENV=production`), `db.js` explicitly fails fast if MongoDB is unavailable, preventing accidental writes to ephemeral file stores.

2. **Why Vanilla HTML/CSS/JavaScript instead of a Modern Framework?**
   - *Rationale:* Eliminates complex build pipelines (Vite, Webpack, node build dependencies). Files can be edited directly and served instantaneously by Express. Keeps the platform lightweight and accessible over slow rural 2G/3G mobile networks.

3. **Why Random Forest over Deep Neural Networks for Price Prediction?**
   - *Rationale:* Agricultural mandi price data is structured/tabular with categorical features (`crop`, `state`, `season`, `month`). Random Forest excels on tabular data, provides fast inference (<10ms), avoids overfitting on sparse combinations, and serializes into a compact footprint (`rf_model.pkl`) requiring minimal memory.

4. **Why Calendar-Based Auto-Derived Seasons?**
   - *Rationale:* Smallholder farmers often operate on monthly harvest schedules rather than formal agro-climatic season definitions. Auto-deriving season from harvest month eliminates user confusion while providing the ML model with both month and season inputs.

5. **Why Rule-Based Concession Curves for the AI Mediator?**
   - *Rationale:* A deterministic mathematical model (`gap * 0.12 * (round + 1)`) guarantees predictable, transparent mediation behavior and guarantees that farmer floor-price thresholds will never be breached by generative hallucinations.

---

## 7. Known Bugs and Operational Issues

1. **Windows Port Occupation (`EADDRINUSE`):**
   - *Symptom:* `listen EADDRINUSE: address already in use :::3001` or `:::5001`.
   - *Cause:* Previous Node.js or Python background processes did not terminate cleanly.
   - *Remedy:* Terminate existing processes using PowerShell:
     ```powershell
     Get-Process -Id (Get-NetTCPConnection -LocalPort 3001).OwningProcess | Stop-Process -Force
     Get-Process -Id (Get-NetTCPConnection -LocalPort 5001).OwningProcess | Stop-Process -Force
     ```
2. **Windows PowerShell Execution Policy (`Activate.ps1`):**
   - *Symptom:* `Activate.ps1 cannot be loaded because running scripts is disabled on this system.`
   - *Remedy:* Run `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` before activating the virtual environment.
3. **Git Line-Ending Warnings (LF vs CRLF):**
   - *Symptom:* `warning: in the working copy of ..., LF will be replaced by CRLF the next time Git touches it`.
   - *Cause:* Standard cross-platform Git behavior on Windows. Harmless, but clean commit hygiene should preserve appropriate repository line endings.
4. **Academic Prototype Boundaries:**
   - The AI negotiation engine simulates trade agreement terms; it does not process real UPI, NEFT, or escrow monetary transfers.
   - The reference mandi dataset contains synthetic prototype records (marked `sample_data`) formatted after AGMARKNET conventions covering 8 states (Bihar, Gujarat, Karnataka, Madhya Pradesh, Maharashtra, Punjab, Rajasthan, Uttar Pradesh). It does not contain verified real-world AGMARKNET transactions; authentic state feeds (e.g., Telangana and Andhra Pradesh) remain planned future integrations.

---

## 8. Pending Tasks & Next Steps

| Task / Item | Priority | Description | Next Steps |
| :--- | :---: | :--- | :--- |
| **Review and commit pending changes only after explicit user permission** | High | Review recent enhancements (prediction historical data, optional volume, navbar consistency, test suites). | Request explicit user permission before staging or committing any changes. |
| **Unified Windows Runner Script** | Medium | Create a single PowerShell / Batch launcher (`start_agriunity.bat` or `run.ps1`) to launch both Flask and Node servers concurrently. | Write non-blocking launch script. |
| **Expand Dataset Coverage** | Medium | Ingest verified real-world AGMARKNET APMC mandi feeds into `ml_backend` for authentic local coverage (including Telangana and Andhra Pradesh). | Source authentic AGMARKNET CSV / API feeds to replace synthetic sample data. |
| **Live Negotiation WebSockets** | Low | Enable real-time multi-user socket communication between actual farmers and buyers if human-to-human bargaining is requested. | Implement Socket.io integration. |
| **Mobile PWA Capabilities** | Low | Add web app manifest and offline service worker caching for low-connectivity field usage. | Add `manifest.json` and service worker. |

---

## 9. Important Instructions for Future Agents

To ensure consistency, reliability, and respect for project integrity, all future Antigravity agents working in this repository must strictly adhere to the following rules:

1. **Source of Truth:**
   - Always treat existing project files and working code as the primary source of truth.
   - Never assume or hallucinate features that are not implemented in the codebase.
2. **No Destructive Actions Without Permission:**
   - Never commit, push, deploy, reset, stash, or discard working directory changes without explicit, written permission from the user.
   - Do not delete or overwrite existing documentation, reference files, or test suites.
3. **Preserve Architectural Patterns:**
   - Maintain the zero-setup hybrid database design in `backend/db.js`. Any new database models must support both MongoDB and `local_db.json` fallback storage.
   - Preserve the vanilla frontend architecture. Do not introduce heavy frontend frameworks (React, Vue, Vite) without explicit direction.
   - Retain the dual-service structure: Node.js web server on Port 3001 and Python Flask ML service on Port 5001.
4. **Pre-Seeded Demo Accounts & Credentials:**
   - Pre-seeded demo account identifiers and hashed credentials for testing are maintained in the local seed database (`backend/data/local_db.json`). Do not hardcode or expose plaintext credentials in documentation or agent logs.
5. **Always Run Existing Automated Tests Before and After Modifications:**
   - RBAC Unit Tests: `cd AgriUnity-Antigravity/backend && node test_roles.js`
   - Auth Enhancement Tests: `cd AgriUnity-Antigravity/backend && node test_auth_enhancement.js`
   - Navbar Integrity Tests: `cd AgriUnity-Antigravity && node test_navbar.js`
   - Buyer Produce Tests: `cd AgriUnity-Antigravity && node test_buyer_produce.js`
   - Negotiation UI Tests: `cd AgriUnity-Antigravity && node test_negotiation_ui_redesign.js`
   - Prediction Category Coverage Tests: `cd AgriUnity-Antigravity && node test_prediction_coverage.js`
   - Full End-to-End Test: `cd AgriUnity-Antigravity && python test_e2e.py`
6. **Keep `AGENT_CONTEXT.md` Synchronized:**
   - Whenever you complete significant modifications, feature additions, or architectural changes, update this file immediately before concluding your turn.
7. **Dataset Authenticity & Integrity:**
   - Note that `ml_backend/data/mandi_prices.csv` consists of synthetic prototype records (marked `sample_data`) formatted after AGMARKNET conventions covering 8 states.
   - Do not claim or represent that the current prototype dataset contains verified real-world market observations.
   - Clearly distinguish the current model's training coverage (8 states in prototype data) from authentic live market-data coverage.

