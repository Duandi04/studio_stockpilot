# StockPilot: Intelligent Stock Management

StockPilot is a modern, full-stack web application designed for intelligent inventory and stock management. Built with Next.js, Firebase, and Google's Genkit, it provides a robust platform for tracking products, managing stock movements, and leveraging AI for insightful forecasting and analysis.

## ✨ Features

-   **Comprehensive Dashboard:** Get an at-a-glance overview of your inventory, including total product counts, low stock alerts, and a chart of recent stock movements.
-   **Role-Based Access Control:** Pre-configured roles (Admin, Stock Manager, Employee) with different permissions for viewing and managing data, enforced by Firestore Security Rules.
-   **Product Management:** A complete CRUD interface for managing your product catalog.
-   **Batch-Based Stock Tracking:** Record all incoming and outgoing stock transactions as distinct batches, with support for production and expiry dates.
-   **User Management:** A secure, admin-only interface for adding, editing, and managing user accounts and roles.
-   **AI-Powered Forecasting:** Utilize generative AI to analyze historical data and forecast future stock availability.
-   **Stock Analysis:** Automatically categorize products as "Fast-Moving" or "Slow-Moving" based on sales volume.
-   **Dark/Light Mode:** A theme toggle to switch between light and dark modes.

## 🛠️ Tech Stack

-   **Framework:** [Next.js](https://nextjs.org/) (with App Router)
-   **Database:** [Firestore](https://firebase.google.com/docs/firestore)
-   **Authentication:** [Firebase Authentication](https://firebase.google.com/docs/auth)
-   **Generative AI:** [Google's Genkit](https://firebase.google.com/docs/genkit)
-   **UI Components:** [shadcn/ui](https://ui.shadcn.com/)
-   **Styling:** [Tailwind CSS](https://tailwindcss.com/)
-   **Deployment:** [Firebase App Hosting](https://firebase.google.com/docs/app-hosting)

## 🚀 Getting Started

This application is designed to work seamlessly within Firebase Studio.

### 1. Run the Development Server

To start the local development server, use the following command:

```bash
npm run dev
```

This will start the Next.js application, typically on port `9002`.

### 2. Seed the Database (Optional but Recommended)

To populate your Firestore database with initial sample data (users, products, and stock movements), navigate to the `/seeder-data` page in your browser after starting the app.

Click the **"Run Seeder"** button. This script will:
1.  Create three sample users with different roles (Admin, Stock Manager, Employee). The default password for all users is `password123`.
2.  Populate the `products` collection with sample items.
3.  Create corresponding `stock_movements` to simulate initial inventory levels and transaction history.

This step is idempotent, meaning it will not duplicate data if run more than once.

### 3. Log In

After seeding the data, you can log in using one of the sample accounts, for example:
-   **Email:** `admin@stockpilot.com`
-   **Password:** `password123`

You can now explore all the features of the StockPilot application.
