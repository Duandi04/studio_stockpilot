import type { User, Product, StockMovement, ProductBatch } from "@/lib/types";
import { subDays, addDays } from "date-fns";

export const users: User[] = [
  {
    id: "1",
    name: "Admin User",
    email: "admin@stockpilot.com",
    role: "Admin",
    avatar: "/avatars/01.png",
  },
  {
    id: "2",
    name: "Manager Mike",
    email: "manager@stockpilot.com",
    role: "Stock Manager",
    avatar: "/avatars/02.png",
  },
  {
    id: "3",
    name: "Employee Emily",
    email: "employee@stockpilot.com",
    role: "Employee",
    avatar: "/avatars/03.png",
  },
  {
    id: "4",
    name: "Supervisor Sam",
    email: "sam@stockpilot.com",
    role: "Stock Manager",
    avatar: "/avatars/04.png",
  },
  {
    id: "5",
    name: "Operator Olivia",
    email: "olivia@stockpilot.com",
    role: "Employee",
    avatar: "/avatars/05.png",
  },
];

export const productBatches: ProductBatch[] = [
  // PROD001 Batches
  { id: "BATCH001", productId: "PROD001", quantity: 10, productionDate: subDays(new Date(), 60), expiryDate: addDays(new Date(), 300) },
  { id: "BATCH002", productId: "PROD001", quantity: 5, productionDate: subDays(new Date(), 30), expiryDate: addDays(new Date(), 25) }, // Expires soon

  // PROD002 Batches
  { id: "BATCH003", productId: "PROD002", quantity: 4, productionDate: subDays(new Date(), 120), expiryDate: addDays(new Date(), 80) }, // Expires in >30 <90

  // PROD003 Batches
  { id: "BATCH004", productId: "PROD003", quantity: 100, productionDate: subDays(new Date(), 10), expiryDate: addDays(new Date(), 700) },
  { id: "BATCH005", productId: "PROD003", quantity: 50, productionDate: subDays(new Date(), 5), expiryDate: addDays(new Date(), 65) }, // Expires in >30 <90

  // PROD004 Batches
  { id: "BATCH006", productId: "PROD004", quantity: 75, productionDate: subDays(new Date(), 90), expiryDate: addDays(new Date(), 15) }, // Expires soon
  
  // PROD005 Batches
  { id: "BATCH007", productId: "PROD005", quantity: 30, productionDate: subDays(new Date(), 45), expiryDate: addDays(new Date(), 400) },
];


const productsData: Omit<Product, 'stock'>[] = [
  {
    id: "PROD001",
    name: "Industrial Gearbox",
    sku: "IGB-001",
    category: "Machinery Parts",
    safetyStock: 5,
    unit: "pcs",
    image: "https://picsum.photos/seed/1/400/400",
    imageHint: "industrial gearbox",
  },
  {
    id: "PROD002",
    name: "Conveyor Belt",
    sku: "CVB-002",
    category: "Automation",
    safetyStock: 10,
    unit: "meters",
    image: "https://picsum.photos/seed/2/400/400",
    imageHint: "conveyor belt",
  },
  {
    id: "PROD003",
    name: "Safety Goggles",
    sku: "SGY-003",
    category: "Safety Equipment",
    safetyStock: 50,
    unit: "pairs",
    image: "https://picsum.photos/seed/3/400/400",
    imageHint: "safety goggles",
  },
  {
    id: "PROD004",
    name: "Hydraulic Fluid",
    sku: "HDF-004",
    category: "Consumables",
    safetyStock: 20,
    unit: "liters",
    image: "https://picsum.photos/seed/4/400/400",
    imageHint: "hydraulic fluid",
  },
  {
    id: "PROD005",
    name: "Control Valve",
    sku: "CVL-005",
    category: "Machinery Parts",
    safetyStock: 10,
    unit: "pcs",
    image: "https://picsum.photos/seed/5/400/400",
    imageHint: "control valve",
  },
];

// Calculate stock totals for each product from its batches
export const products: Product[] = productsData.map(p => {
  const stock = productBatches
    .filter(b => b.productId === p.id)
    .reduce((sum, b) => sum + b.quantity, 0);
  return { ...p, stock };
});


export const stockMovements: StockMovement[] = [
  {
    id: "SM001",
    batchId: "BATCH001",
    productId: "PROD001",
    type: "in",
    quantity: 10,
    timestamp: new Date("2023-10-01T10:00:00Z"),
    user: "Manager Mike",
  },
  {
    id: "SM002",
    batchId: "BATCH004",
    productId: "PROD003",
    type: "in",
    quantity: 100,
    timestamp: new Date("2023-10-01T11:30:00Z"),
    user: "Manager Mike",
  },
  {
    id: "SM003",
    batchId: "BATCH001",
    productId: "PROD001",
    type: "out",
    quantity: 2,
    timestamp: new Date("2023-10-02T14:00:00Z"),
    user: "Employee Emily",
  },
  {
    id: "SM004",
    batchId: "BATCH003",
    productId: "PROD002",
    type: "out",
    quantity: 20,
    timestamp: new Date("2023-10-03T09:15:00Z"),
    user: "Employee Emily",
  },
  {
    id: "SM005",
    batchId: "BATCH006",
    productId: "PROD004",
    type: "in",
    quantity: 50,
    timestamp: new Date("2023-10-04T16:45:00Z"),
    user: "Supervisor Sam",
  },
  {
    id: "SM006",
    batchId: "BATCH007",
    productId: "PROD005",
    type: "in",
    quantity: 20,
    timestamp: new Date("2023-10-05T08:00:00Z"),
    user: "Manager Mike",
  },
  {
    id: "SM007",
    batchId: "BATCH005",
    productId: "PROD003",
    type: "out",
    quantity: 30,
    timestamp: new Date("2023-10-05T11:20:00Z"),
    user: "Operator Olivia",
  },
];


export const getProductStockHistoryCsv = (productId: string) => {
    let csv = 'Date,Open,High,Low,Close,Volume\n';
    let lastClose = products.find(p => p.id === productId)?.stock ?? 100;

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
