const app = require("express")();
const bodyParser = require("body-parser");
const dbService = require("./dbService");
const { auth, checkPermission } = require("./middleware/auth");
const multer = require("multer");
const sanitizeFilename = require('sanitize-filename');
const fs = require("fs");
const path = require("path");
const validator = require("validator");
const { filterFile } = require('../assets/js/utils');

const appName = process.env.APPNAME || 'PharmaSpot';
const appData = process.env.APPDATA || '';
const maxFileSize = 2097152; // 2MB
const defaultLogoName = "logo";

const storage = multer.diskStorage({
    destination: path.join(appData, appName, "uploads"),
    filename: function (req, file, callback) {
        callback(null, defaultLogoName + path.extname(file.originalname));
    },
});

const upload = multer({
    storage: storage,
    limits: { fileSize: maxFileSize },
    fileFilter: filterFile,
}).single("imagename");

app.use(bodyParser.json());

module.exports = app;

/**
 * GET endpoint: Get the welcome message for the Settings API.
 */
app.get("/", function (req, res) {
    res.send("Settings API (Supabase Integrated)");
});

/**
 * GET endpoint: Get settings details.
 */
app.get("/get", async function (req, res) {
    try {
        const settings = await dbService.getSettings();
        res.json(settings);
    } catch (err) {
        console.error('Error fetching settings:', err);
        res.status(500).json({
            error: "Internal Server Error",
            message: "An unexpected error occurred.",
        });
    }
});

/**
 * POST endpoint: Create or update settings.
 */
app.post("/post", auth, checkPermission('perm_settings'), function (req, res) {
    upload(req, res, async function (err) {
        if (err) {
            if (err instanceof multer.MulterError) {
                console.error('Upload Error:', err);
                return res.status(400).json({
                    error: 'Upload Error',
                    message: err.message,
                });
            } else {
                console.error('Unknown Error:', err);
                return res.status(500).json({
                    error: 'Internal Server Error',
                    message: err.message,
                });
            }
        }

        try {
            let image = "";

            if (req.body.img && validator.escape(req.body.img) !== "") {
                image = sanitizeFilename(req.body.img);
            }

            if (req.file) {
                image = sanitizeFilename(req.file.filename);
            }

            if (req.body.remove === "1" && image) {
                try {
                    let imgPath = path.join(appData, appName, "uploads", image);
                    if (!req.file) {
                        fs.unlinkSync(imgPath);
                        image = "";
                    }
                } catch (err) {
                    console.error('Error deleting image:', err);
                }
            }

            const settingsData = {
                app_name: validator.escape(req.body.app || ""),
                store_name: validator.escape(req.body.store || ""),
                address_one: validator.escape(req.body.address_one || ""),
                address_two: validator.escape(req.body.address_two || ""),
                contact: validator.escape(req.body.contact || ""),
                tax: validator.escape(req.body.tax || ""),
                symbol: validator.escape(req.body.symbol || ""),
                percentage: validator.escape(req.body.percentage || ""),
                charge_tax: req.body.charge_tax === "on" || req.body.charge_tax === true,
                footer: validator.escape(req.body.footer || ""),
                logo_url: image,
            };

            await dbService.updateSettings(settingsData);
            res.sendStatus(200);
        } catch (err) {
            console.error('Error updating settings:', err);
            res.status(500).json({
                error: "Internal Server Error",
                message: "An unexpected error occurred.",
            });
        }
    });
});