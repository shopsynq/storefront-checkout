"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Button } from "../ui/button";
import { Alert, AlertDescription } from "../ui/alert";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "../ui/card";
import { toast } from "sonner";
import {
	Check,
	MapPin,
	ShoppingCart,
	CreditCard,
	ArrowLeft,
	ArrowRight,
	Loader2,
	User,
	AlertCircle,
	Mail,
} from "lucide-react";
import { useCheckout } from "../providers/CheckoutProvider";
import { useCart, useAuth } from "@shopsynq/storefront-sdk/react";
import { usePlaceOrder } from "../hooks/useCheckoutQueries";
import { AddressStep } from "./address-step";
import { OrderSummaryPreview } from "./order-summary-preview";
import { PaymentStep } from "./payment-step";
import { CheckoutAuth } from "./checkout-auth";
import { useUmamiTracking } from "../hooks/useAnalyticsStub";
import type { IOnlineOrder } from "@shopsynq/storefront-sdk";
import { useCheckoutNavigation } from "../navigation/CheckoutNavigationContext";

const isDigitalOnlyProduct = (product?: {
	physicalProduct?: boolean | null;
	isDigitalProduct?: boolean | null;
}) => {
	if (!product) return false;
	if (product.physicalProduct === true) return false;
	return product.isDigitalProduct === true;
};

// Step indicator component
const StepIndicator = ({
	currentStep,
	showAuthStep,
	allowGuestCheckout,
	skipAddressStep,
}: {
	currentStep: number;
	showAuthStep: boolean;
	allowGuestCheckout: boolean;
	skipAddressStep: boolean;
}) => {
	const steps = showAuthStep
		? [
				{
					number: 1,
					title: "Auth",
					icon: User,
					description: allowGuestCheckout
						? "Sign in or continue as guest"
						: "Sign in to continue",
				},
				{
					number: 2,
					title: "Cart",
					icon: ShoppingCart,
					description: "Review items",
				},
				...(skipAddressStep
					? []
					: [
							{
								number: 3,
								title: "Address",
								icon: MapPin,
								description: "Delivery details",
							},
						]),
				{
					number: skipAddressStep ? 3 : 4,
					title: "Review",
					icon: CreditCard,
					description: "Review & pay",
				},
			]
		: [
				{
					number: 1,
					title: "Cart",
					icon: ShoppingCart,
					description: "Review items",
				},
				...(skipAddressStep
					? []
					: [
							{
								number: 2,
								title: "Address",
								icon: MapPin,
								description: "Delivery details",
							},
						]),
				{
					number: skipAddressStep ? 2 : 3,
					title: "Review",
					icon: CreditCard,
					description: "Review & pay",
				},
			];

	return (
		<div className="mb-8">
			<div className="grid grid-cols-3 sm:grid-cols-4 gap-4 items-center">
				{steps.map((step, index) => {
					const isActive = currentStep === step.number;
					const isCompleted = currentStep > step.number;
					const IconComponent = step.icon;

					return (
						<div
							key={step.number}
							className="flex flex-col items-center text-center"
						>
							<div className="flex flex-col items-center">
								<div
									className={`
                                        flex items-center justify-center w-10 h-10 rounded-full border-2 transition-all
                                        ${
											isCompleted
												? "bg-primary border-primary text-primary-foreground"
												: isActive
													? "border-primary text-primary bg-primary/10"
													: "border-muted-foreground/30 text-muted-foreground"
										}
                                    `}
								>
									{isCompleted ? (
										<Check className="h-5 w-5" />
									) : (
										<IconComponent className="h-5 w-5" />
									)}
								</div>
								{index < steps.length - 1 && (
									<div
										className={`
                                            flex-1 h-0.5 mx-2 
                                            ${
												isCompleted
													? "bg-primary"
													: "bg-muted-foreground/30"
											}
                                        `}
									/>
								)}
							</div>
							<div className="mt-2 text-center">
								<p
									className={`text-sm font-medium ${
										isActive
											? "text-primary"
											: "text-muted-foreground"
									}`}
								>
									{step.title}
								</p>
								<p className="text-xs text-muted-foreground">
									{step.description}
								</p>
							</div>
						</div>
					);
				})}
			</div>
		</div>
	);
};

