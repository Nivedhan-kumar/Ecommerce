import User from "../models/User.js";

// ✅ Get Profile
export const getProfile = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    res.status(200).json({ success: true, user: req.user });
  } catch (err) {
    console.error("Error in getProfile:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ✅ Update Profile with validation
export const updateProfile = async (req, res) => {
  try {
    let { name, lastname, email, mobile } = req.body;

    // Trim values if they exist
    if (name) name = name.trim();
    if (lastname) lastname = lastname.trim();
    if (email) email = email.trim().toLowerCase();
    if (mobile) mobile = mobile.trim();

    // Validation
    if (!name || name.length < 2) {
      return res.status(400).json({ success: false, message: "Name must be at least 2 characters long" });
    }

    if (lastname && lastname.length < 2) {
      return res.status(400).json({ success: false, message: "Lastname must be at least 2 characters long" });
    }

    if (email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ success: false, message: "Invalid email format" });
      }
    }

    if (mobile) {
      const mobileRegex = /^[0-9]{10}$/; // Adjust if your format is different
      if (!mobileRegex.test(mobile)) {
        return res.status(400).json({ success: false, message: "Invalid mobile number format" });
      }
    }

    // Update profile
    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { name, lastname, email, mobile },
      { new: true, runValidators: true }
    ).select("-password");

    if (!updatedUser) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: updatedUser
    });
  } catch (err) {
    console.error("Error in updateProfile:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
