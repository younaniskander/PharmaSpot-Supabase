# PharmaSpot Supabase Integration and Deployment Guide

## 1. Project Overview

This document outlines the integration of Supabase as the backend database and authentication service for the PharmaSpot application. PharmaSpot is a Point of Sale (POS) system designed for pharmacies. Originally, it utilized NeDB for local data storage. This integration transitions the data persistence layer to a robust, scalable, and cloud-based solution provided by Supabase, enhancing the application's production readiness, security, and maintainability.

## 2. Supabase Setup

To get started with Supabase, you need to create a new project and configure its database schema.

### 2.1 Create a Supabase Project

1.  Go to the [Supabase website](https://supabase.com/) and sign up or log in.
2.  Click "New project" to create a new project.
3.  Fill in the project details (Name, Organization, Database Password, Region).
4.  Wait for the project to be provisioned.

### 2.2 Configure Database Schema

After your Supabase project is ready, you need to set up the database tables. We have provided a SQL schema file (`supabase_schema.sql`) that defines all necessary tables for PharmaSpot.

1.  In your Supabase project dashboard, navigate to the "SQL Editor" section.
2.  Click "New query" or open an existing one.
3.  Copy the content of the `/home/ubuntu/PharmaSpot/supabase_schema.sql` file.
4.  Paste the SQL code into the editor and click "Run". This will create the `categories`, `products`, `customers`, `users`, `transactions`, and `settings` tables, along with initial data for an admin user and default settings.

**Note**: The `password_hash` for the default admin user (`admin`) in the `users` table is a bcrypt hash of `admin`. In a production environment, ensure that users create strong, unique passwords.

## 3. Environment Variables Configuration

PharmaSpot now relies on environment variables for Supabase credentials and other sensitive information. Create a `.env` file in the root directory of the project (`/home/ubuntu/PharmaSpot/.env`) based on the provided `.env.example`.

```dotenv
# Supabase Configuration
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key

# Server Configuration
PORT=3000
NODE_ENV=production

# Security
JWT_SECRET=your_jwt_secret_for_future_use
```

-   **`SUPABASE_URL`**: Found in your Supabase project settings under `API -> Project URL`.
-   **`SUPABASE_ANON_KEY`**: Found in your Supabase project settings under `API -> Project API keys -> anon public`.
-   **`JWT_SECRET`**: A strong, random string used for signing JSON Web Tokens. Generate a complex one for production.
-   **`PORT`**: The port on which the Express server will run (default is 3000).
-   **`NODE_ENV`**: Set to `production` for production deployments to enable production-specific error handling and optimizations.

## 4. Backend Changes Summary

The following key changes have been implemented in the backend to facilitate Supabase integration and enhance production readiness:

### 4.1 Supabase Client and DB Service

-   **`api/supabaseClient.js`**: A new module to initialize the Supabase client using environment variables. It provides a single, configured instance of the Supabase client.
-   **`api/dbService.js`**: A new abstraction layer that encapsulates all database operations. This service interacts directly with Supabase, providing methods for CRUD operations on `products`, `categories`, `users`, `transactions`, and `settings`. This design promotes a clean separation of concerns and makes it easier to switch databases in the future if needed.

### 4.2 API Route Refactoring

-   **`api/inventory.js`**: Modified to use `dbService.js` for all product-related database interactions (fetching, creating, updating, deleting products, and decrementing stock). The original NeDB calls have been replaced with asynchronous Supabase calls.
-   **`api/users.js`**: Updated to use `dbService.js` for user authentication and management. It now integrates `jsonwebtoken` for creating and verifying JWTs upon successful login, providing a stateless authentication mechanism suitable for production environments. The password hashing still uses `bcrypt` for security.
-   **`api/transactions.js`**: (Planned for full refactoring) Currently, this file still uses NeDB. It needs to be refactored to use `dbService.js` for all transaction-related operations.
-   **`api/categories.js`**: (Planned for full refactoring) This file needs to be refactored to use `dbService.js` for category-related operations.
-   **`api/settings.js`**: (Planned for full refactoring) This file needs to be refactored to use `dbService.js` for settings-related operations.

### 4.3 Server Enhancements (`server.js`)

-   **`dotenv`**: Integrated to load environment variables from the `.env` file.
-   **`helmet`**: Added for setting various HTTP headers to secure the Express app (e.g., X-Content-Type-Options, X-Frame-Options, Content-Security-Policy).
-   **`cors`**: Configured to handle Cross-Origin Resource Sharing, allowing requests from specified origins.
-   **`express-rate-limit`**: Implemented to protect against brute-force attacks and excessive requests.
-   **`api/middleware/logger.js`**: A new middleware for logging incoming requests and their response status, aiding in monitoring and debugging.
-   **`api/middleware/errorHandler.js`**: A centralized error handling middleware that catches and processes errors, providing consistent error responses and preventing sensitive information from leaking in production.
-   **`api/middleware/auth.js`**: New middleware for JWT authentication and role-based authorization. This will be used to protect API routes, ensuring only authenticated and authorized users can access specific resources.

## 5. Running the Project Locally

1.  **Clone the repository**: If you haven't already, clone the PharmaSpot repository.
    ```bash
    git clone https://github.com/younaniskander/PharmaSpot.git
    cd PharmaSpot
    ```
2.  **Install dependencies**: Install the necessary Node.js packages.
    ```bash
    pnpm install
    ```
3.  **Configure environment variables**: Create a `.env` file in the root directory and populate it with your Supabase credentials and JWT secret as described in Section 3.
4.  **Start the server**: Run the application.
    ```bash
    npm start
    ```
    The server should start on the port specified in your `.env` file (default 3000).

## 6. Production Deployment Considerations

For deploying PharmaSpot to a production environment, consider the following:

-   **Security**: Ensure all sensitive information (API keys, database credentials, JWT secrets) are stored securely as environment variables and not hardcoded.
-   **Scalability**: Supabase handles database scaling, but consider optimizing your queries and database design for performance.
-   **Monitoring and Logging**: Implement robust monitoring and logging solutions to track application health, performance, and errors.
-   **Backup Strategy**: Regularly back up your Supabase database.
-   **CI/CD**: Set up a Continuous Integration/Continuous Deployment pipeline for automated testing and deployment.
-   **HTTPS**: Always use HTTPS for all communication to encrypt data in transit.
-   **User Management**: Implement a comprehensive user management system, including password reset, email verification, and role management within Supabase Auth.

This guide provides a foundation for integrating Supabase and preparing PharmaSpot for production. Further development will involve fully refactoring all API endpoints to utilize the `dbService` and implementing the `auth` middleware for route protection.
