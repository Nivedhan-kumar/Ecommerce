import Otp from "../models/Otp.js";
import User from "../models/User.js";
import jwt from "jsonwebtoken";

const generateOtp = () => Math.floor(1000 + Math.random() * 9000).toString();

// Step 1: Request OTP for login
export const requestLoginOtp = async (req, res) => {
  try {
    const { phone } = req.body;

    if (!phone) {
      return res.status(400).json({ success: false, message: "Phone number required" });
    }

    const existingUser = await User.findOne({ phone });
    if (!existingUser) {
      return res.status(400).json({ success: false, message: "User not found. Please sign up." });
    }

    const otpCode = generateOtp();
    await Otp.deleteMany({ phone });
    await Otp.create({ phone, otp: otpCode });

    console.log(`Login OTP for ${phone}: ${otpCode}`);

    res.status(200).json({ success: true, message: "OTP sent successfully", otp: otpCode });
  } catch (err) {
    console.error("Error in requestLoginOtp:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// Step 2: Verify OTP for login
export const verifyLoginOtp = async (req, res) => {
  try {
    const { phone, otp } = req.body;

    if (!phone || !otp) {
      return res.status(400).json({ success: false, message: "Phone and OTP required" });
    }

    const otpDoc = await Otp.findOne({ phone, otp });
    if (!otpDoc) {
      return res.status(400).json({ success: false, message: "Invalid or expired OTP" });
    }

    const user = await User.findOne({ phone });
    if (!user) {
      return res.status(400).json({ success: false, message: "User not found. Please sign up." });
    }

    await Otp.deleteMany({ phone });

    const token = jwt.sign({ id: user._id, phone: user.phone }, process.env.JWT_SECRET || "secret123", { expiresIn: "7d" });

    res.status(200).json({ success: true, message: "Login successful", token, user });
  } catch (err) {
    console.error("Error in verifyLoginOtp:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
