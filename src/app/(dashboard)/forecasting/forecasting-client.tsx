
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
import { Area, AreaChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer } from 'recharts';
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
import type { Product, StockMovement } from '@/lib/types';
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
  const [isPrinting, setIsPrinting] = useState(false);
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

  const handlePrint = () => {
    if (!result) return;
    setIsPrinting(true);

    const chartComponent = (
        <div style={{ width: '100%', height: '300px' }}>
            <ResponsiveContainer width="100%" height="100%">
                 <AreaChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="day" />
                    <YAxis />
                    <defs>
                        <linearGradient id="fillForecastPrint" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8} />
                            <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0.1} />
                        </linearGradient>
                    </defs>
                    <Area
                        type="monotone"
                        dataKey="forecast"
                        stroke="hsl(var(--primary))"
                        fillOpacity={1}
                        fill="url(#fillForecastPrint)"
                        strokeWidth={2}
                    />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
    
    const chartHtml = renderToStaticMarkup(chartComponent);
    const productName = products?.find((p) => p.id === productId)?.name || 'Selected Product';
    
    // Find the href of the main stylesheet
    const stylesheetUrl = Array.from(document.styleSheets).find(
        s => s.href && s.href.includes('main-')
    )?.href || '';

    const printContent = `
      <html>
        <head>
          <title>Print Forecast - ${productName}</title>
          ${stylesheetUrl ? `<link rel="stylesheet" href="${stylesheetUrl}">` : ''}
          <style>
            @media print {
                body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            }
            body { font-family: sans-serif; padding: 20px; background-color: white; color: black; }
            h1, h2, h3 { margin-bottom: 0.5em; }
            hr { margin: 20px 0; border: 0; border-top: 1px solid #ccc; }
            p { line-height: 1.6; }
            .recharts-surface { overflow: visible; }
            .print-card { border: 1px solid #e2e8f0; border-radius: 0.5rem; padding: 1.5rem; margin-bottom: 1.5rem; }
            .print-card-title { font-size: 1.25rem; font-weight: 600; }
            pre { white-space: pre-wrap; font-family: monospace; background-color: #f1f5f9; padding: 1rem; border-radius: 0.5rem; }
          </style>
        </head>
        <body>
          <h1>AI Forecasting Result</h1>
          <h2>Product: ${productName}</h2>
          <hr />
          <div class="print-card">
            <h3 class="print-card-title">Forecast Visualization</h3>
            <div id="chart-container">${chartHtml}</div>
          </div>
          <div class="print-card">
            <h3 class="print-card-title">AI Analysis</h3>
            <p>${result.analysis}</p>
          </div>
           <div class="print-card">
            <h3 class="print-card-title">Forecast Details</h3>
            <pre>${result.forecast}</pre>
          </div>
          <div class="print-card">
            <h3 class="print-card-title">Recommendations</h3>
            <p>${result.recommendations}</p>
          </div>
        </body>
      </html>
    `;

    const printWindow = window.open('', '', 'height=800,width=800');
    if (printWindow) {
      printWindow.document.write(printContent);
      printWindow.document.close();

      const images = printWindow.document.images;
      let loadedImages = 0;
      const totalImages = images.length;
      
      const checkImagesLoaded = () => {
          if (loadedImages === totalImages) {
              printWindow.focus();
              printWindow.print();
              printWindow.close();
              setIsPrinting(false);
          }
      };

      if (totalImages === 0) {
          // If no images, print immediately
          setTimeout(() => {
              printWindow.focus();
              printWindow.print();
              printWindow.close();
              setIsPrinting(false);
          }, 500); // Small delay to ensure content is painted
      } else {
          Array.from(images).forEach(img => {
              img.onload = () => {
                  loadedImages++;
                  checkImagesLoaded();
              };
              // If an image fails to load, still count it to avoid blocking print forever
              img.onerror = () => {
                  loadedImages++;
                  checkImagesLoaded();
              };
          });
      }
    } else {
        setIsPrinting(false);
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
          <div className="flex justify-center">
            <Button onClick={handlePrint} variant="outline" disabled={isPrinting}>
              {isPrinting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Printer className="mr-2 h-4 w-4" />
              )}
              {isPrinting ? 'Preparing...' : 'Print Forecast'}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
