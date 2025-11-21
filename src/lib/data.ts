import type { User, Product } from "@/lib/types";

// This file now primarily serves for seeding and providing initial data structures.
// The main application will fetch data directly from Firestore.

export const users: Omit<User, 'id'>[] = [
  {
    firstName: "Admin",
    lastName: "User",
    email: "admin@stockpilot.com",
    role: "Admin",
    avatar: "/avatars/01.png",
  },
  {
    firstName: "Manager",
    lastName: "Mike",
    email: "manager@stockpilot.com",
    role: "Stock Manager",
    avatar: "/avatars/02.png",
  },
  {
    firstName: "Employee",
    lastName: "Emily",
    email: "employee@stockpilot.com",
    role: "Employee",
    avatar: "/avatars/03.png",
  },
];

export const initialProducts: Omit<Product, 'id' | 'imageUrl' | 'imageHint' | 'stockLevel'>[] = [
    {
        name: 'Industrial Gearbox',
        sku: 'IGB-001',
        category: 'Machinery Parts',
        safetyStock: 10,
        unit: 'pcs',
    },
    {
        name: 'Conveyor Belt',
        sku: 'CVB-002',
        category: 'Automation',
        safetyStock: 5,
        unit: 'pcs',
    },
    {
        name: 'Safety Goggles',
        sku: 'SGY-003',
        category: 'Safety Equipment',
        safetyStock: 50,
        unit: 'pairs',
    },
    {
        name: 'Hydraulic Fluid',
        sku: 'HDF-004',
        category: 'Consumables',
        safetyStock: 20,
        unit: 'liters',
    },
     {
        name: 'Industrial Control Valve',
        sku: 'ICV-005',
        category: 'Machinery Parts',
        safetyStock: 15,
        unit: 'pcs',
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
