"use client";
import * as React from "react";
import { useState } from "react";
import { Button } from "../ui/button";
import { Separator } from "../ui/separator";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { IndianStateSelect } from "../shared/indian-state-select";
import { Trash2, Plus, Minus, Tag } from "lucide-react";
import Image from "next/image";
import { formatCurrency } from "../lib/product-utils";

// Types
interface IOnlineOrderAddressForm {
	phonenumber: string;
	street1: string;
	street2: string;
	landmark: string;
	city: string;
	state: string;
	postalCode: string;
	customerName?: string;
	customerEmail?: string;
}

interface IOnlineOrderPreview {
	orderItems?: Array<{
		product: {
			id: number;
			name: string;
			images?: Array<{ mediaAsset?: { url: string } }>;
		};
		selectedVariation?: {
			id: number;
			name: string;
		};
		quantity: number;
		itemTaxableAmount?: number;
		itemTotal?: number;
		itemTax?: number;
	}>;
	grossProductTotal?: number;
	taxTotal?: number;
	netOrderTotal?: number;
	deliveryCharge?: number;
	discountDetails?: {
		isApplicable: boolean;
		discount?: number;
		reason?: string;
	};
}

interface OrderSummaryProps {
	preview?: IOnlineOrderPreview;
	onRemoveItem: (productId: number, variantId?: number) => void;
	onUpdateQuantity: (
		productId: number,
		variantId: number | undefined,
		newQuantity: number,
	) => void;
	onPlaceOrder: (
		addressData: IOnlineOrderAddressForm,
		couponCode?: string,
	) => void;
	isLoading?: boolean;
	isPreviewError?: boolean;
	onRetryPreview?: () => void;
	couponCode: string;
	onChangeCouponCode: (code: string) => void;
}

