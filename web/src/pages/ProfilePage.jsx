import { useState } from "react";
import FormField from "../components/auth/FormField.jsx";
import PasswordField from "../components/auth/PasswordField.jsx";
import PasswordChecklist from "../components/auth/PasswordChecklist.jsx";
import AlertMessage from "../components/auth/AlertMessage.jsx";
import SubmitButton from "../components/auth/SubmitButton.jsx";
import Avatar from "../components/account/Avatar.jsx";
import RoleBadge from "../components/account/RoleBadge.jsx";
import { useAuth } from "../hooks/useAuth.js";
import { useAuthForm } from "../hooks/useAuthForm.js";
import { usePageTitle } from "../hooks/usePageTitle.js";
import { validateProfile, validateChangePassword } from "../utils/validation.js";
import { getErrorMessage } from "../utils/errorMessages.js";
import { formatDate } from "../utils/format.js";
import { updateMyProfile } from "../services/userService.js";
import { changePassword } from "../services/authService.js";

// PATCH /api/users/me - name and profile picture
function ProfileForm() {
  const { user, updateUser } = useAuth();
  const { values, errors, handleChange, handleBlur, validateAll } = useAuthForm(
    { name: user.name, profilePicture: user.profile_picture || "" },
    validateProfile
  );
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage({ type: "", text: "" });

    if (!validateAll()) return;

    // Only send what changed. The API can't clear a picture (an empty
    // string isn't a valid URL), so a blank field is simply left out.
    const changes = {};
    if (values.name.trim() !== user.name) changes.name = values.name.trim();
    const picture = values.profilePicture.trim();
    if (picture && picture !== user.profile_picture) changes.profile_picture = picture;

    if (Object.keys(changes).length === 0) {
      setMessage({ type: "success", text: "Nothing to update - your details are already saved." });
      return;
    }

    setLoading(true);
    try {
      const updated = await updateMyProfile(changes);
      updateUser(updated);
      setMessage({ type: "success", text: "Profile updated." });
    } catch (error) {
      setMessage({ type: "error", text: getErrorMessage(error, "profile") });
    }
    setLoading(false);
  }

  return (
    <section className="panel" aria-labelledby="profile-heading">
      <div className="profile-head">
        <Avatar user={{ ...user, profile_picture: values.profilePicture || user.profile_picture }} size={64} />
        <div>
          <h2 id="profile-heading">{user.name}</h2>
          <p className="muted">
            {user.email} · {user.role && <RoleBadge role={user.role} />}
          </p>
          <p className="muted small">Member since {formatDate(user.createdAt)}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <AlertMessage type={message.type}>{message.text}</AlertMessage>
        <FormField
          id="name"
          label="Display name"
          autoComplete="name"
          maxLength={50}
          value={values.name}
          onChange={handleChange}
          onBlur={handleBlur}
          error={errors.name}
          disabled={loading}
        />
        <FormField
          id="profilePicture"
          label="Profile picture link (optional)"
          type="url"
          inputMode="url"
          placeholder="https://example.com/me.jpg"
          hint="Paste a link to an image online."
          value={values.profilePicture}
          onChange={handleChange}
          onBlur={handleBlur}
          error={errors.profilePicture}
          disabled={loading}
        />
        <p className="muted small">Your email address can't be changed here.</p>
        <SubmitButton loading={loading} loadingText="Saving">
          Save changes
        </SubmitButton>
      </form>
    </section>
  );
}

// POST /api/auth/change-password - the API then ends every session, so we
// sign the user out and ask them to sign in with the new password.
function ChangePasswordForm() {
  const { user, endSession } = useAuth();
  const { values, errors, handleChange, handleBlur, validateAll } = useAuthForm(
    { currentPassword: "", newPassword: "", confirmPassword: "" },
    validateChangePassword
  );
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");

  // Google accounts have no password to change
  if (user.google_id) {
    return (
      <section className="panel" aria-labelledby="password-heading">
        <h2 id="password-heading" className="panel-title">Password</h2>
        <p className="muted">You sign in with Google, so there's no Orderly password to change.</p>
      </section>
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError("");

    if (!validateAll()) return;

    setLoading(true);
    try {
      await changePassword(values.currentPassword, values.newPassword);
      endSession("Password changed. Please sign in again with your new password.");
    } catch (error) {
      setServerError(getErrorMessage(error, "change-password"));
      setLoading(false);
    }
  }

  return (
    <section className="panel" aria-labelledby="password-heading">
      <h2 id="password-heading" className="panel-title">Change password</h2>
      <p className="muted small">You'll be signed out on every device after changing it.</p>

      <form onSubmit={handleSubmit} noValidate>
        <AlertMessage>{serverError}</AlertMessage>
        <PasswordField
          id="currentPassword"
          label="Current password"
          autoComplete="current-password"
          value={values.currentPassword}
          onChange={handleChange}
          onBlur={handleBlur}
          error={errors.currentPassword}
          disabled={loading}
        />
        <PasswordField
          id="newPassword"
          label="New password"
          autoComplete="new-password"
          value={values.newPassword}
          onChange={handleChange}
          onBlur={handleBlur}
          error={errors.newPassword}
          disabled={loading}
        />
        <PasswordChecklist password={values.newPassword} />
        <PasswordField
          id="confirmPassword"
          label="Confirm new password"
          autoComplete="new-password"
          value={values.confirmPassword}
          onChange={handleChange}
          onBlur={handleBlur}
          error={errors.confirmPassword}
          disabled={loading}
        />
        <SubmitButton loading={loading} loadingText="Changing password">
          Change password
        </SubmitButton>
      </form>
    </section>
  );
}

export default function ProfilePage() {
  usePageTitle("Profile");

  return (
    <main className="app-main">
      <p className="eyebrow">
        <span className="eyebrow-dot" /> Your account
      </p>
      <h1 className="page-title">Profile &amp; security</h1>
      <div className="stack">
        <ProfileForm />
        <ChangePasswordForm />
      </div>
    </main>
  );
}
