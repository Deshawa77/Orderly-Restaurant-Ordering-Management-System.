import { useState } from "react";

// Shared form state for the login and sign up pages.
// A field only shows its error after the user has left it ("touched"),
// or after they try to submit - so they aren't shouted at while typing.
export function useAuthForm(initialValues, validate) {
  const [values, setValues] = useState(initialValues);
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const allErrors = validate(values);

  // Only show errors for fields the user has interacted with
  const errors = {};
  for (const field in allErrors) {
    if (submitted || touched[field]) {
      errors[field] = allErrors[field];
    }
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setValues({ ...values, [name]: value });
  }

  function handleBlur(event) {
    setTouched({ ...touched, [event.target.name]: true });
  }

  // Called on submit: shows every error and returns true if the form is valid
  function validateAll() {
    setSubmitted(true);
    const fields = Object.keys(allErrors);
    if (fields.length > 0) {
      // Move keyboard focus to the first field that needs fixing
      const firstInvalid = document.getElementById(fields[0]);
      if (firstInvalid) firstInvalid.focus();
      return false;
    }
    return true;
  }

  return { values, errors, handleChange, handleBlur, validateAll };
}
