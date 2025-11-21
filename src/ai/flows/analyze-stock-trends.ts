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
      'Historical stock data in CSV format, including date, open, high, low, close, and volume columns.'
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
    )
    .optional(),
});
export type AnalyzeStockTrendsInput = z.infer<typeof AnalyzeStockTrendsInputSchema>;

const AnalyzeStockTrendsOutputSchema = z.object({
  analysis: z.string().describe('The analysis of the stock trends.'),
  recommendations: z.string().describe('Procurement and inventory management recommendations based on the analysis.'),
  forecast: z.string().describe('The forecast of stock availability for the next 7-30 days.'),
});
export type AnalyzeStockTrendsOutput = z.infer<typeof AnalyzeStockTrendsOutputSchema>;

export async function analyzeStockTrends(input: AnalyzeStockTrendsInput): Promise<AnalyzeStockTrendsOutput> {
  return analyzeStockTrendsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'analyzeStockTrendsPrompt',
  input: {schema: AnalyzeStockTrendsInputSchema},
  output: {schema: AnalyzeStockTrendsOutputSchema},
  prompt: `You are an expert stock analyst. Analyze the historical stock data provided and identify {{trendType}} trends and anomalies. Provide procurement and inventory management recommendations. Also, forecast stock availability for the next {{forecastDays}} days.

Stock Data (CSV):\n{{{stockData}}}`,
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
