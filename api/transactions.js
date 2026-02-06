let app = require("express")();
let bodyParser = require("body-parser");
const dbService = require("./dbService");
const { auth, checkPermission } = require("./middleware/auth");

app.use(bodyParser.json());
const Inventory = require("./inventory");

module.exports = app;

/**
 * GET endpoint: Get the welcome message for the Transactions API.
 */
app.get("/", function (req, res) {
  res.send("Transactions API (Supabase Integrated)");
});

/**
 * GET endpoint: Get details of all transactions.
 */
app.get("/all", async function (req, res) {
  try {
    const transactions = await dbService.getTransactions();
    res.json(transactions);
  } catch (err) {
    console.error('Error fetching transactions:', err);
    res.status(500).json({
      error: "Internal Server Error",
      message: "An unexpected error occurred.",
    });
  }
});

/**
 * GET endpoint: Get on-hold transactions.
 */
app.get("/on-hold", async function (req, res) {
  try {
    const transactions = await dbService.getOnHoldTransactions();
    res.json(transactions);
  } catch (err) {
    console.error('Error fetching on-hold transactions:', err);
    res.status(500).json({
      error: "Internal Server Error",
      message: "An unexpected error occurred.",
    });
  }
});

/**
 * GET endpoint: Get customer orders with a status of 0 and an empty reference number.
 */
app.get("/customer-orders", async function (req, res) {
  try {
    const transactions = await dbService.getCustomerOrders();
    res.json(transactions);
  } catch (err) {
    console.error('Error fetching customer orders:', err);
    res.status(500).json({
      error: "Internal Server Error",
      message: "An unexpected error occurred.",
    });
  }
});

/**
 * GET endpoint: Get transactions based on date, user, and till parameters.
 */
app.get("/by-date", async function (req, res) {
  try {
    const startDate = new Date(req.query.start);
    const endDate = new Date(req.query.end);
    const userId = req.query.user ? parseInt(req.query.user) : null;
    const till = req.query.till ? parseInt(req.query.till) : null;
    const status = req.query.status ? parseInt(req.query.status) : null;

    const filters = {
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      status,
    };

    if (userId && userId !== 0) {
      filters.user_id = userId;
    }
    if (till && till !== 0) {
      filters.till = till;
    }

    const transactions = await dbService.getTransactions(filters);
    res.json(transactions);
  } catch (err) {
    console.error('Error fetching transactions by date:', err);
    res.status(500).json({
      error: "Internal Server Error",
      message: "An unexpected error occurred.",
    });
  }
});

/**
 * GET endpoint: Get details of a specific transaction by transaction ID.
 */
app.get("/:transactionId", async function (req, res) {
  try {
    const transaction = await dbService.getTransactionById(parseInt(req.params.transactionId));
    if (!transaction) {
      return res.status(404).json({ error: "Transaction not found." });
    }
    res.json(transaction);
  } catch (err) {
    console.error('Error fetching transaction:', err);
    res.status(500).json({
      error: "Internal Server Error",
      message: "An unexpected error occurred.",
    });
  }
});

/**
 * POST endpoint: Create a new transaction.
 */
app.post("/new", auth, checkPermission('perm_transactions'), async function (req, res) {
  try {
    const newTransaction = req.body;

    // Build transaction data
    const transactionData = {
      order_id: newTransaction.order_id || null,
      customer_id: newTransaction.customer_id ? parseInt(newTransaction.customer_id) : null,
      user_id: newTransaction.user_id ? parseInt(newTransaction.user_id) : null,
      total: parseFloat(newTransaction.total) || 0,
      paid: parseFloat(newTransaction.paid) || 0,
      change: parseFloat(newTransaction.change) || 0,
      status: parseInt(newTransaction.status) || 0,
      ref_number: newTransaction.ref_number || "",
      items: newTransaction.items || [],
    };

    await dbService.createTransaction(transactionData);
    res.sendStatus(200);

    // Decrement inventory if transaction is paid
    if (newTransaction.paid >= newTransaction.total) {
      Inventory.decrementInventory(newTransaction.items);
    }
  } catch (err) {
    console.error('Error creating transaction:', err);
    res.status(500).json({
      error: "Internal Server Error",
      message: "An unexpected error occurred.",
    });
  }
});

/**
 * PUT endpoint: Update an existing transaction.
 */
app.put("/new", auth, checkPermission('perm_transactions'), async function (req, res) {
  try {
    const transactionId = parseInt(req.body.id);
    if (!transactionId) {
      return res.status(400).json({ error: "Transaction ID is required." });
    }

    const transactionData = {
      order_id: req.body.order_id || null,
      customer_id: req.body.customer_id ? parseInt(req.body.customer_id) : null,
      user_id: req.body.user_id ? parseInt(req.body.user_id) : null,
      total: parseFloat(req.body.total) || 0,
      paid: parseFloat(req.body.paid) || 0,
      change: parseFloat(req.body.change) || 0,
      status: parseInt(req.body.status) || 0,
      ref_number: req.body.ref_number || "",
      items: req.body.items || [],
    };

    await dbService.updateTransaction(transactionId, transactionData);
    res.sendStatus(200);
  } catch (err) {
    console.error('Error updating transaction:', err);
    res.status(500).json({
      error: "Internal Server Error",
      message: "An unexpected error occurred.",
    });
  }
});

/**
 * POST endpoint: Delete a transaction.
 */
app.post("/delete", auth, checkPermission('perm_transactions'), async function (req, res) {
  try {
    const transactionId = parseInt(req.body.orderId || req.body.id);
    if (!transactionId) {
      return res.status(400).json({ error: "Transaction ID is required." });
    }

    await dbService.deleteTransaction(transactionId);
    res.sendStatus(200);
  } catch (err) {
    console.error('Error deleting transaction:', err);
    res.status(500).json({
      error: "Internal Server Error",
      message: "An unexpected error occurred.",
    });
  }
});
