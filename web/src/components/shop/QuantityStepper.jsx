import { MinusIcon, PlusIcon, TrashIcon } from "../admin/AdminIcons.jsx";

const MAX_QUANTITY = 50; // same limit as the cart in the API

// − 2 + for a dish in the basket. At 1 the minus becomes a bin.
export default function QuantityStepper({ name, quantity, busy, onChange }) {
  return (
    <div className="stepper" role="group" aria-label={"Quantity of " + name}>
      <button
        type="button"
        disabled={busy}
        aria-label={quantity === 1 ? `Remove ${name}` : `One ${name} less`}
        onClick={() => onChange(quantity - 1)}
      >
        {quantity === 1 ? <TrashIcon size={15} /> : <MinusIcon size={16} />}
      </button>
      <output aria-live="polite">{quantity}</output>
      <button
        type="button"
        disabled={busy || quantity >= MAX_QUANTITY}
        aria-label={`One ${name} more`}
        onClick={() => onChange(quantity + 1)}
      >
        <PlusIcon size={16} />
      </button>
    </div>
  );
}
