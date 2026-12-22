
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const businessRoutes = require("./routes/businessRoutes");
const teamRoutes = require("./routes/teamRoutes");
const productRoutes = require("./routes/productRoutes");
const inventoryRoutes = require("./routes/inventoryRoutes");
const orderRoutes = require("./routes/orderRoutes");
const invoiceRoutes = require("./routes/invoiceRoutes");
const superAdminRoutes = require("./routes/superAdminRoutes");
const businessDashboardRoutes = require("./routes/businessDashboardRoutes");
const notificationRoutes = require("./routes/notificationRoutes");

const app = express();

console.log("BIZFLOW BACKEND SERVER LOADED:", __filename);

app.use(cors());
app.use(express.json());

// API Routes
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/businesses", businessRoutes);
app.use("/api/v1/team", teamRoutes);
app.use("/api/v1/products", productRoutes);
app.use("/api/v1/inventory", inventoryRoutes);
app.use("/api/v1/orders", orderRoutes);
app.use("/api/v1/invoices", invoiceRoutes);
app.use("/api/v1/super-admin", superAdminRoutes);
app.use("/api/v1/business-dashboard", businessDashboardRoutes);
app.use("/api/v1/notifications", notificationRoutes);


// Welcome Route
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Welcome to BizFlow API"
    });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    await connectDB();

    app.listen(PORT, () => {
        console.log(`BizFlow server running on port ${PORT}`);
    });
};

startServer();
