
export type User = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: "Admin" | "Stock Manager" | "Employee";
  avatar: string;
};

export type Product = {
  id: string;
  name: string;
  sku: string;
  category: string;
  stockLevel: number;
  safetyStock: number;
  unit: string;
  imageUrl: string;
  imageHint: string;
};

export type StockMovement = {
  id: string;
  productId: string;
  type: 'incoming' | 'outgoing';
  quantity: number;
  date: Date;
  userId: string;
  batchId: string; // Used to link incoming and outgoing transactions for the same batch
  productionDate?: Date;
  expiryDate?: Date;
}

// Represents a summary of a batch for UI purposes
export type BatchSummary = {
  id: string; // The batchId from StockMovement
  productId: string;
  initialQuantity: number;
  remainingQuantity: number;
  receivedDate: Date;
  productionDate?: Date;
  expiryDate?: Date;
};

    