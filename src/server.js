import dotenv from "dotenv";
dotenv.config();
console.log("Loaded MONGO_URI:", process.env.MONGO_URI);
import app from "./app.js";
import connectDB from "./config/db.js";



// Connect Database
connectDB();

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});
