# **App Name**: StockPilot

## Core Features:

- User Management: Role-based access (Admin, Stock Manager, Employee) with authentication and CRUD operations for user accounts.
- Product Stock Management: CRUD operations for products with real-time stock level monitoring, category, SKU, unit, safety stock, and image field.
- Incoming Stock Management: Record incoming goods linked to products with timestamped history and user logs. Includes QR code generation and scanning.
- Outgoing Stock Management: Record outgoing transactions validated by QR code scanning, automatically updating product stock levels and enabling history export to CSV/Excel.
- QR Code Integration: Auto-generate QR codes for products and transactions via an API endpoint. Provides a React component for scanning.
- Stock Forecasting: Predict stock availability for the next 7–30 days using a simple forecasting logic (moving average or exponential smoothing). Provide backend endpoint + frontend UI chart and delivers example pseudo-code of the forecasting logic.

## Style Guidelines:

- Primary color: Navy blue (#2E4A62) for a professional and trustworthy feel, aligning with logistics and management.
- Background color: Light gray (#F0F4F7), offering a clean and neutral backdrop.
- Accent color: Teal (#307F71) for interactive elements and highlights, creating visual interest while maintaining a sense of order.
- Body and headline font: 'Inter', a grotesque-style sans-serif with a modern, machined, objective, neutral look; suitable for headlines or body text
- Use a consistent set of line icons to represent various actions and categories.
- Design a clear and intuitive layout with well-organized sections for easy navigation.
- Incorporate subtle animations and transitions to provide feedback on user interactions and improve overall UX.