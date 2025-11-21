"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from "@/components/ui/chart";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { analyzeStockTrends } from "@/ai/flows/analyze-stock-trends";
import type { AnalyzeStockTrendsOutput } from "@/ai/flows/analyze-stock-trends";
import { products, getProductStockHistoryCsv } from "@/lib/data";
import { BrainCircuit, Loader2, BarChart, FileText, Lightbulb, Printer } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const chartConfig = {
  forecast: {
    label: "Forecasted Stock",
    color: "hsl(var(--chart-1))",
  },
};

export function ForecastingClient() {
  const [productId, setProductId] = useState<string | null>(null);
  const [forecastDays, setForecastDays] = useState<string>("7");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<AnalyzeStockTrendsOutput | null>(null);
  const [chartData, setChartData] = useState<any[]>([]);

  const generateChartData = (days: number) => {
      const data = [];
      const currentStock = products.find(p => p.id === productId)?.stock ?? 100;
      for (let i = 0; i <= days; i++) {
        data.push({
          day: `Day ${i}`,
          forecast: Math.max(0, currentStock - (Math.random() * 5 * i) + (Math.random() - 0.5) * 10),
        });
      }
      setChartData(data);
  }

  const handleAnalysis = async () => {
    if (!productId) return;
    setIsLoading(true);
    setResult(null);
    try {
      const stockData = getProductStockHistoryCsv(productId);
      const res = await analyzeStockTrends({
        stockData,
        trendType: "seasonal",
        forecastDays: parseInt(forecastDays, 10),
      });
      setResult(res);
      generateChartData(parseInt(forecastDays, 10));
    } catch (error) {
      console.error("Analysis failed:", error);
    } finally {
      setIsLoading(false);
    }
  };
  
  const handlePrint = () => {
    const printContent = `
      <h1>AI Forecasting Result</h1>
      <h2>Product: ${products.find(p => p.id === productId)?.name}</h2>
      <h3>Analysis</h3>
      <p>${result?.analysis}</p>
      <h3>Forecast</h3>
      <p>${result?.forecast}</p>
      <h3>Recommendations</h3>
      <p>${result?.recommendations}</p>
    `;
    const printWindow = window.open('', '', 'height=600,width=800');
    if (printWindow) {
      printWindow.document.write('<html><head><title>Print Forecast</title>');
      printWindow.document.write('<style>body { font-family: sans-serif; }</style>');
      printWindow.document.write('</head><body>');
      printWindow.document.write(printContent);
      printWindow.document.write('</body></html>');
      printWindow.document.close();
      printWindow.print();
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Analysis Configuration</CardTitle>
          <CardDescription>
            Select a product and a forecast period to begin the analysis.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <label className="text-sm font-medium">Product</label>
              <Select onValueChange={setProductId}>
                <SelectTrigger>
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
            <div className="flex-1">
              <label className="text-sm font-medium">Forecast Period</label>
              <Select value={forecastDays} onValueChange={setForecastDays}>
                <SelectTrigger>
                  <SelectValue placeholder="Select days" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">Next 7 Days</SelectItem>
                  <SelectItem value="14">Next 14 Days</SelectItem>
                  <SelectItem value="30">Next 30 Days</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>
      <div className="text-center">
        <Button onClick={handleAnalysis} disabled={!productId || isLoading}>
          {isLoading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <BrainCircuit className="mr-2 h-4 w-4" />
          )}
          Run AI Analysis
        </Button>
      </div>

      {isLoading && (
         <div className="grid md:grid-cols-2 gap-6">
            <Card>
                <CardHeader className="flex flex-row items-center gap-2">
                    <BarChart className="h-6 w-6" />
                    <CardTitle>Forecast Visualization</CardTitle>
                </CardHeader>
                <CardContent>
                    <Skeleton className="h-[300px] w-full" />
                </CardContent>
            </Card>
            <div className="space-y-6">
                <Card>
                    <CardHeader className="flex flex-row items-center gap-2">
                        <FileText className="h-6 w-6" />
                        <CardTitle>AI Analysis</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Skeleton className="h-4 w-3/4 mb-2" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-5/6 mt-1" />
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader className="flex flex-row items-center gap-2">
                        <Lightbulb className="h-6 w-6" />
                        <CardTitle>Recommendations</CardTitle>
                    </CardHeader>
                    <CardContent>
                         <Skeleton className="h-4 w-3/4 mb-2" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-5/6 mt-1" />
                    </CardContent>
                </Card>
            </div>
        </div>
      )}

      {result && (
        <>
        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Forecast Visualization</CardTitle>
              <CardDescription>
                Visual representation of the forecasted stock availability.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={chartConfig} className="h-[300px] w-full">
                <AreaChart data={chartData} accessibilityLayer>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={8} />
                  <YAxis />
                  <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                  <ChartLegend content={<ChartLegendContent />} />
                  <defs>
                    <linearGradient id="fillForecast" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--color-forecast)" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="var(--color-forecast)" stopOpacity={0.1} />
                    </linearGradient>
                  </defs>
                  <Area
                    type="monotone"
                    dataKey="forecast"
                    stroke="var(--color-forecast)"
                    fillOpacity={1}
                    fill="url(#fillForecast)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ChartContainer>
            </CardContent>
          </Card>
          <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>AI Analysis</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-sm">{result.analysis}</p>
                    <p className="text-sm mt-2 text-muted-foreground">{result.forecast}</p>
                </CardContent>
            </Card>
             <Card>
                <CardHeader>
                    <CardTitle>Recommendations</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-sm">{result.recommendations}</p>
                </CardContent>
            </Card>
          </div>
        </div>
         <div className="flex justify-center">
            <Button onClick={handlePrint} variant="outline">
              <Printer className="mr-2 h-4 w-4" />
              Print Forecast
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
