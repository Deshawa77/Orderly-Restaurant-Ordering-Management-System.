import { PASSWORD_RULES, getPasswordScore } from "../../utils/validation.js";
import { CheckIcon } from "./Icons.jsx";

const STRENGTH_LABELS = ["Too weak", "Too weak", "Weak", "Getting there", "Almost", "Strong"];

// Live checklist of the backend password rules, ticked off while typing
export default function PasswordChecklist({ password }) {
  const score = getPasswordScore(password);

  return (
    <div className="password-check" aria-live="polite">
      <div className="strength">
        <div className="strength-bar">
          <span className="strength-fill" style={{ "--score": score / PASSWORD_RULES.length }} data-score={score} />
        </div>
        <span className="strength-label">{password ? STRENGTH_LABELS[score] : "Password strength"}</span>
      </div>
      <ul className="rules">
        {PASSWORD_RULES.map((rule) => {
          const passed = rule.test(password);
          return (
            <li key={rule.id} className={passed ? "rule is-met" : "rule"}>
              <span className="rule-dot">{passed && <CheckIcon />}</span>
              {rule.label}
              <span className="visually-hidden">{passed ? " (done)" : " (missing)"}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
