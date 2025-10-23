import Razorpay from "razorpay";
import dotenv from "dotenv";
import crypto from "crypto";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import Address from "../models/Address.js";

dotenv.config();

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

export const createOrder = async (req, res) => {
  try {
    const { amount, currency, items, shippingAddressId, paymentMethod } = req.body;
    const userId = req.user._id;
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: "No items provided" });
    }
    // Fetch shipping address
    const shippingAddress = await Address.findById(shippingAddressId);
    if (!shippingAddress) {
      return res.status(400).json({ success: false, message: "Invalid shipping address" });
    }

    let subtotal = 0;
    const orderItems = [];

    // Validate each product and calculate subtotal
    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product) {
        return res.status(400).json({ success: false, message: `Product not found: ${item.productId}` });
      }

      // Check variant exists
      const variant = product.variants.find(v => v.name === item.variantName);
      if (!variant) {
        return res.status(400).json({ success: false, message: `Variant not found for product ${product._id}` });
      }

      // Check price matches variant
      if (variant.price !== item.price) {
        return res.status(400).json({ success: false, message: `Price mismatch for product ${product._id}` });
      }

      const productTotal = item.price * item.quantity;
      subtotal += productTotal;

      orderItems.push({
        productId: product._id,
        productImage: product.productImage,
        heading: product.heading,
        subText: product.subText,
        category: product.category,
        variantName: variant.name,
        price: item.price,
        quantity: item.quantity,
      });
    }

    // Temporary delivery charge & tax
    const deliveryCharge = 50; // ₹50 flat for now
    const taxAmount = Math.round(subtotal * 0.1); // 10% tax

    const totalAmount = subtotal + taxAmount + deliveryCharge;

    // Create Razorpay order
    const options = {
      amount: totalAmount * 100, // amount in paise
      currency: currency || "INR",
      receipt: `receipt_${Date.now()}`,
    };

    const razorpayOrder = await razorpay.orders.create(options);

    // Save order in DB
    const order = await Order.create({
      user: userId,
      items: orderItems,
      shippingAddress: shippingAddressId,
      subtotal,
      taxAmount,
      deliveryCharge,
      totalAmount,
      currency: currency || "INR",
      paymentMethod: paymentMethod || "ONLINE",
      paymentStatus: "PENDING",
      razorpayOrderId: razorpayOrder.id,
    });

    res.status(200).json({
      success: true,
      order: {
        id: razorpayOrder.id,
        amount: totalAmount * 100,
        currency: razorpayOrder.currency,
        receipt: razorpayOrder.receipt,
        status: razorpayOrder.status,
      },
      key: process.env.RAZORPAY_KEY_ID,
      orderId: order._id, // DB order id
      subtotal,
      taxAmount,
      deliveryCharge,
      totalAmount,
    });

  } catch (error) {
    console.error("Create order error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
export const verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !orderId) {
      return res.status(400).json({ success: false, message: "Missing required fields" });
    }
    const order = await Order.findOne({ _id: orderId, razorpayOrderId: razorpay_order_id });
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found or mismatched" });
    }
    const sign = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(sign.toString())
      .digest("hex");
    if (expectedSignature !== razorpay_signature) {
      order.paymentStatus = "FAILED";
      await order.save();
      return res.status(400).json({ success: false, message: "Invalid signature, possible fraud" });
    }
    order.paymentStatus = "SUCCESS";
    order.razorpayPaymentId = razorpay_payment_id;
    order.razorpaySignature = razorpay_signature;
    await order.save();
    res.status(200).json({
      success: true,
      message: "Payment verified successfully",
      orderId: order._id,
      paymentId: razorpay_payment_id,
      paymentStatus: order.paymentStatus,
    });
  } catch (error) {
    console.error("Payment verification error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};