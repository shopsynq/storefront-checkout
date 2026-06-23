"use client";

import React, { useState } from "react";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { RadioGroup, RadioGroupItem } from "../ui/radio-group";
import { Label } from "../ui/label";
import { Alert, AlertDescription } from "../ui/alert";
import { toast } from "sonner";
import {
	Loader2,
	Banknote,
	AlertCircle,
	CreditCard,
	MessageCircle,
} from "lucide-react";

import { useCheckout } from "../providers/CheckoutProvider";
import { useCart, useShopsynqClient, useStoreDetails } from "@shopsynq/storefront-sdk/react";
import type { OrderPreview, PaymentMethod } from "../types";
import { RazorpayGatewayStrategy } from "../payment/razorpay-strategy";
import type { IOnlineOrder, IPaymentResult } from "@shopsynq/storefront-sdk";
import { useOrderItemImages } from "../hooks/useOrderItemImage";
import { shopsynqRequest } from "../lib/sdk-request";

type OrderWithPayment = IOnlineOrder & { paymentResult?: IPaymentResult };

interface PaymentStepProps {
	orderPreview: OrderPreview | null;
	onPlaceOrder: () => Promise<any>;
	onBeforeExternalPayment?: () => void | Promise<void>;
	isLoading?: boolean;
}

