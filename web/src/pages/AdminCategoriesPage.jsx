import { useEffect, useState } from "react";
import FormField from "../components/auth/FormField.jsx";
import AlertMessage from "../components/auth/AlertMessage.jsx";
import SubmitButton from "../components/auth/SubmitButton.jsx";
import StatusBadge from "../components/account/StatusBadge.jsx";
import AdminHeader from "../components/admin/AdminHeader.jsx";
import ConfirmDialog from "../components/admin/ConfirmDialog.jsx";
import { TrashIcon } from "../components/admin/AdminIcons.jsx";
import { useConfirmDelete } from "../hooks/useConfirmDelete.js";
import { useAuthForm } from "../hooks/useAuthForm.js";
import { usePageTitle } from "../hooks/usePageTitle.js";
import { getCategories, createCategory, deleteCategory } from "../services/categoryService.js";
import { getErrorMessage } from "../utils/errorMessages.js";
import { validateCategory, LIMITS } from "../utils/validation.js";
import { formatDate } from "../utils/format.js";

const PAGE_SIZE = 10;
const EMPTY_FORM = { name: "", description: "", image: "" };

// POST /api/categories (CATEGORY_MANAGE). The API has no edit or delete
// for categories yet, so the page can only add them.
function CreateCategoryForm({ onSubmit, onCreated }) {
  // Changing `formKey` remounts the form, which clears it after saving
  const [formKey, setFormKey] = useState(0);

  function handleCreated(category) {
    setFormKey(formKey + 1);
    onCreated(category);
  }

  return <CategoryFields key={formKey} onSubmit={onSubmit} onCreated={handleCreated} />;
}

function CategoryFields({ onSubmit, onCreated }) {
  const { values, errors, handleChange, handleBlur, validateAll } = useAuthForm(EMPTY_FORM, validateCategory);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError("");
    onSubmit(); // clears the last "was added" message
    if (!validateAll()) return;

    // Optional fields are left out when blank (an empty string isn't a URL)
    const category = { name: values.name.trim() };
    if (values.description.trim()) category.description = values.description.trim();
    if (values.image.trim()) category.image = values.image.trim();

    setLoading(true);
    try {
      const created = await createCategory(category);
      onCreated(created);
    } catch (error) {
      setServerError(getErrorMessage(error, "category"));
      setLoading(false);
    }
  }

  const descriptionLength = values.description.trim().length;

  return (
    <form onSubmit={handleSubmit} noValidate>
      <AlertMessage>{serverError}</AlertMessage>
      <FormField
        id="name"
        label="Name"
        placeholder="e.g. Burgers"
        maxLength={LIMITS.categoryNameMax}
        value={values.name}
        onChange={handleChange}
        onBlur={handleBlur}
        error={errors.name}
        disabled={loading}
      />
      <div className={errors.description ? "field has-error" : "field"}>
        <label className="field-label" htmlFor="description">
          Description (optional)
        </label>
        <textarea
          id="description"
          name="description"
          className="field-input field-textarea"
          rows={3}
          value={values.description}
          onChange={handleChange}
          onBlur={handleBlur}
          aria-invalid={errors.description ? "true" : "false"}
          aria-describedby="description-count"
          disabled={loading}
        />
        <p className={errors.description ? "field-error" : "field-hint"} id="description-count">
          {errors.description || `${descriptionLength} / ${LIMITS.categoryDescriptionMax} characters`}
        </p>
      </div>
      <FormField
        id="image"
        label="Image link (optional)"
        type="url"
        inputMode="url"
        placeholder="https://example.com/burgers.jpg"
        value={values.image}
        onChange={handleChange}
        onBlur={handleBlur}
        error={errors.image}
        disabled={loading}
      />
      <SubmitButton loading={loading} loadingText="Saving">
        Add category
      </SubmitButton>
    </form>
  );
}

