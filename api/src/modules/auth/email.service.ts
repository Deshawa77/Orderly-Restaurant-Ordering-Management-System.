import nodemailer from "nodemailer";
import { env } from "../../config/env.js";

const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: false,
  auth: {
    user: env.SMTP_USER,
    pass: env.SMTP_PASSWORD,
  },
});

export async function sendPasswordResetEmail(
  email: string,
  reset_link: string
): Promise<void> {
  await transporter.sendMail({
    from: env.EMAIL_FROM,
    to: email,
    subject: "Password Reset Request",
    text: `You requested a password reset. Open this link to reset your password: ${reset_link}. This link expires in 15 minutes.`,
    html: `
      <h2>Password Reset</h2>
      <p>You requested a password reset for your account.</p>
      <p>Click the link below to choose a new password:</p>
      <a href="${reset_link}">Reset Password</a>
      <p>This link expires in 15 minutes.</p>
      <p>If you did not request this, you can ignore this email.</p>
    `,
  });
}

export async function verifyEmailConnection(): Promise<void> {
  await transporter.verify();
  console.log("SMTP connection successful!");
}
