const http = require("http");
const express = require("express");
const bodyParser = require("body-parser");
const rateLimit = require("express-rate-limit");
const cors = require("cors");
const helmet = require("helmet");
require('dotenv').config();

// Fail fast if JWT secret is not configured
if (!process.env.JWT_SECRET) {
    console.error('FATAL: Missing required environment variable JWT_SECRET. Aborting startup.');
    process.exit(1);
}

const errorHandler = require("./api/middleware/errorHandler");
const logger = require("./api/middleware/logger");

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3000;

// Security Middleware
app.use(helmet({
    contentSecurityPolicy: false, // Disable CSP for Electron compatibility if needed
}));
app.use(cors());
app.use(rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
}));

// Request Parsing
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Logging
app.use(logger);

// Routes
app.get("/", (req, res) => {
    res.json({ 
        status: "Online", 
        version: "1.5.1",
        service: "PharmaSpot API"
    });
});

app.use("/api/inventory", require("./api/inventory"));
app.use("/api/users", require("./api/users"));
app.use("/api/categories", require("./api/categories"));
app.use("/api/customers", require("./api/customers"));
app.use("/api/transactions", require("./api/transactions"));
app.use("/api/settings", require("./api/settings"));

// Global Error Handler
app.use(errorHandler);

// Start Server
server.listen(PORT, () => {
    console.log(`[PharmaSpot] Production server listening on port ${PORT}`);
});

module.exports = server;
