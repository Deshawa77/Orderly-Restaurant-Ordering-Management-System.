import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import AlertMessage from "../components/auth/AlertMessage.jsx";
import FormField from "../components/auth/FormField.jsx";
import SubmitButton from "../components/auth/SubmitButton.jsx";
import LocationPicker from "../components/map/LocationPicker.jsx";
import OrderSummary from "../components/shop/OrderSummary.jsx";
import { BagIcon, BikeIcon } from "../components/admin/AdminIcons.jsx";
import { useAuthForm } from "../hooks/useAuthForm.js";
import { useCart } from "../hooks/useCart.js";
import { usePageTitle } from "../hooks/usePageTitle.js";
import { createOrder } from "../services/orderService.js";
import { createDelivery } from "../services/deliveryService.js";
import { getErrorMessage } from "../utils/errorMessages.js";
import { LIMITS, validateCheckout } from "../utils/validation.js";
import { RESTAURANT } from "../config.js";

const ORDER_TYPES = [
  { value: "DELIVERY", label: "Delivery", text: "A rider brings it to you", icon: <BikeIcon size={24} /> },
  { value: "PICKUP", label: "Pickup", text: "Collect it from " + RESTAURANT.address, icon: <BagIcon size={24} /> },
];

const EMPTY_FORM = { orderType: "DELIVERY", address: "", city: "", postalCode: "", notes: "", location: null };

// Turns the basket into an order. A delivery takes two requests: the order
// first, then the delivery with the map pin.
export default function CheckoutPage() {
  usePageTitle("Checkout");
  const cart = useCart();
  const navigate = useNavigate();
  const { values, errors, handleChange, handleBlur, validateAll } = useAuthForm(EMPTY_FORM, validateCheckout);
  const [placing, setPlacing] = useState(false);
  const [serverError, setServerError] = useState("");
  const isDelivery = values.orderType === "DELIVERY";

  const lines = cart.items.filter((item) => item.is_available);

  if (!placing && !cart.loading && lines.length === 0) {
    return <Navigate to="/cart" replace />;
  }

  function setValue(name, value) {
    handleChange({ target: { name, value } });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError("");
    if (!validateAll()) return;

    const details = {
      items: lines.map((item) => ({ menu_item: item.menu_item._id, quantity: item.quantity })),
      order_type: values.orderType,
    };
    if (values.notes.trim()) details.notes = values.notes.trim();
    if (isDelivery) {
      details.delivery_address = { address: values.address.trim(), city: values.city.trim() };
      if (values.postalCode.trim()) details.delivery_address.postal_code = values.postalCode.trim();
    }

    setPlacing(true);
    let order;
    try {
      order = await createOrder(details);
    } catch (error) {
      setServerError(getErrorMessage(error, "orders"));
      setPlacing(false);
      cart.reload(); // a dish may have just sold out
      return;
    }

    // The order exists now, so never send it twice. If the delivery fails,
    // the order page shows the map again to finish it.
    if (isDelivery) {
      await createDelivery(order._id, values.location).catch(() => {});
    }
    await cart.clear();
    navigate("/orders/" + order._id, { replace: true, state: { justPlaced: true } });
  }

  return (
    <main className="page">
      <header className="page-head">
        <h1 className="page-title">Checkout</h1>
      </header>

      <form className="two-columns" onSubmit={handleSubmit} noValidate>
        <div className="side-card is-main">
          <AlertMessage>{serverError}</AlertMessage>

          <fieldset className="choice-row" disabled={placing}>
            <legend className="field-label">How would you like it?</legend>
            {ORDER_TYPES.map((type) => (
              <label key={type.value} className="choice">
                <input
                  type="radio"
                  name="orderType"
                  value={type.value}
                  checked={values.orderType === type.value}
                  onChange={handleChange}
                />
                {type.icon}
                <span>
                  <strong>{type.label}</strong>
                  <small>{type.text}</small>
                </span>
              </label>
            ))}
          </fieldset>

          {isDelivery && (
            <>
              <FormField
                id="address"
                label="Address"
                placeholder="House name or number, street"
                autoComplete="street-address"
                maxLength={LIMITS.addressMax}
                value={values.address}
                onChange={handleChange}
                onBlur={handleBlur}
                error={errors.address}
                disabled={placing}
              />
              <div className="field-pair">
                <FormField
                  id="city"
                  label="Town or city"
                  placeholder="Dikwella"
                  autoComplete="address-level2"
                  maxLength={LIMITS.cityMax}
                  value={values.city}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.city}
                  disabled={placing}
                />
                <FormField
                  id="postalCode"
                  label="Postal code (optional)"
                  autoComplete="postal-code"
                  maxLength={LIMITS.postalCodeMax}
                  value={values.postalCode}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={errors.postalCode}
                  disabled={placing}
                />
              </div>
              <LocationPicker
                value={values.location}
                onChange={(location) => setValue("location", location)}
                error={errors.location}
                disabled={placing}
              />
            </>
          )}

          <div className={errors.notes ? "field has-error" : "field"}>
            <label className="field-label" htmlFor="notes">
              Notes for the restaurant (optional)
            </label>
            <textarea
              id="notes"
              name="notes"
              className="field-input field-textarea"
              rows={3}
              maxLength={LIMITS.notesMax}
              placeholder="Allergies, less spicy, gate code…"
              value={values.notes}
              onChange={handleChange}
              onBlur={handleBlur}
              disabled={placing}
            />
            {errors.notes && <p className="field-error">{errors.notes}</p>}
          </div>
        </div>

        <aside className="side-card is-sticky" aria-label="Your order">
          <h2 className="panel-title">Your order</h2>
          <OrderSummary
            lines={lines.map((item) => ({ name: item.menu_item.name, price: item.menu_item.price, quantity: item.quantity }))}
            total={cart.total}
          />
          <SubmitButton loading={placing} loadingText="Placing your order">
            Place order
          </SubmitButton>
          <p className="muted small">
            There's no online payment. You pay when you {isDelivery ? "receive" : "collect"} your order.
          </p>
        </aside>
      </form>
    </main>
  );
}