export function PaymentStep({
	orderPreview,
	onPlaceOrder,
	onBeforeExternalPayment,
	isLoading = false,
}: PaymentStepProps) {
	const {
		paymentMethod,
		setPaymentMethod,
		address,
		storeAvailability,
		checkoutSettings: settings,
		paymentMethods: methods,
		paymentGateways: gateways,
		isCheckoutSettingsLoading: isSettingsLoading,
	} = useCheckout();
	const { clearCart } = useCart();
	const { getImage, imageMap } = useOrderItemImages();
	const client = useShopsynqClient();
	const { data: store } = useStoreDetails(client.storeId);
	const [isProcessingPayment, setIsProcessingPayment] = useState(false);

	const prepareExternalPaymentSurface = async () => {
		await onBeforeExternalPayment?.();

		if (typeof window === "undefined") return;

		await new Promise((resolve) => window.setTimeout(resolve, 150));
	};

	const formatCurrency = (amount: number) => {
		return new Intl.NumberFormat("en-IN", {
			style: "currency",
			currency: "INR",
		}).format(amount);
	};

	// Find Razorpay connection - check new format first, then legacy
	const razorpayConnection =
		methods?.find((m) => m.type === "razorpay" && m.isActive) ||
		gateways?.find((g: any) => g.gateway === "RAZORPAY" && g.isActive);
	const payuConnection =
		methods?.find((m) => m.type === "payu" && m.isActive) ||
		gateways?.find((g: any) => g.gateway === "PAYU" && g.isActive);
	const hasRazorpay = Boolean(razorpayConnection);
	const hasPayU = Boolean(payuConnection);

	const availablePaymentMethods = (() => {
		const paymentOptions = [];
		const partialAdvance = orderPreview?.partialCodAdvance;
		const partialBalance = orderPreview?.partialCodBalance;

		// Check COD from settings (single source of truth)
		if (settings?.cod) {
			paymentOptions.push({
				id: "COD",
				label: settings?.partialCodEnabled
					? "Cash on Delivery (Partial)"
					: "Cash on Delivery",
				description:
					settings?.partialCodEnabled &&
					partialAdvance != null &&
					partialBalance != null
						? `Pay ${formatCurrency(partialAdvance)} now, ${formatCurrency(partialBalance)} on delivery`
						: "Pay when you receive your order",
				icon: Banknote,
			});
		}

		// Add Razorpay if active (check new format first, then legacy)
		const hasRazorpay =
			methods?.some((m) => m.type === "razorpay" && m.isActive) ||
			gateways?.some((g: any) => g.gateway === "RAZORPAY" && g.isActive);
		if (hasRazorpay) {
			paymentOptions.push({
				id: "RAZORPAY",
				label: "Razorpay",
				description: "Pay with card, UPI, or wallet",
				icon: CreditCard,
			});
		}

		// Add Stripe if active
		const hasStripe =
			methods?.some((m) => m.type === "stripe" && m.isActive) ||
			gateways?.some((g: any) => g.gateway === "STRIPE" && g.isActive);
		if (hasStripe) {
			paymentOptions.push({
				id: "STRIPE",
				label: "Stripe",
				description: "Pay with credit/debit card",
				icon: CreditCard,
			});
		}

		const hasPayU =
			methods?.some((m) => m.type === "payu" && m.isActive) ||
			gateways?.some((g: any) => g.gateway === "PAYU" && g.isActive);
		if (hasPayU) {
			paymentOptions.push({
				id: "PAYU",
				label: "PayU",
				description: "Continue to PayU secure checkout",
				icon: CreditCard,
			});
		}

		// Add WhatsApp if enabled
		if (settings?.orderOnWhatsapp) {
			paymentOptions.push({
				id: "WHATSAPP",
				label: "Order on WhatsApp",
				description: "Place order and confirm via WhatsApp",
				icon: MessageCircle,
			});
		}

		return paymentOptions;
	})();

	const isPartialCodSelected =
		paymentMethod === "COD" && Boolean(settings?.partialCodEnabled);
	const partialCodAdvance = orderPreview?.partialCodAdvance ?? null;
	const partialCodBalance = orderPreview?.partialCodBalance ?? null;

	const isPaidPaymentStatus = (status?: string | null) => {
		if (!status) return false;
		const normalized = status.toUpperCase();
		return normalized === "PAID" || normalized === "PARTIALLY_PAID";
	};

	const pollOrderPaymentStatus = async (
		orderId: number,
		attempts = 2,
		delayMs = 1500,
	) => {
		for (let attempt = 0; attempt < attempts; attempt += 1) {
			if (attempt > 0) {
				await new Promise((resolve) => window.setTimeout(resolve, delayMs));
			}

			try {
				const order = await shopsynqRequest<{ paymentStatus?: string }>(
					client,
					'GET',
					`/online-orders/order-details/minimal/${orderId}`,
				);

				if (isPaidPaymentStatus(order?.paymentStatus)) {
					return true;
				}
			} catch (pollError) {
				console.warn("Failed to poll order payment status:", pollError);
			}
		}

		return false;
	};

	// Handle Razorpay payment
	const handleRazorpayPayment = async () => {
		const currentRazorpayConnection =
			methods?.find((m) => m.type === "razorpay" && m.isActive) ||
			gateways?.find((g: any) => g.gateway === "RAZORPAY" && g.isActive);

		if (!currentRazorpayConnection) {
			console.error(
				"Razorpay gateway not found. Available gateways:",
				gateways,
			);
			toast.error("Razorpay payment gateway is not configured");
			return;
		}

		if (!currentRazorpayConnection.id) {
			toast.error("Razorpay connection is misconfigured. Please contact support.");
			return;
		}

		if (!orderPreview) {
			toast.error("Order details not available");
			return;
		}

		setIsProcessingPayment(true);

		let order: OrderWithPayment | null = null;
		let paymentResponse:
			| {
					razorpay_order_id: string;
					razorpay_payment_id: string;
					razorpay_signature: string;
			  }
			| null = null;

		try {
			// Create order and await the response - backend creates Razorpay order
			order = await onPlaceOrder();

			// Check if order creation failed
			if (!order || !order.id) {
				throw new Error("Failed to create order");
			}

			// Check if backend created the payment order
			if (!order.paymentResult || !order.paymentResult.success) {
				console.error(
					"Payment order creation failed:",
					order.paymentResult,
				);
				window.location.href = `/orders/${order.id}?payment_failed=true`;
				return;
			}

			// Get Razorpay order details from backend response
			const razorpayOrderId =
				order.paymentResult.metadata?.razorpayOrderId ||
				order.paymentResult.gatewayOrderId;
			const keyId = String(
				order.paymentResult.metadata?.keyId ||
				currentRazorpayConnection.apiKey ||
				'',
			);

			if (!razorpayOrderId) {
				console.error(
					"Razorpay order ID missing from response:",
					order.paymentResult,
				);
				window.location.href = `/orders/${order.id}?payment_failed=true`;
				return;
			}

			// Get customer info
			const customerEmail = order?.user?.email || "";
			const customerPhone = order?.user?.phonenumber || "";

			// Initialize Razorpay strategy for checkout and verification ONLY
			const razorpay = new RazorpayGatewayStrategy(
				client as import('../lib/checkout-client').CheckoutClientLike,
				String(currentRazorpayConnection.id),
			);

			await prepareExternalPaymentSurface();

			paymentResponse = await razorpay.openCheckout(
				{
					orderId: String(razorpayOrderId),
					amount:
						(order.paymentResult.metadata?.clientConfig as { amount?: number } | undefined)?.amount ||
						Math.round(
							(partialCodAdvance ?? orderPreview.netOrderTotal) * 100,
						),
					currency: "INR",
				},
				keyId,
				customerEmail,
				customerPhone,
				`Order Payment - ${store?.name || 'ShopSynq Store'}`,
			);

			// Verify payment with backend
			await razorpay.verifyPayment({
				orderDbId: order.id,
				razorpayOrderId: paymentResponse.razorpay_order_id,
				razorpayPaymentId: paymentResponse.razorpay_payment_id,
				razorpaySignature: paymentResponse.razorpay_signature,
			});

			toast.success("Payment successful!");
			// Clear the cart after successful payment
			clearCart();
			sessionStorage.setItem("last_order_details", JSON.stringify(order));
			window.location.href = `/orders/${order.id}?success=true`;
		} catch (error: any) {
			if (error.message === "Payment cancelled by user") {
				toast.info("Payment cancelled");
				return;
			}

			console.error("Payment error:", error);

			if (order?.id && paymentResponse) {
				const paidViaWebhook = await pollOrderPaymentStatus(order.id);
				if (paidViaWebhook) {
					toast.success("Payment successful!");
					clearCart();
					sessionStorage.setItem(
						"last_order_details",
						JSON.stringify(order),
					);
					window.location.href = `/orders/${order.id}?success=true`;
					return;
				}
			}

			toast.error(
				error.message || "Payment failed. Please try again.",
			);

			if (order && order.id) {
				sessionStorage.setItem(
					"last_order_details",
					JSON.stringify(order),
				);
				window.location.href = `/orders/${order.id}?payment_failed=true`;
			}
		} finally {
			setIsProcessingPayment(false);
		}
	};

	const handlePayUPayment = async () => {
		if (!payuConnection) {
			toast.error("PayU payment gateway is not configured");
			return;
		}

		setIsProcessingPayment(true);

		try {
			const order = await onPlaceOrder();
			if (!order?.id || !order.paymentResult) {
				throw new Error("Failed to create PayU order");
			}

			if (
				!order.paymentResult.success ||
				!order.paymentResult.redirectUrl
			) {
				throw new Error(
					"PayU redirect URL was not returned by the backend",
				);
			}

			sessionStorage.setItem("last_order_details", JSON.stringify(order));
			window.location.href = order.paymentResult.redirectUrl;
		} catch (error: any) {
			console.error("PayU payment error:", error);
			toast.error(
				error.message || "PayU checkout failed. Please try again.",
			);
		} finally {
			setIsProcessingPayment(false);
		}
	};

	const handlePlaceOrder = async () => {
		if (!paymentMethod) {
			toast.error("Please select a payment method");
			return;
		}

		if (!storeAvailability.isAcceptingOrdersNow) {
			toast.error(storeAvailability.currentStatusMessage);
			return;
		}

		if (!orderPreview) {
			toast.error("Order preview not available");
			return;
		}

		// Save cart images to sessionStorage before placing order
		// so the order success page can display them after cart is cleared
		try {
			sessionStorage.setItem("order_item_images", JSON.stringify(imageMap));
		} catch {}

		// Route to appropriate payment method
		if (paymentMethod === "RAZORPAY") {
			await handleRazorpayPayment();
		} else if (paymentMethod === "PAYU") {
			await handlePayUPayment();
		} else if (paymentMethod === "COD") {
			if (settings?.partialCodEnabled) {
				if (hasRazorpay) {
					await handleRazorpayPayment();
				} else if (hasPayU) {
					await handlePayUPayment();
				} else {
					toast.error(
						"Online payment is required for COD advance but no gateway is configured",
					);
				}
				return;
			}

			// For full COD, directly place order
			try {
				const order = await onPlaceOrder();
				if (!order || !order.id) {
					throw new Error("Failed to create order");
				}
				// Success toast is already shown in checkout-flow.tsx
				// Clear the cart after successful order placement
				clearCart();
				sessionStorage.setItem(
					"last_order_details",
					JSON.stringify(order),
				);
				window.location.href = `/orders/${order.id}?success=true`;
			} catch (error: any) {
				console.error("COD order placement error:", error);
			}
		} else if (paymentMethod === "WHATSAPP") {
			// For WhatsApp, place order like COD then redirect to WhatsApp
			try {
				setIsProcessingPayment(true);
				const order = await onPlaceOrder();
				if (!order || !order.id) {
					throw new Error("Failed to create order");
				}

				// Build order summary message for WhatsApp
				const storeName = store?.name || "Store";
				const orderId = order.orderId || order.id;
				const items =
					order.orderItems
						?.map(
							(item: any) =>
								`- ${item.name || "Item"}${item.variant ? ` (${item.variant})` : ""} x${item.quantity} - ${formatCurrency(Number(item.price) * item.quantity)}`,
						)
						.join("\n") || "";
				const total = formatCurrency(
					Number(
						order.netOrderTotal || orderPreview?.netOrderTotal || 0,
					),
				);
				const deliveryAddr = address
					? `${address.street1}, ${address.city}, ${address.state} ${address.postalCode}`
					: "";

				const message = [
					`Hi! I placed an order on *${storeName}*`,
					`Order #${orderId}`,
					"",
					"*Items:*",
					items,
					"",
					`*Total: ${total}*`,
					deliveryAddr
						? `\n*Delivery Address:*\n${deliveryAddr}`
						: "",
				]
					.filter(Boolean)
					.join("\n");

				// Clear cart and store order details
				clearCart();
				sessionStorage.setItem(
					"last_order_details",
					JSON.stringify(order),
				);

				// Redirect to WhatsApp
				const whatsappNumber =
					settings?.whatsappCheckoutNumber || store?.whatsapp || "";
				const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
				window.open(whatsappUrl, "_blank");

				// Also navigate to order confirmation
				window.location.href = `/orders/${order.id}?success=true`;
			} catch (error: any) {
				console.error("WhatsApp order placement error:", error);
				toast.error(
					error.message || "Failed to place order. Please try again.",
				);
			} finally {
				setIsProcessingPayment(false);
			}
		} else {
			toast.error("Payment method not supported");
		}
	};

	if (isSettingsLoading) {
		return (
			<div className="flex items-center justify-center py-8">
				<Loader2 className="h-6 w-6 animate-spin" />
				<span className="ml-2">Loading payment options...</span>
			</div>
		);
	}

	if (availablePaymentMethods.length === 0) {
		return (
			<Alert variant="destructive">
				<AlertCircle className="h-4 w-4" />
				<AlertDescription>
					No payment methods are currently available. Please contact
					support.
				</AlertDescription>
			</Alert>
		);
	}

	return (
		<div className="space-y-6">
			{/* Payment Method Selection */}
			<div className="space-y-4">
				<h3 className="font-medium">Select Payment Method</h3>
				<RadioGroup
					value={paymentMethod || ""}
					onValueChange={(value) => setPaymentMethod(value as PaymentMethod)}
				>
					{availablePaymentMethods.map((method: any) => {
						const IconComponent = method.icon;
						const isSelected = paymentMethod === method.id;
						return (
							<div key={method.id}>
								<div className="flex items-center space-x-3 mb-3">
									<RadioGroupItem
										value={method.id}
										id={method.id}
										className="mt-1"
									/>
									<Label
										htmlFor={method.id}
										className="flex-1 cursor-pointer"
									>
										<Card
											className={`p-4 border-border/60 bg-card/90 text-card-foreground transition-colors ${
												isSelected
													? "ring-1 ring-primary/40"
													: "hover:bg-card"
											}`}
										>
											<div className="flex items-start gap-3">
												<IconComponent className="h-5 w-5 text-card-foreground/70 mt-1" />
												<div className="flex-1">
													<h4 className="font-medium">
														{method.label}
													</h4>
													<p className="text-sm text-card-foreground/70">
														{method.description}
													</p>
												</div>
											</div>
										</Card>
									</Label>
								</div>
							</div>
						);
					})}
				</RadioGroup>
			</div>

			{/* Order Summary */}
			{orderPreview && (
				<div className="space-y-3 rounded-xl border border-border/60 bg-card/90 p-4 text-card-foreground shadow-sm">
					<h3 className="font-medium text-sm text-card-foreground">
						Order Summary
					</h3>

					{/* Compact item list with images */}
					<div className="space-y-2 max-h-48 overflow-y-auto">
						{orderPreview.orderItems.map((item: any, idx: number) => (
							<div key={idx} className="flex items-center gap-2 text-sm">
								<img
									src={getImage(item)}
									alt={item.product?.name || "Product"}
									className="w-10 h-10 rounded border object-cover flex-shrink-0"
								/>
								<div className="flex-1 min-w-0">
									<p className="font-medium text-xs line-clamp-1">{item.product?.name}</p>
									{item.selectedVariation && (
										<p className="text-[11px] text-muted-foreground">
											{item.selectedVariation.values?.map((v: any) => v.value).join(", ") ||
												item.selectedVariation.name}
										</p>
									)}
								</div>
								<span className="text-xs font-medium whitespace-nowrap">×{item.quantity}</span>
							</div>
						))}
					</div>

					<div className="space-y-2 text-sm border-t border-border/50 pt-2">
						<div className="flex justify-between">
							<span className="text-card-foreground/70">
								Subtotal
							</span>
							<span>
								{formatCurrency(orderPreview.grossProductTotal)}
							</span>
						</div>
						{orderPreview.deliveryCharge > 0 && (
							<div className="flex justify-between">
								<span className="text-card-foreground/70">
									Delivery
								</span>
								<span>
									{formatCurrency(
										orderPreview.deliveryCharge,
									)}
								</span>
							</div>
						)}
						{orderPreview.taxTotal > 0 && (
							<div className="flex justify-between">
								<span className="text-card-foreground/70">
									Tax
								</span>
								<span>
									{formatCurrency(orderPreview.taxTotal)}
								</span>
							</div>
						)}
						{orderPreview.discountDetails.isApplicable && (
							<div className="flex justify-between text-green-600">
								<span>Discount</span>
								<span>
									-
									{formatCurrency(
										orderPreview.discountDetails.discount,
									)}
								</span>
							</div>
						)}
						<div className="border-t border-border/50 pt-2 flex justify-between font-semibold">
							<span>Total Amount</span>
							<span>
								{formatCurrency(orderPreview.netOrderTotal)}
							</span>
						</div>
						{isPartialCodSelected &&
							partialCodAdvance != null &&
							partialCodBalance != null && (
								<>
									<div className="flex justify-between text-sm">
										<span className="text-card-foreground/70">
											Pay now (online)
										</span>
										<span>{formatCurrency(partialCodAdvance)}</span>
									</div>
									<div className="flex justify-between text-sm">
										<span className="text-card-foreground/70">
											Pay on delivery
										</span>
										<span>{formatCurrency(partialCodBalance)}</span>
									</div>
								</>
							)}
					</div>
				</div>
			)}

			{/* COD Info */}
			{paymentMethod === "COD" && (
				<Alert>
					<AlertCircle className="h-4 w-4" />
					<AlertDescription>
						You&apos;ll pay the amount to the delivery agent when
						your order arrives. Keep your cash/card ready for
						payment.
					</AlertDescription>
				</Alert>
			)}

			{/* WhatsApp Info */}
			{paymentMethod === "WHATSAPP" && (
				<Alert>
					<MessageCircle className="h-4 w-4" />
					<AlertDescription>
						Your order will be placed and you&apos;ll be redirected
						to WhatsApp to confirm the order with the store.
					</AlertDescription>
				</Alert>
			)}

			{/* Place Order Button */}
			{!storeAvailability.isAcceptingOrdersNow && (
				<Alert variant="destructive">
					<AlertCircle className="h-4 w-4" />
					<AlertDescription>
						{storeAvailability.currentStatusMessage}
					</AlertDescription>
				</Alert>
			)}

			<Button
				onClick={handlePlaceOrder}
				disabled={
					isLoading ||
					isProcessingPayment ||
					!paymentMethod ||
					!orderPreview ||
					!storeAvailability.isAcceptingOrdersNow
				}
				className="w-full"
				size="lg"
			>
				{isLoading || isProcessingPayment ? (
					<>
						<Loader2 className="mr-2 h-4 w-4 animate-spin" />
						{isProcessingPayment &&
						(paymentMethod === "RAZORPAY" ||
							paymentMethod === "PAYU")
							? "Processing Payment..."
							: "Processing Order..."}
					</>
				) : (
					`Place Order${
						orderPreview
							? ` - ${formatCurrency(orderPreview.netOrderTotal)}`
							: ""
					}`
				)}
			</Button>
		</div>
	);
}
