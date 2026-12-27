import { useState } from "react";
import "./Register.css";

function Register() {
  const initialFormData = {
    fullName: "",
    email: "",
    phone: "",
    password: "",
    role: "student",
    serviceCategory: "",
    serviceDescription: "",
    serviceArea: "",
    serviceCharges: ""
  };

  const [formData, setFormData] = useState(initialFormData);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData({
      ...formData,
      [name]: value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const registrationData = {
        ...formData,
        serviceCharges:
          formData.role === "service_provider"
            ? Number(formData.serviceCharges)
            : undefined
      };

      const response = await fetch(
        "https://rihavo-api.vercel.app/api/auth/register",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(registrationData)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Registration failed.");
      }

      setMessage("Account created successfully! You can now login.");
      setFormData(initialFormData);

    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-page">
      <div className="register-card">

        <h1>Create Account</h1>

        <p>Join RIHAVO and find your perfect place.</p>

        <form onSubmit={handleSubmit}>

          <label>Full Name</label>
          <input
            type="text"
            name="fullName"
            placeholder="Enter your full name"
            value={formData.fullName}
            onChange={handleChange}
            required
          />

          <label>Email Address</label>
          <input
            type="email"
            name="email"
            placeholder="Enter your email"
            value={formData.email}
            onChange={handleChange}
            required
          />

          <label>Phone Number</label>
          <input
            type="tel"
            name="phone"
            placeholder="03XXXXXXXXX"
            value={formData.phone}
            onChange={handleChange}
            required
          />

          <label>Password</label>
          <input
            type="password"
            name="password"
            placeholder="Create a password"
            value={formData.password}
            onChange={handleChange}
            minLength="6"
            required
          />

          <label>Register As</label>
          <select
            name="role"
            value={formData.role}
            onChange={handleChange}
          >
            <option value="student">Student</option>
            <option value="owner">Hostel Owner</option>
            <option value="service_provider">Service Provider</option>
          </select>

          {formData.role === "service_provider" && (
            <div className="service-provider-fields">

              <h3>Service Provider Information</h3>

              <label>Service Category</label>
              <select
                name="serviceCategory"
                value={formData.serviceCategory}
                onChange={handleChange}
                required
              >
                <option value="">Select Service Category</option>
                <option value="cleaning">Cleaning</option>
                <option value="electrician">Electrician</option>
                <option value="plumber">Plumber</option>
                <option value="laundry">Laundry</option>
                <option value="water_supplier">Water Supplier</option>
                <option value="internet_technician">Internet Technician</option>
                <option value="carpenter">Carpenter</option>
                <option value="security">Security</option>
                <option value="other">Other</option>
              </select>

              <label>Service Description</label>
              <textarea
                name="serviceDescription"
                placeholder="Describe the services you provide"
                value={formData.serviceDescription}
                onChange={handleChange}
                rows="4"
              />

              <label>Service Area</label>
              <input
                type="text"
                name="serviceArea"
                placeholder="Example: Gulshan-e-Iqbal, Karachi"
                value={formData.serviceArea}
                onChange={handleChange}
              />

              <label>Service Charges (PKR)</label>
              <input
                type="number"
                name="serviceCharges"
                placeholder="Enter your service charges"
                value={formData.serviceCharges}
                onChange={handleChange}
                min="0"
              />

            </div>
          )}

          <button type="submit" disabled={loading}>
            {loading ? "Creating Account..." : "Create Account"}
          </button>

        </form>

        {message && (
          <p className="register-message">{message}</p>
        )}

        <p className="login-text">
          Already have an account? <a href="#login">Login</a>
        </p>

      </div>
    </div>
  );
}

export default Register;