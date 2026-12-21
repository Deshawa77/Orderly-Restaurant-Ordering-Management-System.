// "Active" / "Inactive" pill for an account or a category
export default function StatusBadge({ active }) {
  return (
    <span className={active ? "status-badge is-active" : "status-badge is-inactive"}>
      {active ? "Active" : "Inactive"}
    </span>
  );
}
