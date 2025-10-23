import mongoose from "mongoose";

const guestCartSchema = new mongoose.Schema({
  guestCartId: { type: String, required: true, unique: true },
  products: [
    {
      productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
      quantity: { type: Number, default: 1 },
    }
  ]
}, { timestamps: true });

export default mongoose.model("GuestCart", guestCartSchema);
