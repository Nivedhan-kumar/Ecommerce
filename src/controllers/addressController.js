import Address from "../models/Address.js";

// ✅ Get all addresses of logged-in user
export const getAddresses = async (req, res) => {
  try {
    const addresses = await Address.find({ user: req.user._id });
    res.status(200).json({ success: true, addresses });
  } catch (err) {
    console.error("Error in getAddresses:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ✅ Add new address
export const addAddress = async (req, res) => {
  try {
    const {
      firstname,
      lastname,
      email,
      phone,
      country,
      addressLine1,
      addressLine2,
      city,
      state,
      pinCode
    } = req.body;

    // Validation
    if (!firstname || !phone || !country || !addressLine1 || !city || !state || !pinCode) {
      return res.status(400).json({ success: false, message: "Missing required fields" });
    }

    const newAddress = await Address.create({
      user: req.user._id,
      firstname,
      lastname,
      email,
      phone,
      country,
      addressLine1,
      addressLine2,
      city,
      state,
      pinCode
    });

    res.status(201).json({ success: true, message: "Address added", address: newAddress });
  } catch (err) {
    console.error("Error in addAddress:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ✅ Update address
export const updateAddress = async (req, res) => {
  try {
    const { id } = req.params;

    let address = await Address.findOne({ _id: id, user: req.user._id });
    if (!address) {
      return res.status(404).json({ success: false, message: "Address not found" });
    }

    address = await Address.findByIdAndUpdate(id, req.body, { new: true, runValidators: true });

    res.status(200).json({ success: true, message: "Address updated", address });
  } catch (err) {
    console.error("Error in updateAddress:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ✅ Delete address
export const deleteAddress = async (req, res) => {
  try {
    const { id } = req.params;

    const address = await Address.findOneAndDelete({ _id: id, user: req.user._id });
    if (!address) {
      return res.status(404).json({ success: false, message: "Address not found" });
    }

    res.status(200).json({ success: true, message: "Address deleted" });
  } catch (err) {
    console.error("Error in deleteAddress:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