// GET /api/categories with name search, active filter, sorting and paging
export default function AdminCategoriesPage() {
  usePageTitle("Menu categories");

  const [filters, setFilters] = useState({
    name: "",
    is_active: "",
    sort_by: "createdAt",
    sort_order: "desc",
    page: 1,
    limit: PAGE_SIZE,
  });
  const [searchText, setSearchText] = useState("");
  const [reloadCount, setReloadCount] = useState(0);
  const [result, setResult] = useState({ categories: [], pagination: null, loadedKey: "" });
  const [loadError, setLoadError] = useState("");
  const [message, setMessage] = useState("");

  const requestKey = JSON.stringify(filters) + reloadCount;
  const loading = result.loadedKey !== requestKey;

  useEffect(() => {
    let ignore = false;
    getCategories(filters)
      .then((data) => {
        if (ignore) return;
        setResult({ categories: data.categories, pagination: data.pagination, loadedKey: requestKey });
        setLoadError("");
      })
      .catch((error) => {
        if (ignore) return;
        setResult({ categories: [], pagination: null, loadedKey: requestKey });
        setLoadError(getErrorMessage(error, "category"));
      });
    return () => {
      ignore = true;
    };
  }, [filters, requestKey]);

  function changeFilter(name, value) {
    setFilters({ ...filters, [name]: value, page: name === "page" ? value : 1 });
  }

  function handleSearch(event) {
    event.preventDefault();
    changeFilter("name", searchText.trim());
  }

  function handleCreated(category) {
    setMessage(`"${category.name}" was added.`);
    // Show the new category at the top of the list
    setFilters({ ...filters, name: "", is_active: "", sort_by: "createdAt", sort_order: "desc", page: 1 });
    setSearchText("");
    setReloadCount(reloadCount + 1);
  }

  // DELETE /api/categories/:id - not in the API yet, so this shows the
  // "needs the API" message until the backend adds it
  const remove = useConfirmDelete(async (category) => {
    await deleteCategory(category._id);
    setMessage(`"${category.name}" was deleted.`);
    setReloadCount((count) => count + 1);
  }, "category-delete");

  const pagination = result.pagination;

  return (
    <>
      <AdminHeader title="Categories" subtitle="Group dishes so customers can find them quickly." />

      <div className="admin-columns is-form-first">
        <section className="dash-card" aria-labelledby="new-category-heading">
          <h2 id="new-category-heading" className="panel-title">
            New category
          </h2>
          <AlertMessage type="success">{message}</AlertMessage>
          <CreateCategoryForm onSubmit={() => setMessage("")} onCreated={handleCreated} />
        </section>

        <section className="dash-card" aria-labelledby="categories-heading">
          <h2 id="categories-heading" className="panel-title">
            All categories
          </h2>

          <div className="toolbar">
            <form className="search-form" onSubmit={handleSearch} role="search">
              <label className="visually-hidden" htmlFor="category-search">
                Search categories by name
              </label>
              <input
                id="category-search"
                className="field-input"
                type="search"
                placeholder="Search by name"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
              />
              <button type="submit" className="btn-small">
                Search
              </button>
            </form>

            <label className="select-label">
              Status
              <select
                className="field-select"
                value={filters.is_active}
                onChange={(event) => changeFilter("is_active", event.target.value)}
              >
                <option value="">All</option>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </label>

            <label className="select-label">
              Sort
              <select
                className="field-select"
                value={filters.sort_by + ":" + filters.sort_order}
                onChange={(event) => {
                  const [sortBy, sortOrder] = event.target.value.split(":");
                  setFilters({ ...filters, sort_by: sortBy, sort_order: sortOrder, page: 1 });
                }}
              >
                <option value="createdAt:desc">Newest first</option>
                <option value="createdAt:asc">Oldest first</option>
                <option value="name:asc">Name A–Z</option>
                <option value="name:desc">Name Z–A</option>
              </select>
            </label>
          </div>

          <AlertMessage>{loadError}</AlertMessage>

          <ul className="category-list" aria-busy={loading}>
            {result.categories.map((category) => (
              <li key={category._id} className={loading ? "is-stale" : ""}>
                {category.image ? (
                  <img className="category-thumb" src={category.image} alt="" width="48" height="48" />
                ) : (
                  <span className="category-thumb is-empty" aria-hidden="true">
                    {category.name.charAt(0).toUpperCase()}
                  </span>
                )}
                <div>
                  <strong>{category.name}</strong>
                  <span className="muted small">{category.description || "No description"}</span>
                  <span className="muted small">Added {formatDate(category.createdAt)}</span>
                </div>
                <StatusBadge active={category.is_active !== false} />
                <button
                  type="button"
                  className="icon-button is-danger"
                  aria-label={"Delete category " + category.name}
                  title="Delete category"
                  onClick={() => remove.ask(category)}
                >
                  <TrashIcon size={17} />
                </button>
              </li>
            ))}
          </ul>

          {loading && result.categories.length === 0 && <p className="empty">Loading categories…</p>}
          {!loading && !loadError && result.categories.length === 0 && (
            <p className="empty">No categories yet. Add the first one.</p>
          )}

          {pagination && pagination.total_pages > 1 && (
            <div className="pager">
              <span className="muted small">
                {pagination.total_categories} categories · page {pagination.current_page} of{" "}
                {pagination.total_pages}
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
        title="Delete this category?"
        message={remove.target && `"${remove.target.name}" will be deleted. Dishes in it will need a new category.`}
        busy={remove.busy}
        error={remove.error}
        onConfirm={remove.confirm}
        onCancel={remove.cancel}
      />
    </>
  );
}
