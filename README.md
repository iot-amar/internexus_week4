# Secure & Scalable Authentication Backend for High-Volume E-Commerce

An enterprise-grade, secure, and scalable backend user authentication system built with **Node.js**, **Express.js**, and **MongoDB**. This project is designed to handle massive traffic spikes (lakhs of daily logins) during peak e-commerce sales events, utilizing database connection pooling, indexing, and stateless session validations.

A complete **frontend web interface** is included to interact with the backend in real-time, complete with a live API request/response console and automated test accounts.

---

## 🌐 Local Host Addresses Quick-Sheet

When the server is running (`npm start` or `npm run dev`), the following endpoints are available:

| Endpoint Path | Method | Access | Description / Purpose |
| :--- | :---: | :---: | :--- |
| **`http://localhost:5000/`** | `GET` | Public | **Web Interface Dashboard**: Open this in your browser to interact with the system. |
| **`http://localhost:5000/health`** | `GET` | Public | **Health Check**: Returns system status, timestamp, and server uptime. |
| **`http://localhost:5000/api/auth/count`** | `GET` | Public | **Live User Count**: Queries MongoDB and returns total registered user accounts. |
| **`http://localhost:5000/api/auth/register`** | `POST` | Public | **Register User**: Registers a new profile. Requires `name`, `email`, and a strong `password`. |
| **`http://localhost:5000/api/auth/login`** | `POST` | Public | **Login User**: Authenticates credentials, issues JWT token, and manages brute-force account locking. |
| **`http://localhost:5000/api/auth/profile`** | `GET` | Private | **User Profile**: Fetches profile data for the logged-in user. Requires header `Authorization: Bearer <JWT_token>`. |

---

## 🛠️ How to Run & Test the Project

### 1. Prerequisites
Ensure you have the following installed on your machine:
* **Node.js** (v18 or higher recommended)
* **MongoDB** (Running locally on port `27017` or using a remote Atlas URI)

### 2. Installation
Clone the repository/navigate to the folder and install the required npm dependencies:
```bash
npm install
```

