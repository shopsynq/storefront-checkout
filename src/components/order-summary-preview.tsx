"use client"

import React, { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "../ui/card"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { Separator } from "../ui/separator"
import { Badge } from "../ui/badge"
import { Alert, AlertDescription } from "../ui/alert"
import { toast } from "sonner"
import {
	Loader2,
	ShoppingCart,
	Tag,
	Truck,
	Calculator,
	AlertCircle,
	CheckCircle,
	X,
	Minus,
	Plus,
	Trash2,
} from "lucide-react"
import { useCheckout } from "../providers/CheckoutProvider"
import { useCart } from "@shopsynq/storefront-sdk/react"
import { couponSchema, CouponFormData } from "../lib/validators/checkout"
import type { OrderPreview, PreviewOrderItem } from "../types"
import type { ProductCustomization } from "../lib/customization"
import { useOrderPreview } from "../hooks/useCheckoutQueries"
import { useOrderItemImages } from "../hooks/useOrderItemImage"

type PreviewLineItem = PreviewOrderItem & { customization?: ProductCustomization }
type OrderPreviewWithTax = OrderPreview & {
	taxBreakdown?: { cgst?: number; sgst?: number; igst?: number; totalTax?: number } | null
}

interface OrderItem {
	id: number
	quantity: number
	variantId?: number
	customization?: ProductCustomization
}

interface OrderSummaryPreviewProps {
	orderItems: OrderItem[]
	onOrderPreviewChange?: (preview: OrderPreview | null) => void
	onPreviewErrorChange?: (message: string | null) => void
	compact?: boolean
	embedded?: boolean
	appliedCoupon: string
	onApplyCoupon: (code: string) => void
	customerPostalCode?: string
	onChangeDeliveryLocation?: () => void
}

export function OrderSummaryPreview({
	orderItems,
	onOrderPreviewChange,
	onPreviewErrorChange,
	compact = false,
	embedded = false,
	appliedCoupon,
	onApplyCoupon,
	customerPostalCode,
	onChangeDeliveryLocation,
}: OrderSummaryPreviewProps) {
	const { address, paymentMethod, extensibility } = useCheckout()
	const { increment, decrement, removeFromCart } = useCart()
	const { getImage } = useOrderItemImages()

	const couponForm = useForm<CouponFormData>({
		resolver: zodResolver(couponSchema),
		defaultValues: {
			couponCode: "",
		},
	})

	const {
		data: previewData,
		isFetching,
		error,
		refetch,
	} = useOrderPreview({
		orderItems: orderItems.map((i) => ({
			id: i.id,
			variantId: i.variantId ?? undefined,
			quantity: i.quantity,
			customization: i.customization || undefined,
		})),
		couponCode: appliedCoupon || undefined,
		customerPostalCode,
		address: address || undefined,
		paymentMethod: paymentMethod || undefined,
		enabled: orderItems.length > 0,
	})

	const [orderPreview, setOrderPreview] = useState<OrderPreview | null>(null)

	const getPreviewErrorMessage = (queryError: unknown) => {
		if (!queryError) {
			return "Failed to load order preview"
		}

		if (typeof queryError === "string") {
			return queryError
		}

		if (queryError instanceof Error && queryError.message) {
			return queryError.message
		}

		if (typeof queryError === "object") {
			const errorWithMessage = queryError as {
				message?: string | string[]
				data?: {
					message?: string | string[]
				}
				response?: {
					data?: {
						message?: string | string[]
						data?: {
							message?: string | string[]
						}
					}
				}
			}

			const nestedMessage =
				errorWithMessage.response?.data?.data?.message ||
				errorWithMessage.response?.data?.message ||
				errorWithMessage.data?.message ||
				errorWithMessage.message

			if (Array.isArray(nestedMessage)) {
				return nestedMessage[0] || "Failed to load order preview"
			}

			if (typeof nestedMessage === "string" && nestedMessage.trim()) {
				return nestedMessage
			}
		}

		return "Failed to load order preview"
	}

	useEffect(() => {
		if (previewData) {
			setOrderPreview(previewData)
			onOrderPreviewChange?.(previewData)
			onPreviewErrorChange?.(null)
		} else if (error) {
			setOrderPreview(null)
			onOrderPreviewChange?.(null)
			onPreviewErrorChange?.(getPreviewErrorMessage(error))
		} else {
			onPreviewErrorChange?.(null)
		}
	}, [previewData, error, onOrderPreviewChange, onPreviewErrorChange])

	const handleApplyCoupon = (data: CouponFormData) => {
		if (!data.couponCode?.trim()) {
			toast.error("Please enter a coupon code")
			return
		}
		onApplyCoupon(data.couponCode)
	}

	const formatCurrency = (amount: number) => {
		return new Intl.NumberFormat("en-IN", {
			style: "currency",
			currency: "INR",
		}).format(amount)
	}

	const hasOutOfStockItems =
		orderPreview?.orderItems.some((item) => item.isOutOfStock) || false
	const appliedDiscountLabel =
		orderPreview?.discountDetails.source === "CUSTOMER"
			? "Customer discount"
			: `Coupon "${orderPreview?.discountDetails.couponCode}"`

	if (orderItems.length === 0) {
		return (
			<Card className="border-border/50 bg-card/95 shadow-sm">
				<CardContent className="flex flex-col items-center justify-center py-8">
					<ShoppingCart className="h-12 w-12 text-muted-foreground mb-4" />
					<h3 className="text-lg font-medium mb-2">No items in cart</h3>
					<p className="text-muted-foreground text-center text-sm">
						Add some items to your cart to see the order summary
					</p>
				</CardContent>
			</Card>
		)
	}

	return (
		<Card
			className={
				embedded
					? "border-0 bg-transparent shadow-none"
					: "border-border/50 bg-card/95 shadow-sm"
			}
		>
			{embedded ? (
				<div className="px-0 pb-2">
					<div className="flex items-center gap-2 font-semibold text-base">
						<Calculator className="h-4 w-4" />
						Order Summary
					</div>
					{!compact && (
						<p className="text-sm text-muted-foreground mt-1">
							Review your order details and pricing
						</p>
					)}
				</div>
			) : (
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Calculator className="h-5 w-5" />
						Order Summary
					</CardTitle>
					{!compact && (
						<CardDescription>
							Review your order details and pricing
						</CardDescription>
					)}
				</CardHeader>
			)}
			<CardContent className={embedded ? "space-y-6 px-0 pb-0" : "space-y-6"}>
				{isFetching ? (
					<div className="flex items-center justify-center py-8">
						<Loader2 className="h-6 w-6 animate-spin" />
						<span className="ml-2 text-sm">Calculating order total...</span>
					</div>
				) : previewData && orderPreview ? (
					<>
						{/* Order Items */}
						{!compact && (
							<div className="space-y-3">
								<h4 className="font-medium text-sm">
									Items ({orderPreview?.orderItems.length})
								</h4>
								{orderPreview?.orderItems.map(
									(item: PreviewLineItem, index: number) => (
										<div
											key={index}
											className="flex items-start gap-3 rounded-xl p-3 text-sm"
										>
											<img
												src={getImage(item as Parameters<typeof getImage>[0])}
												alt={item.product.name}
												width={400}
												height={400}
												className="w-14 h-14 object-cover rounded-lg border flex-shrink-0"
											/>
											<div className="flex-1 min-w-0">
												<div className="flex items-start justify-between">
													<div>
														<h5 className="font-medium line-clamp-2">
															{item.product.name}
														</h5>
														{item.selectedVariation && (
															<p className="text-xs text-muted-foreground">
																{item.selectedVariation.values
																	.map((v: any) => v.value)
																	.join(", ")}
															</p>
														)}
														{item.customization?.note ? (
															<p className="text-xs text-muted-foreground mt-1">
																{item.customization.note}
															</p>
														) : null}
														{extensibility.renderOrderLineExtra?.(item)}
														{item.customization?.referenceImages?.length ? (
															<p className="mt-1 text-xs text-muted-foreground">
																{item.customization.referenceImages.length}{" "}
																reference image(s)
															</p>
														) : null}
														<div className="flex items-center gap-2 mt-1.5">
															<Button
																type="button"
																variant="outline"
																size="icon"
																className="h-6 w-6"
																onClick={() =>
																	item.quantity === 1
																		? removeFromCart(
																				item.product.id,
																				item.selectedVariation?.id,
																			)
																		: decrement(
																				item.product.id,
																				item.selectedVariation?.id,
																			)
																}
															>
																{item.quantity === 1 ? (
																	<Trash2 className="h-3 w-3" />
																) : (
																	<Minus className="h-3 w-3" />
																)}
															</Button>
															<span className="text-xs w-4 text-center">
																{item.quantity}
															</span>
															<Button
																type="button"
																variant="outline"
																size="icon"
																className="h-6 w-6"
																onClick={() =>
																	increment(
																		item.product.id,
																		item.selectedVariation?.id,
																	)
																}
																disabled={item.isOutOfStock}
															>
																<Plus className="h-3 w-3" />
															</Button>
														</div>
													</div>
													<div className="text-right">
														<p className="font-medium">
															{formatCurrency(item.itemTotal)}
														</p>
														{item.itemTax > 0 && (
															<p className="text-xs text-muted-foreground">
																+{formatCurrency(item.itemTax)} tax
															</p>
														)}
													</div>
												</div>
												{item.isOutOfStock && (
													<div className="flex items-center gap-1 mt-2">
														<AlertCircle className="h-4 w-4 text-red-500" />
														<span className="text-xs text-red-500">
															Out of stock
														</span>
													</div>
												)}
											</div>
										</div>
									),
								)}
							</div>
						)}

						{/* Out of Stock Warning */}
						{hasOutOfStockItems && (
							<div className="rounded-lg border border-red-300/40 bg-red-50/80 p-3">
								<div className="flex items-center gap-2">
									<AlertCircle className="h-4 w-4 text-red-600" />
									<span className="text-sm font-medium text-red-600">
										Some items are out of stock
									</span>
								</div>
								<p className="text-xs text-red-600 mt-1">
									Please remove out of stock items to continue
								</p>
							</div>
						)}

						{/* Coupon Section - Only show in non-compact view */}
						{!compact && (
							<div className="space-y-3">
								<h4 className="font-medium text-sm flex items-center gap-2">
									<Tag className="h-4 w-4" />
									Apply Coupon
								</h4>

								{orderPreview?.discountDetails.isApplicable ? (
									<div className="flex items-center justify-between rounded-lg border border-green-300/40 bg-green-50/80 p-3">
										<div className="flex items-center gap-2">
											<CheckCircle className="h-4 w-4 text-green-600" />
											<div>
												<p className="text-sm font-medium text-green-600">
													{appliedDiscountLabel} applied
												</p>
												<p className="text-xs text-green-600">
													You saved{" "}
													{formatCurrency(
														orderPreview?.discountDetails.discount,
													)}
												</p>
											</div>
										</div>
										{(orderPreview.discountDetails.source === "COUPON" ||
											appliedCoupon) && (
											<Button
												variant="ghost"
												size="sm"
												onClick={() => onApplyCoupon("")}
											>
												<X className="h-4 w-4" />
											</Button>
										)}
									</div>
								) : appliedCoupon ? (
									<div className="flex items-center justify-between rounded-lg border border-red-300/40 bg-red-50/80 p-3">
										<div className="flex items-center gap-2">
											<AlertCircle className="h-4 w-4 text-red-600" />
											<div>
												<p className="text-sm font-medium text-red-600">
													Coupon not applicable
												</p>
												{orderPreview?.discountDetails.reason && (
													<p className="text-xs text-red-600">
														{orderPreview?.discountDetails.reason}
													</p>
												)}
											</div>
										</div>
										<Button
											variant="ghost"
											size="sm"
											onClick={() => onApplyCoupon("")}
										>
											<X className="h-4 w-4" />
										</Button>
									</div>
								) : (
									<form
										onSubmit={couponForm.handleSubmit(handleApplyCoupon)}
										className="flex gap-2"
									>
										<Input
											placeholder="Enter coupon code"
											className="text-sm"
											{...couponForm.register("couponCode")}
										/>
										<Button type="submit" variant="outline" size="sm">
											Apply
										</Button>
									</form>
								)}
							</div>
						)}

						{!compact && <Separator />}

						{/* Price Breakdown */}
						<div className="space-y-2 text-sm">
							<div className="flex justify-between">
								<span className="text-muted-foreground">Subtotal</span>
								<span className="font-medium">
									{formatCurrency(orderPreview?.grossProductTotal || 0)}
								</span>
							</div>

							{(orderPreview?.deliveryCharge || 0) > 0 && (
								<div className="flex justify-between">
									<span className="text-muted-foreground flex items-center gap-1">
										<Truck className="h-3 w-3" />
										Delivery charge
									</span>
									<span className="font-medium">
										{formatCurrency(orderPreview?.deliveryCharge || 0)}
									</span>
								</div>
							)}

							{(orderPreview?.taxTotal || 0) > 0 &&
								(() => {
									const tb = (orderPreview as OrderPreviewWithTax | null)?.taxBreakdown
									const hasGSTBreakdown =
										tb &&
										((tb.cgst != null && tb.cgst > 0) ||
											(tb.sgst != null && tb.sgst > 0) ||
											(tb.igst != null && tb.igst > 0))

									if (hasGSTBreakdown) {
										return (
											<>
												{tb.cgst != null && tb.cgst > 0 && (
													<div className="flex justify-between">
														<span className="text-muted-foreground">CGST</span>
														<span className="font-medium">
															{formatCurrency(tb.cgst)}
														</span>
													</div>
												)}
												{tb.sgst != null && tb.sgst > 0 && (
													<div className="flex justify-between">
														<span className="text-muted-foreground">SGST</span>
														<span className="font-medium">
															{formatCurrency(tb.sgst)}
														</span>
													</div>
												)}
												{tb.igst != null && tb.igst > 0 && (
													<div className="flex justify-between">
														<span className="text-muted-foreground">IGST</span>
														<span className="font-medium">
															{formatCurrency(tb.igst)}
														</span>
													</div>
												)}
											</>
										)
									}

									return (
										<div className="flex justify-between">
											<span className="text-muted-foreground">Tax</span>
											<span className="font-medium">
												{formatCurrency(orderPreview?.taxTotal || 0)}
											</span>
										</div>
									)
								})()}

							{orderPreview?.discountDetails.isApplicable && (
								<div className="flex justify-between text-green-600">
									<span>
										{orderPreview.discountDetails.source === "CUSTOMER"
											? "Customer discount"
											: `Discount (${orderPreview.discountDetails.couponCode})`}
									</span>
									<span>
										-
										{formatCurrency(
											orderPreview?.discountDetails.discount || 0,
										)}
									</span>
								</div>
							)}

							<Separator />

							<div className="flex justify-between font-semibold text-base">
								<span>Total</span>
								<span>{formatCurrency(orderPreview?.netOrderTotal || 0)}</span>
							</div>
						</div>

						{/* Delivery Info */}
						{(orderPreview?.deliveryCharge || 0) === 0 &&
							(orderPreview?.grossProductTotal || 0) > 0 && (
								<div className="rounded-lg border p-3" style={{ backgroundColor: 'var(--primary)', color: '#ffffff' }}>
									<div className="flex items-center gap-2">
										<CheckCircle className="h-4 w-4" />
										<span className="text-sm font-medium">
											Free delivery on this order!
										</span>
									</div>
								</div>
							)}
						{(orderPreview?.deliveryCharge || 0) > 0 &&
							orderPreview?.hasFreeShippingItems && (
								<div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-emerald-900">
									<div className="flex items-center gap-2">
										<CheckCircle className="h-4 w-4 text-emerald-600" />
										<span className="text-sm font-medium">
											Some items in your cart ship free. Delivery applies to the remaining items.
										</span>
									</div>
								</div>
							)}
					</>
				) : error && !compact ? (
					<div className="space-y-3 py-2">
						<Alert className="border-orange-200 bg-orange-50 text-orange-900">
							<AlertCircle className="h-4 w-4 text-orange-600" />
							<AlertDescription className="space-y-3">
								<div>
									<p className="font-medium">
										Delivery is not available for this location
									</p>
									<p className="mt-1 text-sm text-orange-800">
										{getPreviewErrorMessage(error)}
									</p>
								</div>
								<div className="flex flex-wrap gap-2">
									{onChangeDeliveryLocation && (
										<Button
											type="button"
											variant="outline"
											size="sm"
											onClick={onChangeDeliveryLocation}
											className="border-orange-300 bg-white text-orange-900 hover:bg-orange-100"
										>
											Change delivery location
										</Button>
									)}
									<Button
										type="button"
										variant="ghost"
										size="sm"
										onClick={() => refetch()}
										className="text-orange-900 hover:bg-orange-100"
									>
										Retry
									</Button>
								</div>
							</AlertDescription>
						</Alert>
					</div>
				) : null}
			</CardContent>
		</Card>
	)
}
