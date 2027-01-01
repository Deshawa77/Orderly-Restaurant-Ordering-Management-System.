import { useState } from "react";
import { Link } from "react-router-dom";
import AlertMessage from "../components/auth/AlertMessage.jsx";
import FormField from "../components/auth/FormField.jsx";
import SubmitButton from "../components/auth/SubmitButton.jsx";
import Pager from "../components/common/Pager.jsx";
import AdminHeader from "../components/admin/AdminHeader.jsx";
import ConfirmDialog from "../components/admin/ConfirmDialog.jsx";
import DishPhoto from "../components/shop/DishPhoto.jsx";
import { EditIcon, PlusIcon, TrashIcon } from "../components/admin/AdminIcons.jsx";
import { useAuthForm } from "../hooks/useAuthForm.js";
import { useConfirmDelete } from "../hooks/useConfirmDelete.js";
import { usePageTitle } from "../hooks/usePageTitle.js";
import { useResource } from "../hooks/useResource.js";
import { getActiveCategories } from "../services/categoryService.js";
import { createMenuItem, deleteMenuItem, getMenuItems, updateMenuItem } from "../services/menuService.js";
import { getErrorMessage } from "../utils/errorMessages.js";
import { LIMITS, validateMenuItem } from "../utils/validation.js";
import { formatMoney } from "../utils/format.js";

const PAGE_SIZE = 12;

// Adds a new dish, or edits `dish` when one is given
function DishForm({ dish, categories, onSaved, onCancel }) {
  const { values, errors, handleChange, handleBlur, validateAll } = useAuthForm(
    {
      name: dish?.name || "",
      description: dish?.description || "",
      price: dish ? String(dish.price) : "",
      // A dish in a deactivated category has to be moved to an active one
      category: categories.some((item) => item._id === dish?.category?._id) ? dish.category._id : "",
      image: dish?.image || "",
    },
    validateMenuItem
  );
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError("");
    if (!validateAll()) return;

    const details = {
      name: values.name.trim(),
      description: values.description.trim(),
      price: Number(values.price),
      category: values.category,
    };
    if (values.image.trim()) details.image = values.image.trim();

    setLoading(true);
    try {
      const saved = dish ? await updateMenuItem(dish._id, details) : await createMenuItem(details);
      onSaved(saved);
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
        maxLength={LIMITS.dishNameMax}
        value={values.name}
        onChange={handleChange}
        onBlur={handleBlur}
        error={errors.name}
        disabled={loading}
      />
      <div className={errors.description ? "field has-error" : "field"}>
        <label className="field-label" htmlFor="description">
          Description
        </label>
        <textarea
          id="description"
          name="description"
          className="field-input field-textarea"
          rows={3}
          maxLength={LIMITS.dishDescriptionMax}
          value={values.description}
          onChange={handleChange}
          onBlur={handleBlur}
          aria-invalid={errors.description ? "true" : "false"}
          disabled={loading}
        />
        {errors.description && <p className="field-error">{errors.description}</p>}
      </div>
      <div className={errors.category ? "field has-error" : "field"}>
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
          <option value="">Choose a category</option>
          {categories.map((category) => (
            <option key={category._id} value={category._id}>
              {category.name}
            </option>
          ))}
        </select>
        {errors.category && <p className="field-error">{errors.category}</p>}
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
      <FormField
        id="image"
        label="Photo link (optional)"
        type="url"
        inputMode="url"
        placeholder="https://example.com/kottu.jpg"
        hint={dish?.image ? "A saved photo can be replaced, but not removed." : "Without a photo, the menu shows a drawing."}
        value={values.image}
        onChange={handleChange}
        onBlur={handleBlur}
        error={errors.image}
        disabled={loading}
      />
      <SubmitButton loading={loading} loadingText="Saving">
        {dish ? "Save changes" : "Add to menu"}
      </SubmitButton>
      {dish && (
        <button type="button" className="btn-link" onClick={onCancel} disabled={loading}>
          Cancel editing
        </button>
      )}
    </form>
  );
}