export default function OrderSummary({
	preview,
	onRemoveItem,
	onUpdateQuantity,
	onPlaceOrder,
	isLoading = false,
	isPreviewError = false,
	onRetryPreview,
	couponCode,
	onChangeCouponCode,
}: OrderSummaryProps) {
	const [address, setAddress] = useState<IOnlineOrderAddressForm>({
		phonenumber: "",
		street1: "",
		street2: "",
		landmark: "",
		city: "",
		state: "",
		postalCode: "",
		customerName: "",
		customerEmail: "",
	});
	const [errors, setErrors] = useState<Partial<IOnlineOrderAddressForm>>({});

	const validateAddress = (): boolean => {
		const newErrors: Partial<IOnlineOrderAddressForm> = {};

		if (!address.phonenumber || !/^\d{10,15}$/.test(address.phonenumber)) {
			newErrors.phonenumber = "Phone number must be 10-15 digits";
		}
		if (!address.customerName || address.customerName.trim().length < 2) {
			newErrors.customerName = "Full name required";
		}
		if (
			address.customerEmail &&
			address.customerEmail.trim() &&
			!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.customerEmail)
		) {
			newErrors.customerEmail = "Valid email address required";
		}
		if (!address.street1) {
			newErrors.street1 = "Street address required";
		}
		if (!address.city) {
			newErrors.city = "City required";
		}
		if (!address.state) {
			newErrors.state = "State required";
		}
		if (!address.postalCode) {
			newErrors.postalCode = "Postal code required";
		}

		setErrors(newErrors);
		return Object.keys(newErrors).length === 0;
	};

	const handlePlaceOrder = () => {
		if (validateAddress()) {
			onPlaceOrder(address, couponCode || undefined);
		}
	};

	if (!preview || !preview.orderItems?.length) {
		return (
			<div className="w-full bg-white border-l border-gray-200 flex flex-col h-screen">
				<div className="p-4 border-b border-gray-200">
					<h2 className="text-lg font-semibold text-gray-900">Order Summary</h2>
				</div>
				<div className="flex-1 flex items-center justify-center p-4">
					<div className="text-center">
						<div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
							<svg
								className="w-8 h-8 text-gray-400"
								fill="none"
								stroke="currentColor"
								viewBox="0 0 24 24"
							>
								<path
									strokeLinecap="round"
									strokeLinejoin="round"
									strokeWidth={2}
									d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
								/>
							</svg>
						</div>
						<h3 className="text-base font-medium text-gray-900 mb-2">
							Your cart is empty
						</h3>
						<p className="text-sm text-gray-500">Add items to continue</p>
					</div>
				</div>
			</div>
		);
	}

	const {
		orderItems = [],
		grossProductTotal = 0,
		taxTotal = 0,
		netOrderTotal = 0,
		deliveryCharge = 0,
		discountDetails,
	} = preview as any;

	return (
		<div className="w-full bg-white border-l border-gray-200 flex flex-col h-[calc(100vh-80px)]">
			{/* Header */}
			<div className="p-4 border-b border-gray-200">
				<h2 className="text-lg font-semibold text-gray-900">Order Summary</h2>
			</div>

			{/* Scrollable Content */}
			<div className="flex-1 overflow-y-auto">
				{/* Order Items */}
				<div className="p-4 space-y-3">
					{orderItems.map((item: any) => {
						const itemKey = `${item.product.id}-${
							item.selectedVariation?.id || "no-variant"
						}`;
						const productImage =
							item.product.images?.[0]?.mediaAsset?.smallUrl ||
							item.product.images?.[0]?.mediaAsset?.url ||
							"/images/image_placeholder.png";
						const quantity = Number(item.quantity) || 0;
						const taxable = Number(
							item.itemTaxableAmount ?? item.itemTotal ?? 0,
						);
						const tax = Number(item.itemTax ?? 0);
						const unitPrice = quantity > 0 ? taxable / quantity : 0;
						const lineTotal = taxable + tax;

						return (
							<div
								key={itemKey}
								className="flex items-start gap-3 p-3 border border-gray-200 rounded-lg"
							>
								{/* Image */}
								<div className="w-16 h-16 flex-shrink-0 bg-gray-100 rounded overflow-hidden">
									<Image
										src={productImage}
										alt={item.product.name}
										width={400}
										height={400}
										className="w-full h-full object-cover"
									/>
								</div>

								{/* Details */}
								<div className="flex-1 min-w-0">
									<h4 className="text-sm font-medium text-gray-900 line-clamp-2">
										{item.product.name}
									</h4>
									{item.selectedVariation && (
										<p className="text-xs text-gray-500 mt-0.5">
											{item.selectedVariation.name}
										</p>
									)}
									<div className="flex items-center gap-2 mt-2">
										<div className="flex items-center border border-gray-200 rounded">
											<button
												onClick={() =>
													onUpdateQuantity(
														item.product.id,
														item.selectedVariation?.id,
														item.quantity - 1,
													)
												}
												className="p-1 hover:bg-gray-100"
											>
												<Minus className="w-3 h-3" />
											</button>
											<span className="px-2 text-sm font-medium">
												{item.quantity}
											</span>
											<button
												onClick={() =>
													onUpdateQuantity(
														item.product.id,
														item.selectedVariation?.id,
														item.quantity + 1,
													)
												}
												className="p-1 hover:bg-gray-100"
											>
												<Plus className="w-3 h-3" />
											</button>
										</div>
										<span className="text-sm text-gray-600">
											{formatCurrency(unitPrice)}
										</span>
									</div>
								</div>

								{/* Total & Remove */}
								<div className="flex flex-col items-end gap-2">
									<span className="text-sm font-semibold text-gray-900">
										{formatCurrency(lineTotal)}
									</span>
									<button
										onClick={() =>
											onRemoveItem(item.product.id, item.selectedVariation?.id)
										}
										className="text-red-600 hover:text-red-700"
									>
										<Trash2 className="w-4 h-4" />
									</button>
								</div>
							</div>
						);
					})}
				</div>

				<Separator />

				{/* Delivery Address */}
				<div className="p-4 space-y-4">
					<h3 className="text-sm font-semibold text-gray-900">
						Contact & Delivery Details
					</h3>
					<div className="space-y-3">
						<div>
							<Label htmlFor="phone" className="mb-1 text-xs text-gray-700">
								Phone Number <span className="text-red-500">*</span>
							</Label>
							<Input
								id="phone"
								type="tel"
								inputMode="numeric"
								maxLength={15}
								placeholder="Mobile number"
								value={address.phonenumber}
								onChange={(e) =>
									setAddress({
										...address,
										phonenumber: e.target.value.replace(/\D/g, '').slice(0, 15),
									})
								}
								className={`h-10 ${errors.phonenumber ? "border-red-500" : ""}`}
							/>
							{errors.phonenumber && (
								<p className="text-xs text-red-600 mt-1">
									{errors.phonenumber}
								</p>
							)}
						</div>
						<div>
							<Label
								htmlFor="customerName"
								className="mb-1 text-xs text-gray-700"
							>
								Full Name <span className="text-red-500">*</span>
							</Label>
							<Input
								id="customerName"
								type="text"
								placeholder="Enter your full name"
								value={address.customerName}
								onChange={(e) =>
									setAddress({
										...address,
										customerName: e.target.value,
									})
								}
								className={`h-10 ${
									errors.customerName ? "border-red-500" : ""
								}`}
							/>
							{errors.customerName && (
								<p className="text-xs text-red-600 mt-1">
									{errors.customerName}
								</p>
							)}
						</div>
						<div>
							<Label
								htmlFor="customerEmail"
								className="mb-1 text-xs text-gray-700"
							>
								Email Address (Optional)
							</Label>
							<Input
								id="customerEmail"
								type="email"
								inputMode="email"
								placeholder="your.email@example.com (optional)"
								value={address.customerEmail}
								onChange={(e) =>
									setAddress({
										...address,
										customerEmail: e.target.value,
									})
								}
								className={`h-10 ${
									errors.customerEmail ? "border-red-500" : ""
								}`}
							/>
							{errors.customerEmail && (
								<p className="text-xs text-red-600 mt-1">
									{errors.customerEmail}
								</p>
							)}
						</div>
						<div>
							<Label htmlFor="street1" className="mb-1 text-xs text-gray-700">
								Street Address <span className="text-red-500">*</span>
							</Label>
							<Input
								id="street1"
								placeholder="House/Flat no, Building name"
								value={address.street1}
								onChange={(e) =>
									setAddress({
										...address,
										street1: e.target.value,
									})
								}
								className={`h-10 ${errors.street1 ? "border-red-500" : ""}`}
							/>
							{errors.street1 && (
								<p className="text-xs text-red-600 mt-1">{errors.street1}</p>
							)}
						</div>
						<div>
							<Label htmlFor="street2" className="mb-1 text-xs text-gray-700">
								Area/Locality
							</Label>
							<Input
								id="street2"
								placeholder="Area, street, sector"
								value={address.street2}
								onChange={(e) =>
									setAddress({
										...address,
										street2: e.target.value,
									})
								}
								className="h-10"
							/>
						</div>
						<div>
							<Label htmlFor="landmark" className="mb-1 text-xs text-gray-700">
								Landmark
							</Label>
							<Input
								id="landmark"
								placeholder="Nearby landmark (optional)"
								value={address.landmark}
								onChange={(e) =>
									setAddress({
										...address,
										landmark: e.target.value,
									})
								}
								className="h-10"
							/>
						</div>
						<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
							<div>
								<Label htmlFor="city" className="mb-1 text-xs text-gray-700">
									City <span className="text-red-500">*</span>
								</Label>
								<Input
									id="city"
									placeholder="City"
									value={address.city}
									onChange={(e) =>
										setAddress({
											...address,
											city: e.target.value,
										})
									}
									className={`h-10 ${errors.city ? "border-red-500" : ""}`}
								/>
								{errors.city && (
									<p className="text-xs text-red-600 mt-1">{errors.city}</p>
								)}
							</div>
							<div>
								<Label htmlFor="state" className="mb-1 text-xs text-gray-700">
									State <span className="text-red-500">*</span>
								</Label>
								<IndianStateSelect
									id="state"
									value={address.state}
									onValueChange={(value) =>
										setAddress({
											...address,
											state: value,
										})
									}
									triggerClassName={`h-10 ${errors.state ? "border-red-500" : ""}`}
								/>
								{errors.state && (
									<p className="text-xs text-red-600 mt-1">{errors.state}</p>
								)}
							</div>
						</div>
						<div>
							<Label
								htmlFor="postalCode"
								className="mb-1 text-xs text-gray-700"
							>
								Postal Code <span className="text-red-500">*</span>
							</Label>
							<Input
								id="postalCode"
								type="tel"
								inputMode="numeric"
								maxLength={6}
								placeholder="6-digit PIN code"
								value={address.postalCode}
								onChange={(e) =>
									setAddress({
										...address,
										postalCode: e.target.value,
									})
								}
								className={`h-10 ${errors.postalCode ? "border-red-500" : ""}`}
							/>
							{errors.postalCode && (
								<p className="text-xs text-red-600 mt-1">{errors.postalCode}</p>
							)}
						</div>
					</div>
				</div>

				<Separator />

				{/* Coupon Code */}
				<div className="p-4">
					<Label
						htmlFor="coupon"
						className="mb-1 flex items-center gap-1 text-xs text-gray-700"
					>
						<Tag className="w-4 h-4" />
						Coupon Code
					</Label>
					<div className="flex gap-2 mt-2">
						<Input
							id="coupon"
							placeholder="Enter coupon code"
							value={couponCode}
							onChange={(e) => onChangeCouponCode(e.target.value)}
							className="h-10"
						/>
						<Button variant="outline" size="sm" disabled={!couponCode.trim()}>
							Apply
						</Button>
					</div>
					{discountDetails?.isApplicable && (
						<p className="text-xs text-primary mt-1">
							Coupon applied! You saved{" "}
							{formatCurrency(Number(discountDetails.discount || 0))}
						</p>
					)}
					{discountDetails?.reason && !discountDetails.isApplicable && (
						<p className="text-xs text-red-600 mt-1">
							{discountDetails.reason}
						</p>
					)}
				</div>

				<Separator />

				{/* Price Breakdown */}
				<div className="p-4 space-y-2">
					<div className="flex justify-between text-sm">
						<span className="text-gray-600">Subtotal</span>
						<span className="text-gray-900">
							{formatCurrency(Number(grossProductTotal || 0))}
						</span>
					</div>
					{discountDetails?.isApplicable &&
						Number(discountDetails.discount || 0) > 0 && (
							<div className="flex justify-between text-sm text-primary">
								<span>Discount</span>
								<span>
									-{formatCurrency(Number(discountDetails.discount || 0))}
								</span>
							</div>
						)}
					<div className="flex justify-between text-sm">
						<span className="text-gray-600">Delivery Charge</span>
						<span className="text-gray-900">
							{formatCurrency(Number(deliveryCharge || 0))}
						</span>
					</div>
					{Number(taxTotal || 0) > 0 && (
						<div className="flex justify-between text-sm">
							<span className="text-gray-600">Tax</span>
							<span className="text-gray-900">
								{formatCurrency(Number(taxTotal || 0))}
							</span>
						</div>
					)}
					<Separator />
					<div className="flex justify-between text-base font-semibold">
						<span>Total</span>
						<span>{formatCurrency(Number(netOrderTotal || 0))}</span>
					</div>
				</div>
			</div>

			{/* Place Order Button */}
			<div className="p-4 border-t border-gray-200">
				<Button
					onClick={handlePlaceOrder}
					disabled={isLoading || isPreviewError}
					className="w-full h-12 bg-primary hover:bg-primary text-white font-semibold"
				>
					{isLoading
						? "Placing Order..."
						: `Place Order (${formatCurrency(Number(netOrderTotal || 0))})`}
				</Button>
				{isPreviewError && onRetryPreview && (
					<Button
						onClick={onRetryPreview}
						variant="outline"
						className="w-full mt-2"
					>
						Retry Loading
					</Button>
				)}
			</div>
		</div>
	);
}
