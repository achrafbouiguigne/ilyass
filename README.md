# Secure & Resource-Optimized Inventory Management System

A textbook demonstration of modern, secure development practices aligning with the **OWASP Web Top 10** and **OWASP Mobile Top 10** vulnerabilities. 

This project comprises a **Lightweight REST API Backend**, a **Web Dashboard**, and an **Expo React Native Mobile Application**. It is designed specifically for low-RAM dev environments by bypassing heavy containers/Docker and using SQLite serverless database instances.

---

## 🚀 Technology Stack
* **Backend:** Node.js with TypeScript & Express (low RAM overhead).
* **Database & ORM:** SQLite running serverless via Prisma ORM.
* **Web Frontend:** React (TypeScript) powered by Vite (fast HMR bundling) and Tailwind CSS.
* **Mobile Application:** React Native with Expo (TypeScript) optimized for physical device debugging on Expo Go.

---

## 🔒 Security Architectural Blueprint

### Web Protections (OWASP Top 10 Alignment)
1. **SQL Injection (A03:2021) Prevention:**
   * **100% Parameterization:** All database interactions are written strictly using the Prisma ORM client. Parameterized queries enforce type constraints, rendering SQL injection payloads inert. No raw query concatenation is allowed.
2. **Broken Access Control (A01:2021) Mitigations:**
   * **Role-Based Access Control (RBAC):** Express middleware decodes user JWT roles (`Admin`, `Manager`, `Viewer`) to control API endpoint operations.
   * **Privilege Tiers:**
     * `Viewer`: Read-only access to lists and stats.
     * `Manager`: Read, write, and edit capabilities (blocked from deletions and audit trails).
     * `Admin`: Full permissions (deletes, security log audits, user additions).
3. **Insecure Authentication (A07:2021) & Rotations:**
   * **Rotated Session Cookies:** Short-lived (15 min) access tokens reside in client memory. Long-lived refresh tokens (7 days) are stored in secure, `httpOnly`, `Secure`, `SameSite=Strict` cookies (with JSON body fallbacks for Mobile).
   * **Refresh Token Rotation (RTR):** Old refresh tokens are destroyed on use and replaced. If a stolen/reused token is detected, the backend immediately purges all user sessions.
   * **Bcrypt Hashing:** User passwords use bcrypt hashing with a work factor of 10.
4. **Security Misconfiguration (A05:2021):**
   * **Strict CSP & Headers:** Configured via `helmet.js` including strict Content Security Policy (CSP), clickjacking prevention (`frameguard`), frame-sniffing blocks (`noSniff`), and HSTS.
   * **CORS Whitelisting:** Restricts request origins to the trusted client browser domains.
5. **Security Logging & Monitoring (A09:2021):**
   * **Immutable Audit Trail:** Log entries record success/failed logins, inventory updates, role modifications, and operator IP addresses in a read-only table.

### Mobile Protections (OWASP Mobile Top 10 Alignment)
1. **Insecure Data Storage (M2:2024):**
   * **Hardware Keychain Storage:** Rotated refresh credentials on the device are saved exclusively in `expo-secure-store` (iOS Keychain / Android Keystore). Standard `AsyncStorage` is avoided as it is unencrypted.
2. **Sensitive Data Leakage (M1:2024):**
   * **Task Switcher Privacy Cover:** AppState listeners trigger immediately when the app enters background modes and overlay a security screen, hiding inventory tables from OS task switcher snapshot captures.
3. **Diagnostic Info Leakage:**
   * **Log stripping:** Console outputs are disabled in production configurations (`__DEV__ === false`) to prevent debugging cables from harvesting authentication logs.

---

## 📂 Project Directory Structure

