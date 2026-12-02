# 🏠 RIHAVO

### Smart Student Hostel Finder

**RIHAVO** is a student accommodation platform designed to help students
discover hostel options near their universities and manage
accommodation-related activities through one place.

> **Brand name:** RIHAVO\
> **Project name:** Smart Student Hostel Finder

------------------------------------------------------------------------

## 📌 About the Project

Finding suitable accommodation in a new city can be difficult for
students who are moving away from home for education. RIHAVO aims to
make hostel discovery and related student services easier by bringing
students, hostel owners, administrators, and service providers onto a
single platform.

The platform includes hostel discovery and management features, student
dashboards, booking-related workflows, communication tools, and
supporting services.

## ✨ Features

-   **User Accounts:** Registration, login, and role-based access.
-   **Hostel Listings:** Browse hostel information and available
    accommodation.
-   **Hostel Owner Dashboard:** Manage hostel-related information and
    listings.
-   **Student Dashboard:** Access student-facing features and
    accommodation activities.
-   **Admin Dashboard:** Administrative management and hostel approval
    workflows.
-   **Hostel Details:** View information about individual hostel
    listings.
-   **Bed Sharing:** Support for students to list or find available
    beds.
-   **Booking Management:** Booking-related workflows.
-   **Online Payment Integration:** Safepay integration in the payment
    workflow.
-   **Real-Time Chat:** Communication functionality using Socket.IO.
-   **Notifications:** In-app notification functionality.
-   **AI Assistant:** An AI-agent feature for user assistance.
-   **Map Integration:** A component for displaying hostel locations.
-   **Service Providers:** Support for service-provider accounts and
    service requests.
-   **Reviews:** Hostel review functionality.

*Feature availability may depend on configuration and completion of the
relevant integrations.*

## 🧰 Technology Stack

### Frontend

-   React
-   Vite
-   JavaScript
-   CSS

### Backend

-   Node.js
-   Express.js
-   JavaScript
-   REST API

### Database

-   MongoDB
-   Mongoose

### Other Tools and Integrations

-   Socket.IO for real-time communication
-   Safepay for payment integration
-   Git and GitHub for version control

## 📁 Project Structure

``` text
HostelFinder/
├── client/
│   ├── public/
│   └── src/
│       ├── assets/
│       └── components/
├── server/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── socket/
│   ├── uploads/
│   └── utils/
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

## ⚙️ Getting Started

Follow these steps to run the project locally.

### 1. Clone the Repository

``` bash
git clone https://github.com/rihavoofficial-design/HostelFinder.git
cd HostelFinder
```

### 2. Set Up the Backend

``` bash
cd server
npm install
```

Create a `.env` file inside the `server` directory. Add the environment
variables required by the backend, using the variable names expected by
the server code.

Typical configuration categories include: - MongoDB connection string -
JWT authentication secret - Safepay credentials, if using payment
functionality - Any API credentials required by enabled integrations

**Important:** Never commit or upload `.env` files, passwords, API keys,
or other secret credentials to GitHub.

Start the backend using the script defined in `server/package.json`. For
example, if the project defines a `dev` script:

``` bash
npm run dev
```

If it defines a different start script, use that script instead.

### 3. Set Up the Frontend

Open a second terminal from the project root:

``` bash
cd client
npm install
npm run dev
```

Vite will display the local development address in the terminal. Open
that address in your browser.

## 🔐 Environment Variables and Security

-   Keep private credentials in the backend `.env` file.
-   Ensure `.env` is listed in `.gitignore`.
-   Do not place secret keys in frontend code. Frontend environment
    variables must never contain private server credentials.
-   If a credential has ever been committed to a public repository,
    revoke or rotate it even if the file is later deleted.

## 🧑‍💻 Development Workflow

After making changes, review the files before committing:

``` bash
git status
git add .
git commit -m "Describe your changes"
git push
```

Do not add environment files, dependency folders such as `node_modules`,
or build output to Git.

## 🎯 Project Objective

The objective of RIHAVO is to provide a convenient digital platform for
student accommodation discovery and related services, helping students
connect with hostel owners and service providers.

## 📬 Repository

**GitHub:** https://github.com/rihavoofficial-design/HostelFinder

## 📄 License

No open-source license has been specified for this project yet. Unless a
license is added, the project remains subject to the default copyright
rules.
