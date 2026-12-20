import { useState } from "react";

// Profile picture, or the user's initials if there isn't one (or it fails to load)
export default function Avatar({ user, size = 40 }) {
  const [broken, setBroken] = useState(false);
  const initials = user.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  if (user.profile_picture && !broken) {
    return (
      <img
        className="avatar"
        src={user.profile_picture}
        alt=""
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
      />
    );
  }

  return (
    <span className="avatar avatar-initials" style={{ width: size, height: size }} aria-hidden="true">
      {initials}
    </span>
  );
}
