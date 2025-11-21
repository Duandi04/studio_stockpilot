"use client";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from "@/components/ui/chart";
import { Bar, BarChart, XAxis, YAxis, CartesianGrid } from "recharts";

const chartData = [
  { date: "Jan", incoming: 186, outgoing: 80 },
  { date: "Feb", incoming: 305, outgoing: 200 },
  { date: "Mar", incoming: 237, outgoing: 120 },
  { date: "Apr", incoming: 173, outgoing: 190 },
  { date: "May", incoming: 209, outgoing: 130 },
  { date: "Jun", incoming: 214, outgoing: 140 },
];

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
  return (
    <ChartContainer config={chartConfig} className="h-[300px] w-full">
      <BarChart data={chartData} accessibilityLayer>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="date"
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
    </ChartContainer>
  );
}
