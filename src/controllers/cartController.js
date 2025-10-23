import Cart from "../models/Cart.js";
import Product from "../models/Product.js";

// Utility to generate guestUserId
const generateGuestUserId = () => `guest_${Date.now()}_${Math.floor(Math.random() * 10000)}`;

// ==================== Add to Cart ====================
export const addToCart = async (req, res) => {
  try {
    let { guestUserId, productId, variantName, price, quantity } = req.body;
    const qty = quantity && quantity > 0 ? quantity : 1;

    // Validate product exists
    const product = await Product.findById(productId).lean();
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    // Validate variant exists
    const variant = product.variants?.find(v => v.name === variantName);
    if (!variant) {
      return res.status(400).json({ success: false, message: "Invalid variant selected" });
    }

    // Validate price matches variant
    if (variant.price !== price) {
      return res.status(400).json({ success: false, message: "Price does not match variant" });
    }

    // Guest user: generate guestUserId if not provided
    if (!req.user && !guestUserId) {
      guestUserId = generateGuestUserId();
      req.body.guestUserId = guestUserId;
    }

    // Find existing cart
    let cart;
    if (req.user) {
      cart = await Cart.findOne({ userId: req.user._id });
    } else {
      cart = await Cart.findOne({ guestUserId });
    }

    if (!cart) {
      // Create new cart
      cart = await Cart.create({
        userId: req.user?._id,
        guestUserId: guestUserId || null,
        products: [{ productId, variantName, price, quantity: qty }],
      });
    } else {
      // Check if product + variant already exists
      const existingIndex = cart.products.findIndex(
        p => p.productId.toString() === productId && p.variantName === variantName
      );

      if (existingIndex > -1) {
        cart.products[existingIndex].quantity += qty;
        cart.products[existingIndex].price = price;
      } else {
        cart.products.push({ productId, variantName, price, quantity: qty });
      }

      await cart.save();
    }

    res.status(200).json({ success: true, message: "Product added to cart successfully", guestUserId, cart });
  } catch (err) {
    console.error("Error adding to cart:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ==================== Get Cart ====================
export const getCart = async (req, res) => {
  try {
    let cart;

    if (req.user) {
      cart = await Cart.findOne({ userId: req.user._id }).populate("products.productId");
    } else {
      const { guestUserId } = req.query;
      if (!guestUserId) {
        return res.status(400).json({ success: false, message: "guestUserId is required" });
      }
      cart = await Cart.findOne({ guestUserId }).populate("products.productId");
    }

    // If no cart exists, return empty products array and totalAmount = 0
    if (!cart) {
      return res.status(200).json({
        success: true,
        totalAmount: 0,
        products: []
      });
    }

    // Calculate total amount
    const totalAmount = cart.products.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    res.status(200).json({ success: true, totalAmount, products: cart.products });
  } catch (err) {
    console.error("Error fetching cart:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};


// ==================== Update Cart Item ====================
export const updateCartItem = async (req, res) => {
  try {
    const { guestUserId, productId, variantName, quantity } = req.body;

    if (!productId || !variantName) {
      return res.status(400).json({ success: false, message: "productId and variantName required" });
    }

    let cart;
    if (req.user) {
      cart = await Cart.findOne({ userId: req.user._id });
    } else {
      if (!guestUserId) {
        return res.status(400).json({ success: false, message: "guestUserId required for guests" });
      }
      cart = await Cart.findOne({ guestUserId });
    }

    if (!cart) return res.status(404).json({ success: false, message: "Cart not found" });

    const itemIndex = cart.products.findIndex(
      p => p.productId.toString() === productId && p.variantName === variantName
    );

    if (itemIndex === -1) {
      return res.status(404).json({ success: false, message: "Product not in cart" });
    }

    cart.products[itemIndex].quantity = quantity > 0 ? quantity : 1;
    await cart.save();

    res.status(200).json({ success: true, message: "Cart item updated successfully", cart });
  } catch (err) {
    console.error("Error updating cart item:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ==================== Remove Cart Item ====================
export const removeCartItem = async (req, res) => {
  try {
    const { guestUserId, productId } = req.body;

    if (!productId) {
      return res.status(400).json({ success: false, message: "productId required" });
    }

    let cart;
    if (req.user) {
      cart = await Cart.findOne({ userId: req.user._id });
    } else {
      if (!guestUserId) {
        return res.status(400).json({ success: false, message: "guestUserId required for guests" });
      }
      cart = await Cart.findOne({ guestUserId });
    }

    if (!cart) return res.status(404).json({ success: false, message: "Cart not found" });

    cart.products = cart.products.filter(p => p.productId.toString() !== productId);
    await cart.save();

    res.status(200).json({ success: true, message: "Cart item removed successfully", cart });
  } catch (err) {
    console.error("Error removing cart item:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ==================== Merge Guest Cart into Logged-in User ====================
export const mergeGuestCart = async (req, res) => {
  try {
    const { guestUserId } = req.body;

    if (!req.user) {
      return res.status(401).json({ success: false, message: "User must be logged in" });
    }

    if (!guestUserId) {
      return res.status(400).json({ success: false, message: "guestUserId is required to merge cart" });
    }

    // Find guest cart
    const guestCart = await Cart.findOne({ guestUserId });
    if (!guestCart || !guestCart.products.length) {
      return res.status(200).json({ success: true, message: "No guest cart to merge" });
    }

    // Find or create logged-in user's cart
    let userCart = await Cart.findOne({ userId: req.user._id });
    if (!userCart) {
      userCart = await Cart.create({
        userId: req.user._id,
        products: [],
      });
    }

    // Merge products: sum quantities if product+variant exists
    guestCart.products.forEach((guestItem) => {
      const index = userCart.products.findIndex(
        (p) =>
          p.productId.toString() === guestItem.productId.toString() &&
          p.variantName === guestItem.variantName
      );

      if (index > -1) {
        userCart.products[index].quantity += guestItem.quantity;
      } else {
        userCart.products.push(guestItem);
      }
    });

    await userCart.save();
    await guestCart.deleteOne(); // cleanup guest cart

    res.status(200).json({
      success: true,
      message: "Guest cart merged successfully",
      cart: userCart,
    });
  } catch (err) {
    console.error("Error merging guest cart:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
