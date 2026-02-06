const app = require("express")();
const bodyParser = require("body-parser");
const dbService = require("./dbService");
const { auth, checkPermission } = require("./middleware/auth");
const validator = require("validator");
const sanitizeFilename = require('sanitize-filename');
const multer = require("multer");
const path = require("path");
const { filterFile } = require('../assets/js/utils');

const maxFileSize = 2097152; // 2MB
const appName = process.env.APPNAME || 'PharmaSpot';
const appData = process.env.APPDATA || '';

const storage = multer.diskStorage({
    destination: path.join(appData, appName, "uploads"),
    filename: function (req, file, callback) {
        callback(null, Date.now() + path.extname(file.originalname));
    },
});

const upload = multer({
    storage: storage,
    limits: { fileSize: maxFileSize },
    fileFilter: filterFile,
}).single("imagename");

app.use(bodyParser.json());

/**
 * GET endpoint: Get the welcome message for the Inventory API.
 */
app.get("/", function (req, res) {
    res.send("Inventory API (Supabase Integrated)");
});

/**
 * GET endpoint: Get product details by product ID.
 */
app.get("/product/:productId", async function (req, res) {
    try {
        if (!req.params.productId) {
            return res.status(400).send("ID field is required.");
        }
        const product = await dbService.getProductById(req.params.productId);
        res.json(product);
    } catch (err) {
        console.error('Error fetching product:', err);
        res.status(500).json({ error: "Internal Server Error", message: err.message });
    }
});

/**
 * GET endpoint: Get details of all products.
 */
app.get("/products", async function (req, res) {
    try {
        const products = await dbService.getProducts();
        res.json(products);
    } catch (err) {
        console.error('Error fetching products:', err);
        res.status(500).json({ error: "Internal Server Error", message: err.message });
    }
});

/**
 * POST endpoint: Create or update a product.
 */
app.post("/product", auth, checkPermission('perm_products'), function (req, res) {
    upload(req, res, async function (err) {
        if (err) {
            return res.status(400).json({ error: 'Upload Error', message: err.message });
        }

        try {
            let image = req.body.img ? sanitizeFilename(req.body.img) : "";
            if (req.file) {
                image = sanitizeFilename(req.file.filename);
            }

            const productData = {
                barcode: req.body.barcode ? validator.escape(req.body.barcode) : null,
                expiration_date: req.body.expirationDate ? validator.escape(req.body.expirationDate) : null,
                price: parseFloat(req.body.price) || 0,
                category_id: req.body.category ? parseInt(req.body.category) : null,
                quantity: parseInt(req.body.quantity) || 0,
                name: validator.escape(req.body.name),
                stock_type: req.body.stock === "on" ? 0 : 1,
                min_stock: parseInt(req.body.minStock) || 0,
                image_url: image,
            };

            if (req.body.id && req.body.id !== "") {
                productData.id = parseInt(req.body.id);
            }

            await dbService.upsertProduct(productData);
            res.sendStatus(200);
        } catch (err) {
            console.error('Error upserting product:', err);
            res.status(500).json({ error: "Internal Server Error", message: err.message });
        }
    });
});

/**
 * DELETE endpoint: Delete a product by product ID.
 */
app.delete("/product/:productId", auth, checkPermission('perm_products'), async function (req, res) {
    try {
        await dbService.deleteProduct(req.params.productId);
        res.sendStatus(200);
    } catch (err) {
        console.error('Error deleting product:', err);
        res.status(500).json({ error: "Internal Server Error", message: err.message });
    }
});

/**
 * POST endpoint: Find a product by SKU code (barcode).
 */
app.post("/product/sku", async function (req, res) {
    try {
        const sku = validator.escape(req.body.skuCode);
        const product = await dbService.getProductByBarcode(sku);
        res.json(product);
    } catch (err) {
        console.error('Error fetching product by SKU:', err);
        res.status(500).json({ error: "Internal Server Error", message: err.message });
    }
});

/**
 * Function to decrement inventory quantities based on transaction items.
 */
app.decrementInventory = async function (products) {
    for (const item of products) {
        try {
            await dbService.decrementStock(item.id, item.quantity);
        } catch (err) {
            console.error(`Failed to decrement stock for product ${item.id}:`, err);
        }
    }
};

module.exports = app;
