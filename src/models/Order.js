import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  productImage: String,
  heading: String,
  subText: String,
  category: String,
  variantName: String,
  price: { type: Number, required: true },
  quantity: { type: Number, required: true },
});

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    items: [orderItemSchema],
    shippingAddress: { type: mongoose.Schema.Types.ObjectId, ref: "Address", required: true },

    subtotal: { type: Number, required: true },
    taxAmount: { type: Number, required: true },
    deliveryCharge: { type: Number, required: true },
    totalAmount: { type: Number, required: true },

    currency: { type: String, default: "INR" },
    paymentMethod: { type: String, default: "ONLINE" },
    paymentStatus: { type: String, enum: ["PENDING", "SUCCESS", "FAILED", "CANCELED"], default: "PENDING" },

    razorpayOrderId: String,
    razorpayPaymentId: String,
    razorpaySignature: String,
  },
  { timestamps: true }
);

export default mongoose.model("Order", orderSchema);
