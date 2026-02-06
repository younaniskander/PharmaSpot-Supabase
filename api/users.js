const app = require("express")();
const bodyParser = require("body-parser");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const validator = require("validator");
const dbService = require("./dbService");
const { auth } = require("./middleware/auth");

app.use(bodyParser.json());

app.get("/", function (req, res) {
    res.send("Users API (Supabase Integrated)");
});

/**
 * POST endpoint: Authenticate user login and return JWT.
 */
app.post("/login", async function (req, res) {
    try {
        const username = validator.escape(req.body.username);
        const user = await dbService.getUserByUsername(username);

        if (user) {
            const match = await bcrypt.compare(req.body.password, user.password_hash);
            if (match) {
                const loginStatus = "Logged In_" + new Date().toISOString();
                await dbService.updateUserStatus(user.id, loginStatus);
                
                // Generate JWT
                const token = jwt.sign(
                    { 
                        id: user.id, 
                        username: user.username,
                        perm_products: user.perm_products,
                        perm_categories: user.perm_categories,
                        perm_transactions: user.perm_transactions,
                        perm_users: user.perm_users,
                        perm_settings: user.perm_settings
                    },
                    process.env.JWT_SECRET,
                    { expiresIn: '24h' }
                );

                const { password_hash, ...userWithoutPassword } = user;
                return res.json({ 
                    ...userWithoutPassword, 
                    token,
                    auth: true 
                });
            }
        }
        res.status(401).json({ auth: false, message: "Invalid username or password" });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ auth: false, message: err.message });
    }
});

/**
 * GET endpoint: Log out a user.
 */
app.get("/logout/:userId", auth, async function (req, res) {
    try {
        const status = "Logged Out_" + new Date().toISOString();
        await dbService.updateUserStatus(req.params.userId, status);
        res.sendStatus(200);
    } catch (err) {
        console.error('Logout error:', err);
        res.status(500).send(err.message);
    }
});

module.exports = app;
