import { useEffect, useState } from "react";
import "./ReportLost.css";
import { supabase } from "./lib/supabaseClient";
import { matchNewItem } from "./matchItems";
import GoogleMapLink from "./GoogleMapLink";

export default function ReportLost() {
  const [itemName, setItemName] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [lostDate, setLostDate] = useState("");
  const [phone, setPhone] = useState("");
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!image) {
      setPreview("");
      return;
    }

    const imageUrl = URL.createObjectURL(image);
    setPreview(imageUrl);

    return () => URL.revokeObjectURL(imageUrl);
  }, [image]);

  // Load the user's previously saved phone number.
  useEffect(() => {
    async function loadPhone() {
      const { data: sessionData } = await supabase.auth.getSession();
      const user = sessionData.session?.user;

      if (!user) return;

      const { data, error } = await supabase
        .from("profiles")
        .select("phone")
        .eq("id", user.id)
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

  function handleImageChange(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type)
    ) {
      setMessage("Please select a JPG, PNG or WEBP image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage("Please select an image smaller than 5 MB.");
      event.target.value = "";
      return;
    }

    setMessage("");
    setImage(file);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");

    if (loading) return;

    const cleanPhone = phone.trim();

    if (!/^\+?[0-9]{10,15}$/.test(cleanPhone)) {
      setMessage("Please enter a valid phone number (10–15 digits).");
      return;
    }

    setLoading(true);
    let uploadedPath = null;

    try {
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError) throw sessionError;

      const user = sessionData.session?.user;

      if (!user) {
        throw new Error("Please log in before submitting a report.");
      }

      // Save the user's phone number in their profile.
      const { error: phoneError } = await supabase
        .from("profiles")
        .upsert(
          {
            id: user.id,
            phone: cleanPhone,
          },
          { onConflict: "id" }
        );

      if (phoneError) throw phoneError;

      let imageUrl = null;

      if (image) {
        const safeName = image.name.replace(
          /[^a-zA-Z0-9._-]/g,
          "_"
        );

        const filePath =
          `${user.id}/${Date.now()}-${safeName}`;

        const { error: uploadError } = await supabase.storage
          .from("item-images")
          .upload(filePath, image, {
            cacheControl: "3600",
            upsert: false,
            contentType: image.type,
          });

        if (uploadError) throw uploadError;

        uploadedPath = filePath;

        const { data: publicData } = supabase.storage
          .from("item-images")
          .getPublicUrl(filePath);

        imageUrl = publicData.publicUrl;
      }

      const { data: savedItem, error: insertError } = await supabase
        .from("lost_items")
        .insert([
          {
            user_id: user.id,
            item_name: itemName.trim(),
            description: description.trim(),
            category: category,
            location: location.trim(),
            lost_date: lostDate,
            image_url: imageUrl,
          },
        ])
        .select()
        .single();

      if (insertError) throw insertError;

      // Compare this lost report with existing found reports.
      const matchResult = await matchNewItem("lost", savedItem);

      setMessage(
        matchResult.error
          ? "Your lost item report was submitted successfully, but AI matching could not complete. Please check the matching setup."
          : matchResult.created > 0
            ? `Your lost item report was submitted successfully! ${matchResult.created} possible match(es) found.`
            : "Success! Your lost item report has been submitted. No matching found reports were identified yet."
      );

      setItemName("");
      setCategory("");
      setDescription("");
      setLocation("");
      setLostDate("");
      setImage(null);

      const fileInput = document.getElementById("lost-image");

      if (fileInput) {
        fileInput.value = "";
      }

    } catch (error) {
      if (uploadedPath) {
        const { error: removeError } = await supabase.storage
          .from("item-images")
          .remove([uploadedPath]);

        if (removeError) {
          console.error("Image cleanup error:", removeError.message);
        }
      }

      console.error("Lost report error:", error);
      setMessage(error.message || "Unable to submit your report.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="lost-page">
      <div className="lost-decoration lost-decoration-one"></div>
      <div className="lost-decoration lost-decoration-two"></div>

      <div className="lost-layout">

        <header className="lost-intro">
          <div className="lost-brand">
            <span className="lost-brand-icon">✦</span>
            SMARTFIND
          </div>

          <p className="lost-tag">LOST & FOUND COMMUNITY</p>

          <h1>
            Let's bring your
            <br />
            lost item <span>home.</span>
          </h1>

          <p className="lost-intro-text">
            Every belonging has a story. Tell us what you've lost
            and let our community help you find it.
          </p>

          <div className="lost-trust">
            <span>✦</span>
            <div>
              <strong>You're not alone.</strong>
              <small>
                We're here to help reconnect what matters.
              </small>
            </div>
          </div>

          <div className="lost-steps">
            <div className="lost-step">
              <span>01</span>
              <p>Describe your item</p>
            </div>

            <div className="lost-step">
              <span>02</span>
              <p>Add location and photo</p>
            </div>

            <div className="lost-step">
              <span>03</span>
              <p>Submit your report</p>
            </div>
          </div>
        </header>

        <section className="lost-card">
          <div className="lost-card-heading">
            <div className="lost-card-icon">⌕</div>

            <div>
              <p className="lost-card-label">NEW REPORT</p>
              <h2>Report a Lost Item</h2>
              <p>Share the details below to get started.</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="lost-form">

            <div className="lost-form-grid">

              <div className="lost-field">
                <label htmlFor="lost-item-name">
                  Item name <span>*</span>
                </label>

                <input
                  id="lost-item-name"
                  type="text"
                  required
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder="e.g. Black leather handbag"
                />
              </div>

              <div className="lost-field">
                <label htmlFor="lost-category">
                  Category <span>*</span>
                </label>

                <select
                  id="lost-category"
                  required
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="">Choose category</option>
                  <option value="Electronics">Electronics</option>
                  <option value="Documents">Documents</option>
                  <option value="Clothing">Clothing</option>
                  <option value="Bags">Bags</option>
                  <option value="Jewellery">Jewellery</option>
                  <option value="Accessories">Accessories</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="lost-field">
                <label htmlFor="lost-location">
                  Last known location <span>*</span>
                </label>

                <input
                  id="lost-location"
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Where did you last see it?"
                />
              </div>

              <div className="lost-field">
                <label htmlFor="lost-date">
                  Date lost <span>*</span>
                </label>

                <input
                  id="lost-date"
                  type="date"
                  required
                  max={new Date().toLocaleDateString("en-CA")}
                  value={lostDate}
                  onChange={(e) => setLostDate(e.target.value)}
                />
              </div>

              {/* NEW: Contact phone number */}
              <div className="lost-field">
                <label htmlFor="lost-phone">
                  Your phone number <span>*</span>
                </label>

                <input
                  id="lost-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Enter your phone number"
                  maxLength="16"
                />

                <small className="lost-hint">
                  The finder can use this number to call you about your lost item.
                </small>
              </div>

            </div>

            <div className="lost-field">
              <label htmlFor="lost-description">
                Item description <span>*</span>
              </label>

              <textarea
                id="lost-description"
                required
                rows="4"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the colour, brand, identifying marks and other details..."
              />

              <small className="lost-hint">
                Additional details can help identify your belongings.
              </small>
            </div>

            <div className="lost-field">
              <label>Upload item photograph</label>

              <label className="lost-upload">
                {preview ? (
                  <img
                    className="lost-image-preview"
                    src={preview}
                    alt="Preview of selected lost item"
                  />
                ) : (
                  <div className="lost-upload-content">
                    <span className="lost-upload-icon">↑</span>
                    <strong>Upload an item photo</strong>
                    <span>Click here to browse your files</span>
                    <small>JPG, PNG or WEBP · Maximum 5 MB</small>
                  </div>
                )}

                <input
                  id="lost-image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageChange}
                />
              </label>

              {image && (
                <button
                  className="lost-remove-image"
                  type="button"
                  onClick={() => {
                    setImage(null);
                    const input = document.getElementById("lost-image");
                    if (input) input.value = "";
                  }}
                >
                  Remove selected photo
                </button>
              )}
            </div>

            {message && (
              <div className="lost-message" role="status">
                {message}
              </div>
            )}

            <button
              className="lost-submit"
              type="submit"
              disabled={loading}
            >
              {loading
                ? "Submitting report..."
                : "Submit Lost Item →"}
            </button>

            <p className="lost-footer">
              <span>✦</span> Together, we can bring lost things home.
            </p>

          </form>
        </section>

      </div>
    </main>
  );
}