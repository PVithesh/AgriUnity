# AgriUnity — AI-Driven Market Intelligence & Negotiation Platform for Farmers

AgriUnity is a full-stack, AI-powered agricultural web application prototype designed to empower smallholder farmers by eliminating market information asymmetry, aggregating crop volumes for collective bargaining, and simulating negotiation with wholesale buyers through an AI mediator agent.

---

## 📋 Table of Contents
1. [Project Overview & Key Features](#-project-overview--key-features)
2. [Software Prerequisites & Installation Links](#-software-prerequisites--installation-links)
3. [Project Folder Structure](#-project-folder-structure)
4. [Step-by-Step Installation & Setup](#-step-by-step-installation--setup)
   - [Step 1: Extract the ZIP Archive](#step-1-extract-the-zip-archive)
   - [Step 2: Configure Environment Variables](#step-2-configure-environment-variables)
   - [Step 3: Set Up Python ML Service & Dependencies](#step-3-set-up-python-ml-service--dependencies)
   - [Step 4: Set Up Node.js Backend & Dependencies](#step-4-set-up-nodejs-backend--dependencies)
   - [Step 5: Database Configuration (MongoDB & Built-in Fallback)](#step-5-database-configuration-mongodb--built-in-fallback)
   - [Step 6: Train or Verify ML Models](#step-6-train-or-verify-ml-models)
5. [Starting the Application (Terminal Commands)](#-starting-the-application-terminal-commands)
6. [Accessing the Application & URLs](#-accessing-the-application--urls)
7. [Testing the Application & Demo Accounts](#-testing-the-application--demo-accounts)
8. [Automated Test Suites](#-automated-test-suites)
9. [Common Errors & Troubleshooting](#-common-errors--troubleshooting)
10. [Known Limitations & Prototype Notes](#-known-limitations--prototype-notes)

---

## 🌟 Project Overview & Key Features

AgriUnity combines machine learning, cooperative economics, and multi-agent negotiation logic into an intuitive green-and-white agricultural portal:

1. **Machine Learning Crop Price Prediction**:
   - Random Forest Regressor trained on 95,000+ historical mandi price records.
   - High predictive accuracy ($R^2 = 0.9545$, MAE = ₹325.93/quintal ~ ₹3.26/kg).
   - Generates expected modal prices, dynamic 7-day future price trend forecasts, and estimated farm revenue based on harvest volume.
2. **Farmer Grouping & Collective Bargaining**:
   - Geolocation and crop-based group aggregation.
   - Allows smallholder farmers to pool produce to reach the volume thresholds (10+ metric tonnes) required by large institutional buyers, food processors, and hypermarkets.
   - Discover open groups, filter by district, join existing collectives, or establish new groups.
3. **Role-Based Experiences (Farmer vs. Buyer)**:
   - **Farmer Experience:** Post available harvest listings, manage farm inventory, track joined groups, and initiate AI-assisted negotiations.
   - **Buyer Experience:** Browse local produce listings, filter by crop type and district, and initiate commercial purchasing negotiations.
4. **AI-Mediated Price Negotiation**:
   - Simulated mediator agent balancing farmer asking prices against buyer counter-offers using concession curve analytics.
   - Built-in guardrails protecting farmers from accidentally accepting offers below their minimum cost of cultivation.
   - Interactive chat tracker with offer acceptance, counter-offers, rejection, and record management (including deleting past negotiation entries).
5. **Zero-Friction Hybrid Database Architecture**:
   - Automatically connects to real **MongoDB** if running locally (`mongodb://127.0.0.1:27017/agriunity_antigravity`).
   - If MongoDB is not installed, AgriUnity **automatically falls back** to a resilient, file-backed local JSON database (`backend/data/local_db.json`) pre-seeded with demo data so the system works immediately out-of-the-box!

---

## 💻 Software Prerequisites & Installation Links

Before running AgriUnity, ensure your system has the following installed:

| Software | Required Version | Purpose | Download Link |
| :--- | :--- | :--- | :--- |
| **Node.js** | `>= 18.0.0` (Tested on `v24.x`) | Web backend, static file server, REST API | [nodejs.org](https://nodejs.org/en/download/) |
| **npm** | `>= 9.0.0` (Bundled with Node) | Node package manager | Included with Node.js |
| **Python** | `>= 3.9` (Tested on `3.10`, `3.11`, `3.14`) | Flask ML price prediction service | [python.org](https://www.python.org/downloads/) |
| **MongoDB** *(Optional)* | `>= 6.0` (Community Server) | Production NoSQL database storage | [mongodb.com](https://www.mongodb.com/try/download/community) |

> ℹ️ **Note on MongoDB:** MongoDB is **optional**. If you do not have MongoDB installed or running, AgriUnity will seamlessly start in local storage mode using `backend/data/local_db.json`.

---

## 📁 Project Folder Structure

```
AgriUnity/
├── README.md                      # Complete installation and user guide
├── .env.example                   # Master environment configuration template
├── .gitignore                     # Git ignore rules for node_modules, cache, venv
├── test_e2e.py                    # End-to-end integration test suite
├── test_navbar.js                 # Automated navigation bar consistency tester
├── frontend/                      # Responsive frontend web application
│   ├── index.html                 # Public landing page with features & hero section
│   ├── login.html                 # Authentication login with 1-click demo auto-fill
│   ├── register.html              # Farmer / Buyer role selection registration
│   ├── dashboard.html             # Farmer & Buyer role-based command center
│   ├── prediction.html            # Price forecasting with 7-day Chart.js trend
│   ├── grouping.html              # Farmer collective bargaining & group pooling
│   ├── negotiation.html           # Real-time AI negotiation room & history
│   ├── styles.css                 # Vanilla CSS design system (Emerald theme)
│   └── script.js                  # Dynamic API client, JWT session & navbar logic
├── backend/                       # Node.js + Express REST API
│   ├── server.js                  # Application entry point (Port 3001)
│   ├── app.js                     # Express setup, middleware & static hosting
│   ├── db.js                      # Hybrid MongoDB / Local JSON storage engine
│   ├── package.json               # Node.js dependencies & scripts
│   ├── package-lock.json          # Dependency lockfile
│   ├── .env.example               # Backend environment template
│   ├── test_roles.js              # RBAC automated test suite (21 unit tests)
│   ├── controllers/               # API controllers
│   ├── middleware/                # JWT authentication & role authorization
│   ├── models/                    # Data models (User, Crop, Group, Negotiation)
│   ├── routes/                    # Express route handlers
│   └── data/                      # Resilient local JSON database storage
│       └── local_db.json          # Seed database with demo accounts
└── ml_backend/                    # Python Flask Machine Learning Service
    ├── app.py                     # Flask REST prediction API (Port 5001)
    ├── train_model.py             # Random Forest model training pipeline
    ├── requirements.txt           # Python dependencies
    ├── data/                      # Training dataset
    │   └── mandi_prices.csv       # Historical APMC mandi dataset (95,000+ rows)
    └── models/                    # Trained models & metrics
        ├── rf_model.pkl           # Pre-trained Random Forest model
        ├── encoders.pkl           # Feature label encoders
        ├── known_values.json      # Supported crops, states, and seasons
        └── metrics.json           # Model validation metrics (R2, MAE, RMSE)
```

---

## 🛠️ Step-by-Step Installation & Setup

### Step 1: Extract the ZIP Archive

1. Download `AgriUnity.zip`.
2. Extract the archive to your preferred folder:
   - **On Windows:** Right-click `AgriUnity.zip` -> **Extract All...** -> Select destination folder.
   - **Or via PowerShell:**
     ```powershell
     Expand-Archive -Path .\AgriUnity.zip -DestinationPath .\AgriUnity
     cd .\AgriUnity
     ```

---

### Step 2: Configure Environment Variables

The backend requires a `.env` file. A sample `.env.example` is provided:

1. Copy `.env.example` into `backend/.env`:
   - **Windows PowerShell:**
     ```powershell
     Copy-Item .env.example backend\.env
     ```
   - **macOS / Linux:**
     ```bash
     cp .env.example backend/.env
     ```
2. The default values in `.env` are pre-configured to work immediately on `localhost`:
   ```ini
   PORT=3001
   MONGODB_URI=mongodb://127.0.0.1:27017/agriunity_antigravity
   JWT_SECRET=agriunity_jwt_secret_token_change_in_production
   JWT_EXPIRES_IN=7d
   ML_SERVICE_URL=http://localhost:5001
   NODE_ENV=development
   ```

---

### Step 3: Set Up Python ML Service & Dependencies

Open a terminal in the project root:

1. Navigate to the `ml_backend` folder:
   ```powershell
   cd ml_backend
   ```
2. Create a virtual environment:
   ```powershell
   python -m venv venv
   ```
3. Activate the virtual environment:
   - **Windows PowerShell:**
     ```powershell
     .\venv\Scripts\Activate.ps1
     ```
     *(If PowerShell blocks script execution, run: `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass`)*
   - **Windows Command Prompt (cmd):**
     ```cmd
     venv\Scripts\activate.bat
     ```
   - **macOS / Linux:**
     ```bash
     source venv/bin/activate
     ```
4. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```

---

### Step 4: Set Up Node.js Backend & Dependencies

Open a second terminal window:

1. Navigate to the `backend` folder:
   ```powershell
   cd backend
   ```
2. Install npm packages:
   ```powershell
   npm install
   ```

---

### Step 5: Database Configuration (MongoDB & Built-in Fallback)

AgriUnity features a **zero-configuration hybrid database**:

- **Option A (Default - No Setup Required):** If MongoDB is not running on your machine, AgriUnity will print a notice and automatically store data in `backend/data/local_db.json`. All features (login, registration, crop listings, groups, negotiations) persist locally without needing any database installation.
- **Option B (Real MongoDB):** If you have MongoDB installed, start the MongoDB service:
  - **Windows Service:** Starts automatically or run `net start MongoDB` from an Administrator command prompt.
  - **Manual mongod:** Run `mongod --dbpath <path-to-data-dir>`.
  - The backend will automatically detect MongoDB and connect to `mongodb://127.0.0.1:27017/agriunity_antigravity`.

---

### Step 6: Train or Verify ML Models

- **Pre-trained Model Included:** The package already includes the trained model (`ml_backend/models/rf_model.pkl`) and encoders, so you can run the service right away without waiting.
- **Optional Re-training:** If you want to re-train the model on the mandi dataset from scratch:
  ```powershell
  cd ml_backend
  python train_model.py
  ```
  This trains the Random Forest regressor on 95,000+ mandi records and updates `models/rf_model.pkl` and `models/metrics.json`.

---

## 🚀 Starting the Application (Terminal Commands)

AgriUnity requires running two services: the **Python ML service** (Port 5001) and the **Node.js Web Server** (Port 3001).

### Terminal 1: Start the Python ML Service
In your first terminal window:
```powershell
cd ml_backend
# Activate virtual environment (if created):
.\venv\Scripts\Activate.ps1
# Start the Flask service:
python app.py
```
✅ **Expected Output:**
```
Model loaded successfully.
 * Running on http://127.0.0.1:5001
```

---

### Terminal 2: Start the Node.js Backend & Web Server
In your second terminal window:
```powershell
cd backend
node server.js
```
✅ **Expected Output:**
```
[DB] Attempting MongoDB connection (timeout: 2500ms)...
[DB] Automatically running in resilient local JSON storage mode (...)
[API] AgriUnity full-stack backend running on http://localhost:3001
[API] Serving frontend from http://localhost:3001/index.html
```

---

## 🌐 Accessing the Application & URLs

Once both services are running, open your web browser and navigate to:

| Page / Endpoint | URL | Description |
| :--- | :--- | :--- |
| **Homepage** | **[http://localhost:3001](http://localhost:3001)** | Landing page with public hero, features, and quick links |
| **Login** | **[http://localhost:3001/login.html](http://localhost:3001/login.html)** | Role-based login with 1-click demo buttons |
| **Register** | **[http://localhost:3001/register.html](http://localhost:3001/register.html)** | Account creation with Farmer / Buyer role selection |
| **Dashboard** | **[http://localhost:3001/dashboard.html](http://localhost:3001/dashboard.html)** | Farmer produce management or Buyer marketplace dashboard |
| **Price Prediction** | **[http://localhost:3001/prediction.html](http://localhost:3001/prediction.html)** | Crop price forecasting & 7-day trend chart |
| **Farmer Groups** | **[http://localhost:3001/grouping.html](http://localhost:3001/grouping.html)** | Cooperative grouping & volume pooling |
| **AI Negotiation** | **[http://localhost:3001/negotiation.html](http://localhost:3001/negotiation.html)** | Simulated AI price mediator room with history management |
| **Backend REST API** | **`http://localhost:3001/api`** | Express REST API endpoints |
| **ML Health Endpoint** | **`http://localhost:5001/health`** | Flask ML service status check |

---

## 🧪 Testing the Application & Demo Accounts

### Pre-Seeded Demo Accounts
For instant evaluation without registering a new user, you can use the pre-seeded accounts:

#### 1. Demo Farmer Account
- **Phone Number:** `9876543210`
- **Password:** `password123`
- *Dashboard features:* Harvest management, produce listings, group membership, minimum price negotiation guardrails.

#### 2. Demo Buyer Account
- **Phone Number:** `9123456780`
- **Password:** `password123`
- *Dashboard features:* Browse farmer harvest listings by crop and district, initiate purchase deals, commercial negotiations.

#### 3. Creating New Accounts
You can also navigate to **[Register](http://localhost:3001/register.html)** to create new Farmer or Buyer accounts with unique phone numbers.

---

## 🔬 Automated Test Suites

AgriUnity includes automated test suites to verify that all modules are working correctly:

### 1. End-to-End System Test (`test_e2e.py`)
Tests health checks, ML predictions, user authentication, farmer group pooling, and AI negotiation chat:
```powershell
python test_e2e.py
```
*Expected: `[SUCCESS] ALL END-TO-END TESTS PASSED CLEANLY!`*

### 2. Role-Based Access Control Test (`backend/test_roles.js`)
Tests role permissions, farmer-only routes, buyer restrictions, and produce browsing:
```powershell
cd backend
node test_roles.js
```
*Expected: `Test Results: 21 Passed, 0 Failed`*

### 3. Navigation Bar Consistency Test (`test_navbar.js`)
Tests navbar authentication toggles and public/authenticated links across all HTML pages:
```powershell
node test_navbar.js
```
*Expected: `[SUCCESS] ALL NAVBAR VALIDATIONS PASSED!`*

---

## ❓ Common Errors & Troubleshooting

### 1. `EADDRINUSE: address already in use :::3001`
- **Cause:** Another instance of Node.js is already running on port 3001.
- **Solution (Windows PowerShell):**
  ```powershell
  # Find the process using port 3001:
  Get-Process -Id (Get-NetTCPConnection -LocalPort 3001).OwningProcess | Stop-Process -Force
  ```
- **Alternative:** Change `PORT=3002` in `backend/.env`.

### 2. `Address already in use` on Port 5001
- **Cause:** Another Python or Flask process is running on port 5001.
- **Solution (Windows PowerShell):**
  ```powershell
  Get-Process -Id (Get-NetTCPConnection -LocalPort 5001).OwningProcess | Stop-Process -Force
  ```

### 3. `ModuleNotFoundError: No module named 'flask'`
- **Cause:** The Python dependencies were not installed or the virtual environment is not activated.
- **Solution:** Activate your virtual environment (`.\venv\Scripts\Activate.ps1`) and run `pip install -r requirements.txt`.

### 4. PowerShell Execution Policy Error (`Activate.ps1 cannot be loaded`)
- **Cause:** Windows PowerShell restricts script execution by default.
- **Solution:** Run this command once in your PowerShell window:
  ```powershell
  Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
  ```
  Then re-run `.\venv\Scripts\Activate.ps1`.

### 5. `⚠️ ML prediction service is not running` Warning on Prediction Page
- **Cause:** The Python Flask service (`ml_backend/app.py`) has not been started.
- **Solution:** Open a terminal, run `cd ml_backend`, and execute `python app.py`.

### 6. `MongoDB not reachable locally` in Backend Console
- **Explanation:** This is an informational notice, not a fatal error. AgriUnity automatically falls back to built-in JSON storage in `backend/data/local_db.json`. All application features continue to function seamlessly.

---

## ⚠️ Known Limitations & Prototype Notes

1. **Simulated AI Mediator:** The AI negotiation agent operates using rule-based concession curve algorithms and automated mediator prompts designed to demonstrate multi-agent bargaining dynamics. It does not perform actual monetary banking transactions.
2. **Historical Data Scope:** Price predictions are trained on sample AGMARKNET mandi data across selected major crops and states (e.g. Tomato, Onion, Wheat, Chilli, Cotton, Rice, Potato). Predictions reflect historical trends for educational and demonstration purposes.
3. **Academic Prototype:** AgriUnity is developed as an academic and engineering prototype to showcase full-stack machine learning integration and collaborative agricultural economics.
