import Otp from "../models/Otp.js";
import User from "../models/User.js";
import jwt from "jsonwebtoken";

const generateOtp = () => Math.floor(1000 + Math.random() * 9000).toString();

// Step 1: Request OTP for signup
export const requestSignupOtp = async (req, res) => {
  try {
    const { phone, name } = req.body;

    if (!phone || !name) {
      return res.status(400).json({ success: false, message: "Phone and Name required" });
    }

    const existingUser = await User.findOne({ phone });
    if (existingUser) {
      return res.status(400).json({ success: false, message: "User already exists. Please login." });
    }

    const otpCode = generateOtp();
    await Otp.deleteMany({ phone });
    await Otp.create({ phone, otp: otpCode });

    console.log(`Signup OTP for ${phone}: ${otpCode}`);

    res.status(200).json({ success: true, message: "OTP sent successfully", otp: otpCode });
  } catch (err) {
    console.error("Error in requestSignupOtp:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// Step 2: Verify OTP for signup
export const verifySignupOtp = async (req, res) => {
  try {
    const { phone, otp, name } = req.body;

    if (!phone || !otp || !name) {
      return res.status(400).json({ success: false, message: "Phone, Name, and OTP required" });
    }

    const otpDoc = await Otp.findOne({ phone, otp });
    if (!otpDoc) {
      return res.status(400).json({ success: false, message: "Invalid or expired OTP" });
    }

    let user = await User.findOne({ phone });
    if (user) {
      return res.status(400).json({ success: false, message: "User already exists. Please login." });
    }

    user = await User.create({ phone, name });
    await Otp.deleteMany({ phone });

    const token = jwt.sign({ id: user._id, phone: user.phone }, process.env.JWT_SECRET || "secret123", { expiresIn: "7d" });

    res.status(201).json({ success: true, message: "Signup successful", token, user });
  } catch (err) {
    console.error("Error in verifySignupOtp:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
