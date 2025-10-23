// import nodemailer from "nodemailer";
// import dotenv from "dotenv";
// dotenv.config();

// const transporter = nodemailer.createTransport({
//   host: process.env.EMAIL_HOST,
//   port: process.env.EMAIL_PORT,
//   secure: true, 
//   auth: {
//     user: process.env.EMAIL_USER,
//     pass: process.env.EMAIL_PASS,
//   },
// });

// export const sendOtpEmail = async (email, otp) => {
//   const mailOptions = {
//     from: `"ShopEase" <${process.env.EMAIL_FROM}>`, // ✅ verified sender
//     to: email,
//     subject: "Your OTP Code",
//     html: `
//       <div style="font-family: Arial, sans-serif; line-height: 1.5;">
//         <h2>🔐 Your OTP Code</h2>
//         <p>Hello,</p>
//         <p>Your OTP code is: <b>${otp}</b></p>
//         <p>This code is valid for 5 minutes.</p>
//         <p style="color:gray;">If you didn’t request this, please ignore this email.</p>
//       </div>
//     `,
//   };

//   try {
//     console.log("SMTP host:", process.env.EMAIL_HOST);
//     await transporter.sendMail(mailOptions);
//     console.log(`✅ OTP email sent to ${email}`);
//   } catch (error) {
//     console.error("❌ Error sending OTP email:", error);
//     throw new Error("Failed to send OTP email");
//   }
// };
import sgMail from "@sendgrid/mail";
import dotenv from "dotenv";
dotenv.config();

sgMail.setApiKey(process.env.EMAIL_API_KEY);

export const sendOtpEmail = async (email, otp) => {
  const msg = {
    to: email,
    from: process.env.EMAIL_FROM, // verified sender
    subject: "🔐 Your OTP Code",
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.5;">
        <h2>🔐 Your OTP Code</h2>
        <p>Hello,</p>
        <p>Your OTP code is: <b>${otp}</b></p>
        <p>This code is valid for 5 minutes.</p>
        <p style="color:gray;">If you didn’t request this, please ignore this email.</p>
      </div>
    `,
  };

  try {
    await sgMail.send(msg);
    console.log(`✅ OTP email sent to ${email}`);
  } catch (error) {
    console.error("❌ Error sending OTP email:", error.response?.body || error);
    throw new Error("Failed to send OTP email");
  }
};
