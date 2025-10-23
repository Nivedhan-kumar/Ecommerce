import Order from "../models/Order.js";

export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .populate("shippingAddress")
      .lean();

    res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (err) {
    console.error("Error in getMyOrders:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const getOrderById = async (req, res) => {
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      user: req.user._id,
    })
      .populate("shippingAddress")
      .lean();

    if (!order)
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });

    res.status(200).json({
      success: true,
      order,
    });
  } catch (err) {
    console.error("Error in getOrderById:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const cancelOrder = async (req, res) => {
  try {
    const orderId = req.params.id;

    const order = await Order.findOne({
      _id: orderId,
      user: req.user._id,
    });

    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }

    if (order.paymentStatus === "SUCCESS") {
      return res.status(400).json({
        success: false,
        message: "Paid orders cannot be canceled",
      });
    }

    if (order.paymentStatus !== "PENDING") {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel order with status: ${order.paymentStatus}`,
      });
    }

    order.paymentStatus = "CANCELED";
    await order.save();

    res.status(200).json({
      success: true,
      message: "Order canceled successfully",
      order,
    });
  } catch (err) {
    console.error("Error in cancelOrder:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
