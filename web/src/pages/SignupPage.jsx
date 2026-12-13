import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import FormField from "../components/auth/FormField.jsx";
import PasswordField from "../components/auth/PasswordField.jsx";
import PasswordChecklist from "../components/auth/PasswordChecklist.jsx";
import AlertMessage from "../components/auth/AlertMessage.jsx";
import SubmitButton from "../components/auth/SubmitButton.jsx";
import { useAuth } from "../hooks/useAuth.js";
import { useAuthForm } from "../hooks/useAuthForm.js";
import { usePageTitle } from "../hooks/usePageTitle.js";
import { validateSignup } from "../utils/validation.js";
import { getAuthErrorMessage } from "../utils/errorMessages.js";

export default function SignupPage() {
  usePageTitle("Create account");
  const { signup } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const { values, errors, handleChange, handleBlur, validateAll } = useAuthForm(
    { name: "", email: "", password: "", confirmPassword: "" },
    validateSignup
  );
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError("");

    if (!validateAll()) return;

    setLoading(true);
    try {
      // confirmPassword is only checked here - the API doesn't expect it
      await signup({ name: values.name, email: values.email, password: values.password });
      const destination = (location.state && location.state.from) || "/home";
      navigate(destination, { replace: true, state: { newAccount: true } });
    } catch (error) {
      setServerError(getAuthErrorMessage(error, "signup"));
      setLoading(false);
    }
  }

  return (
    <div className="form-wrap">
      <div className="form-head reveal" style={{ "--d": 1 }}>
        <h1>Create your account</h1>
        <p>It takes less than a minute. No card needed.</p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <AlertMessage>{serverError}</AlertMessage>

        <div className="reveal" style={{ "--d": 2 }}>
          <FormField
            id="name"
            label="Full name"
            type="text"
            autoComplete="name"
            placeholder="Alex Perera"
            value={values.name}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.name}
            disabled={loading}
          />
        </div>

        <div className="reveal" style={{ "--d": 3 }}>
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

        <div className="reveal" style={{ "--d": 4 }}>
          <PasswordField
            id="password"
            label="Password"
            autoComplete="new-password"
            placeholder="Create a password"
            value={values.password}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.password}
            disabled={loading}
          />
          <PasswordChecklist password={values.password} />
        </div>

        <div className="reveal" style={{ "--d": 5 }}>
          <PasswordField
            id="confirmPassword"
            label="Confirm password"
            autoComplete="new-password"
            placeholder="Type it again"
            value={values.confirmPassword}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.confirmPassword}
            disabled={loading}
          />
        </div>

        <div className="reveal" style={{ "--d": 6 }}>
          <SubmitButton loading={loading} loadingText="Setting your table">
            Create account
          </SubmitButton>
        </div>
      </form>

      <p className="form-switch reveal" style={{ "--d": 7 }}>
        Already have an account?{" "}
        <Link to="/login" state={location.state} replace>
          Sign in
        </Link>
      </p>
    </div>
  );
}
