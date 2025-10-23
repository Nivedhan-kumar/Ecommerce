import express from "express";
import { addToCart, getCart, updateCartItem, removeCartItem,mergeGuestCart } from "../controllers/cartController.js";
import { optionalAuth } from "../middlewares/optionalAuth.js";
import { protect } from "../middlewares/authMiddleware.js";

const router = express.Router();

// All routes use optionalAuth
router.use(optionalAuth);

// Add to cart
router.post("/", addToCart);

// Get cart
router.get("/", getCart);

// Update quantity
router.put("/", updateCartItem);

// Remove item
router.delete("/", removeCartItem);

router.post("/merge", protect, mergeGuestCart);

export default router;
