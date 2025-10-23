import mongoose from "mongoose";

const variantSchema = new mongoose.Schema({
  name: { type: String, required: true },   // e.g., "1000ml", "500ml"
  price: { type: Number, required: true }
});

const productSchema = new mongoose.Schema(
  {
    productImage: { type: String, required: true }, 
    heading: { type: String, required: true },
    subText: { type: String },
    category: { type: String, required: true },  // e.g., "fruits", "snacks"
    featured: { type: Boolean, default: false }, // true for featured products
    variants: [variantSchema],                   // multiple variants with prices
    description: { type: String },
    ingredients: { type: [String] },
    benefits: { type: [String] }
  },
  { timestamps: true }
);
productSchema.index({ heading: 1 });
productSchema.index({ subText: 1 });
export default mongoose.model("Product", productSchema);
