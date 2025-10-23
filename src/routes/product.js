import express from "express";
import {
  getAllProducts,
  getProductById,
  getRecommendedProducts,
  searchProducts
} from "../controllers/productController.js";

const router = express.Router();

/**
 * 1️⃣ Get all products
 * - Supports query params:
 *    ?category=fruits
 *    ?featured=true
 *    ?page=1&limit=10
 *    ?sort=price_asc
 * 
 * Example:
 *   /api/products                → all products
 *   /api/products?featured=true  → only featured
 *   /api/products?category=fruits → fruits only
 *   /api/products?category=fruits&featured=true → featured fruits
 */
router.get("/", getAllProducts);
router.get("/search", searchProducts);

/**
 * 2️⃣ Get product details by ID
 *    /api/products/:id
 */
router.get("/:id", getProductById);

/**
 * 3️⃣ Get recommended products (same category)
 *    /api/products/:id/recommended
 */
router.get("/:id/recommended", getRecommendedProducts);

export default router;
