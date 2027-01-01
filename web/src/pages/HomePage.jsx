import { Link, Navigate, useLocation } from "react-router-dom";
import AlertMessage from "../components/auth/AlertMessage.jsx";
import DishCard from "../components/shop/DishCard.jsx";
import OrderCard from "../components/shop/OrderCard.jsx";
import FoodThumb from "../components/admin/FoodThumb.jsx";
import { ArrowRightIcon, BikeIcon, PinIcon, UtensilsIcon } from "../components/admin/AdminIcons.jsx";
import { useAuth } from "../hooks/useAuth.js";
import { usePageTitle } from "../hooks/usePageTitle.js";
import { useResource } from "../hooks/useResource.js";
import { getActiveCategories } from "../services/categoryService.js";
import { getMenuItems } from "../services/menuService.js";
import { getOrders } from "../services/orderService.js";
import { getHomePath, hasPermission } from "../utils/permissions.js";
import { getErrorMessage } from "../utils/errorMessages.js";
import { getFoodKind } from "../utils/foodKind.js";
import { isActiveOrder } from "../utils/orders.js";
import { RESTAURANT } from "../config.js";
import venuePhoto from "../assets/tile-venue-3-1080.webp";

// Categories and the newest dishes that can be ordered now
async function loadMenuPreview() {
  const [categories, menu] = await Promise.all([
    getActiveCategories(),
    getMenuItems({ is_available: "true", sort_by: "createdAt", sort_order: "desc", limit: 24 }),
  ]);
  const activeIds = categories.map((category) => category._id);
  return {
    categories,
    dishes: menu.menu_items.filter((dish) => activeIds.includes(dish.category?._id)).slice(0, 4),
  };
}

// The first page customers see after signing in
export default function HomePage() {
  usePageTitle("Home");
  const { user } = useAuth();
  const location = useLocation();
  const canOrder = hasPermission(user.role, "ORDER_CREATE");

  const menu = useResource(loadMenuPreview, "menu");
  const recent = useResource(() => (canOrder ? getOrders({ limit: 5 }) : Promise.resolve({ orders: [] })), "orders", 15000);

  // Riders, kitchen and staff have their own start page. Admins can stay:
  // "Customer view" in the dashboard brings them here on purpose.
  if (!hasPermission(user.role, "USER_MANAGE") && getHomePath(user) !== "/home") {
    return <Navigate to={getHomePath(user)} replace />;
  }

  const isNewAccount = Boolean(location.state && location.state.newAccount);
  const firstName = user.name.split(" ")[0];
  const activeOrders = (recent.data?.orders || []).filter(isActiveOrder);

  return (
    <main className="home">
      <section className="home-hero">
        <div className="home-hero-text">
          <p className="eyebrow reveal" style={{ "--d": 0 }}>
            <span className="eyebrow-dot" /> {isNewAccount ? "Account created" : RESTAURANT.address}
          </p>
          <h1 className="display home-title">
            <span className="line">
              <span className="line-inner" style={{ "--d": 1 }}>
                Hungry,
              </span>
            </span>
            <span className="line">
              <em className="line-inner" style={{ "--d": 2 }}>
                {firstName}?
              </em>
            </span>
          </h1>
          <p className="home-intro reveal" style={{ "--d": 4 }}>
            Pick your dishes, drop a pin on the map, and watch your rider bring them to you.
          </p>
          <div className="home-actions reveal" style={{ "--d": 5 }}>
            <Link className="cta" to="/menu">
              See the menu <ArrowRightIcon size={18} />
            </Link>
            {canOrder && (
              <Link className="btn-ghost" to="/orders">
                My orders
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* This part has a solid background and slides over the 3D dishes */}
      <div className="home-body">
        <div className="page">
          {activeOrders.length > 0 && (
            <section aria-labelledby="active-heading">
              <h2 id="active-heading" className="section-title">
                Your order right now
              </h2>
              <div className="order-list">
                {activeOrders.map((order) => (
                  <OrderCard key={order._id} order={order} />
                ))}
              </div>
            </section>
          )}

          {menu.error && <AlertMessage>{getErrorMessage(menu.error, "menu")}</AlertMessage>}

          {menu.data && menu.data.categories.length > 0 && (
            <section aria-labelledby="categories-heading">
              <h2 id="categories-heading" className="section-title">
                What are you in the mood for?
              </h2>
              <ul className="mood-grid">
                {menu.data.categories.map((category) => (
                  <li key={category._id}>
                    <Link to={"/menu?category=" + category._id}>
                      {category.image ? (
                        <img src={category.image} alt="" loading="lazy" width="56" height="56" />
                      ) : (
                        <FoodThumb kind={getFoodKind(category.name)} size={56} />
                      )}
                      <span>{category.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {menu.data && menu.data.dishes.length > 0 && (
            <section aria-labelledby="new-heading">
              <div className="section-head">
                <h2 id="new-heading" className="section-title">
                  New on the menu
                </h2>
                <Link className="view-all" to="/menu">
                  Full menu <ArrowRightIcon size={16} />
                </Link>
              </div>
              <div className="dish-grid">
                {menu.data.dishes.map((dish, index) => (
                  <DishCard key={dish._id} dish={dish} order={index} />
                ))}
              </div>
            </section>
          )}

          <section className="venue-band" aria-labelledby="venue-heading">
            <img src={venuePhoto} alt="The Orderly dining room" loading="lazy" decoding="async" />
            <div>
              <h2 id="venue-heading">
                Cooked in Hiriketiya, <em>brought to your door.</em>
              </h2>
              <ul>
                <li>
                  <UtensilsIcon size={20} /> Order from the menu
                </li>
                <li>
                  <PinIcon size={20} /> Drop a pin where you are
                </li>
                <li>
                  <BikeIcon size={20} /> Follow your rider live
                </li>
              </ul>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
