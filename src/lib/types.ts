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
  stock: number;
  safetyStock: number;
  unit: string;
  image: string;
  imageHint: string;
};

export type StockMovement = {
  id: string;
  productId: string;
  type: "in" | "out";
  quantity: number;
  timestamp: Date;
  user: string;
};
