import { useEffect, useState } from "react";
import AlertMessage from "../components/auth/AlertMessage.jsx";
import FormField from "../components/auth/FormField.jsx";
import SubmitButton from "../components/auth/SubmitButton.jsx";
import AdminHeader from "../components/admin/AdminHeader.jsx";
import ConfirmDialog from "../components/admin/ConfirmDialog.jsx";
import FoodThumb from "../components/admin/FoodThumb.jsx";
import { PlusIcon, TrashIcon } from "../components/admin/AdminIcons.jsx";
import { useAuthForm } from "../hooks/useAuthForm.js";
import { useConfirmDelete } from "../hooks/useConfirmDelete.js";
import { usePageTitle } from "../hooks/usePageTitle.js";
import {
  createMenuItem,
  deleteMenuItem,
  getMenuItems,
  getSampleMenuCategories,
  updateMenuItemAvailability,
} from "../services/menuService.js";
import { getErrorMessage } from "../utils/errorMessages.js";
import { validateMenuItem } from "../utils/validation.js";
import { formatMoney, formatNumber } from "../utils/format.js";

const PAGE_SIZE = 12;

function AddItemForm({ categories, onCreated }) {
  const { values, errors, handleChange, handleBlur, validateAll } = useAuthForm(
    { name: "", category: categories[0] || "", price: "" },
    validateMenuItem
  );
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError("");
    if (!validateAll()) return;

    setLoading(true);
    try {
      const item = await createMenuItem({
        name: values.name.trim(),
        category: values.category,
        price: Number(values.price),
      });
      onCreated(item);
    } catch (error) {
      setServerError(getErrorMessage(error, "menu"));
      setLoading(false);
    }
  }

  return (
    <form className="menu-form" onSubmit={handleSubmit} noValidate>
      <AlertMessage>{serverError}</AlertMessage>
      <FormField
        id="name"
        label="Dish name"
        maxLength={60}
        value={values.name}
        onChange={handleChange}
        onBlur={handleBlur}
        error={errors.name}
        disabled={loading}
      />
      <div className="field">
        <label className="field-label" htmlFor="category">
          Category
        </label>
        <select
          id="category"
          name="category"
          className="field-select is-block"
          value={values.category}
          onChange={handleChange}
          onBlur={handleBlur}
          disabled={loading}
        >
          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </div>
      <FormField
        id="price"
        label="Price (USD)"
        inputMode="decimal"
        placeholder="9.50"
        value={values.price}
        onChange={handleChange}
        onBlur={handleBlur}
        error={errors.price}
        disabled={loading}
      />
      <SubmitButton loading={loading} loadingText="Saving">
        Add to menu
      </SubmitButton>
    </form>
  );
}

