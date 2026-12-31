export default function GoogleMapLink({ location }) {
  if (!location || !String(location).trim()) {
    return <span>Location not provided</span>;
  }

  const mapUrl =
    "https://www.google.com/maps/search/?api=1&query=" +
    encodeURIComponent(location.trim());

  return (
    <a
      href={mapUrl}
      target="_blank"
      rel="noopener noreferrer"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        color: "#2563eb",
        fontWeight: "600",
        textDecoration: "none",
        cursor: "pointer"
      }}
    >
      📍 View on Google Maps
    </a>
  );
}