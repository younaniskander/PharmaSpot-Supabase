const app = require("express")();
const bodyParser = require("body-parser");
const dbService = require("./dbService");
const { auth, checkPermission } = require("./middleware/auth");
const validator = require("validator");

app.use(bodyParser.json());

module.exports = app;

/**
 * GET endpoint: Get the welcome message for the Customer API.
 */
app.get("/", function (req, res) {
    res.send("Customer API (Supabase Integrated)");
});

/**
 * GET endpoint: Get customer details by customer ID.
 */
app.get("/customer/:customerId", async function (req, res) {
    try {
        if (!req.params.customerId) {
            return res.status(400).send("ID field is required.");
        }
        const customer = await dbService.getCustomerById(parseInt(req.params.customerId));
        if (!customer) {
            return res.status(404).json({ error: "Customer not found." });
        }
        res.json(customer);
    } catch (err) {
        console.error('Error fetching customer:', err);
        res.status(500).json({
            error: "Internal Server Error",
            message: "An unexpected error occurred.",
        });
    }
});

/**
 * GET endpoint: Get details of all customers.
 */
app.get("/all", async function (req, res) {
    try {
        const customers = await dbService.getCustomers();
        res.json(customers);
    } catch (err) {
        console.error('Error fetching customers:', err);
        res.status(500).json({
            error: "Internal Server Error",
            message: "An unexpected error occurred.",
        });
    }
});

/**
 * POST endpoint: Create a new customer.
 */
app.post("/customer", auth, checkPermission('perm_transactions'), async function (req, res) {
    try {
        const customerData = {
            name: validator.escape(req.body.name),
            phone: req.body.phone ? validator.escape(req.body.phone) : null,
            address: req.body.address ? validator.escape(req.body.address) : null,
            email: req.body.email ? validator.isEmail(req.body.email) ? req.body.email : null : null,
        };

        await dbService.createCustomer(customerData);
        res.sendStatus(200);
    } catch (err) {
        console.error('Error creating customer:', err);
        res.status(500).json({
            error: "Internal Server Error",
            message: "An unexpected error occurred.",
        });
    }
});

/**
 * DELETE endpoint: Delete a customer by customer ID.
 */
app.delete("/customer/:customerId", auth, checkPermission('perm_transactions'), async function (req, res) {
    try {
        const customerId = parseInt(req.params.customerId);
        if (!customerId) {
            return res.status(400).json({ error: "Customer ID is required." });
        }

        await dbService.deleteCustomer(customerId);
        res.sendStatus(200);
    } catch (err) {
        console.error('Error deleting customer:', err);
        res.status(500).json({
            error: "Internal Server Error",
            message: "An unexpected error occurred.",
        });
    }
});

/**
 * PUT endpoint: Update customer details.
 */
app.put("/customer", auth, checkPermission('perm_transactions'), async function (req, res) {
    try {
        const customerId = parseInt(req.body.id);
        if (!customerId) {
            return res.status(400).json({ error: "Customer ID is required." });
        }

        const customerData = {
            name: validator.escape(req.body.name),
            phone: req.body.phone ? validator.escape(req.body.phone) : null,
            address: req.body.address ? validator.escape(req.body.address) : null,
            email: req.body.email ? validator.isEmail(req.body.email) ? req.body.email : null : null,
        };

        await dbService.updateCustomer(customerId, customerData);
        res.sendStatus(200);
    } catch (err) {
        console.error('Error updating customer:', err);
        res.status(500).json({
            error: "Internal Server Error",
            message: "An unexpected error occurred.",
        });
    }
});