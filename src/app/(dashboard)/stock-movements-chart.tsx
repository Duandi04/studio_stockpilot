
"use client";

import { useMemo } from "react";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from "@/components/ui/chart";
import { Bar, BarChart, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from "recharts";
import { useCollection, useFirestore, useMemoFirebase } from "@/firebase";
import { collection, query, where, Timestamp } from "firebase/firestore";
import type { StockMovement } from "@/lib/types";
import { subMonths, format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";

const chartConfig = {
  incoming: {
    label: "Incoming",
    color: "hsl(var(--chart-2))",
  },
  outgoing: {
    label: "Outgoing",
    color: "hsl(var(--chart-1))",
  },
};

export function StockMovementsChart() {
    const firestore = useFirestore();

    const sixMonthsAgo = useMemo(() => subMonths(new Date(), 6), []);

    const movementsQuery = useMemoFirebase(
        () => (firestore ? query(
            collection(firestore, 'stock_movements'),
            where('date', '>=', sixMonthsAgo)
        ) : null),
        [firestore, sixMonthsAgo]
    );
    const { data: movements, isLoading } = useCollection<StockMovement>(movementsQuery);

    const chartData = useMemo(() => {
        if (!movements) return [];

        const monthlyData: { [key: string]: { month: string, incoming: number, outgoing: number } } = {};

        // Initialize last 6 months
        for (let i = 5; i >= 0; i--) {
            const monthDate = subMonths(new Date(), i);
            const monthKey = format(monthDate, 'yyyy-MM');
            const monthName = format(monthDate, 'MMM');
            monthlyData[monthKey] = { month: monthName, incoming: 0, outgoing: 0 };
        }
        
        movements.forEach(movement => {
            if (!movement.date) return;
            const movementDate = (movement.date as unknown as Timestamp).toDate();
            const monthKey = format(movementDate, 'yyyy-MM');
            
            if (monthlyData[monthKey]) {
                if (movement.type === 'incoming') {
                    monthlyData[monthKey].incoming += movement.quantity;
                } else if (movement.type === 'outgoing') {
                    monthlyData[monthKey].outgoing += movement.quantity;
                }
            }
        });

        return Object.values(monthlyData);
    }, [movements]);

    if (isLoading) {
        return <Skeleton className="h-[300px] w-full" />
    }

  return (
    <ChartContainer config={chartConfig} className="h-[300px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} accessibilityLayer>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="month"
              tickLine={false}
              tickMargin={10}
              axisLine={false}
            />
            <YAxis />
            <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
            <ChartLegend content={<ChartLegendContent />} />
            <Bar dataKey="incoming" fill="var(--color-incoming)" radius={4} />
            <Bar dataKey="outgoing" fill="var(--color-outgoing)" radius={4} />
          </BarChart>
        </ResponsiveContainer>
    </ChartContainer>
  );
}
