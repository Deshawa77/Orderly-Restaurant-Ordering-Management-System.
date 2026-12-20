import { useState } from "react";
import { Link } from "react-router-dom";
import FormField from "../components/auth/FormField.jsx";
import AlertMessage from "../components/auth/AlertMessage.jsx";
import SubmitButton from "../components/auth/SubmitButton.jsx";
import { useAuthForm } from "../hooks/useAuthForm.js";
import { usePageTitle } from "../hooks/usePageTitle.js";
import { validateForgotPassword } from "../utils/validation.js";
import { getErrorMessage } from "../utils/errorMessages.js";
import { requestPasswordReset } from "../services/authService.js";

export default function ForgotPasswordPage() {
  usePageTitle("Forgot password");
  const { values, errors, handleChange, handleBlur, validateAll } = useAuthForm(
    { email: "" },
    validateForgotPassword
  );
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [sentMessage, setSentMessage] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError("");

    if (!validateAll()) return;

    setLoading(true);
    try {
      const data = await requestPasswordReset(values.email);
      // The API always says the same thing, whether or not the email exists
      setSentMessage(data.message || "If an account exists, a password reset email will be sent.");
    } catch (error) {
      setServerError(getErrorMessage(error, "forgot"));
    }
    setLoading(false);
  }

  if (sentMessage) {
    return (
      <div className="form-wrap">
        <div className="form-head reveal" style={{ "--d": 1 }}>
          <h1>Check your inbox</h1>
          <p>{sentMessage}</p>
        </div>
        <AlertMessage type="success">
          The link expires in 15 minutes. Can't see it? Check your spam folder.
        </AlertMessage>
        <p className="form-switch">
          Remembered it? <Link to="/login">Back to sign in</Link>
        </p>
      </div>
    );
  }

  return (
    <div className="form-wrap">
      <div className="form-head reveal" style={{ "--d": 1 }}>
        <h1>Forgot your password?</h1>
        <p>We'll email you a link to choose a new one.</p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <AlertMessage>{serverError}</AlertMessage>

        <div className="reveal" style={{ "--d": 2 }}>
          <FormField
            id="email"
            label="Email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={values.email}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.email}
            disabled={loading}
          />
        </div>

        <div className="reveal" style={{ "--d": 3 }}>
          <SubmitButton loading={loading} loadingText="Sending link">
            Send reset link
          </SubmitButton>
        </div>
      </form>
    </div>
  );
}
