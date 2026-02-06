const app = require("express")();
const bodyParser = require("body-parser");
const dbService = require("./dbService");
const { auth, checkPermission } = require("./middleware/auth");
const validator = require("validator");

app.use(bodyParser.json());

module.exports = app;

/**
 * GET endpoint: Get the welcome message for the Category API.
 */
app.get("/", function (req, res) {
    res.send("Category API (Supabase Integrated)");
});

/**
 * GET endpoint: Get details of all categories.
 */
app.get("/all", async function (req, res) {
    try {
        const categories = await dbService.getCategories();
        res.json(categories);
    } catch (err) {
        console.error('Error fetching categories:', err);
        res.status(500).json({
            error: "Internal Server Error",
            message: "An unexpected error occurred.",
        });
    }
});

/**
 * POST endpoint: Create a new category.
 */
app.post("/category", auth, checkPermission('perm_categories'), async function (req, res) {
    try {
        const categoryData = {
            name: validator.escape(req.body.name),
        };

        await dbService.createCategory(categoryData);
        res.sendStatus(200);
    } catch (err) {
        console.error('Error creating category:', err);
        res.status(500).json({
            error: "Internal Server Error",
            message: "An unexpected error occurred.",
        });
    }
});

/**
 * DELETE endpoint: Delete a category by category ID.
 */
app.delete("/category/:categoryId", auth, checkPermission('perm_categories'), async function (req, res) {
    try {
        const categoryId = parseInt(req.params.categoryId);
        if (!categoryId) {
            return res.status(400).json({ error: "Category ID is required." });
        }

        await dbService.deleteCategory(categoryId);
        res.sendStatus(200);
    } catch (err) {
        console.error('Error deleting category:', err);
        res.status(500).json({
            error: "Internal Server Error",
            message: "An unexpected error occurred.",
        });
    }
});

/**
 * PUT endpoint: Update category details.
 */
app.put("/category", auth, checkPermission('perm_categories'), async function (req, res) {
    try {
        const categoryId = parseInt(req.body.id);
        if (!categoryId) {
            return res.status(400).json({ error: "Category ID is required." });
        }

        const categoryData = {
            name: validator.escape(req.body.name),
        };

        await dbService.updateCategory(categoryId, categoryData);
        res.sendStatus(200);
    } catch (err) {
        console.error('Error updating category:', err);
        res.status(500).json({
            error: "Internal Server Error",
            message: "An unexpected error occurred.",
        });
    }
});