import mongoose from "mongoose";

const addressSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  firstname: { type: String, required: true, trim: true },
  lastname: { type: String, trim: true },
  email: { type: String, trim: true },
  phone: { type: String, required: true, trim: true },
  country: { type: String, required: true },
  addressLine1: { type: String, required: true },
  addressLine2: { type: String },
  city: { type: String, required: true },
  state: { type: String, required: true },
  pinCode: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model("Address", addressSchema);
