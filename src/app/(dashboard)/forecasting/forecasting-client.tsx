'use client';

import { useState, useMemo } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from '@/components/ui/chart';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { analyzeStockTrends } from '@/ai/flows/analyze-stock-trends';
import type { AnalyzeStockTrendsOutput } from '@/ai/flows/analyze-stock-trends';
import { getProductStockHistoryCsv } from '@/lib/data';
import {
  BrainCircuit,
  Loader2,
  BarChart,
  FileText,
  Lightbulb,
  Printer,
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import type { Product } from '@/lib/types';
import { renderToStaticMarkup } from 'react-dom/server';

const chartConfig = {
  forecast: {
    label: 'Forecasted Stock',
    color: 'hsl(var(--chart-1))',
  },
};

export function ForecastingClient() {
  const [productId, setProductId] = useState<string | null>(null);
  const [forecastDays, setForecastDays] = useState<string>('7');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<AnalyzeStockTrendsOutput | null>(null);
  const [chartData, setChartData] = useState<any[]>([]);

  const firestore = useFirestore();
  const productsQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'products') : null),
    [firestore]
  );
  const { data: products, isLoading: productsLoading } =
    useCollection<Product>(productsQuery);

  const generateChartData = (days: number) => {
    const data = [];
    const product = products?.find((p) => p.id === productId);
    const currentStock = product?.stockLevel ?? 100;
    
    // Simple linear projection with some randomness
    const dailyChange = (product?.stockLevel ?? 100) > (product?.safetyStock ?? 10) ? -2 : 0.5;

    for (let i = 0; i <= days; i++) {
      let forecastValue = currentStock + (dailyChange * i) + (Math.random() - 0.5) * 10;
      data.push({
        day: `Day ${i}`,
        forecast: Math.max(0, Math.round(forecastValue)),
      });
    }
    setChartData(data);
  };

  const handleAnalysis = async () => {
    if (!productId) return;
    setIsLoading(true);
    setResult(null);
    try {
      const stockData = getProductStockHistoryCsv(productId);
      const res = await analyzeStockTrends({
        stockData,
        trendType: 'seasonal',
        forecastDays: parseInt(forecastDays, 10),
      });
      setResult(res);
      generateChartData(parseInt(forecastDays, 10));
    } catch (error) {
      console.error('Analysis failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePrint = () => {
     const chartComponent = (
        <ChartContainer config={chartConfig} className="h-[300px] w-full max-w-xl mx-auto">
            <AreaChart data={chartData} margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={8} />
                <YAxis />
                <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <defs>
                    <linearGradient id="fillForecastPrint" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--color-forecast)" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="var(--color-forecast)" stopOpacity={0.1} />
                    </linearGradient>
                </defs>
                <Area
                    type="monotone"
                    dataKey="forecast"
                    stroke="var(--color-forecast)"
                    fillOpacity={1}
                    fill="url(#fillForecastPrint)"
                    strokeWidth={2}
                />
            </AreaChart>
        </ChartContainer>
    );
    
    const chartHtml = renderToStaticMarkup(chartComponent);
    const productName = products?.find((p) => p.id === productId)?.name || 'Selected Product';

    const printContent = `
      <h1>AI Forecasting Result</h1>
      <h2>Product: ${productName}</h2>
      <hr>
      <h3>Forecast Visualization</h3>
      <div style="width:100%; max-width: 600px; margin: auto;">
        ${chartHtml}
      </div>
      <hr>
      <h3>AI Analysis</h3>
      <p>${result?.analysis}</p>
      <h3>Forecast Details</h3>
      <p>${result?.forecast}</p>
      <h3>Recommendations</h3>
      <p>${result?.recommendations}</p>
    `;
    const printWindow = window.open('', '', 'height=800,width=800');
    if (printWindow) {
      printWindow.document.write('<html><head><title>Print Forecast</title>');
      const styles = Array.from(document.styleSheets)
        .map(s => s.href ? `<link rel="stylesheet" href="${s.href}">` : '')
        .join('');
      printWindow.document.write(styles);
      printWindow.document.write('<style>body { font-family: sans-serif; padding: 20px; } svg { max-width: 100%; } .recharts-surface { overflow: visible; } hr { margin: 20px 0; border: 0; border-top: 1px solid #eee; }</style>');
      printWindow.document.write('</head><body>');
      printWindow.document.write(printContent);
      printWindow.document.write('</body></html>');
      
      // Wait for styles to load before printing
      setTimeout(() => {
        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
        printWindow.close();
      }, 500);
    }
  };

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
              <Select onValueChange={setProductId} disabled={productsLoading}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a product" />
                </SelectTrigger>
                <SelectContent>
                  {products?.map((p) => (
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
              <CardContent id="forecast-chart-container">
                <ChartContainer
                  config={chartConfig}
                  className="h-[300px] w-full"
                >
                  <AreaChart data={chartData} accessibilityLayer>
                    <CartesianGrid vertical={false} />
                    <XAxis
                      dataKey="day"
                      tickLine={false}
                      axisLine={false}
                      tickMargin={8}
                    />
                    <YAxis />
                    <ChartTooltip
                      cursor={false}
                      content={<ChartTooltipContent />}
                    />
                    <ChartLegend content={<ChartLegendContent />} />
                    <defs>
                      <linearGradient
                        id="fillForecast"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="5%"
                          stopColor="var(--color-forecast)"
                          stopOpacity={0.8}
                        />
                        <stop
                          offset="95%"
                          stopColor="var(--color-forecast)"
                          stopOpacity={0.1}
                        />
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
                  <p className="text-sm mt-2 text-muted-foreground">
                    {result.forecast}
                  </p>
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
