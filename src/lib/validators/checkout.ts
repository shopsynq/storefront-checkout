import * as z from 'zod';

export const addressSchema = z.object({
  customerName: z
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must not exceed 100 characters'),
  phonenumber: z
    .string()
    .min(10, 'Phone number must be at least 10 digits')
    .max(15, 'Phone number must not exceed 15 digits')
    .regex(/^\d+$/, 'Phone number must contain only digits'),
  street1: z.string().min(5, 'Street address is required').max(100),
  street2: z.string().max(100).optional(),
  landmark: z.string().max(100).optional(),
  city: z
    .string()
    .min(2, 'City is required')
    .max(50)
    .regex(/^[a-zA-Z\s]+$/, 'City must contain only letters'),
  state: z
    .string()
    .min(2, 'State is required')
    .max(50)
    .regex(/^[a-zA-Z\s]+$/, 'State must contain only letters'),
  country: z.string().min(2, 'Country is required').max(50),
  postalCode: z.string().regex(/^\d{6}$/, 'Postal code must be 6 digits'),
});

export type AddressFormData = z.infer<typeof addressSchema>;

export const couponSchema = z.object({
  couponCode: z.string().min(1, 'Coupon code is required').max(50),
});

export type CouponFormData = z.infer<typeof couponSchema>;
