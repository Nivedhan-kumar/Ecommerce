import express from "express";
import { getMyOrders, getOrderById, cancelOrder } from "../controllers/orderController.js";
import { protect } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.get("/", protect, getMyOrders);      // Get all my orders
router.get("/:id", protect, getOrderById);  // Get single order by ID
router.put("/cancel/:id", protect, cancelOrder);

export default router;
