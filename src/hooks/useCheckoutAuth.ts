'use client';

import { useMutation } from '@tanstack/react-query';
import { useShopsynqClient } from '@shopsynq/storefront-sdk/react';
import type { AuthResponse } from '@shopsynq/storefront-sdk';

export type CheckoutAuthResponse = AuthResponse & {
  verified?: boolean;
  message?: string;
};

export function persistCheckoutAuthTokens(_response: CheckoutAuthResponse) {
  // Tokens are persisted by SDK auth service on successful sign-in responses.
}

export function useCheckoutSignIn() {
  const client = useShopsynqClient();
  return useMutation<CheckoutAuthResponse, Error, { email: string }>({
    mutationFn: async ({ email }) => {
      await client.auth.requestEmailOtp({ email });
      return { verified: false, access_token: undefined, refresh_token: undefined };
    },
  });
}

export function useVerifyOtp() {
  const client = useShopsynqClient();
  return useMutation<CheckoutAuthResponse, Error, { email: string; otp: string }>({
    mutationFn: ({ email, otp }) => client.auth.verifyEmailOtp({ email, otp }),
  });
}

export function useResendOtp() {
  const client = useShopsynqClient();
  return useMutation<{ message: string }, Error, { email: string }>({
    mutationFn: ({ email }) => client.auth.requestEmailOtp({ email }),
  });
}

export function useCheckoutSignInWithPassword() {
  const client = useShopsynqClient();
  return useMutation<CheckoutAuthResponse, Error, { email: string; password: string }>({
    mutationFn: ({ email, password }) => client.auth.signInWithPassword({ email, password }),
  });
}

export function useCheckoutSignUpWithPassword() {
  const client = useShopsynqClient();
  return useMutation<
    CheckoutAuthResponse,
    Error,
    { email: string; password: string; firstName?: string; lastName?: string }
  >({
    mutationFn: ({ email, password, firstName, lastName }) =>
      client.auth.signUpWithPassword({ email, password, firstName, lastName }),
  });
}

export function useRequestPhoneOtp() {
  const client = useShopsynqClient();
  return useMutation<{ message: string }, Error, { phoneNumber: string }>({
    mutationFn: ({ phoneNumber }) => client.auth.requestPhoneOtp({ phoneNumber }),
  });
}

export function useResendPhoneOtp() {
  const client = useShopsynqClient();
  return useMutation<{ message: string }, Error, { phoneNumber: string }>({
    mutationFn: ({ phoneNumber }) => client.auth.requestPhoneOtp({ phoneNumber }),
  });
}

export function useVerifyPhoneOtp() {
  const client = useShopsynqClient();
  return useMutation<CheckoutAuthResponse, Error, { phoneNumber: string; otp: string }>({
    mutationFn: ({ phoneNumber, otp }) => client.auth.verifyPhoneOtp({ phoneNumber, otp }),
  });
}

export function useCheckoutGoogleAuth() {
  const client = useShopsynqClient();
  return useMutation<CheckoutAuthResponse, Error, { idToken: string }>({
    mutationFn: ({ idToken }) => client.auth.signInWithGoogle({ idToken }),
  });
}
