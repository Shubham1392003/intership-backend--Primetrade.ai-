# PrimeTrade — Full-Stack Task Management Platform

This is a comprehensive, production-ready Full-Stack web application featuring a Scalable REST API built with Node.js/Express, PostgreSQL for the database, and a vanilla JavaScript frontend highlighting a premium "glassmorphic" UI design. 

The application was built emphasizing best security practices (JWT Auth, Input Validation, Helmet, Rate Limiting), structural modularity, and clean RESTful design.

## Features

### Backend (Node.js + Postgres)
- **Authentication:** Secure Signup, Login, and Token Refresh routes using JSON Web Tokens (JWT). Passwords are encrypted with `bcryptjs`. Both Access Tokens (short-lived) and Refresh Tokens (long-lived + persisted in DB) are used.
- **RBAC (Role Based Access Control):** Granular authorization permissions. Users have roles (`user` vs `admin`). Users can only access/modify their own tasks, while Admins can manage all users and oversee the entire system.
- **CRUD Operations:** Complete REST API for Task Management (`GET`, `POST`, `PUT`, `DELETE`).
- **Pagination & Filtering:** Task fetching provides fully paginated server-side queries combined with various filtering methods (search by text, status, priority).
- **Validation & Error Handling:** Comprehensive request sanitation utilizing `express-validator` and a global error-handling architecture to capture, format, and hide non-operational stack traces from production responses.
- **API Documentation:** Integrated Swagger UI documentation accessible dynamically within the framework. 
- **Security:** Standardized usage of `cors`, `helmet`, rate limiting (`express-rate-limit`), request validation, HTTP parameter pollution protection, and more.

### Frontend (Vanilla JS + CSS)
- **Glassmorphic UI Engine:** An advanced, premium UI built purely with vanilla CSS without tailwind, utilizing variables, flex/grid modern layouts, backdrop filters, and CSS animation flows. 
- **Dynamic Single-Page Feel:** Smooth panel transitions, custom debounced searching, dynamic modal creation, inline notifications (toast), and state reactivity built natively into javascript.
- **State Management:** Abstracted API service layer handling interceptor-like procedures (such as automatic token refreshing on 401 statuses and centralized routing).

---

## Technical Stack
- **Environment:** Node.js (v18+)
- **Framework:** Express.js 4.x
- **Database:** PostgreSQL (via `pg` pooling)
- **Documentation:** Swagger/OpenAPI (via `swagger-jsdoc` & `swagger-ui-express`)
- **Frontend Integration:** Vanilla JS, HTML5, CSS3 

---

## 🚀 Scalability Note & Deployment Readiness

While this architecture serves gracefully monolithic, its structural design embraces boundaries fitting for future scaling:

1. **Microservice Ready:** 
   The decoupled modular structure (`routes`, `controllers`, `services`/`validators`) enables breaking off domains into distinct services. E.g., the User/Auth modules could be refactored into a solitary Identity Microservice, while Tasks exist as a separate Resource service communicating over gRPC or Kafka.
2. **Caching Strategy:**
   Currently querying real-time from PSQL, introduction to a caching layer like **Redis** is natively suited for this codebase. The `GET /tasks` or heavy analytical queries could easily intercept Redis stores before resolving the request, allowing an order of magnitude faster I/O while dropping Database load.
3. **Load Balancing & Docker:**
   Because all state resides outside the Node process (Sessions via stateless JWTs handled client-side/database-side), instances of this server can be multiplexed behind a Load Balancer (e.g. NGINX) inside Docker ecosystems dynamically scaling nodes up down under network load pressure naturally.
4. **Resiliency:** Connect pool bounds and timeout parameters alongside Winston file logging prevent cascade failures or untraceable faults during intensive operation periods.

---

## Setting up locally

### 1. Requirements
Ensure you have **Node.js** and **PostgreSQL** installed and running.

### 2. Prepare the Database
Create a PostgreSQL database natively (e.g. `primetrade_db`). Then, configure your `.env` variables located inside the `./backend/` directory pointing toward your database credentials. *Default dev configurations are already written.*

### 3. Install & Start Backend
Open a terminal located in the `/backend` directory.

```bash
cd backend
npm install
npm run start
```
*Note: The system implements an auto-migration script on startup. It will dynamically build all tables and seed a default Admin profile on its first run.*

### 4. Running the Frontend
The frontend requires NO build systems. Simply open `/frontend/index.html` via Live Server or serve it locally on HTTP.

> Default Local API Endpoint: `http://localhost:5000/api/v1`
> Default Swagger Documentation: `http://localhost:5000/api-docs`

---

## 🔑 Demo Access
When the database automatically seeds itself, it creates the following administrative profile for testing:
- **Email:** `admin@primetrade.ai`
- **Password:** `Admin@123`
