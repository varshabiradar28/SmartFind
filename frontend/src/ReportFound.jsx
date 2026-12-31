import { useEffect, useState } from "react";
import { supabase } from "./lib/supabaseClient";
import { matchNewItem } from "./matchItems";
import GoogleMapLink from "./GoogleMapLink";
import "./ReportFound.css";

export default function ReportFound({ onBack }) {
  const [itemName, setItemName] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [foundDate, setFoundDate] = useState("");
  const [phone, setPhone] = useState("");
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  // Load previously saved phone number.
  useEffect(() => {
    async function loadPhone() {
      const { data: authData } = await supabase.auth.getUser();
      const currentUser = authData?.user;

      if (!currentUser) return;

      const { data, error } = await supabase
        .from("profiles")
        .select("phone")
        .eq("id", currentUser.id)
        .maybeSingle();

      if (error) {
        console.error("Phone loading error:", error.message);
        return;
      }

      if (data?.phone) {
        setPhone(data.phone);
      }
    }

    loadPhone();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setSuccess(false);

    if (!itemName.trim() || !category || !location.trim() || !foundDate) {
      setMessage("Please complete all required fields.");
      return;
    }

    const cleanPhone = phone.trim();

    if (!/^\+?[0-9]{10,15}$/.test(cleanPhone)) {
      setMessage("Please enter a valid phone number (10–15 digits).");
      return;
    }

    if (loading) return;

    setLoading(true);
    let uploadedPath = null;

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      const currentUser = authData?.user;

      if (!currentUser) {
        throw new Error("Please log in before submitting a report.");
      }

      // Save the finder's phone number in their profile.
      const { error: phoneError } = await supabase
        .from("profiles")
        .upsert(
          {
            id: currentUser.id,
            phone: cleanPhone,
          },
          { onConflict: "id" }
        );

      if (phoneError) throw phoneError;

      let imageUrl = null;

      if (image) {
        const extension = image.name.split(".").pop().toLowerCase();
        const filePath =
          `${currentUser.id}/${Date.now()}.${extension}`;

        const { error: uploadError } = await supabase.storage
          .from("item-images")
          .upload(filePath, image, {
            contentType: image.type,
            upsert: false,
          });

        if (uploadError) throw uploadError;

        uploadedPath = filePath;

        const { data: publicData } = supabase.storage
          .from("item-images")
          .getPublicUrl(filePath);

        imageUrl = publicData.publicUrl;
      }

      const { data: savedItem, error: insertError } = await supabase
        .from("found_items")
        .insert({
          user_id: currentUser.id,
          item_name: itemName.trim(),
          category,
          description: description.trim(),
          location: location.trim(),
          found_date: foundDate,
          image_url: imageUrl,
        })
        .select()
        .single();

      if (insertError) throw insertError;

      // Compare this found report with existing lost reports.
      const matchResult = await matchNewItem("found", savedItem);

      setSuccess(true);

      setMessage(
        matchResult.error
          ? "Your found item report was submitted successfully, but AI matching could not complete. Please check the matching setup."
          : matchResult.created > 0
            ? `Found item reported successfully! ${matchResult.created} possible match(es) found.`
            : "Found item reported successfully! No matching lost reports were identified yet."
      );

      setItemName("");
      setCategory("");
      setDescription("");
      setLocation("");
      setFoundDate("");
      setImage(null);

      const fileInput = document.getElementById("found-image");
      if (fileInput) fileInput.value = "";

    } catch (error) {
      console.error("Report Found Error:", error);

      if (uploadedPath) {
        const { error: cleanupError } = await supabase.storage
          .from("item-images")
          .remove([uploadedPath]);

        if (cleanupError) {
          console.error("Image cleanup error:", cleanupError.message);
        }
      }

      setMessage(error.message || "Unable to submit your report.");
    } finally {
      setLoading(false);
    }
  }

  function handleImageChange(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setMessage("Please select a JPG, PNG or WEBP image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage("Image must be smaller than 5 MB.");
      event.target.value = "";
      return;
    }

    setImage(file);
    setMessage("");
  }

  return (
    <div className="report-found-page">
      <div className="report-found-card">

        {onBack && (
          <button
            type="button"
            className="found-back-button"
            onClick={onBack}
          >
            ← Back to Dashboard
          </button>
        )}

        <span className="found-eyebrow">SMARTFIND COMMUNITY</span>

        <h1>Report a Found Item</h1>

        <p className="found-subtitle">
          Found something that belongs to someone else?
          Share its details and help it find its owner.
        </p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="found-name">Item Name *</label>
          <input
            id="found-name"
            type="text"
            placeholder="Example: Black wallet"
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
            maxLength={100}
            required
          />

          <label htmlFor="found-category">Category *</label>
          <select
            id="found-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            required
          >
            <option value="">Select category</option>
            <option value="Electronics">Electronics</option>
            <option value="Wallet">Wallet</option>
            <option value="ID Cards">ID Cards</option>
            <option value="Books">Books</option>
            <option value="Bags">Bags</option>
            <option value="Keys">Keys</option>
            <option value="Clothing">Clothing</option>
            <option value="Jewellery">Jewellery</option>
            <option value="Other">Other</option>
          </select>

          <label htmlFor="found-location">Found Location *</label>
          <input
            id="found-location"
            type="text"
            placeholder="Where did you find the item?"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            maxLength={200}
            required
          />

          <GoogleMapLink location={location} />

          <label htmlFor="found-date">Date Found *</label>
          <input
            id="found-date"
            type="date"
            value={foundDate}
            max={new Date().toLocaleDateString("en-CA")}
            onChange={(e) => setFoundDate(e.target.value)}
            required
          />

          {/* NEW: Finder's phone number */}
          <label htmlFor="found-phone">Your Phone Number *</label>
          <input
            id="found-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Enter your phone number"
            maxLength={16}
            required
          />
          <small>
            The owner can use this number to call you about the found item.
          </small>

          <label htmlFor="found-description">Description</label>
          <textarea
            id="found-description"
            placeholder="Describe the item's colour, appearance and details..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={5}
            maxLength={1000}
          />

          <label htmlFor="found-image">Upload Item Photograph</label>
          <input
            id="found-image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleImageChange}
          />

          {image && (
            <span className="found-file-name">
              Selected: {image.name}
              <button
                type="button"
                onClick={() => {
                  setImage(null);
                  const input = document.getElementById("found-image");
                  if (input) input.value = "";
                }}
              >
                Remove
              </button>
            </span>
          )}

          {message && (
            <div className={success ? "found-success" : "found-error"}>
              {message}
            </div>
          )}

          <button
            type="submit"
            className="found-submit-button"
            disabled={loading}
          >
            {loading ? "Submitting..." : "Submit Found Item Report"}
          </button>
        </form>
      </div>
    </div>
  );
}