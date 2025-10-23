import User from "../models/User.js";
import Otp from "../models/Otp.js";
import jwt from "jsonwebtoken";
import { sendOtpEmail } from "../utils/sendMail.js";

// Generate 6-digit OTP
const generateOtp = () => Math.floor(100000 + Math.random() * 900000).toString();

// 📩 Request OTP (auto-creates user if new)
export const requestOtp = async (req, res) => {
  try {
    const { email, name } = req.body;
    if (!email) return res.status(400).json({ success: false, message: "Email is required" });

    // Find or create user
    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({ email, name });
    }

    // Generate OTP & expiry
    const otpCode = generateOtp();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await Otp.findOneAndUpdate(
      { email },
      { otp: otpCode, expiresAt },
      { upsert: true, new: true }
    );

    // Send OTP
    await sendOtpEmail(email, otpCode);

    res.status(200).json({
      success: true,
      message: "OTP sent successfully. Please check your email.",
      nextStep: "verify_otp",
    });
  } catch (err) {
    console.error("Error in requestOtp:", err);
    res.status(500).json({ success: false, message: "Server error. Please try again later." });
  }
};

// 🔁 Resend OTP
export const resendOtp = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: "Email is required" });

    const user = await User.findOne({ email });
    if (!user)
      return res.status(404).json({ success: false, message: "User not found. Please sign up first." });

    const otpCode = generateOtp();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await Otp.findOneAndUpdate(
      { email },
      { otp: otpCode, expiresAt },
      { upsert: true, new: true }
    );

    await sendOtpEmail(email, otpCode);

    res.status(200).json({
      success: true,
      message: "OTP resent successfully. Please check your email again.",
      nextStep: "verify_otp",
    });
  } catch (err) {
    console.error("Error in resendOtp:", err);
    res.status(500).json({ success: false, message: "Server error. Please try again later." });
  }
};

// ✅ Verify OTP and Login
export const verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp)
      return res.status(400).json({ success: false, message: "Email and OTP are required" });

    const otpRecord = await Otp.findOne({ email });
    if (!otpRecord)
      return res.status(400).json({ success: false, message: "OTP not found. Please request OTP again." });
    if (otpRecord.expiresAt < new Date())
      return res.status(400).json({ success: false, message: "OTP expired. Please request a new one." });
    if (otpRecord.otp !== otp)
      return res.status(400).json({ success: false, message: "Invalid OTP. Please try again." });

    // OTP valid → delete it
    await Otp.deleteOne({ email });

    // Fetch user
    const user = await User.findOne({ email });
    if (!user)
      return res.status(404).json({ success: false, message: "User not found." });

    // Generate JWT
    const token = jwt.sign(
      { id: user._id, email: user.email },
      process.env.JWT_SECRET || "secret123",
      { expiresIn: "7d" }
    );

    res.status(200).json({
      success: true,
      message: "OTP verified successfully. Logged in successfully.",
      token,
      user,
    });
  } catch (err) {
    console.error("Error in verifyOtp:", err);
    res.status(500).json({ success: false, message: "Server error. Please try again later." });
  }
};