### 3. Environment Variables Setup
A configuration file `.env` has been created in the root directory. You can customize the parameters if needed:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/ecom_auth_db
JWT_SECRET=super_secret_ecom_auth_token_key_development_only_12345
JWT_EXPIRES_IN=1h
BCRYPT_SALT_ROUNDS=12
RATE_LIMIT_WINDOW_MS=900000 
RATE_LIMIT_MAX_REQUESTS=100
LOGIN_RATE_LIMIT_MAX_REQUESTS=20
```

### 4. Run the Server
* **Development Mode** (Hot-reloads automatically on code changes using `nodemon`):
  ```bash
  npm run dev
  ```
* **Production Mode**:
  ```bash
  npm start
  ```
On success, you will see the logs:
```text
Server running in development mode on port 5000
MongoDB Connected: 127.0.0.1
```

### 5. Open the Web Dashboard
Open your browser and navigate to:
👉 **[http://localhost:5000](http://localhost:5000)**

This serves a modern single-page dashboard loaded with interactive features:
1. **Forms**: Sign In and Register tabs with built-in validation feedback.
2. **Interactive Accounts List**: Loads the sample accounts list from `users.json`. Clicking the `Login` or `Reg` buttons automatically pre-fills the form inputs for fast testing.
3. **DB Users Count**: Displays the live number of registered accounts inside the database.
4. **Live Log Console**: Inspects the raw response body, headers, and status codes returned by the Express backend for every action.

### 6. Run Integration Test Suite
To automatically run the security assertions (validating email duplicates, weak password policies, stateless routing, and brute-force account locking), run this command in a new terminal:
```bash
node test.js
```

---

## 📂 Project Architecture

```text
week4/
├── public/
│   └── index.html         # Frontend interface & API debugger client
├── src/
│   ├── config/
│   │   ├── config.js      # Configuration validation & database pool sizes
│   │   └── db.js          # MongoDB Mongoose connector and lifecycle events
│   ├── controllers/
│   │   └── authController.js # Logical execution of Auth actions
│   ├── middleware/
│   │   ├── authMiddleware.js # Stateless JWT signature checks and role gates
│   │   ├── errorHandler.js   # Catches and filters errors (avoids stack leakage)
│   │   ├── rateLimiter.js    # Global and login endpoint rate limit rules
│   │   └── validationMiddleware.js # Data sanitization and strong password validation
│   ├── models/
│   │   └── User.js        # Mongoose Schema with indexing and pre-save bcrypt hooks
│   ├── routes/
│   │   └── authRoutes.js  # Routing map applying validators, limits, and guards
│   └── app.js             # Express application initialization and static assets hook
├── .env                   # Local configuration variables
├── package.json           # Manifest for NPM dependencies
├── test.js                # Integration test script
├── users.json             # Pre-configured test accounts data
└── README.md              # Documentation manual
```

---

## 🔒 Security Architectures & Defensive Measures

### A. Password Cryptography
* **Bcryptjs hashing:** Plaintext passwords are never stored. We hash credentials using `bcryptjs` with **12 salt rounds**. This mathematically CPU-intensive work factor protects against dictionary and offline GPU brute-force attacks.
* **Mongoose Automation:** A pre-save hook on the Mongoose schema hashes the password automatically before saving if the field was created or modified.

### B. Input Validation & Sanitization
* **Express-Validator validation:** Evaluates incoming request parameters prior to reaching the controller.
* **Injection & XSS Protection:** Escapes input fields (converts special HTML characters to entities) and normalizes/lowercases emails.
* **Strong Password Rule:** Enforces passwords to contain at least 8 characters, 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special symbol.

### C. Brute-Force & Denial of Service (DoS) Defense
* **Global Rate Limiting:** All endpoints under `/api` are limited (default: 100 requests per 15 minutes per IP) to prevent API scraping and DoS flooding.
* **Auth Rate Limiting:** Login/Registration routes are limited to 20 attempts per 15 minutes per IP.
* **Database-Level Account Locking:**
  * If a user inputs wrong passwords **5 times consecutively**, the database flags the profile in the `lockUntil` field.
  * The user's account is locked for **30 minutes**.
  * This protects against distributed brute-force attacks where attackers cycle through different IP addresses to bypass standard IP-based rate limiting.

### D. Safe Error Handling
* **Anti-Information Leakage:** A global error handler catches duplicate database keys and syntax errors. In production, stack traces are completely stripped, and generic messages (`Invalid email or password`) are returned to prevent database and user enumeration.

---

## 📈 Scalability Strategies (Serving Lakhs of Logins)

### A. Connection Pooling
Instead of establishing a new connection socket to MongoDB for every single HTTP request, Mongoose uses a pre-warmed pool:
```javascript
maxPoolSize: 100, // Process up to 100 parallel queries concurrently
minPoolSize: 10,  // Pre-warms 10 active connection paths to eliminate socket latency
```

### B. Database Index Optimization
We explicitly define a unique database index on the `email` lookup field in our schema.
* This avoids a slow $O(N)$ full-collection database scan, converting lookups to a rapid $O(\log N)$ index seek. This guarantees sub-millisecond response times even when the database contains millions of user accounts.

### C. In-Memory Stateless Authentication
* Traditional session stores require checking a database or session cache for every authenticated request.
* Our `protect` middleware validates the JWT cryptographically **in-memory** by checking the signature block.
* The authenticated user's ID, email, and role are attached to the request payload (`req.user = decoded`), removing database search overhead for routes that do not require fresh database records.

### D. Multi-Node Deployment (Clustering & Distributed Limiters)
For scaling the application horizontally behind a Load Balancer (like Nginx, AWS ALB, or Kubernetes):
1. **Express Nodes:** Run stateless instances of the app using PM2 cluster mode:
   ```bash
   pm2 start src/server.js -i max
   ```
2. **Distributed Rate Limiting:** The local memory rate-limiter can be swapped to a centralized Redis cluster by configuring `rate-limit-redis`:
   ```javascript
   const RedisStore = require('rate-limit-redis');
   const { createClient } = require('redis');
   const redisClient = createClient({ url: process.env.REDIS_URL });
   
   const authLimiter = rateLimit({
     store: new RedisStore({
       sendCommand: (...args) => redisClient.sendCommand(args),
     }),
     // ...rest of config
   });
   ```
3. **Database Read Replicas:** MongoDB write queries are routed to the Primary node, while read requests (like user profile fetching) are offloaded to Secondary replica nodes by appending the mongoose option `{ readPreference: 'secondaryPreferred' }`.
