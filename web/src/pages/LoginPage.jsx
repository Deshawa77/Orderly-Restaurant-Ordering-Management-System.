import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import FormField from "../components/auth/FormField.jsx";
import PasswordField from "../components/auth/PasswordField.jsx";
import AlertMessage from "../components/auth/AlertMessage.jsx";
import SubmitButton from "../components/auth/SubmitButton.jsx";
import { useAuth } from "../hooks/useAuth.js";
import { useAuthForm } from "../hooks/useAuthForm.js";
import { usePageTitle } from "../hooks/usePageTitle.js";
import { validateLogin } from "../utils/validation.js";
import { getAuthErrorMessage } from "../utils/errorMessages.js";

export default function LoginPage() {
  usePageTitle("Sign in");
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const { values, errors, handleChange, handleBlur, validateAll } = useAuthForm(
    { email: "", password: "" },
    validateLogin
  );
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError("");

    if (!validateAll()) return;

    setLoading(true);
    try {
      await login(values);
      // Go back to the page they wanted, or the home page
      const destination = (location.state && location.state.from) || "/home";
      navigate(destination, { replace: true });
    } catch (error) {
      setServerError(getAuthErrorMessage(error, "login"));
      setLoading(false);
    }
  }

  return (
    <div className="form-wrap">
      <div className="form-head reveal" style={{ "--d": 1 }}>
        <h1>Sign in</h1>
        <p>Good to see you again. Your usual table is waiting.</p>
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
          <PasswordField
            id="password"
            label="Password"
            autoComplete="current-password"
            placeholder="Your password"
            value={values.password}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.password}
            disabled={loading}
          />
        </div>

        <div className="reveal" style={{ "--d": 4 }}>
          <SubmitButton loading={loading} loadingText="Signing you in">
            Sign in
          </SubmitButton>
        </div>
      </form>

      <p className="form-switch reveal" style={{ "--d": 5 }}>
        New to Orderly?{" "}
        <Link to="/signup" state={location.state} replace>
          Create an account
        </Link>
      </p>
    </div>
  );
}
