import { useState } from "react";
import FormField from "./FormField.jsx";
import { EyeIcon, EyeOffIcon } from "./Icons.jsx";

// Password input with a show / hide button
export default function PasswordField(props) {
  const [visible, setVisible] = useState(false);

  return (
    <FormField {...props} type={visible ? "text" : "password"}>
      <button
        type="button"
        className="field-toggle"
        onClick={() => setVisible(!visible)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
      >
        {visible ? <EyeOffIcon /> : <EyeIcon />}
      </button>
    </FormField>
  );
}