// The dishes: search, filter, add, edit, mark as sold out and delete
export default function AdminMenuPage() {
  usePageTitle("Menu");
  const [filters, setFilters] = useState({ name: "", category: "", is_available: "", page: 1 });
  const [searchText, setSearchText] = useState("");
  const [editing, setEditing] = useState(null);
  const [formKey, setFormKey] = useState(0);
  const [busyId, setBusyId] = useState(null);
  const [message, setMessage] = useState({ type: "", text: "" });

  const categories = useResource(getActiveCategories, "categories");
  const { data, error, loading, reload } = useResource(
    () => getMenuItems({ ...filters, limit: PAGE_SIZE, sort_by: "createdAt", sort_order: "desc" }),
    JSON.stringify(filters)
  );
  const dishes = data?.menu_items || [];

  function changeFilter(name, value) {
    setFilters({ ...filters, [name]: value, page: name === "page" ? value : 1 });
  }

  function handleSaved(dish) {
    setMessage({ type: "success", text: `${dish.name} was ${editing ? "updated" : "added to the menu"}.` });
    setEditing(null);
    setFormKey(formKey + 1); // clears the form
    reload();
  }

  function startEditing(dish) {
    setMessage({ type: "", text: "" });
    setEditing(dish);
    setFormKey(formKey + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function toggleAvailable(dish) {
    setBusyId(dish._id);
    setMessage({ type: "", text: "" });
    try {
      await updateMenuItem(dish._id, { is_available: !dish.is_available });
      await reload();
    } catch (updateError) {
      setMessage({ type: "error", text: getErrorMessage(updateError, "menu") });
    }
    setBusyId(null);
  }

  const remove = useConfirmDelete(async (dish) => {
    await deleteMenuItem(dish._id);
    setMessage({ type: "success", text: `${dish.name} was removed from the menu.` });
    if (editing?._id === dish._id) setEditing(null);
    // Go back a page if that was the last dish on this one
    if (dishes.length === 1 && filters.page > 1) changeFilter("page", filters.page - 1);
    else await reload();
  }, "menu");

  return (
    <>
      <AdminHeader title="Menu" subtitle="Dishes, prices and what's available today." />

      <div className="split-layout">
        <section className="dash-card" aria-labelledby="dish-form-heading">
          <div className="dash-card-head">
            <h2 id="dish-form-heading">
              {editing ? <EditIcon size={20} /> : <PlusIcon size={22} />} {editing ? "Edit dish" : "New dish"}
            </h2>
          </div>
          {categories.error && <AlertMessage>{getErrorMessage(categories.error, "category")}</AlertMessage>}
          {categories.data && categories.data.length === 0 && (
            <p className="muted">
              Dishes need a category first. <Link to="/admin/categories">Add a category</Link>
            </p>
          )}
          {categories.data && categories.data.length > 0 && (
            <DishForm
              key={formKey}
              dish={editing}
              categories={categories.data}
              onSaved={handleSaved}
              onCancel={() => {
                setEditing(null);
                setFormKey(formKey + 1);
              }}
            />
          )}
        </section>

        <section className="dash-card" aria-label="Menu items">
          <div className="toolbar">
            <form
              className="search-form"
              role="search"
              onSubmit={(event) => {
                event.preventDefault();
                changeFilter("name", searchText.trim());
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
                {(categories.data || []).map((category) => (
                  <option key={category._id} value={category._id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="select-label">
              Availability
              <select
                className="field-select"
                value={filters.is_available}
                onChange={(event) => changeFilter("is_available", event.target.value)}
              >
                <option value="">All</option>
                <option value="true">Available</option>
                <option value="false">Sold out</option>
              </select>
            </label>
          </div>

          <AlertMessage type={message.type}>{message.text}</AlertMessage>
          {error && <AlertMessage>{getErrorMessage(error, "menu")}</AlertMessage>}

          <ul className="menu-grid" aria-busy={loading}>
            {dishes.map((dish) => (
              <li key={dish._id} className={dish.is_available ? "menu-card" : "menu-card is-off"}>
                <DishPhoto dish={dish} />
                <div className="menu-card-body">
                  <strong>{dish.name}</strong>
                  <span className="muted small">{dish.category?.name || "No category"}</span>
                  <span className="menu-price">{formatMoney(dish.price)}</span>
                </div>
                <div className="menu-card-actions">
                  <button
                    type="button"
                    className="btn-link"
                    disabled={busyId !== null}
                    onClick={() => toggleAvailable(dish)}
                  >
                    {dish.is_available ? "Mark sold out" : "Mark available"}
                  </button>
                  <span>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={"Edit " + dish.name}
                      title="Edit dish"
                      onClick={() => startEditing(dish)}
                    >
                      <EditIcon size={17} />
                    </button>
                    <button
                      type="button"
                      className="icon-button is-danger"
                      aria-label={"Delete " + dish.name}
                      title="Delete dish"
                      onClick={() => remove.ask(dish)}
                    >
                      <TrashIcon size={17} />
                    </button>
                  </span>
                </div>
              </li>
            ))}
          </ul>
          {!data && !error && <p className="empty">Loading menu…</p>}
          {data && !loading && dishes.length === 0 && <p className="empty">No dishes match.</p>}

          <Pager
            pagination={data?.pagination}
            total={data?.pagination.total_menu_items}
            noun="dishes"
            disabled={loading}
            onChange={(page) => changeFilter("page", page)}
          />
        </section>
      </div>

      <ConfirmDialog
        open={remove.open}
        title="Delete this dish?"
        message={
          remove.target &&
          `${remove.target.name} will be removed from the menu. Old orders keep its name and price. This can't be undone.`
        }
        busy={remove.busy}
        error={remove.error}
        onConfirm={remove.confirm}
        onCancel={remove.cancel}
      />
    </>
  );
}
