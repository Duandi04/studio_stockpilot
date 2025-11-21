import type { User, Product, StockMovement, ProductBatch } from "@/lib/types";
import { subDays, addDays } from "date-fns";

// This file now primarily serves for seeding and providing CSV data.
// The main application will fetch data from Firestore.

export const users: User[] = [
  {
    id: "1",
    firstName: "Admin",
    lastName: "User",
    email: "admin@stockpilot.com",
    role: "Admin",
    avatar: "/avatars/01.png",
  },
  {
    id: "2",
    firstName: "Manager",
    lastName: "Mike",
    email: "manager@stockpilot.com",
    role: "Stock Manager",
    avatar: "/avatars/02.png",
  },
  {
    id: "3",
    firstName: "Employee",
    lastName: "Emily",
    email: "employee@stockpilot.com",
    role: "Employee",
    avatar: "/avatars/03.png",
  },
  {
    id: "4",
    firstName: "Supervisor",
    lastName: "Sam",
    email: "sam@stockpilot.com",
    role: "Stock Manager",
    avatar: "/avatars/04.png",
  },
  {
    id: "5",
    firstName: "Operator",
    lastName: "Olivia",
    email: "olivia@stockpilot.com",
    role: "Employee",
    avatar: "/avatars/05.png",
  },
];


export const getProductStockHistoryCsv = (productId: string) => {
    let csv = 'Date,Open,High,Low,Close,Volume\n';
    let lastClose = 100; // Placeholder start

    for (let i = 90; i > 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        
        const open = lastClose + (Math.random() - 0.5) * 5;
        const high = open + Math.random() * 3;
        const low = open - Math.random() * 3;
        const close = (high + low) / 2 + (Math.random() - 0.5);
        const volume = Math.floor(Math.random() * 1000) + 100;

        lastClose = close;

        csv += `${date.toISOString().split('T')[0]},${open.toFixed(2)},${high.toFixed(2)},${low.toFixed(2)},${close.toFixed(2)},${volume}\n`;
    }
    return csv;
}
