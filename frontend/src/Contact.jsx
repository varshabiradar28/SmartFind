import { useEffect, useState } from "react";
import { supabase } from "./lib/supabaseClient";
import "./Contact.css";

function Contact() {
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    subject: "",
    message: "",
  });

  const [loading, setLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [user, setUser] = useState(null);

  // LOAD LOGGED-IN SUPABASE USER
  useEffect(() => {
    let mounted = true;

    async function loadUser() {
      try {
        const { data, error } = await supabase.auth.getUser();

        if (!mounted) return;

        if (error || !data.user) {
          setUser(null);
          return;
        }

        setUser(data.user);

        setFormData((prev) => ({
          ...prev,
          name:
            data.user.user_metadata?.full_name ||
            data.user.user_metadata?.name ||
            "",
        }));
      } catch (err) {
        console.error("User loading error:", err);
        if (mounted) setUser(null);
      } finally {
        if (mounted) setAuthLoading(false);
      }
    }

    loadUser();

    return () => {
      mounted = false;
    };
  }, []);

  // HANDLE INPUT CHANGES
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // SUBMIT CONTACT MESSAGE TO SUPABASE
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!user) {
      setError("Please log in first.");
      return;
    }

    if (
      !formData.name.trim() ||
      !formData.phone.trim() ||
      !formData.subject.trim() ||
      !formData.message.trim()
    ) {
      setError("Please fill in all fields.");
      return;
    }

    if (!/^\+91[6-9]\d{9}$/.test(formData.phone.trim())) {
      setError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }

    try {
      setLoading(true);

      const { error } = await supabase
        .from("contact_messages")
        .insert({
          user_id: user.id,
          name: formData.name.trim(),
          phone: formData.phone.trim(),
          subject: formData.subject.trim(),
          message: formData.message.trim(),
        });

      if (error) throw error;

      setSuccess("Your message has been submitted successfully!");

      setFormData({
        name:
          user.user_metadata?.full_name ||
          user.user_metadata?.name ||
          "",
        phone: "",
        subject: "",
        message: "",
      });
    } catch (err) {
      console.error("Contact submission error:", err);
      setError(
        err.message || "Unable to submit your message. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // LOADING
  if (authLoading) {
    return (
      <div className="contact-page">
        <div className="contact-login-message">
          <h2>Please wait...</h2>
          <p>Loading your account details.</p>
        </div>
      </div>
    );
  }

  // LOGIN CHECK
  if (!user) {
    return (
      <div className="contact-page">
        <div className="contact-login-message">
          <h2>Please Login First</h2>
          <p>
            You must be logged in to contact the SmartFind team.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="contact-page">
      <div className="contact-header">
        <span className="contact-tag">WE ARE HERE TO HELP</span>
        <h1>Contact Us</h1>
        <p>
          Have questions or need assistance?
          Get in touch with the SmartFind team.
        </p>
      </div>

      <div className="contact-container">
        <div className="contact-info">
          <h2>Get In Touch</h2>

          <p className="contact-info-text">
            Contact us for questions, suggestions or support
            regarding lost and found items.
          </p>

          <div className="contact-detail">
            <div className="contact-icon">📞</div>
            <div>
              <h3>Phone Support</h3>
              <p>Contact us using your mobile number.</p>
            </div>
          </div>

          <div className="contact-detail">
            <div className="contact-icon">📍</div>
            <div>
              <h3>Location</h3>
              <p>College Campus</p>
            </div>
          </div>

          <div className="contact-detail">
            <div className="contact-icon">⏰</div>
            <div>
              <h3>Working Hours</h3>
              <p>Monday - Saturday</p>
              <p>9:00 AM - 5:00 PM</p>
            </div>
          </div>

          <div className="contact-note">
            <h3>SmartFind</h3>
            <p>
              Helping people reconnect with their lost
              belongings through a smarter and safer platform.
            </p>
          </div>
        </div>

        <div className="contact-form-section">
          <h2>Send Us a Message</h2>
          <p>Fill in the details below to contact our team.</p>

          <form onSubmit={handleSubmit} className="contact-form">
            <div className="contact-input-group">
              <label>Your Name</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter your name"
                required
              />
            </div>

            <div className="contact-input-group">
              <label>Phone Number</label>

              <div className="phone-input-row">
                <span className="country-code">+91</span>

                <input
                  type="tel"
                  value={formData.phone.replace("+91", "")}
                  onChange={(e) => {
                    const digits = e.target.value
                      .replace(/\D/g, "")
                      .slice(0, 10);

                    setFormData((prev) => ({
                      ...prev,
                      phone: "+91" + digits,
                    }));

                    setError("");
                    setSuccess("");
                  }}
                  placeholder="Enter 10-digit mobile number"
                  required
                />
              </div>
            </div>

            <div className="contact-input-group">
              <label>Subject</label>
              <input
                type="text"
                name="subject"
                value={formData.subject}
                onChange={handleChange}
                placeholder="Enter subject"
                required
              />
            </div>

            <div className="contact-input-group">
              <label>Your Message</label>
              <textarea
                name="message"
                rows="5"
                value={formData.message}
                onChange={handleChange}
                placeholder="Write your message here..."
                required
              />
            </div>

            {error && (
              <div className="contact-error" role="alert">
                {error}
              </div>
            )}

            {success && (
              <div className="contact-success" role="status">
                {success}
              </div>
            )}

            <button
              type="submit"
              className="contact-submit"
              disabled={loading}
            >
              {loading ? "Submitting..." : "Submit Message →"}
            </button>
          </form>
        </div>
      </div>

      <div className="contact-footer">
        <p>
          © 2026 SmartFind Lost & Found Portal. All Rights Reserved.
        </p>
      </div>
    </div>
  );
}

export default Contact;