import type { CheckoutFlowProps as BaseCheckoutFlowProps } from '../types';

interface CheckoutFlowProps extends BaseCheckoutFlowProps {
	onOrderSuccess?: (orderId: number, orderNumber: string) => void;
	showAuth?: boolean;
}

export function CheckoutFlow({
	onOrderSuccess,
	showAuth = true,
	mode = 'page',
	onClose,
	theme,
}: CheckoutFlowProps) {
	const isInSider = mode === 'drawer';
	const stepCardClassName = "border-border/50 bg-card/95 shadow-sm";

	const checkoutThemeScopeStyle = {
		["--background" as string]:
			"var(--checkout-background, var(--background))",
		["--card" as string]: "var(--checkout-card, var(--card))",
		["--foreground" as string]:
			"var(--checkout-foreground, var(--foreground))",
		["--card-foreground" as string]:
			"var(--checkout-foreground, var(--card-foreground))",
		["--muted-foreground" as string]:
			"var(--checkout-muted-foreground, var(--muted-foreground))",
		["--border" as string]: "var(--checkout-border, var(--border))",
	} as React.CSSProperties;

	const {
		currentStep,
		setCurrentStep,
		address,
		paymentMethod,
		validateMinimumOrder,
		authSettings,
		storeAvailability,
		checkoutSettings,
		paymentGateways,
		paymentMethods,
		isCheckoutBlocked,
		shopPath,
		extensibility,
	} = useCheckout();
	const { items: cartItems } = useCart();
	const [orderPreview, setOrderPreview] = useState<any>(null);
	const [orderPreviewError, setOrderPreviewError] = useState<string | null>(
		null,
	);
	const [isProcessingOrder, setIsProcessingOrder] = useState(false);
	const { isAuthenticated } = useAuth();
	const navigate = useCheckoutNavigation();
	const [appliedCoupon, setAppliedCoupon] = useState<string>("");
	const { trackCheckoutStarted, trackOrderCompleted } = useUmamiTracking();

	const { mutateAsync: placeOrder } = usePlaceOrder();

	// Track begin checkout when component mounts (user enters checkout)
	useEffect(() => {
		if (cartItems.length > 0) {
			// Calculate cart value and item count
			const cartValue = cartItems.reduce((total, item) => {
				const price =
					item.variation?.sellingPrice ||
					item.product.sellingPrice ||
					0;
				return total + price * item.quantity;
			}, 0);
			const itemCount = cartItems.reduce(
				(total, item) => total + item.quantity,
				0,
			);
			trackCheckoutStarted(cartValue, itemCount);
		}
	}, []); // Only track once on mount

	const allowAnonymousCheckout = authSettings.allowAnonymousCheckout;
	const canPlaceGuestOrder = authSettings.canPlaceGuestOrder;

	const checkoutProducts = useMemo(() => {
		const previewProducts = orderPreview?.orderItems?.map(
			(item: any) => item.product,
		);

		if (previewProducts?.length) {
			return previewProducts;
		}

		return cartItems.map((item) => item.product);
	}, [cartItems, orderPreview]);

	// Determine digital cart composition from the latest preview when available.
	// Mobile carts can contain stale persisted product flags, so the server preview
	// should win once it has loaded.
	const allDigital = useMemo(
		() =>
			checkoutProducts.length > 0 &&
			checkoutProducts.every((product: any) =>
				isDigitalOnlyProduct(product),
			),
		[checkoutProducts],
	);
	const mixedCart = useMemo(
		() =>
			checkoutProducts.length > 0 &&
			!allDigital &&
			checkoutProducts.some((product: any) =>
				isDigitalOnlyProduct(product),
			),
		[checkoutProducts, allDigital],
	);

	const showAuthStep =
		showAuth && !isAuthenticated && authSettings.showAuthStep;

	// When all items are digital, skip the address step entirely
	const skipAddressStep = allDigital;

	const cartStep = showAuthStep ? 2 : 1;
	// If address step is skipped, reviewStep immediately follows cartStep
	const addressStep = skipAddressStep ? -1 : cartStep + 1;
	const reviewStep = skipAddressStep ? cartStep + 1 : cartStep + 2;
	const maxStep = reviewStep;
	const minStep = showAuthStep ? 1 : cartStep;

	// Convert cart items to order items format
	const orderItems = useMemo(
		() =>
			cartItems.map((item) => {
				const base = {
					id: item.productId,
					quantity: item.quantity,
					variantId: item.variationId || undefined,
				};
				const extra = extensibility.serializeCartItem?.(item) ?? {};
				const customization = extra.customization ?? (item as { customization?: unknown }).customization;
				return {
					...base,
					...extra,
					...(customization != null
						? { customization: customization as import('../lib/customization').ProductCustomization }
						: {}),
				};
			}),
		[cartItems, extensibility],
	);

	// Handle next step
	const handleNextStep = () => {
		if (currentStep < maxStep) {
			setCurrentStep(currentStep + 1);
		}
	};

	// Handle previous step
	const handlePreviousStep = () => {
		if (currentStep > minStep) {
			setCurrentStep(currentStep - 1);
		}
	};

	// Check if current step can proceed
	const canProceedToNext = useMemo(() => {
		// Auth step
		if (showAuthStep && currentStep === 1) {
			return false; // Auth handles its own next step via CheckoutAuth component
		}
		// Cart step
		if (currentStep === cartStep) {
			if (!orderPreview) return false;

			// Check for out of stock items
			if (
				orderPreview.orderItems?.some((item: any) => item.isOutOfStock)
			) {
				return false;
			}

			// Validate minimum order amount
			const validation = validateMinimumOrder(orderPreview.netOrderTotal);
			if (!validation.isValid) {
				return false;
			}

			return true;
		}
		// Address step (only reached when skipAddressStep is false)
		if (!skipAddressStep && currentStep === addressStep) {
			return address !== null;
		}
		return false;
	}, [
		currentStep,
		address,
		orderPreview,
		showAuth,
		showAuthStep,
		cartStep,
		addressStep,
		skipAddressStep,
		validateMinimumOrder,
	]);

	// Handle place order
	const handlePlaceOrder = async (): Promise<IOnlineOrder | null> => {
		// For all-digital carts, address is not required
		if (!skipAddressStep && !address) {
			toast.error("Please complete all required steps");
			return null;
		}
		if (!paymentMethod) {
			toast.error("Please select a payment method");
			return null;
		}

		if (!storeAvailability.isAcceptingOrdersNow) {
			toast.error(storeAvailability.currentStatusMessage);
			return null;
		}

		// Final validation before placing order
		if (orderPreview) {
			const validation = validateMinimumOrder(orderPreview.netOrderTotal);
			if (!validation.isValid) {
				toast.error(validation.message);
				return null;
			}
		}

		setIsProcessingOrder(true);

		try {
			const mapPaymentMethodToGateway = (
				method: string,
			): "RAZORPAY" | "STRIPE" | "PAYU" | null => {
				if (method === "RAZORPAY") return "RAZORPAY";
				if (method === "STRIPE") return "STRIPE";
				if (method === "PAYU") return "PAYU";
				return null; // COD or WHATSAPP (no payment gateway needed)
			};

			const resolveActiveOnlineGateway = ():
				| "RAZORPAY"
				| "STRIPE"
				| "PAYU"
				| null => {
				const methods = paymentMethods || (paymentGateways as unknown[]) || [];
				const gateways = paymentGateways || [];
				const hasRazorpay =
					methods.some((m: any) => m.type === "razorpay" && m.isActive) ||
					gateways.some(
						(g: any) => g.gateway === "RAZORPAY" && g.isActive,
					);
				if (hasRazorpay) return "RAZORPAY";
				const hasPayU =
					methods.some((m: any) => m.type === "payu" && m.isActive) ||
					gateways.some((g: any) => g.gateway === "PAYU" && g.isActive);
				if (hasPayU) return "PAYU";
				const hasStripe =
					methods.some((m: any) => m.type === "stripe" && m.isActive) ||
					gateways.some(
						(g: any) => g.gateway === "STRIPE" && g.isActive,
					);
				if (hasStripe) return "STRIPE";
				return null;
			};

			let paymentGateway = mapPaymentMethodToGateway(paymentMethod);
			const isPartialCodCheckout =
				paymentMethod === "COD" &&
				Boolean(checkoutSettings?.partialCodEnabled);
			if (isPartialCodCheckout) {
				paymentGateway = resolveActiveOnlineGateway();
				if (!paymentGateway) {
					toast.error(
						"Online payment is required for COD advance but no gateway is configured",
					);
					return null;
				}
			}

			// Construct order payload matching CreateOrderDto
			// For all-digital carts, address fields are omitted
			const orderPayload: any = {
				products: orderItems,
				couponCode:
					orderPreview?.discountDetails?.isApplicable &&
					orderPreview?.discountDetails?.source !== "CUSTOMER" &&
					orderPreview?.discountDetails?.couponCode
						? orderPreview.discountDetails.couponCode
						: undefined,
				paymentMethod: paymentMethod || undefined,
			};

			if (address) {
				orderPayload.customerName = address.customerName || "";
				orderPayload.address = {
					customerName: address.customerName || "",
					phonenumber: address.phonenumber || "",
					street1: address.street1,
					street2: address.street2 || "",
					landmark: address.landmark || "",
					city: address.city,
					state: address.state,
					country: address.country || "India",
					postalCode: address.postalCode,
					latitude: address.latitude,
					longitude: address.longitude,
					formattedAddress: address.formattedAddress,
				};
			}

			if (paymentGateway) {
				orderPayload.paymentGateway = paymentGateway;
			}

			let endpoint: string;
			if (isAuthenticated) {
				endpoint = paymentGateway
					? "online-orders/create-order-with-payment"
					: "online-orders/create-order";
			} else if (canPlaceGuestOrder) {
				endpoint = "online-orders/create-anonymous-order";
				Object.assign(orderPayload, {
					customerName: address?.customerName || "Guest",
					customerEmail: "",
					customerPhone: address?.phonenumber || "",
				});
			} else {
				toast.error("Please sign in to place your order");
				return null;
			}

			const orderData = await placeOrder({
				endpoint,
				orderData: orderPayload,
			});

			if (orderData && orderData.id) {
				if (!paymentGateway) {
					const orderTotal =
						orderPreview?.netOrderTotal ||
						orderData.netOrderTotal ||
						0;
					const itemCount = cartItems.reduce(
						(total, item) => total + item.quantity,
						0,
					);
					trackOrderCompleted(
						String(orderData.id),
						orderTotal,
						itemCount,
					);
					toast.success("Order placed successfully!");
					onOrderSuccess?.(
						orderData.id as number,
						orderData.orderId as string,
					);
				}
				return orderData;
			} else {
				throw new Error("Invalid order response");
			}
		} catch (error: any) {
			console.error("Order creation error:", error);
			const errorMessage =
				error?.response?.data?.message ||
				"Failed to place order. Please try again.";
			toast.error(errorMessage);
			return null;
		} finally {
			setIsProcessingOrder(false);
		}
	};

	// Check if cart is empty
	if (cartItems.length === 0) {
		return (
			<div
				className="container mx-auto px-4 py-8"
				style={checkoutThemeScopeStyle}
			>
				<Card className={stepCardClassName}>
					<CardContent className="flex flex-col items-center justify-center py-16">
						<ShoppingCart className="h-16 w-16 text-muted-foreground mb-4" />
						<h2 className="text-2xl font-semibold mb-2">
							Your cart is empty
						</h2>
						<p className="text-muted-foreground text-center mb-6">
							Add some items to your cart to continue with
							checkout
						</p>
						<Button
							onClick={() => {
								if (onClose) onClose();
								navigate.push(shopPath);
							}}
						>
							Continue Shopping
						</Button>
					</CardContent>
				</Card>
			</div>
		);
	}

	if (isCheckoutBlocked) {
		return (
			<div
				className={
					isInSider
						? "h-full flex flex-col"
						: "container mx-auto px-4 py-8"
				}
				style={checkoutThemeScopeStyle}
			>
				<div
					className={
						isInSider ? "w-full h-full" : "max-w-4xl mx-auto"
					}
				>
					<div className="mb-8">
						<h1 className="text-3xl font-bold mb-2">Checkout</h1>
						<p className="text-muted-foreground">
							Complete your order in just a few steps
						</p>
					</div>

					<Alert variant="destructive">
						<AlertCircle className="h-4 w-4" />
						<AlertDescription>
							Checkout is unavailable. This store has not enabled
							guest checkout or any sign-in method. Please contact
							the store owner.
						</AlertDescription>
					</Alert>
				</div>
			</div>
		);
	}

	if (!storeAvailability.isAcceptingOrdersNow) {
		return (
			<div
				className={
					isInSider
						? "h-full flex flex-col"
						: "container mx-auto px-4 py-8"
				}
				style={checkoutThemeScopeStyle}
			>
				<div
					className={
						isInSider ? "w-full h-full" : "max-w-4xl mx-auto"
					}
				>
					<div className="mb-8">
						<h1 className="text-3xl font-bold mb-2">Checkout</h1>
						<p className="text-muted-foreground">
							Complete your order in just a few steps
						</p>
					</div>

					<div className="rounded-3xl border bg-card px-6 py-12 md:px-10 md:py-16">
						<div className="mx-auto flex max-w-xl flex-col items-center text-center">
							<div className="mb-6 flex h-28 w-28 items-center justify-center rounded-full bg-orange-50">
								<svg
									width="72"
									height="72"
									viewBox="0 0 72 72"
									fill="none"
									xmlns="http://www.w3.org/2000/svg"
									aria-hidden="true"
								>
									<circle
										cx="36"
										cy="36"
										r="30"
										fill="#FFF7ED"
									/>
									<path
										d="M24 29H48L45.5 46H26.5L24 29Z"
										fill="#FDBA74"
										stroke="#EA580C"
										strokeWidth="2.5"
										strokeLinejoin="round"
									/>
									<path
										d="M29 24C29 20.6863 31.6863 18 35 18H37C40.3137 18 43 20.6863 43 24V29H29V24Z"
										stroke="#EA580C"
										strokeWidth="2.5"
										strokeLinecap="round"
										strokeLinejoin="round"
									/>
									<path
										d="M30 53L42 53"
										stroke="#FB923C"
										strokeWidth="3"
										strokeLinecap="round"
									/>
									<path
										d="M36 49V57"
										stroke="#FB923C"
										strokeWidth="3"
										strokeLinecap="round"
									/>
								</svg>
							</div>

							<h2 className="text-2xl font-semibold tracking-tight mb-3">
								Store is currently closed
							</h2>
							<p className="text-base text-muted-foreground mb-8 max-w-lg">
								{storeAvailability.currentStatusMessage}
							</p>

							<Button
								onClick={() => {
									if (onClose) onClose();
									navigate.push(shopPath);
								}}
								size="lg"
								className="min-w-48"
							>
								Continue Shopping
							</Button>
						</div>
					</div>
				</div>
			</div>
		);
	}

	return (
		<div
			className={
				isInSider
					? "h-full flex flex-col"
					: "container mx-auto px-4 py-8"
			}
			style={checkoutThemeScopeStyle}
		>
			<div className={isInSider ? "w-full" : "max-w-4xl mx-auto"}>
				{/* Header */}
				<div className="mb-8">
					<h1 className="text-3xl font-bold mb-2">Checkout</h1>
					<p className="text-muted-foreground">
						Complete your order in just a few steps
					</p>
				</div>

				{/* Step Indicator */}
				<StepIndicator
					currentStep={currentStep}
					showAuthStep={showAuthStep}
					allowGuestCheckout={allowAnonymousCheckout}
					skipAddressStep={skipAddressStep}
				/>

				<div
					className={
						isInSider ? "space-y-6" : "grid lg:grid-cols-3 gap-8"
					}
				>
					{/* Main Content */}
					<div
						className={
							isInSider ? "space-y-6" : "lg:col-span-2 space-y-6"
						}
					>
						{/* Step 1: Authentication (Optional) */}
						{showAuthStep && currentStep === 1 && (
							<Card className={stepCardClassName}>
								<CardHeader>
									<CardTitle className="flex items-center gap-2">
										<User className="h-5 w-5" />
										Account
									</CardTitle>
									<CardDescription>
										{allowAnonymousCheckout
											? "Sign in to your account or continue as guest"
											: "Sign in to continue checkout"}
									</CardDescription>
								</CardHeader>
								<CardContent>
									<CheckoutAuth nextStep={cartStep} />
								</CardContent>
							</Card>
						)}

						{/* Cart Step */}
						{currentStep === cartStep && (
							<Card className={stepCardClassName}>
								<CardHeader>
									<CardTitle className="flex items-center gap-2">
										<ShoppingCart className="h-5 w-5" />
										Your Cart
									</CardTitle>
									<CardDescription>
										Review your items before checkout
									</CardDescription>
								</CardHeader>
								<CardContent className="space-y-6">
									{/* Order Summary with cart items */}
									<OrderSummaryPreview
										orderItems={orderItems}
										appliedCoupon={appliedCoupon}
										onApplyCoupon={setAppliedCoupon}
										onOrderPreviewChange={setOrderPreview}
										customerPostalCode={address?.postalCode}
										onPreviewErrorChange={
											setOrderPreviewError
										}
										embedded={true}
										onChangeDeliveryLocation={() =>
											!skipAddressStep &&
											setCurrentStep(addressStep)
										}
									/>

									{/* Minimum Order Validation Message */}
									{orderPreview &&
										(() => {
											const validation =
												validateMinimumOrder(
													orderPreview.netOrderTotal,
												);
											if (!validation.isValid) {
												return (
													<div className="p-4 bg-destructive/10 text-destructive rounded-lg flex items-start gap-2">
														<AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
														<p className="text-sm font-medium">
															{validation.message}
														</p>
													</div>
												);
											}
											return null;
										})()}
								</CardContent>
							</Card>
						)}

						{/* Address Step — only rendered when not skipped */}
						{!skipAddressStep && currentStep === addressStep && (
							<Card className={stepCardClassName}>
								<CardHeader>
									<CardTitle className="flex items-center gap-2">
										<MapPin className="h-5 w-5" />
										Delivery Address
									</CardTitle>
									<CardDescription>
										Choose or add a delivery address for
										your order
									</CardDescription>
								</CardHeader>
								<CardContent className="space-y-4">
									{/* Mixed-cart note: digital items delivered by email */}
									{mixedCart && (
										<Alert className="border-blue-200 bg-blue-50 text-blue-900">
											<Mail className="h-4 w-4 text-blue-600" />
											<AlertDescription>
												Digital items will be delivered
												to your email after payment.
											</AlertDescription>
										</Alert>
									)}
									<AddressStep />
								</CardContent>
							</Card>
						)}

						{/* Review Step (includes order summary and payment) */}
						{currentStep === reviewStep && (
							<Card className={stepCardClassName}>
								<CardHeader>
									<CardTitle className="flex items-center gap-2">
										<CreditCard className="h-5 w-5" />
										Review & Pay
									</CardTitle>
									<CardDescription>
										Review your order and complete payment
									</CardDescription>
								</CardHeader>
								<CardContent className="space-y-6">
									{/* All-digital cart: email delivery notice */}
									{allDigital && (
										<Alert className="border-blue-200 bg-blue-50 text-blue-900">
											<Mail className="h-4 w-4 text-blue-600" />
											<AlertDescription>
												Your digital items will be
												delivered to your email after
												payment.
											</AlertDescription>
										</Alert>
									)}

									{/* Selected Address Summary (only for carts with physical items) */}
									{!skipAddressStep && address && (
										<div className="space-y-3">
											<div className="rounded-xl border border-border/60 bg-card/90 p-4 text-card-foreground shadow-sm">
												<div className="flex items-center justify-between mb-2">
													<h4 className="font-medium">
														Delivering to:
													</h4>
													<Button
														variant="outline"
														size="sm"
														onClick={() =>
															setCurrentStep(
																addressStep,
															)
														}
													>
														Change
													</Button>
												</div>
												<p className="text-sm">
													{address.street1}
													{address.street2 &&
														`, ${address.street2}`}
												</p>
												<p className="text-sm text-card-foreground/75">
													{address.city},{" "}
													{address.state} -{" "}
													{address.postalCode}
												</p>
												{address.phonenumber && (
													<p className="text-sm text-card-foreground/70">
														Phone:{" "}
														{address.phonenumber}
													</p>
												)}
											</div>

											{orderPreviewError && (
												<Alert className="border-orange-200 bg-orange-50 text-orange-900">
													<AlertCircle className="h-4 w-4 text-orange-600" />
													<AlertDescription className="space-y-3">
														<div>
															<p className="font-medium">
																Delivery is not
																available for
																this location
															</p>
															<p className="mt-1 text-sm text-orange-800">
																{
																	orderPreviewError
																}
															</p>
														</div>
														<div>
															<Button
																type="button"
																variant="outline"
																size="sm"
																onClick={() =>
																	setCurrentStep(
																		addressStep,
																	)
																}
																className="border-orange-300 bg-white text-orange-900 hover:bg-orange-100"
															>
																Change delivery
																location
															</Button>
														</div>
													</AlertDescription>
												</Alert>
											)}
										</div>
									)}

									{/* Minimum Order Validation Message */}
									{orderPreview &&
										(() => {
											const validation =
												validateMinimumOrder(
													orderPreview.netOrderTotal,
												);
											if (!validation.isValid) {
												return (
													<div className="p-4 bg-destructive/10 text-destructive rounded-lg flex items-start gap-2">
														<AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
														<p className="text-sm font-medium">
															{validation.message}
														</p>
													</div>
												);
											}
											return null;
										})()}

									{/* Payment Section */}
									<PaymentStep
										orderPreview={orderPreview}
										onPlaceOrder={handlePlaceOrder}
										onBeforeExternalPayment={
											isInSider ? onClose : undefined
										}
										isLoading={isProcessingOrder}
									/>
								</CardContent>
							</Card>
						)}

						{/* Navigation */}
						<div className="flex justify-between pb-5">
							<Button
								variant="outline"
								onClick={
									currentStep === minStep || currentStep === cartStep
										? () => {
												if (typeof window !== "undefined") {
													window.location.href = shopPath;
												}
											}
										: handlePreviousStep
								}
							>
								<ArrowLeft className="mr-2 h-4 w-4" />
								{currentStep === minStep || currentStep === cartStep
									? "Continue Shopping"
									: "Previous"}
							</Button>

							{currentStep < reviewStep && (
								<Button
									onClick={handleNextStep}
									disabled={!canProceedToNext}
								>
									{currentStep === cartStep
										? "Proceed to Checkout"
										: "Next"}
									<ArrowRight className="ml-2 h-4 w-4" />
								</Button>
							)}
						</div>
					</div>

					{/* Sidebar - Order Summary (only show when not on cart step) */}
					{currentStep !== cartStep && currentStep !== minStep && (
						<div
							className={
								isInSider ? "order-first mb-6" : "lg:col-span-1"
							}
						>
							<div className={isInSider ? "" : "sticky top-4"}>
								<OrderSummaryPreview
									orderItems={orderItems}
									appliedCoupon={appliedCoupon}
									onApplyCoupon={setAppliedCoupon}
									onOrderPreviewChange={setOrderPreview}
									customerPostalCode={address?.postalCode}
									onPreviewErrorChange={setOrderPreviewError}
									compact={true}
									onChangeDeliveryLocation={() =>
										!skipAddressStep &&
										setCurrentStep(addressStep)
									}
								/>
							</div>
						</div>
					)}
				</div>
			</div>
		</div>
	);
}
