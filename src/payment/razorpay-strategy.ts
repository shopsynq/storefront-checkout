import type { CheckoutClientLike } from '../lib/checkout-client';

declare global {
  interface Window {
    Razorpay: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export interface RazorpayPaymentResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface CreatePaymentOrderResponse {
  orderId: string;
  amount: number;
  currency: string;
}

export interface VerifyPaymentRequest {
  orderDbId: number;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}

export class RazorpayGatewayStrategy {
  constructor(
    private readonly client: CheckoutClientLike,
    private readonly connectionId: string,
  ) {}

  private loadRazorpaySDK(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (typeof window !== 'undefined' && window.Razorpay) {
        resolve();
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Failed to load Razorpay SDK'));
      document.head.appendChild(script);
    });
  }

  async createPaymentOrder(
    amount: number,
    currency = 'INR',
    description = 'Order Payment',
    receipt: string,
    notes?: Record<string, unknown>,
  ): Promise<CreatePaymentOrderResponse> {
    return this.client.checkout.createRazorpayPaymentOrder(this.connectionId, {
      amount,
      currency,
      description,
      receipt,
      notes,
    });
  }

  async verifyPayment(verifyData: VerifyPaymentRequest) {
    const result = await this.client.checkout.verifyCheckoutPayment({
      orderDbId: verifyData.orderDbId,
      razorpay_order_id: verifyData.razorpayOrderId,
      razorpay_payment_id: verifyData.razorpayPaymentId,
      razorpay_signature: verifyData.razorpaySignature,
    });
    if (!result?.success || result.verified === false) {
      throw new Error(result?.message || 'Payment verification failed');
    }
    return result;
  }

  async getPaymentStatus(razorpayOrderId: string) {
    return this.client.checkout.getRazorpayPaymentStatus(this.connectionId, razorpayOrderId);
  }

  async openCheckout(
    orderData: CreatePaymentOrderResponse,
    apiKey: string,
    customerEmail: string,
    customerPhone: string,
    orderDescription: string,
  ): Promise<RazorpayPaymentResponse> {
    await this.loadRazorpaySDK();
    if (!window.Razorpay) throw new Error('Razorpay SDK not loaded');

    return new Promise((resolve, reject) => {
      const razorpay = new window.Razorpay({
        key: apiKey,
        order_id: orderData.orderId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: 'Order Payment',
        description: orderDescription,
        handler: (response: RazorpayPaymentResponse) => resolve(response),
        modal: { ondismiss: () => reject(new Error('Payment cancelled by user')) },
        prefill: { email: customerEmail, contact: customerPhone },
      });
      razorpay.open();
    });
  }

  async processPayment(
    amount: number,
    apiKey: string,
    customerEmail: string,
    customerPhone: string,
    orderDescription: string,
    receipt: string,
    orderDbId: number,
  ): Promise<{ success: boolean; paymentId: string }> {
    const orderData = await this.createPaymentOrder(amount, 'INR', orderDescription, receipt, {
      customer_email: customerEmail,
      customer_phone: customerPhone,
    });
    const paymentResponse = await this.openCheckout(
      orderData,
      apiKey,
      customerEmail,
      customerPhone,
      orderDescription,
    );
    await this.verifyPayment({
      orderDbId,
      razorpayOrderId: paymentResponse.razorpay_order_id,
      razorpayPaymentId: paymentResponse.razorpay_payment_id,
      razorpaySignature: paymentResponse.razorpay_signature,
    });
    return { success: true, paymentId: paymentResponse.razorpay_payment_id };
  }
}

export async function getRazorpayApiKey(client: CheckoutClientLike): Promise<string> {
  const settings = await client.checkout.getPublicSettings();
  const gateways = settings.paymentGateways ?? [];
  const razorpayGateway = gateways.find((gw) => gw.gateway === 'RAZORPAY' && gw.isActive);
  if (!razorpayGateway?.apiKey) {
    throw new Error('Razorpay payment gateway is not configured or not active');
  }
  return razorpayGateway.apiKey;
}

export { RazorpayGatewayStrategy as RazorpayStrategy };
