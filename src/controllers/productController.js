import mongoose from "mongoose";
import Product from "../models/Product.js";
import { AppError } from "../middlewares/errorMiddleware.js";

/**
 * Helpers
 */
const parsePagination = (page, limit) => {
  const DEFAULT_PAGE = 1;
  const DEFAULT_LIMIT = 20;
  const MAX_LIMIT = 100;

  let p = parseInt(page);
  let l = parseInt(limit);

  if (isNaN(p) || p < 1) p = DEFAULT_PAGE;
  if (isNaN(l) || l < 1) l = DEFAULT_LIMIT;
  if (l > MAX_LIMIT) l = MAX_LIMIT;

  const skip = (p - 1) * l;
  return { page: p, limit: l, skip };
};

/**
 * Build a projection to return only fields we want (adjust if you need more)
 */
const productProjection = "productImage heading subText variants category featured description ingredients benefits createdAt";

/**
 * Allowed sort options:
 *  - newest (createdAt desc)
 *  - price_asc / price_desc (uses variants[0].price as fallback when no variants are normalized)
 *  - heading_asc / heading_desc
 */
const buildSort = (sort) => {
  switch ((sort || "").toLowerCase()) {
    case "newest":
      return { createdAt: -1 };
    case "price_asc":
      // best-effort: sorts by variants.0.price if consistent
      return { "variants.0.price": 1 };
    case "price_desc":
      return { "variants.0.price": -1 };
    case "heading_asc":
      return { heading: 1 };
    case "heading_desc":
      return { heading: -1 };
    default:
      return { createdAt: -1 }; // default: newest first
  }
};

/**
 * 1) Get all products (featured + non-featured), optional filters via query:
 * - category (string)
 * - featured (true|false)
 * - page, limit, sort
 */
export const getAllProducts = async (req, res, next) => {
  try {
    const { category, featured, sort } = req.query;
    const { page, limit, skip } = parsePagination(req.query.page, req.query.limit);

    const filter = {};
    if (category && category !== "all") filter.category = category;
    if (typeof featured !== "undefined") {
      // allow featured=true or featured=false
      if (featured === "true") filter.featured = true;
      else if (featured === "false") filter.featured = false;
    }

    const sortObj = buildSort(sort);

    const [data, total] = await Promise.all([
      Product.find(filter)
        .select(productProjection)
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      Product.countDocuments(filter),
    ]);

    res.set("Cache-Control", "public, max-age=60"); // cache for 60s
    res.json({
      success: true,
      total,
      count: data.length,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      data,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * 2) Get featured products across all categories
 * GET /api/products/featured
 */
export const getFeaturedProducts = async (req, res, next) => {
  try {
    const { sort } = req.query;
    const { page, limit, skip } = parsePagination(req.query.page, req.query.limit);

    const filter = { featured: true };
    const sortObj = buildSort(sort);

    const [data, total] = await Promise.all([
      Product.find(filter)
        .select(productProjection)
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      Product.countDocuments(filter),
    ]);

    res.set("Cache-Control", "public, max-age=60");
    res.json({
      success: true,
      total,
      count: data.length,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      data,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * 3) Get featured products for a particular category
 * GET /api/products/featured/category/:category
 */
export const getFeaturedByCategory = async (req, res, next) => {
  try {
    const { category } = req.params;
    if (!category) throw new AppError("Category is required", 400);

    const { sort } = req.query;
    const { page, limit, skip } = parsePagination(req.query.page, req.query.limit);

    const filter = { featured: true, category };
    const sortObj = buildSort(sort);

    const [data, total] = await Promise.all([
      Product.find(filter)
        .select(productProjection)
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      Product.countDocuments(filter),
    ]);

    res.set("Cache-Control", "public, max-age=60");
    res.json({
      success: true,
      total,
      count: data.length,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      data,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * 4) Get products by category (featured + non-featured)
 * GET /api/products/category/:category
 */
export const getProductsByCategory = async (req, res, next) => {
  try {
    const { category } = req.params;
    if (!category) throw new AppError("Category is required", 400);

    const { featured, sort } = req.query;
    const { page, limit, skip } = parsePagination(req.query.page, req.query.limit);

    const filter = { category };
    if (featured === "true") filter.featured = true;

    const sortObj = buildSort(sort);

    const [data, total] = await Promise.all([
      Product.find(filter)
        .select(productProjection)
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      Product.countDocuments(filter),
    ]);

    res.set("Cache-Control", "public, max-age=60");
    res.json({
      success: true,
      total,
      count: data.length,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      data,
    });
  } catch (err) {
    next(err);
  }
};


/**
 * 5) Get product details by id
 * GET /api/products/:id
 */
export const getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError("Invalid product ID", 400);
    }

    const product = await Product.findById(id).lean();
    if (!product) {
      throw new AppError("Product not found", 404);
    }

    res.set("Cache-Control", "public, max-age=60");
    res.json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
};

/**
 * 6) Get recommended products for a product (same category, exclude current)
 * GET /api/products/:id/recommended
 */
export const getRecommendedProducts = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { sort } = req.query;
    const { page, limit, skip } = parsePagination(req.query.page, req.query.limit);

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError("Invalid product ID", 400);
    }

    const product = await Product.findById(id).lean();
    if (!product) {
      throw new AppError("Product not found", 404);
    }

    // Recommended: same category, exclude current product
    const filter = {
      _id: { $ne: product._id },
      category: product.category,
    };

    // Optionally prefer featured in recommendations (if you want)
    // e.g., const filter = { _id: { $ne: product._id }, category: product.category, featured: true };

    const sortObj = buildSort(sort);

    const [data, total] = await Promise.all([
      Product.find(filter)
        .select(productProjection)
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      Product.countDocuments(filter),
    ]);

    res.set("Cache-Control", "public, max-age=60");
    res.json({
      success: true,
      total,
      count: data.length,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      data,
    });
  } catch (err) {
    next(err);
  }
};

export const searchProducts = async (req, res) => {
  try {
    const { q, page = 1, limit = 20 } = req.query;

    if (!q || q.trim().length === 0) {
      return res.status(400).json({ success: false, message: "Search query is required" });
    }

    const query = q.trim();

    const regex = new RegExp("^" + query, "i"); // prefix match, case-insensitive

    const products = await Product.find({
      $or: [{ heading: regex }, { subText: regex }],
    })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .sort({ heading: 1 }); // optional sort

    const total = await Product.countDocuments({
      $or: [{ heading: regex }, { subText: regex }],
    });

    res.status(200).json({
      success: true,
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      totalPages: Math.ceil(total / limit),
      products,
    });
  } catch (err) {
    console.error("Error in searchProducts:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
