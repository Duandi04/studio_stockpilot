'use server';
/**
 * @fileOverview A flow for securely changing a user's password.
 *
 * - changePassword - A function that handles the password change process.
 * - ChangePasswordInput - The input type for the changePassword function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { getAuth, signInWithEmailAndPassword, updatePassword } from 'firebase/auth';
import { firebaseConfig } from '@/firebase/config';
import { initializeApp, getApps } from 'firebase/app';

// Ensure Firebase is initialized
if (!getApps().length) {
  initializeApp(firebaseConfig);
}
const auth = getAuth();

const ChangePasswordInputSchema = z.object({
  currentPassword: z.string().min(6, 'Current password is required.'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters.'),
});

export type ChangePasswordInput = z.infer<typeof ChangePasswordInputSchema>;

export async function changePassword(input: ChangePasswordInput): Promise<{ success: boolean; message: string }> {
  return changePasswordFlow(input);
}

const changePasswordFlow = ai.defineFlow(
  {
    name: 'changePasswordFlow',
    inputSchema: ChangePasswordInputSchema,
    outputSchema: z.object({
      success: z.boolean(),
      message: z.string(),
    }),
  },
  async (input) => {
    const user = auth.currentUser;

    if (!user || !user.email) {
      throw new Error('User not authenticated.');
    }

    try {
      // Step 1: Re-authenticate the user to verify their current password
      await signInWithEmailAndPassword(auth, user.email, input.currentPassword);
      
      // Step 2: If re-authentication is successful, update the password
      await updatePassword(user, input.newPassword);

      return { success: true, message: 'Password updated successfully.' };
    } catch (error: any) {
      console.error("Password change error:", error.code);
      let message = 'An unexpected error occurred.';
      if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password') {
          message = 'The current password you entered is incorrect.';
      } else if (error.code === 'auth/weak-password') {
          message = 'The new password is too weak. It must be at least 6 characters long.';
      }
      
      return { success: false, message: message };
    }
  }
);
