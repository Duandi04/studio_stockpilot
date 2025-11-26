
'use server';

/**
 * @fileOverview A stock trend analysis AI agent.
 *
 * - analyzeStockTrends - A function that handles the stock trend analysis process.
 * - AnalyzeStockTrendsInput - The input type for the analyzeStockTrends function.
 * - AnalyzeStockTrendsOutput - The return type for the analyzeStockTrends function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeStockTrendsInputSchema = z.object({
  stockData: z
    .string()
    .describe(
      'Historical stock data in CSV format, with "Date" and "StockLevel" columns.'
    ),
  trendType: z
    .string()
    .describe(
      'The type of trend to analyze: seasonal, upward, downward, or anomaly.'
    ),
  forecastDays: z
    .number()
    .describe(
      'The number of days to forecast stock availability for, between 7 and 30 days.'
    ),
  language: z.string().optional().describe('The language for the response (e.g., "en" for English, "id" for Indonesian).'),
});
export type AnalyzeStockTrendsInput = z.infer<typeof AnalyzeStockTrendsInputSchema>;

const AnalyzeStockTrendsOutputSchema = z.object({
  analysis: z.string().describe('A brief, insightful analysis of the stock trends based on the provided data.'),
  recommendations: z.string().describe('Actionable procurement and inventory management recommendations based on the analysis and forecast.'),
  forecast: z.string().describe('The forecast of stock availability for the specified number of days, formatted as a string with each day on a new line, like "Day 1, 55".'),
});
export type AnalyzeStockTrendsOutput = z.infer<typeof AnalyzeStockTrendsOutputSchema>;

export async function analyzeStockTrends(input: AnalyzeStockTrendsInput): Promise<AnalyzeStockTrendsOutput> {
  return analyzeStockTrendsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'analyzeStockTrendsPrompt',
  input: {schema: AnalyzeStockTrendsInputSchema},
  output: {schema: AnalyzeStockTrendsOutputSchema},
  prompt: `You are an expert stock analyst for a manufacturing company. Your task is to analyze historical stock data for a specific product and provide a forecast and recommendations.

IMPORTANT: Generate the entire response in the following language: {{language}}.

CONTEXT:
- The data provided is a CSV of daily stock levels for one product.
- You need to identify the requested trend type: {{trendType}}.
- You must forecast the stock availability for the next {{forecastDays}} days.

INSTRUCTIONS:
1.  **Analysis**: Write a short (2-3 sentences) analysis of the stock history, focusing on the "{{trendType}}" trend. Identify any significant patterns or anomalies.
2.  **Forecast**: Based on the historical data, generate a day-by-day stock level forecast for the next {{forecastDays}} days. The output for the forecast MUST be a string where each line contains the day and the predicted stock level, separated by a comma. Example:
    Day 1, 105
    Day 2, 102
    Day 3, 98
3.  **Recommendations**: Based on your analysis and forecast, provide 2-3 actionable recommendations for procurement and inventory management. For example, suggest reorder points, bulk purchase opportunities, or strategies to deal with slow-moving stock.

HISTORICAL DATA (CSV):
{{{stockData}}}`,
});

const analyzeStockTrendsFlow = ai.defineFlow(
  {
    name: 'analyzeStockTrendsFlow',
    inputSchema: AnalyzeStockTrendsInputSchema,
    outputSchema: AnalyzeStockTrendsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
