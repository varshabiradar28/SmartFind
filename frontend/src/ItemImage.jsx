import { useState } from "react";

function ItemImage({ src, alt = "Reported item" }) {
  const [imageError, setImageError] = useState(false);

  if (!src || imageError) {
    return (
      <div className="browse-image-fallback">
        <span>📦</span>
        <p>Image unavailable</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setImageError(true)}
      loading="lazy"
    />
  );
}

export default ItemImage;