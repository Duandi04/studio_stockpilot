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

// Represents a batch of stock that has come in.
// This is stored in the `incoming_stock` subcollection.
export type IncomingStock = {
  id: string;
  productId: string;
  quantity: number;
  receivedDate: Date;
  userId: string;
  qrCode: string;
}

// Represents a record of stock that has gone out.
// This is stored in the `outgoing_stock` subcollection.
export type OutgoingStock = {
  id: string;
  productId: string;
  quantity: number;
  shippedDate: Date;
  userId: string;
  qrCode: string; // This will reference the QR code of the IncomingStock batch
}

// A generic type for representing any stock movement in the UI
export type StockMovement = IncomingStock | OutgoingStock;
