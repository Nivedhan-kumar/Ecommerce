import Otp from "../models/Otp.js";
import User from "../models/User.js";

// helper: generate 4 digit random OTP
const generateOtp = () => Math.floor(1000 + Math.random() * 9000).toString();

export const requestOtp = async (req, res) => {
  try {
    const { phone, name } = req.body;

    if (!phone) {
      return res.status(400).json({ success: false, message: "Phone number required" });
    }

    const existingUser = await User.findOne({ phone });

    // if name is provided => SIGNUP flow
    if (name) {
      if (existingUser) {
        return res.status(400).json({ success: false, message: "User already exists, please login" });
      }
    } else {
      // LOGIN flow
      if (!existingUser) {
        return res.status(400).json({ success: false, message: "You are new user, please sign up" });
      }
    }

    // generate & save OTP
    const otpCode = generateOtp();

    await Otp.deleteMany({ phone }); // clear previous
    await Otp.create({ phone, otp: otpCode });

    // in future -> replace this with SMS provider
    console.log(`OTP for ${phone}: ${otpCode}`);

    res.status(200).json({
      success: true,
      message: "OTP sent successfully",
      otp: otpCode // only for testing; remove in prod
    });
  } catch (err) {
    console.error("Error in requestOtp:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
