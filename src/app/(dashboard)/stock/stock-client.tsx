"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { products, stockMovements } from "@/lib/data";
import { useUser } from "@/hooks/use-user";
import { format } from "date-fns";
import { QrCode } from "@/components/qr-code";
import { Download, ScanLine, FileSpreadsheet } from "lucide-react";
import { cn } from "@/lib/utils";

export function StockClient() {
  const { user } = useUser();
  const [selectedProduct, setSelectedProduct] = useState("");

  const handleScan = () => {
    // Simulate scanning a QR and finding a product
    const randomProduct = products[Math.floor(Math.random() * products.length)];
    setSelectedProduct(randomProduct.id);
  };
  
  const handleExport = (format: 'csv' | 'excel') => {
    // This is a placeholder function. 
    // In a real app, this would generate and download a file.
    alert(`Exporting transaction history to ${format}... (Not implemented)`);
  }

  return (
    <Tabs defaultValue="incoming">
      <div className="flex items-center">
        <TabsList>
          <TabsTrigger value="incoming">Incoming</TabsTrigger>
          <TabsTrigger value="outgoing">Outgoing</TabsTrigger>
        </TabsList>
        <div className="ml-auto flex items-center gap-2">
            <Button size="sm" variant="outline" className="h-8 gap-1" onClick={() => handleExport('csv')}>
                <Download className="h-3.5 w-3.5" />
                <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                Export CSV
                </span>
            </Button>
             <Button size="sm" variant="outline" className="h-8 gap-1" onClick={() => handleExport('excel')}>
                <FileSpreadsheet className="h-3.5 w-3.5" />
                <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                Export Excel
                </span>
            </Button>
        </div>
      </div>
      <TabsContent value="incoming">
        <Card>
          <CardHeader>
            <CardTitle>Record Incoming Stock</CardTitle>
            <CardDescription>
              Log new items arriving in your inventory.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3">
              <Label htmlFor="product-in">Product</Label>
              <Select>
                <SelectTrigger id="product-in" aria-label="Select product">
                  <SelectValue placeholder="Select a product" />
                </SelectTrigger>
                <SelectContent>
                  {products.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-3">
              <Label htmlFor="quantity-in">Quantity</Label>
              <Input id="quantity-in" type="number" placeholder="0" />
            </div>
            <div className="flex items-center gap-4">
                <QrCode className="w-24 h-24 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">A unique QR code will be generated for this batch upon saving.</p>
            </div>
          </CardContent>
          <CardFooter>
            <Button>Save Incoming Stock</Button>
          </CardFooter>
        </Card>
      </TabsContent>
      <TabsContent value="outgoing">
        <Card>
          <CardHeader>
            <CardTitle>Record Outgoing Stock</CardTitle>
            <CardDescription>
              Log items leaving your inventory. Scan a QR code to begin.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3">
              <Label htmlFor="product-out">Product</Label>
              <div className="flex gap-2">
                <Select value={selectedProduct} onValueChange={setSelectedProduct}>
                  <SelectTrigger id="product-out" aria-label="Select product">
                    <SelectValue placeholder="Scan QR or select product" />
                  </SelectTrigger>
                  <SelectContent>
                    {products.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button variant="outline" size="icon" onClick={handleScan}>
                  <ScanLine className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div className="grid gap-3">
              <Label htmlFor="quantity-out">Quantity</Label>
              <Input id="quantity-out" type="number" placeholder="0" />
            </div>
          </CardContent>
          <CardFooter>
            <Button>Save Outgoing Stock</Button>
          </CardFooter>
        </Card>
      </TabsContent>
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Transaction History</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead className="hidden sm:table-cell">Type</TableHead>
                <TableHead className="hidden sm:table-cell">
                  Quantity
                </TableHead>
                <TableHead className="hidden md:table-cell">User</TableHead>
                <TableHead className="text-right">Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stockMovements.map((movement) => {
                const product = products.find(p => p.id === movement.productId);
                return (
                  <TableRow key={movement.id}>
                    <TableCell>
                      <div className="font-medium">{product?.name ?? "Unknown"}</div>
                      <div className="hidden text-sm text-muted-foreground md:inline">
                        {product?.sku}
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <Badge
                        variant="outline"
                        className={cn(
                          movement.type === "in"
                            ? "text-accent border-accent"
                            : "text-destructive border-destructive"
                        )}
                      >
                        {movement.type.toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      {movement.quantity} {product?.unit}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {movement.user}
                    </TableCell>
                    <TableCell className="text-right">
                      {format(movement.timestamp, "PPP")}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </Tabs>
  );
}