```text
/ (Project Root)
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma (SQLite tables: User, RefreshToken, InventoryItem, AuditLog)
│   │   ├── seed.ts (Preconfigured test credentials)
│   │   └── dev.db (SQLite database file)
│   ├── src/
│   │   ├── controllers/ (Auth, Inventory, and Audit controllers)
│   │   ├── middleware/ (Auth verify, RBAC gate, RateLimiters, ErrorHandler, Zod validation)
│   │   ├── schemas/ (Zod input models: authSchema, inventorySchema)
│   │   ├── utils/ (JWT signers, bcrypt password utilities, response standardizers, loggers)
│   │   └── index.ts (Server bootstrapping & security middleware setup)
│   ├── tsconfig.json
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/ (DashboardLayout, UI containers)
│   │   ├── context/ (AuthContext session recovery provider)
│   │   ├── services/ (Axios API client with silent refresh token interceptors)
│   │   ├── pages/ (Login, Dashboard graphs, Inventory CRUD browser, Admin Logs panel)
│   │   ├── App.tsx (Path routing)
│   │   └── main.tsx
│   ├── tailwind.config.js
│   ├── vite.config.ts
│   └── package.json
└── mobile/
    ├── src/
    │   ├── context/ (AuthContext device loaders)
    │   ├── services/ (API client with custom x-refresh-token handlers)
    │   ├── screens/ (Login view, Telemetry status hub, Inventory browser, Barcode Scan panel)
    │   └── utils/ (SecureStore Keychain API wrappers)
    ├── App.tsx (AppState overlay listener and stack navigation config)
    ├── app.json
    └── package.json
```

---

## 🛠️ Step-by-Step Installation & Setup

### Prerequisites
* [Node.js](https://nodejs.org/) installed (v18+ recommended).

### 1. Backend Server Configuration
1. Navigate to the `backend/` directory:
   ```bash
   cd backend
   ```
2. Setup environment settings (`.env` file is pre-configured):
   ```text
   PORT=5000
   DATABASE_URL="file:./dev.db"
   JWT_ACCESS_SECRET="dev-super-secure-access-token-secret-key-1234567890"
   JWT_REFRESH_SECRET="dev-super-secure-refresh-token-secret-key-0987654321"
   FRONTEND_URL="http://localhost:5173"
   NODE_ENV="development"
   ```
3. Initialize the database and pre-populate mock data:
   ```bash
   npx prisma migrate dev --name init
   ```
4. Start the server:
   ```bash
   npm run dev
   ```
   *The server runs locally at [http://localhost:5000](http://localhost:5000).*

---

### 2. Web Dashboard Setup
1. Navigate to the `frontend/` directory:
   ```bash
   cd ../frontend
   ```
2. Start the Vite development bundler:
   ```bash
   npm run dev
   ```
3. Open your browser and navigate to: **[http://localhost:5173](http://localhost:5173)**.

---

### 3. Mobile App (Expo Go) Launch
1. Open [mobile/src/services/api.ts](mobile/src/services/api.ts) and locate the host constant. 
2. Replace `192.168.1.100` with the actual **local Wi-Fi IP address** of your computer (e.g. `192.168.1.53`) so your physical device can bypass localhost sandbox locks.
3. Open a terminal and navigate to the `mobile/` directory:
   ```bash
   cd ../mobile
   ```
4. Run the Expo builder:
   ```bash
   npm run start
   ```
5. Install the free **Expo Go** application on your physical Android or iOS device.
6. Open your phone's camera (iOS) or the Expo Go app scanner option (Android) and scan the QR code printed in your terminal.

---

## 🔑 Seed Test Accounts

The following credentials are automatically pre-populated during the seeding database step:

| User Role | Username / Email | Password | Allowed Security Clearances |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin@inventory.secure` | `AdminPassword123!` | Read & Write Stocks, Deletes, Account additions, View Audits |
| **Warehouse Manager** | `manager@inventory.secure` | `ManagerPassword123!` | Read & Write Stocks, updates (Blocked: Deletes, Audits) |
| **General Viewer** | `viewer@inventory.secure` | `ViewerPassword123!` | Read-only Stats and Stock lists (Blocked: All writes/deletes/audits) |
