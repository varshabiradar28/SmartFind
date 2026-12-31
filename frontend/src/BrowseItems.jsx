import { useEffect, useState } from "react";
import { supabase } from "./lib/supabaseClient";
import ItemDetails from "./ItemsDetails.jsx";
import ClaimItem from "./ClaimItem.jsx";
import "./BrowseItems.css";

function BrowseItems({ onBack }) {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedItem, setSelectedItem] = useState(null);
  const [selectedItemType, setSelectedItemType] = useState("");
  const [showClaim, setShowClaim] = useState(false);

  useEffect(() => {
    loadItems();
  }, []);

  async function loadItems() {
    setLoading(true);
    setError("");

    const [lostResult, foundResult] = await Promise.all([
      supabase
        .from("lost_items")
        .select("*")
        .order("created_at", { ascending: false }),

      supabase
        .from("found_items")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);

    if (lostResult.error || foundResult.error) {
      setError(
        lostResult.error?.message ||
        foundResult.error?.message
      );
      setLoading(false);
      return;
    }

    const lostItems = (lostResult.data || []).map((item) => ({
      ...item,
      itemType: "Lost",
    }));

    const foundItems = (foundResult.data || []).map((item) => ({
      ...item,
      itemType: "Found",
    }));

    // Get the user IDs of all people who reported these items.
    const allItems = [...lostItems, ...foundItems];

    const userIds = [
      ...new Set(
        allItems
          .map((item) => item.user_id)
          .filter(Boolean)
      ),
    ];

    let phoneByUserId = {};

    // Fetch the saved phone numbers from the profiles table.
    if (userIds.length > 0) {
      const { data: profiles, error: profileError } =
        await supabase
          .from("profiles")
          .select("id, phone")
          .in("id", userIds);

      if (profileError) {
        console.error(
          "Unable to load contact numbers:",
          profileError.message
        );
      } else {
        phoneByUserId = Object.fromEntries(
          (profiles || []).map((profile) => [
            profile.id,
            profile.phone,
          ])
        );
      }
    }

    // Attach the correct contact number to each item.
    const updatedItems = allItems.map((item) => ({
      ...item,
      contactPhone: phoneByUserId[item.user_id] || "",
    }));

    setItems(updatedItems);
    setLoading(false);
  }

  function openItemDetails(item) {
    setSelectedItem(item);
    setSelectedItemType(
      item.itemType === "Lost" ? "lost" : "found"
    );
    setShowClaim(false);
  }

  function closeItemDetails() {
    setSelectedItem(null);
    setSelectedItemType("");
    setShowClaim(false);
  }

  function openClaim(item, type) {
    setSelectedItem(item);
    setSelectedItemType(type);
    setShowClaim(true);
  }

  const filteredItems = items.filter((item) => {
    const name = item.item_name || "";
    const category = item.category || "";
    const location = item.location || "";

    const matchesSearch =
      name.toLowerCase().includes(search.toLowerCase()) ||
      category.toLowerCase().includes(search.toLowerCase()) ||
      location.toLowerCase().includes(search.toLowerCase());

    const matchesFilter =
      filter === "All" || item.itemType === filter;

    return matchesSearch && matchesFilter;
  });

  // Display claim form.
  if (showClaim && selectedItem) {
    return (
      <ClaimItem
        item={selectedItem}
        itemType={selectedItemType}
        onBack={() => setShowClaim(false)}
      />
    );
  }

  // Display selected item details.
  if (selectedItem) {
    return (
      <ItemDetails
        itemId={selectedItem.id}
        itemType={selectedItemType}
        onBack={closeItemDetails}
        onClaim={openClaim}
      />
    );
  }

  return (
    <div className="browse-page">
      <div className="browse-container">

        <button
          className="browse-back"
          onClick={onBack}
        >
          ← Back to Dashboard
        </button>

        <header className="browse-header">
          <span className="browse-tag">
            SMARTFIND COLLECTION
          </span>

          <h1>Explore Items</h1>

          <p>
            Search lost and found belongings and help them
            find their way home.
          </p>
        </header>

        <div className="browse-search-card">
          <input
            type="text"
            placeholder="Search by item, category or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <div className="browse-filters">
            {["All", "Lost", "Found"].map((type) => (
              <button
                key={type}
                className={`browse-filter ${
                  filter === type ? "active" : ""
                } ${type.toLowerCase()}`}
                onClick={() => setFilter(type)}
              >
                {type === "All"
                  ? "✦ "
                  : type === "Lost"
                  ? "⌕ "
                  : "✓ "}
                {type} Items
              </button>
            ))}
          </div>
        </div>

        <div className="browse-results-heading">
          <h2>Available Reports</h2>
          <span>{filteredItems.length} items</span>
        </div>

        {loading ? (
          <div className="browse-message">
            Loading items...
          </div>
        ) : error ? (
          <div className="browse-message browse-error">
            Unable to load items: {error}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="browse-empty">
            <span>🔎</span>
            <h3>No items found</h3>
            <p>
              Try another search or select a different filter.
            </p>
          </div>
        ) : (
          <div className="browse-grid">
            {filteredItems.map((item) => (
              <article
                className={`browse-item-card ${
                  item.itemType === "Lost"
                    ? "lost-card"
                    : "found-card"
                }`}
                key={`${item.itemType}-${item.id}`}
              >
                <div className="browse-image">
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt={item.item_name || "Reported item"}
                    />
                  ) : (
                    <span>📦</span>
                  )}

                  <span
                    className={`browse-status ${
                      item.itemType.toLowerCase()
                    }`}
                  >
                    {item.itemType} Item
                  </span>
                </div>

                <div className="browse-item-content">
                  <span className="browse-category">
                    {item.category || "Other"}
                  </span>

                  <h3>
                    {item.item_name || "Unnamed Item"}
                  </h3>

                  <p className="browse-description">
                    {item.description ||
                      "No description provided."}
                  </p>

                  <div className="browse-detail">
                    <span>📍</span>
                    {item.location || "Location not provided"}
                  </div>

                  <div className="browse-detail">
                    <span>📅</span>
                    {item.lost_date ||
                      item.found_date ||
                      "Date not provided"}
                  </div>

                  <button
                    type="button"
                    className="browse-refresh"
                    onClick={() => openItemDetails(item)}
                  >
                    View Item Details →
                  </button>

            {item.contactPhone ? (
  <div
    className="browse-refresh"
    style={{
      marginTop: "10px",
      textAlign: "center",
      cursor: "pointer",
    }}
  >
    📞 {item.itemType === "Lost"
      ? "Call Owner"
      : "Call Finder"}

    <div
      style={{
        marginTop: "6px",
        fontWeight: "bold",
        fontSize: "16px",
      }}
    >
      {item.contactPhone}
    </div>
  </div>
) : (
  <p style={{ marginTop: "10px", fontSize: "13px" }}>
    📞 Contact number not available
  </p>
)}
                </div>
              </article>
            ))}
          </div>
        )}

        <button
          className="browse-refresh"
          onClick={loadItems}
        >
          ↻ Refresh Items
        </button>

      </div>
    </div>
  );
}

export default BrowseItems;