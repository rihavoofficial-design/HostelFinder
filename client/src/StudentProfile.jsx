import { useEffect, useState } from "react";
import "./StudentProfile.css";

const API_URL = "https://rihavo-api.vercel.app";
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const emptyProfile = {
  fullName: "",
  phone: "",
  email: "",
  university: "",
  department: "",
  dateOfBirth: "",
  gender: "",
  city: "",
  address: "",
  profilePicture: "",
  role: "student"
};

function getFormData(user) {
  return {
    fullName: user?.fullName || "",
    phone: user?.phone || "",
    email: user?.email || "",
    university: user?.university || "",
    department: user?.department || "",
    dateOfBirth: user?.dateOfBirth
      ? new Date(user.dateOfBirth).toISOString().slice(0, 10)
      : "",
    gender: user?.gender || "",
    city: user?.city || "",
    address: user?.address || "",
    profilePicture: user?.profilePicture || "",
    role: user?.role || "student"
  };
}

function getInitials(name) {
  return (name || "Student")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

function StudentProfile({ user, onProfileUpdated }) {
  const [profile, setProfile] = useState(user || emptyProfile);
  const [form, setForm] = useState(getFormData(user));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [previewImage, setPreviewImage] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [avatarFailed, setAvatarFailed] = useState(false);

  // Fetch latest profile from MongoDB
  useEffect(() => {
    let isMounted = true;

    const fetchProfile = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        if (isMounted) {
          setError("Your session has expired. Please login again.");
          setLoading(false);
        }
        return;
      }

      try {
        const response = await fetch(`${API_URL}/api/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load your profile.");
        }

        if (isMounted) {
          setProfile(data.user);
          setForm(getFormData(data.user));
          setAvatarFailed(false);
          onProfileUpdated?.(data.user);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchProfile();

    return () => {
      isMounted = false;
    };
  }, [onProfileUpdated]);

  // Clean up temporary preview URL
  useEffect(() => {
    if (!previewImage) return;

    return () => {
      URL.revokeObjectURL(previewImage);
    };
  }, [previewImage]);

  // Handle form inputs
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // Select profile picture
  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    setError("");
    setMessage("");

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setError("Please select a JPG, PNG or WEBP image.");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError("Image size must be 5 MB or less.");
      e.target.value = "";
      return;
    }

    setSelectedImage(file);
    setPreviewImage(URL.createObjectURL(file));
    setAvatarFailed(false);
  };

  // Upload profile picture to Cloudinary through backend
  const handleImageUpload = async () => {
    if (!selectedImage) {
      setError("Please select an image first.");
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      setError("Your session has expired. Please login again.");
      return;
    }

    try {
      setUploadingImage(true);
      setError("");
      setMessage("");

      const formData = new FormData();
      formData.append("profilePicture", selectedImage);

      const response = await fetch(`${API_URL}/api/auth/profile-picture`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to upload profile picture.");
      }

      const updatedUser = data.user;

      setProfile(updatedUser);
      setForm(getFormData(updatedUser));
      setSelectedImage(null);
      setPreviewImage("");
      setAvatarFailed(false);
      setMessage("Profile picture uploaded successfully!");

      onProfileUpdated?.(updatedUser);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploadingImage(false);
    }
  };

  // Save profile details
  const handleSave = async (e) => {
    e.preventDefault();

    const token = localStorage.getItem("token");

    if (!token) {
      setError("Your session has expired. Please login again.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await fetch(`${API_URL}/api/auth/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          ...form,
          dateOfBirth: form.dateOfBirth || ""
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update profile.");
      }

      setProfile(data.user);
      setForm(getFormData(data.user));
      setAvatarFailed(false);
      setIsEditing(false);
      setMessage("Your profile has been updated successfully!");

      onProfileUpdated?.(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setForm(getFormData(profile));
    setSelectedImage(null);
    setPreviewImage("");
    setIsEditing(false);
    setError("");
    setMessage("");
  };

  if (loading) {
    return (
      <div className="sp-loading">
        Loading your student profile...
      </div>
    );
  }

  const avatarSource = previewImage || profile.profilePicture;

  return (
    <section className="student-profile-page">

      <div className="student-view-heading">
        <div>
          <span className="student-view-eyebrow">YOUR RIHAVO ACCOUNT</span>
          <h2>My Student Profile</h2>
          <p>Manage your personal and university information.</p>
        </div>
      </div>

      {error && (
        <div className="sp-alert sp-error">
          {error}
        </div>
      )}

      {message && (
        <div className="sp-alert sp-success">
          {message}
        </div>
      )}

      <div className="sp-profile-layout">

        {/* LEFT PROFILE CARD */}
        <aside className="sp-sidebar-card">

          <div className="sp-avatar">
            {avatarSource && !avatarFailed ? (
              <img
                src={avatarSource}
                alt="Student profile"
                onError={() => setAvatarFailed(true)}
              />
            ) : (
              <span>{getInitials(profile.fullName)}</span>
            )}
          </div>

          <h3>{profile.fullName || "Student Name"}</h3>

          <p className="sp-email">{profile.email}</p>

          <span className="sp-role-badge">
            {profile.role?.replaceAll("_", " ")}
          </span>

          <div className="sp-sidebar-divider"></div>

          <div className="sp-sidebar-info">
            <span>University</span>
            <strong>{profile.university || "Not added"}</strong>
          </div>

          <div className="sp-sidebar-info">
            <span>Department</span>
            <strong>{profile.department || "Not added"}</strong>
          </div>

          <div className="sp-sidebar-info">
            <span>City</span>
            <strong>{profile.city || "Not added"}</strong>
          </div>

          <button
            type="button"
            className="sp-edit-button"
            onClick={() => {
              setForm(getFormData(profile));
              setIsEditing(true);
              setMessage("");
              setError("");
            }}
          >
            ✎ Edit Profile
          </button>

        </aside>

        {/* RIGHT PROFILE DETAILS */}
        <div className="sp-details-card">

          <div className="sp-details-header">
            <div>
              <h3>
                {isEditing ? "Edit Your Information" : "Personal Information"}
              </h3>

              <p>
                {isEditing
                  ? "Update your details below."
                  : "Your registered information and account details."}
              </p>
            </div>
          </div>

          {isEditing ? (

            <form onSubmit={handleSave} className="sp-form">

              <div className="sp-field">
                <label>Full Name *</label>
                <input
                  type="text"
                  name="fullName"
                  value={form.fullName}
                  onChange={handleChange}
                  required
                  maxLength={100}
                />
              </div>

              <div className="sp-field">
                <label>Email Address</label>
                <input
                  type="email"
                  value={form.email}
                  disabled
                />
                <small>Email cannot be changed here.</small>
              </div>

              <div className="sp-field">
                <label>Phone Number *</label>
                <input
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  required
                  maxLength={20}
                />
              </div>

              <div className="sp-field">
                <label>University / Institute</label>
                <input
                  type="text"
                  name="university"
                  value={form.university}
                  onChange={handleChange}
                  placeholder="Enter your university"
                  maxLength={150}
                />
              </div>

              <div className="sp-field">
                <label>Department</label>
                <input
                  type="text"
                  name="department"
                  value={form.department}
                  onChange={handleChange}
                  placeholder="Example: Computer Science"
                  maxLength={100}
                />
              </div>

              <div className="sp-field">
                <label>Date of Birth</label>
                <input
                  type="date"
                  name="dateOfBirth"
                  value={form.dateOfBirth}
                  onChange={handleChange}
                />
              </div>

              <div className="sp-field">
                <label>Gender</label>
                <select
                  name="gender"
                  value={form.gender}
                  onChange={handleChange}
                >
                  <option value="">Select Gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                  <option value="prefer_not_to_say">
                    Prefer not to say
                  </option>
                </select>
              </div>

              <div className="sp-field">
                <label>City</label>
                <input
                  type="text"
                  name="city"
                  value={form.city}
                  onChange={handleChange}
                  placeholder="Enter your city"
                  maxLength={100}
                />
              </div>

              <div className="sp-field sp-full-width">
                <label>Complete Address</label>
                <textarea
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  placeholder="Enter your complete address"
                  rows={3}
                  maxLength={500}
                />
              </div>

              {/* PROFILE IMAGE UPLOAD */}
              <div className="sp-field sp-full-width sp-image-upload">
                <label>Profile Picture</label>

                <div className="sp-upload-preview">
                  <div className="sp-upload-avatar">
                    {avatarSource && !avatarFailed ? (
                      <img
                        src={avatarSource}
                        alt="Profile preview"
                        onError={() => setAvatarFailed(true)}
                      />
                    ) : (
                      <span>{getInitials(profile.fullName)}</span>
                    )}
                  </div>

                  <div className="sp-upload-info">
                    <strong>
                      {selectedImage ? selectedImage.name : "Choose your photo"}
                    </strong>

                    <small>
                      JPG, PNG or WEBP · Maximum 5 MB
                    </small>

                    <label className="sp-upload-button">
                      Choose Image
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleImageSelect}
                        disabled={uploadingImage}
                      />
                    </label>

                    {selectedImage && (
                      <button
                        type="button"
                        className="sp-upload-submit"
                        onClick={handleImageUpload}
                        disabled={uploadingImage}
                      >
                        {uploadingImage ? "Uploading..." : "Upload Photo"}
                      </button>
                    )}
                  </div>
                </div>

                <small>
                  Select a photo from your laptop or mobile device.
                  Upload it before saving your other profile details.
                </small>
              </div>

              <div className="sp-form-actions sp-full-width">

                <button
                  type="button"
                  className="sp-cancel-button"
                  onClick={handleCancel}
                  disabled={saving || uploadingImage}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="sp-save-button"
                  disabled={saving || uploadingImage}
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>

              </div>

            </form>

          ) : (

            <div className="sp-information-grid">

              <div className="sp-info-item">
                <span>Full Name</span>
                <strong>{profile.fullName || "Not added"}</strong>
              </div>

              <div className="sp-info-item">
                <span>Email Address</span>
                <strong>{profile.email || "Not added"}</strong>
              </div>

              <div className="sp-info-item">
                <span>Phone Number</span>
                <strong>{profile.phone || "Not added"}</strong>
              </div>

              <div className="sp-info-item">
                <span>University</span>
                <strong>{profile.university || "Not added"}</strong>
              </div>

              <div className="sp-info-item">
                <span>Department</span>
                <strong>{profile.department || "Not added"}</strong>
              </div>

              <div className="sp-info-item">
                <span>Date of Birth</span>
                <strong>
                  {profile.dateOfBirth
                    ? new Date(profile.dateOfBirth).toLocaleDateString()
                    : "Not added"}
                </strong>
              </div>

              <div className="sp-info-item">
                <span>Gender</span>
                <strong>
                  {profile.gender
                    ? profile.gender.replaceAll("_", " ")
                    : "Not added"}
                </strong>
              </div>

              <div className="sp-info-item">
                <span>City</span>
                <strong>{profile.city || "Not added"}</strong>
              </div>

              <div className="sp-info-item sp-full-width">
                <span>Complete Address</span>
                <strong>{profile.address || "Not added"}</strong>
              </div>

            </div>

          )}

        </div>

      </div>

    </section>
  );
}

export default StudentProfile;