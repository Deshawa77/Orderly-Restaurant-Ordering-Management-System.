import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import PasswordField from "../components/auth/PasswordField.jsx";
import PasswordChecklist from "../components/auth/PasswordChecklist.jsx";
import AlertMessage from "../components/auth/AlertMessage.jsx";
import SubmitButton from "../components/auth/SubmitButton.jsx";
import { useAuth } from "../hooks/useAuth.js";
import { useAuthForm } from "../hooks/useAuthForm.js";
import { usePageTitle } from "../hooks/usePageTitle.js";
import { isValidResetToken, validateResetPassword } from "../utils/validation.js";
import { getErrorMessage } from "../utils/errorMessages.js";
import { resetPassword } from "../services/authService.js";

// Opened from the email link: /reset-password?token=<64 hex characters>
export default function ResetPasswordPage() {
  usePageTitle("Reset password");
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const navigate = useNavigate();
  const { setNotice } = useAuth();

  const { values, errors, handleChange, handleBlur, validateAll } = useAuthForm(
    { newPassword: "", confirmPassword: "" },
    validateResetPassword
  );
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");

  if (!isValidResetToken(token)) {
    return (
      <div className="form-wrap">
        <div className="form-head">
          <h1>This link doesn't work</h1>
          <p>The reset link is missing or incomplete. Try copying the whole link from the email.</p>
        </div>
        <p className="form-switch">
          <Link to="/forgot-password">Request a new link</Link>
        </p>
      </div>
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError("");

    if (!validateAll()) return;

    setLoading(true);
    try {
      await resetPassword(token, values.newPassword);
      setNotice("Your password has been reset. Please sign in with your new password.");
      navigate("/login", { replace: true });
    } catch (error) {
      setServerError(getErrorMessage(error, "reset"));
      setLoading(false);
    }
  }

  return (
    <div className="form-wrap">
      <div className="form-head reveal" style={{ "--d": 1 }}>
        <h1>Choose a new password</h1>
        <p>Make it something you haven't used here before.</p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <AlertMessage>{serverError}</AlertMessage>
        {serverError && (
          <p className="form-switch">
            <Link to="/forgot-password">Request a new link</Link>
          </p>
        )}

        <div className="reveal" style={{ "--d": 2 }}>
          <PasswordField
            id="newPassword"
            label="New password"
            autoComplete="new-password"
            placeholder="Create a password"
            value={values.newPassword}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.newPassword}
            disabled={loading}
          />
          <PasswordChecklist password={values.newPassword} />
        </div>

        <div className="reveal" style={{ "--d": 3 }}>
          <PasswordField
            id="confirmPassword"
            label="Confirm new password"
            autoComplete="new-password"
            placeholder="Type it again"
            value={values.confirmPassword}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.confirmPassword}
            disabled={loading}
          />
        </div>

        <div className="reveal" style={{ "--d": 4 }}>
          <SubmitButton loading={loading} loadingText="Saving password">
            Reset password
          </SubmitButton>
        </div>
      </form>
    </div>
  );
}
