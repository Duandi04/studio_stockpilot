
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
        unit: 'meters',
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
    {
        name: 'Deep Groove Ball Bearing',
        sku: 'BRG-006',
        category: 'Bearings',
        safetyStock: 100,
        fastMovingThreshold: 200,
        unit: 'pcs',
        description: 'High-precision deep groove ball bearing for various industrial applications. Low friction and optimized for low noise and low vibration.',
    },
    {
        name: 'Digital Pressure Sensor',
        sku: 'SEN-007',
        category: 'Sensors',
        safetyStock: 30,
        fastMovingThreshold: 50,
        unit: 'pcs',
        description: 'Digital pressure sensor with I2C interface for high-accuracy pressure measurements. Range: 0-10 bar.',
    },
    {
        name: 'PLC Unit - 16 I/O',
        sku: 'PLC-008',
        category: 'Automation',
        safetyStock: 8,
        fastMovingThreshold: 15,
        unit: 'pcs',
        description: 'Programmable Logic Controller with 8 digital inputs and 8 digital outputs. 24V DC power supply.',
    },
    {
        name: '3-Phase Electric Motor',
        sku: 'MOT-009',
        category: 'Motors',
        safetyStock: 5,
        fastMovingThreshold: 10,
        unit: 'pcs',
        description: '0.75 kW, 4-pole, 3-phase asynchronous electric motor. B3 frame size. IE3 efficiency class.',
    },
    {
        name: 'Solenoid Valve 24V DC',
        sku: 'VLV-010',
        category: 'Valves',
        safetyStock: 40,
        fastMovingThreshold: 80,
        unit: 'pcs',
        description: 'Normally closed 2/2-way solenoid valve for air and inert gases. 24V DC coil.',
    },
    {
        name: 'Air Filter Cartridge',
        sku: 'FIL-011',
        category: 'Filters',
        safetyStock: 60,
        fastMovingThreshold: 120,
        unit: 'pcs',
        description: 'Replacement air filter cartridge for industrial air compressors. High-efficiency filtration.',
    },
    {
        name: 'Lubricant Grease (5kg)',
        sku: 'LUB-012',
        category: 'Consumables',
        safetyStock: 10,
        fastMovingThreshold: 25,
        unit: 'tubs',
        description: 'High-performance multipurpose lithium grease for lubrication of bearings and machinery.',
    },
    {
        name: 'LED Work Light',
        sku: 'LGT-013',
        category: 'Lighting',
        safetyStock: 25,
        fastMovingThreshold: 40,
        unit: 'pcs',
        description: 'Magnetic base, rechargeable LED work light. 500 lumens, with 3 brightness modes.',
    },
    {
        name: 'Welding Electrodes E6013',
        sku: 'WLD-014',
        category: 'Welding',
        safetyStock: 20,
        fastMovingThreshold: 50,
        unit: 'packs',
        description: 'Pack of 2.5mm E6013 general-purpose welding electrodes for mild steel.',
    },
    {
        name: 'Cordless Power Drill',
        sku: 'TOL-015',
        category: 'Tools',
        safetyStock: 12,
        fastMovingThreshold: 20,
        unit: 'sets',
        description: '18V cordless power drill set with two batteries, charger, and a case.',
    },
    {
        name: 'Grinding Wheel 115mm',
        sku: 'GRD-016',
        category: 'Abrasives',
        safetyStock: 80,
        fastMovingThreshold: 150,
        unit: 'pcs',
        description: '115mm diameter grinding wheel for angle grinders. For metal grinding applications.',
    },
    {
        name: 'M8 Hex Bolt Kit',
        sku: 'FAS-017',
        category: 'Fasteners',
        safetyStock: 30,
        fastMovingThreshold: 60,
        unit: 'kits',
        description: 'Assorted M8 hex bolt, nut, and washer kit. 250 pieces. Zinc plated.',
    },
    {
        name: 'Insulated Screwdriver Set',
        sku: 'TOL-018',
        category: 'Tools',
        safetyStock: 15,
        fastMovingThreshold: 30,
        unit: 'sets',
        description: '7-piece VDE insulated screwdriver set. Tested to 1000V. Slotted and Phillips heads.',
    },
    {
        name: 'Digital Caliper 150mm',
        sku: 'MEA-019',
        category: 'Measurement',
        safetyStock: 10,
        fastMovingThreshold: 15,
        unit: 'pcs',
        description: '150mm digital caliper for precise measurements. Stainless steel construction with large LCD display.',
    },
    {
        name: 'Safety Helmet',
        sku: 'SAF-020',
        category: 'Safety Equipment',
        safetyStock: 40,
        fastMovingThreshold: 80,
        unit: 'pcs',
        description: 'Yellow industrial safety helmet with adjustable harness. Conforms to EN 397.',
    }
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
