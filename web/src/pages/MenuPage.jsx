import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import AlertMessage from "../components/auth/AlertMessage.jsx";
import DishCard from "../components/shop/DishCard.jsx";
import EmptyState from "../components/common/EmptyState.jsx";
import Pager from "../components/common/Pager.jsx";
import { ArrowRightIcon, SearchIcon } from "../components/admin/AdminIcons.jsx";
import { useCart } from "../hooks/useCart.js";
import { usePageTitle } from "../hooks/usePageTitle.js";
import { useResource } from "../hooks/useResource.js";
import { getActiveCategories } from "../services/categoryService.js";
import { getMenuItems } from "../services/menuService.js";
import { getErrorMessage } from "../utils/errorMessages.js";
import { formatMoney } from "../utils/format.js";

const PAGE_SIZE = 24;
const SORTS = [
  { value: "name:asc", label: "Name A–Z" },
  { value: "price:asc", label: "Price: low to high" },
  { value: "price:desc", label: "Price: high to low" },
  { value: "createdAt:desc", label: "Newest" },
];

// The whole menu with categories, search and sorting. The filters are kept
// in the address (/menu?category=...&search=...), so links and Back work.
export default function MenuPage() {
  usePageTitle("Menu");
  const cart = useCart();
  const [params, setParams] = useSearchParams();
  const category = params.get("category") || "";
  const search = params.get("search") || "";
  const sort = params.get("sort") || SORTS[0].value;
  const page = Number(params.get("page")) || 1;
  const [searchText, setSearchText] = useState(search);

  const categories = useResource(getActiveCategories, "categories");
  const [sortBy, sortOrder] = sort.split(":");
  const menu = useResource(
    () => getMenuItems({ name: search, category, page, limit: PAGE_SIZE, sort_by: sortBy, sort_order: sortOrder }),
    [category, search, sort, page].join("|")
  );

  // Changing a filter goes back to page 1; empty ones leave the address
  function changeParams(changes) {
    const next = { category, search, sort, page: "", ...changes };
    setParams(Object.entries(next).filter(([key, value]) => value && !(key === "sort" && value === SORTS[0].value)));
  }

  // Dishes in a deactivated category can't be ordered, so they stay hidden
  const activeIds = (categories.data || []).map((item) => item._id);
  const dishes = categories.data ? (menu.data?.menu_items || []).filter((dish) => activeIds.includes(dish.category?._id)) : [];
  const ready = menu.data && categories.data;
  const error = menu.error || categories.error;

  return (
    <main className="page">
      <header className="page-head">
        <h1 className="page-title">The menu</h1>
        <form
          className="menu-search"
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            changeParams({ search: searchText.trim() });
          }}
        >
          <label className="visually-hidden" htmlFor="dish-search">
            Search dishes
          </label>
          <SearchIcon size={18} />
          <input
            id="dish-search"
            type="search"
            placeholder="Search dishes"
            value={searchText}
            onChange={(event) => {
              setSearchText(event.target.value);
              // The little x in the box empties it: show everything again
              if (event.target.value === "" && search) changeParams({ search: "" });
            }}
          />
        </form>
        <label className="menu-sort">
          <span className="visually-hidden">Sort by</span>
          <select className="field-select" value={sort} onChange={(event) => changeParams({ sort: event.target.value })}>
            {SORTS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </header>

      <div className="chips" role="group" aria-label="Categories">
        <button type="button" aria-pressed={category === ""} onClick={() => changeParams({ category: "" })}>
          Everything
        </button>
        {(categories.data || []).map((item) => (
          <button
            key={item._id}
            type="button"
            aria-pressed={category === item._id}
            onClick={() => changeParams({ category: item._id })}
          >
            {item.name}
          </button>
        ))}
      </div>

      {error && <AlertMessage>{getErrorMessage(error, "menu")}</AlertMessage>}

      <div className={menu.loading ? "dish-grid is-loading" : "dish-grid"} aria-busy={menu.loading}>
        {!ready && !error && Array.from({ length: 8 }, (_, index) => <div key={index} className="dish-card is-skeleton" />)}
        {dishes.map((dish, index) => (
          <DishCard key={dish._id} dish={dish} order={index} />
        ))}
      </div>

      {ready && !menu.loading && dishes.length === 0 && (
        <EmptyState
          icon={<SearchIcon size={28} />}
          title={search || category ? "Nothing matches that" : "The menu is empty"}
          action={
            (search || category) && (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  setSearchText("");
                  setParams({});
                }}
              >
                Show everything
              </button>
            )
          }
        >
          {search || category ? "Try another word or category." : "Dishes appear here as soon as the restaurant adds them."}
        </EmptyState>
      )}

      <Pager
        pagination={menu.data?.pagination}
        total={menu.data?.pagination.total_menu_items}
        noun="dishes"
        disabled={menu.loading}
        onChange={(next) => {
          changeParams({ page: String(next) });
          window.scrollTo({ top: 0 });
        }}
      />

      {cart.count > 0 && (
        <Link className="basket-bar" to="/cart">
          <span>
            {cart.count} {cart.count === 1 ? "dish" : "dishes"} · {formatMoney(cart.total)}
          </span>
          <span>
            View basket <ArrowRightIcon size={18} />
          </span>
        </Link>
      )}
    </main>
  );
}
