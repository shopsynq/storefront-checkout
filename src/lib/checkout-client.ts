export interface CheckoutClientLike {
  storeId: string;
  baseUrl: string;
  checkout: {
    createRazorpayPaymentOrder: (
      connectionId: string,
      dto: {
        amount: number;
        currency?: string;
        description?: string;
        receipt: string;
        notes?: Record<string, unknown>;
      },
    ) => Promise<{ orderId: string; amount: number; currency: string }>;
    verifyCheckoutPayment: (dto: {
      orderDbId: number;
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    }) => Promise<{ success: boolean; verified?: boolean; message: string; paymentStatus?: string }>;
    getRazorpayPaymentStatus: (
      connectionId: string,
      razorpayOrderId: string,
    ) => Promise<{ status?: string; paymentStatus?: string }>;
    getPublicSettings: () => Promise<{ paymentGateways?: Array<{ gateway: string; isActive: boolean; apiKey?: string }> }>;
  };
}