// Menu items: search, category filter, availability and delete
export default function AdminMenuPage() {
  usePageTitle("Menu");
  const [categories] = useState(getSampleMenuCategories);
  const [filters, setFilters] = useState({ search: "", category: "", page: 1, limit: PAGE_SIZE });
  const [searchText, setSearchText] = useState("");
  const [reloadCount, setReloadCount] = useState(0);
  const [formKey, setFormKey] = useState(0);
  const [result, setResult] = useState({ items: [], pagination: null, loadedKey: "" });
  const [loadError, setLoadError] = useState("");
  const [message, setMessage] = useState({ type: "", text: "" });

  const requestKey = JSON.stringify(filters) + reloadCount;
  const loading = result.loadedKey !== requestKey;

  useEffect(() => {
    let ignore = false;
    getMenuItems(filters)
      .then((data) => {
        if (ignore) return;
        setResult({ items: data.menu_items, pagination: data.pagination, loadedKey: requestKey });
        setLoadError("");
      })
      .catch((error) => {
        if (ignore) return;
        setResult({ items: [], pagination: null, loadedKey: requestKey });
        setLoadError(getErrorMessage(error, "menu"));
      });
    return () => {
      ignore = true;
    };
  }, [filters, requestKey]);

  function changeFilter(name, value) {
    setFilters({ ...filters, [name]: value, page: name === "page" ? value : 1 });
  }

  function handleCreated(item) {
    setMessage({ type: "success", text: `${item.name} was added to the menu.` });
    setFormKey(formKey + 1); // clears the form
    setReloadCount(reloadCount + 1);
  }

  async function toggleAvailable(item) {
    setMessage({ type: "", text: "" });
    try {
      const updated = await updateMenuItemAvailability(item._id, !item.is_available);
      setResult({ ...result, items: result.items.map((entry) => (entry._id === updated._id ? updated : entry)) });
    } catch (error) {
      setMessage({ type: "error", text: getErrorMessage(error, "menu") });
    }
  }

  const remove = useConfirmDelete(async (item) => {
    await deleteMenuItem(item._id);
    setMessage({ type: "success", text: `${item.name} was removed from the menu.` });
    if (result.items.length === 1 && filters.page > 1) changeFilter("page", filters.page - 1);
    else setReloadCount((count) => count + 1);
  }, "menu");

  const pagination = result.pagination;

  return (
    <>
      <AdminHeader title="Menu" subtitle="Dishes, prices and what's available today." sampleData />

      <div className="split-layout">
        <section className="dash-card" aria-labelledby="add-item-heading">
          <div className="dash-card-head">
            <h2 id="add-item-heading">
              <PlusIcon size={22} /> New dish
            </h2>
          </div>
          <AddItemForm key={formKey} categories={categories} onCreated={handleCreated} />
        </section>

        <section className="dash-card" aria-label="Menu items">
          <div className="toolbar">
            <form
              className="search-form"
              role="search"
              onSubmit={(event) => {
                event.preventDefault();
                changeFilter("search", searchText.trim());
              }}
            >
              <label className="visually-hidden" htmlFor="menu-search">
                Search dishes
              </label>
              <input
                id="menu-search"
                className="field-input"
                type="search"
                placeholder="Search dishes"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
              />
              <button type="submit" className="btn-small">
                Search
              </button>
            </form>
            <label className="select-label">
              Category
              <select
                className="field-select"
                value={filters.category}
                onChange={(event) => changeFilter("category", event.target.value)}
              >
                <option value="">All</option>
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <AlertMessage type={message.type}>{message.text}</AlertMessage>
          <AlertMessage>{loadError}</AlertMessage>

          <ul className="menu-grid" aria-busy={loading}>
            {result.items.map((item) => (
              <li key={item._id} className={item.is_available ? "menu-card" : "menu-card is-off"}>
                <FoodThumb kind={item.kind} size={56} />
                <div className="menu-card-body">
                  <strong>{item.name}</strong>
                  <span className="muted small">
                    {item.category} · {formatNumber(item.order_count)} orders
                  </span>
                  <span className="menu-price">{formatMoney(item.price)}</span>
                </div>
                <div className="menu-card-actions">
                  <button type="button" className="btn-link" onClick={() => toggleAvailable(item)}>
                    {item.is_available ? "Mark sold out" : "Mark available"}
                  </button>
                  <button
                    type="button"
                    className="icon-button is-danger"
                    aria-label={"Delete " + item.name}
                    title="Delete menu item"
                    onClick={() => remove.ask(item)}
                  >
                    <TrashIcon size={17} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
          {loading && result.items.length === 0 && <p className="empty">Loading menu…</p>}
          {!loading && !loadError && result.items.length === 0 && <p className="empty">No dishes match.</p>}

          {pagination && pagination.total_pages > 1 && (
            <div className="pager">
              <span className="muted small">
                {pagination.total_items} dishes · page {pagination.current_page} of {pagination.total_pages}
              </span>
              <div>
                <button
                  type="button"
                  className="btn-small"
                  disabled={loading || filters.page <= 1}
                  onClick={() => changeFilter("page", filters.page - 1)}
                >
                  ← Previous
                </button>
                <button
                  type="button"
                  className="btn-small"
                  disabled={loading || filters.page >= pagination.total_pages}
                  onClick={() => changeFilter("page", filters.page + 1)}
                >
                  Next →
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={remove.open}
        title="Delete this menu item?"
        message={remove.target && `${remove.target.name} will be removed from the menu. This can't be undone.`}
        busy={remove.busy}
        error={remove.error}
        onConfirm={remove.confirm}
        onCancel={remove.cancel}
      />
    </>
  );
}
