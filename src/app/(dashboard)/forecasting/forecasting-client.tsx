
'use client';

import { useState } from 'react';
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
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import type { Product, StockMovement } from '@/lib/types';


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

  const stockMovementsQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'stock_movements') : null),
    [firestore]
  );
  const { data: stockMovements, isLoading: movementsLoading } = useCollection<StockMovement>(stockMovementsQuery);

  const generateChartData = (analysisForecast: string) => {
    if (!analysisForecast) {
        setChartData([]);
        return;
    }
     try {
        const lines = analysisForecast.trim().split('\n').filter(line => line.includes(','));
        const data = lines.map(line => {
            const [day, forecast] = line.split(',');
            return { day: day.trim(), forecast: parseInt(forecast.trim(), 10) || 0 };
        });
        setChartData(data);
    } catch (e) {
        console.error("Failed to parse forecast data for chart:", e);
        setChartData([]);
    }
  };

  const handleAnalysis = async () => {
    if (!productId || !stockMovements) return;
    setIsLoading(true);
    setResult(null);
    setChartData([]);
    try {
      const stockDataCsv = getProductStockHistoryCsv(stockMovements, productId);
      const res = await analyzeStockTrends({
        stockData: stockDataCsv,
        trendType: 'seasonal', // This can be made dynamic if needed
        forecastDays: parseInt(forecastDays, 10),
      });
      setResult(res);
      generateChartData(res.forecast);
    } catch (error) {
      console.error('Analysis failed:', error);
    } finally {
      setIsLoading(false);
    }
  };
  
  const isDataLoading = productsLoading || movementsLoading;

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
              <Select onValueChange={setProductId} disabled={isDataLoading}>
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
        <CardFooter>
            <Button onClick={handleAnalysis} disabled={!productId || isLoading || isDataLoading}>
                {isLoading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                    <BrainCircuit className="mr-2 h-4 w-4" />
                )}
                Run AI Analysis
            </Button>
        </CardFooter>
      </Card>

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
                 {chartData.length > 0 ? (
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
                 ) : (
                    <div className="flex h-[300px] items-center justify-center text-muted-foreground">
                        <p>Could not generate chart from forecast data.</p>
                    </div>
                 )}
              </CardContent>
            </Card>
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>AI Analysis</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm">{result.analysis}</p>
                  <Card className="mt-4">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-base">Forecast Data</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <pre className="text-sm mt-2 text-muted-foreground bg-secondary/50 p-3 rounded-md max-h-40 overflow-auto">{result.forecast}</pre>
                    </CardContent>
                  </Card>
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
        </>
      )}
    </div>
  );
}
