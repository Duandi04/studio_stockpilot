'use server';

/**
 * @fileOverview Stock forecasting AI agent.
 *
 * - forecastStockAvailability - A function that handles the stock forecasting process.
 * - ForecastStockAvailabilityInput - The input type for the forecastStockAvailability function.
 * - ForecastStockAvailabilityOutput - The return type for the forecastStockAvailability function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ForecastStockAvailabilityInputSchema = z.object({
  historicalStockData: z
    .string()
    .describe(
      'Historical stock data in CSV format, including date, stock level, incoming quantity, and outgoing quantity columns.'
    ),
  forecastDays: z
    .number()
    .describe(
      'The number of days to forecast stock availability for, between 7 and 30 days.'
    ),
  algorithm: z
    .string()
    .describe(
      'The forecasting algorithm to use: moving average or exponential smoothing.'
    ),
});
export type ForecastStockAvailabilityInput = z.infer<typeof ForecastStockAvailabilityInputSchema>;

const ForecastStockAvailabilityOutputSchema = z.object({
  forecast: z
    .string()
    .describe(
      'The forecast of stock availability for the next 7-30 days, including dates and stock levels.'
    ),
  recommendations: z
    .string()
    .describe(
      'Recommendations for stock management based on the forecast, e.g., reorder points and quantities.'
    ),
  logicExplanation: z
    .string()
    .describe('Explanation of the forecasting logic used.'),
});
export type ForecastStockAvailabilityOutput = z.infer<typeof ForecastStockAvailabilityOutputSchema>;

export async function forecastStockAvailability(
  input: ForecastStockAvailabilityInput
): Promise<ForecastStockAvailabilityOutput> {
  return forecastStockAvailabilityFlow(input);
}

const prompt = ai.definePrompt({
  name: 'forecastStockAvailabilityPrompt',
  input: {schema: ForecastStockAvailabilityInputSchema},
  output: {schema: ForecastStockAvailabilityOutputSchema},
  prompt: `You are an expert inventory management analyst.
  Based on the historical stock data, forecast the stock availability for the next {{forecastDays}} days using {{algorithm}} and provide stock management recommendations.

  Historical Stock Data (CSV):
  {{{historicalStockData}}}
  
  Forecast:
  Recommendations:
  Explanation of forecasting logic: `,
});

const forecastStockAvailabilityFlow = ai.defineFlow(
  {
    name: 'forecastStockAvailabilityFlow',
    inputSchema: ForecastStockAvailabilityInputSchema,
    outputSchema: ForecastStockAvailabilityOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
