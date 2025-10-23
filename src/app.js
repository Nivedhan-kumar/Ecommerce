import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.js";
import productRoutes from "./routes/product.js";
import cart from "./routes/cartRoutes.js"
import errorHandler from "./middlewares/errorMiddleware.js";
import profileRoutes from "./routes/profileRoutes.js"
import addressRoutes from "./routes/addressRoutes.js"
import orderRoutes from "./routes/orderRoutes.js"
import paymentRoutes from "./routes/payment.js";

dotenv.config();

const app = express();

// Middleware

app.use(express.json());
app.use(cors({
  origin: "*" // allow all origins for testing; in production, restrict to your frontend domain
}));
app.use("/api/payment", paymentRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/cart", cart);
app.use("/api/profile", profileRoutes);
app.use("/api/address", addressRoutes);
app.use("/api/orders", orderRoutes);
// Health check route
app.get("/", (req, res) => {
  res.json({ message: "E-commerce API is running..." });
});
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    code: 404,
    message: `Route ${req.originalUrl} not found`
  });
});
app.use(errorHandler);
export default app;
