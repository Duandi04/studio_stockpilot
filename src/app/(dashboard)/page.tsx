import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { products, stockMovements } from "@/lib/data";
import { Boxes, Users, AlertTriangle } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { StockMovementsChart } from "./stock-movements-chart";

export default function DashboardPage() {
  const lowStockProducts = products.filter(
    (p) => p.stock < p.safetyStock
  ).length;
  
  // In a real app, this would come from Firestore or your user management system
  const totalUsers = 5;

  return (
    <>
      <PageHeader
        title="Welcome to StockPilot"
        description="Here's a snapshot of your inventory."
      />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Products
            </CardTitle>
            <Boxes className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{products.length}</div>
            <p className="text-xs text-muted-foreground">
              Unique products in inventory
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Low Stock Alerts
            </CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{lowStockProducts}</div>
            <p className="text-xs text-muted-foreground">
              Items below safety stock level
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalUsers}</div>
            <p className="text-xs text-muted-foreground">
              Active users in the system
            </p>
          </CardContent>
        </Card>
      </div>
      <div className="grid gap-4 mt-6 md:grid-cols-2 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Stock Movements Overview</CardTitle>
            <CardDescription>
              Incoming vs. Outgoing stock for the last 6 months.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <StockMovementsChart />
          </CardContent>
        </Card>
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Recent Transactions</CardTitle>
            <CardDescription>
              A log of the most recent stock movements.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead className="text-center">Type</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                  <TableHead className="text-right">Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stockMovements
                  .slice(0, 5)
                  .map((movement) => {
                    const product = products.find(
                      (p) => p.id === movement.productId
                    );
                    return (
                      <TableRow key={movement.id}>
                        <TableCell className="font-medium">
                          {product?.name ?? "Unknown Product"}
                        </TableCell>
                        <TableCell className="text-center">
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
                        <TableCell className="text-right">
                          {movement.quantity}
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground">
                          {format(movement.timestamp, "PP")}
                        </TableCell>
                      </TableRow>
                    );
                  })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
