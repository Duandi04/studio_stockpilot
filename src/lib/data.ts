
import type { User, Product, StockMovement } from "@/lib/types";

// This file now primarily serves for seeding and providing initial data structures.
// The main application will fetch data directly from Firestore.

export const users: Omit<User, 'id'>[] = [
  {
    firstName: "Admin",
    lastName: "User",
    email: "admin@stockpilot.com",
    role: "Admin",
  },
  {
    firstName: "Owner",
    lastName: "User",
    email: "owner@stockpilot.com",
    role: "Owner",
  },
  {
    firstName: "Stock",
    lastName: "Manager",
    email: "manager@stockpilot.com",
    role: "Stock Manager",
  },
];

export const initialProducts: Omit<Product, 'id'>[] = [
    {
        name: 'Industrial Gearbox',
        sku: 'IGB-001',
        category: 'Machinery Parts',
        safetyStock: 10,
        fastMovingThreshold: 25,
        unit: 'pcs',
        description: 'A robust industrial gearbox designed for heavy-duty applications. Features high-torque output, durable casing, and a sealed design to prevent contamination. Ideal for conveyor systems, mixers, and industrial automation.',
    },
    {
        name: 'Conveyor Belt',
        sku: 'CVB-002',
        category: 'Automation',
        safetyStock: 5,
        fastMovingThreshold: 10,
        unit: 'pcs',
        description: 'High-strength rubber conveyor belt, reinforced for durability and longevity. Resistant to abrasion and high temperatures. Suitable for material handling in manufacturing and logistics.',
    },
    {
        name: 'Safety Goggles',
        sku: 'SGY-003',
        category: 'Safety Equipment',
        safetyStock: 50,
        fastMovingThreshold: 100,
        unit: 'pairs',
        description: 'Anti-fog, scratch-resistant safety goggles with a comfortable, adjustable strap. Provides full eye protection against impacts and splashes. Meets ANSI Z87.1 standards.',
    },
    {
        name: 'Hydraulic Fluid',
        sku: 'HDF-004',
        category: 'Consumables',
        safetyStock: 20,
        fastMovingThreshold: 40,
        unit: 'liters',
        description: 'Premium AW 46 hydraulic fluid, formulated for high-pressure systems. Provides excellent wear protection, oxidation stability, and thermal resistance for industrial and mobile equipment.',
    },
     {
        name: 'Industrial Control Valve',
        sku: 'ICV-005',
        category: 'Machinery Parts',
        safetyStock: 15,
        fastMovingThreshold: 20,
        unit: 'pcs',
        description: 'A precision-engineered industrial control valve for regulating flow in piping systems. Made from stainless steel for corrosion resistance. Suitable for water, oil, and gas applications.',
    },
];

export const getProductStockHistoryCsv = (movements: StockMovement[], productId: string): string => {
    const headers = 'Date,StockLevel\n';
    if (!movements) return headers;

    const productMovements = movements
        .filter(m => m.productId === productId)
        .sort((a, b) => (a.date as any).toDate() - (b.date as any).toDate());

    let currentStock = 0;
    const history: { date: string, stockLevel: number }[] = [];

    for (const movement of productMovements) {
        const movementDate = (movement.date as any).toDate();
        if (movement.type === 'incoming') {
            currentStock += movement.quantity;
        } else {
            currentStock -= movement.quantity;
        }
        history.push({
            date: movementDate.toISOString().split('T')[0],
            stockLevel: currentStock,
        });
    }

    // To make the chart more readable, we can consolidate movements on the same day.
    const dailyHistory = history.reduce((acc, record) => {
        acc[record.date] = record.stockLevel; // Keep the last stock level of the day
        return acc;
    }, {} as Record<string, number>);

    const csvRows = Object.entries(dailyHistory).map(([date, stockLevel]) => `${date},${stockLevel}`);
    
    return headers + csvRows.join('\n');
}
