import Otp from "../models/Otp.js";
import User from "../models/User.js";
import jwt from "jsonwebtoken";

export const verifyOtp = async (req, res) => {
  try {
    const { phone, otp, name } = req.body;

    if (!phone || !otp) {
      return res.status(400).json({ success: false, message: "Phone and OTP required" });
    }

    const otpDoc = await Otp.findOne({ phone, otp });
    if (!otpDoc) {
      return res.status(400).json({ success: false, message: "Invalid or expired OTP" });
    }

    let user = await User.findOne({ phone });

    // if user doesn't exist, it's a SIGNUP
    if (!user) {
      if (!name) {
        return res.status(400).json({ success: false, message: "Name required for signup" });
      }
      user = await User.create({ phone, name });
    }

    // cleanup OTP
    await Otp.deleteMany({ phone });

    // generate token
    const token = jwt.sign(
      { id: user._id, phone: user.phone },
      process.env.JWT_SECRET || "secret123",
      { expiresIn: "7d" }
    );

    res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user
    });
  } catch (err) {
    console.error("Error in verifyOtp:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
