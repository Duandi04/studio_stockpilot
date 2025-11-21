export type User = {
  id: string;
  name: string;
  email: string;
  role: "Admin" | "Stock Manager" | "Employee";
  avatar: string;
};

export type Product = {
  id: string;
  name: string;
  sku: string;
  category: string;
  // Stock is now a derived property from batches
  stock: number; 
  safetyStock: number;
  unit: string;
  image: string;
  imageHint: string;
};

export type ProductBatch = {
  id: string;
  productId: string;
  quantity: number;
  productionDate: Date;
  expiryDate: Date;
}

export type StockMovement = {
  id: string;
  batchId: string;
  productId: string;
  type: "in" | "out";
  quantity: number;
  timestamp: Date;
  user: string;
};
