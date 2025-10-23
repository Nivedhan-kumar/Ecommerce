import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String },
  lastname: { type: String },
  email: { type: String, required: true, unique: true },
  mobile: { type: String }, // added mobile number
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model("User", userSchema);
