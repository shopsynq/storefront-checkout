"use client";

import React, { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Card } from "../ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { toast } from "sonner";
import { MapPin, Loader2 } from "lucide-react";
import { useCheckout } from "../providers/CheckoutProvider";
import { addressSchema, AddressFormData } from "../lib/validators/checkout";
import type { AddressDto, Address } from "../types";
import { AddressManagement } from "./address-management";
import { useAuth, useShopsynqClient } from "@shopsynq/storefront-sdk/react";
import { IndianStateSelect } from "../shared/indian-state-select";
import { shopsynqRequest } from "../lib/sdk-request";

const AddressForm = ({
	register,
	handleSubmit,
	onSubmit,
	errors,
	isLoading,
	onUseCurrentLocation,
	isLocating,
	locationMessage,
	stateValue,
	onStateChange,
}: {
	register: any;
	handleSubmit: any;
	onSubmit: any;
	errors: any;
	isLoading: boolean;
	onUseCurrentLocation: () => void;
	isLocating: boolean;
	locationMessage?: string | null;
	stateValue?: string;
	onStateChange: (value: string) => void;
}) => (
	<form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
		<div className="rounded-lg border bg-muted/40 p-3 space-y-2">
			<div className="flex items-center justify-between gap-3">
				<div className="text-sm">
					<p className="font-medium">Use current location</p>
					<p className="text-muted-foreground text-xs">
						We&apos;ll auto-fill your address using your device
						location.
					</p>
				</div>
				<Button
					type="button"
					variant="outline"
					size="sm"
					onClick={onUseCurrentLocation}
					disabled={isLocating}
				>
					{isLocating ? (
						<>
							<Loader2 className="mr-2 h-4 w-4 animate-spin" />
							Locating...
						</>
					) : (
						"Use Location"
					)}
				</Button>
			</div>
			{locationMessage && (
				<p className="text-xs text-muted-foreground">
					{locationMessage}
				</p>
			)}
		</div>

		<div>
			<Label htmlFor="customerName" className="mb-2">
				Full Name <span className="text-red-500">*</span>
			</Label>
			<Input
				id="customerName"
				placeholder="Enter your full name"
				{...register("customerName")}
				className={errors.customerName ? "border-red-500" : ""}
			/>
			{errors.customerName && (
				<p className="text-sm text-red-500 mt-1">
					{errors.customerName.message}
				</p>
			)}
		</div>

		<div>
			<Label htmlFor="phonenumber" className="mb-2">
				Phone Number <span className="text-red-500">*</span>
			</Label>
			<Input
				id="phonenumber"
				type="tel"
				inputMode="numeric"
				maxLength={15}
				placeholder="Mobile number"
				{...register("phonenumber", {
					onChange: (e: any) => {
						e.target.value = e.target.value
							.replace(/\D/g, "")
							.slice(0, 15);
					},
				})}
				className={errors.phonenumber ? "border-red-500" : ""}
			/>
			{errors.phonenumber && (
				<p className="text-sm text-red-500 mt-1">
					{errors.phonenumber.message}
				</p>
			)}
		</div>

		<div>
			<Label htmlFor="street1" className="mb-2">
				Street Address <span className="text-red-500">*</span>
			</Label>
			<Input
				id="street1"
				placeholder="House/Flat no, Building name"
				{...register("street1")}
				className={errors.street1 ? "border-red-500" : ""}
			/>
			{errors.street1 && (
				<p className="text-sm text-red-500 mt-1">
					{errors.street1.message}
				</p>
			)}
		</div>

		<div>
			<Label htmlFor="street2" className="mb-2">
				Area/Locality
			</Label>
			<Input
				id="street2"
				placeholder="Area, street, sector"
				{...register("street2")}
			/>
		</div>

		<div>
			<Label htmlFor="landmark" className="mb-2">
				Landmark
			</Label>
			<Input
				id="landmark"
				placeholder="Nearby landmark (optional)"
				{...register("landmark")}
			/>
		</div>

		<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
			<div>
				<Label htmlFor="city" className="mb-2">
					City <span className="text-red-500">*</span>
				</Label>
				<Input
					id="city"
					placeholder="City"
					{...register("city")}
					className={errors.city ? "border-red-500" : ""}
					onChange={(e) => {
						e.target.value = e.target.value.replace(
							/[^a-zA-Z\s]/g,
							"",
						);
						register("city").onChange(e);
					}}
				/>
				{errors.city && (
					<p className="text-sm text-red-500 mt-1">
						{errors.city.message}
					</p>
				)}
			</div>

			<div>
				<Label htmlFor="state" className="mb-2">
					State <span className="text-red-500">*</span>
				</Label>
				<IndianStateSelect
					id="state"
					value={stateValue}
					onValueChange={onStateChange}
					className={errors.state ? "border-red-500" : ""}
				/>
				{errors.state && (
					<p className="text-sm text-red-500 mt-1">
						{errors.state.message}
					</p>
				)}
			</div>
		</div>

		<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
			<div>
				<Label htmlFor="postalCode" className="mb-2">
					Postal Code <span className="text-red-500">*</span>
				</Label>
				<Input
					id="postalCode"
					type="tel"
					inputMode="numeric"
					maxLength={6}
					placeholder="6-digit PIN code"
					{...register("postalCode")}
					className={errors.postalCode ? "border-red-500" : ""}
				/>
				{errors.postalCode && (
					<p className="text-sm text-red-500 mt-1">
						{errors.postalCode.message}
					</p>
				)}
			</div>

			<div>
				<Label htmlFor="country" className="mb-2">
					Country <span className="text-red-500">*</span>
				</Label>
				<Input
					id="country"
					placeholder="Country"
					{...register("country")}
					disabled
					className="bg-muted"
				/>
			</div>
		</div>

		<Button type="submit" disabled={isLoading} className="w-full">
			{isLoading ? (
				<>
					<Loader2 className="mr-2 h-4 w-4 animate-spin" />
					Saving...
				</>
			) : (
				"Save Address"
			)}
		</Button>
	</form>
);

export function AddressStep() {
	const { address, setAddress } = useCheckout();
	const client = useShopsynqClient();
	const { isAuthenticated } = useAuth();
	const [isLoading, setIsLoading] = useState(false);
	const [activeTab, setActiveTab] = useState("saved");
	const [isLocating, setIsLocating] = useState(false);
	const [locationMessage, setLocationMessage] = useState<string | null>(null);
	const [detectedCoordinates, setDetectedCoordinates] = useState<{
		latitude: number;
		longitude: number;
		formattedAddress?: string;
	} | null>(null);
	const hasAutoPromptedRef = useRef(false);

	const {
		register,
		handleSubmit,
		formState: { errors },
		reset,
		setValue,
		watch,
	} = useForm<AddressFormData>({
		resolver: zodResolver(addressSchema),
		defaultValues: {
			customerName: "",
			phonenumber: "",
			street1: "",
			street2: "",
			landmark: "",
			city: "",
			state: "",
			country: "India",
			postalCode: "",
		},
	});

	const autofillAddressFromLocation = async () => {
		if (typeof window === "undefined" || !navigator.geolocation) {
			setLocationMessage(
				"Location access is not available on this device.",
			);
			return;
		}

		setIsLocating(true);
		setLocationMessage("Fetching your current location...");

		try {
			const position = await new Promise<GeolocationPosition>(
				(resolve, reject) => {
					navigator.geolocation.getCurrentPosition(resolve, reject, {
						enableHighAccuracy: true,
						timeout: 10000,
						maximumAge: 60000,
					});
				},
			);

			const latitude = position.coords.latitude;
			const longitude = position.coords.longitude;
			const response = await shopsynqRequest<{
				street1: string;
				street2?: string;
				city: string;
				state: string;
				country: string;
				postalCode: string;
				formattedAddress?: string;
				latitude: number;
				longitude: number;
			}>(client, "POST", "/store/reverse-geocode", {
				latitude,
				longitude,
			});

			setValue("street1", response.street1, { shouldValidate: true });
			setValue("street2", response.street2 || "", {
				shouldValidate: true,
			});
			setValue("city", response.city, { shouldValidate: true });
			setValue("state", response.state, { shouldValidate: true });
			setValue("country", response.country || "India", {
				shouldValidate: true,
			});
			setValue("postalCode", response.postalCode, {
				shouldValidate: true,
			});
			setDetectedCoordinates({
				latitude: response.latitude ?? latitude,
				longitude: response.longitude ?? longitude,
				formattedAddress: response.formattedAddress,
			});
			setActiveTab("new");
			setLocationMessage(
				"Address fields updated from your current location.",
			);
		} catch (error: any) {
			const isPermissionError =
				error?.code === 1 ||
				error?.message?.includes("denied") ||
				error?.message?.includes("permission");
			setLocationMessage(
				isPermissionError
					? "Location permission was denied. You can enter the address manually."
					: "Unable to auto-fill the address from your current location.",
			);
		} finally {
			setIsLocating(false);
		}
	};

	useEffect(() => {
		if (address || hasAutoPromptedRef.current) {
			return;
		}

		hasAutoPromptedRef.current = true;
		void autofillAddressFromLocation();
	}, [address]);

	const onSubmit = async (data: AddressFormData) => {
		setIsLoading(true);
		try {
			const addressData: AddressDto = {
				customerName: data.customerName,
				phonenumber: data.phonenumber,
				street1: data.street1,
				street2: data.street2,
				landmark: data.landmark,
				city: data.city,
				state: data.state,
				country: data.country,
				postalCode: data.postalCode,
				latitude: detectedCoordinates?.latitude,
				longitude: detectedCoordinates?.longitude,
				formattedAddress: detectedCoordinates?.formattedAddress,
			};
			setAddress(addressData);
			reset();
			setDetectedCoordinates(null);
			toast.success("Address saved successfully!");
		} catch (error) {
			toast.error("Failed to save address");
		} finally {
			setIsLoading(false);
		}
	};

	// Handle address select from management component
	const handleAddressSelect = (selectedAddress: Address | AddressDto) => {
		const selectedAddressWithCoordinates = selectedAddress as AddressDto & {
			coordinates?: {
				latitude: number;
				longitude: number;
			} | null;
		};
		const selectedCoordinates = selectedAddressWithCoordinates.coordinates
			? {
					latitude:
						selectedAddressWithCoordinates.coordinates.latitude,
					longitude:
						selectedAddressWithCoordinates.coordinates.longitude,
				}
			: {
					latitude: selectedAddressWithCoordinates.latitude,
					longitude: selectedAddressWithCoordinates.longitude,
				};

		setAddress({
			...(selectedAddress as AddressDto),
			latitude: selectedCoordinates.latitude,
			longitude: selectedCoordinates.longitude,
			formattedAddress:
				"formattedAddress" in selectedAddress
					? selectedAddress.formattedAddress
					: undefined,
		});
		toast.success("Address selected successfully!");
	};

	// If address is already selected, show summary
	if (address) {
		return (
			<div className="space-y-4">
				<div className="rounded-xl border border-border/60 bg-card/90 p-4 text-card-foreground shadow-sm">
					<div className="flex items-start justify-between gap-4">
						<div className="flex-1">
							<h4 className="font-medium flex items-center gap-2 mb-2">
								<MapPin className="h-4 w-4" />
								Delivery Address
							</h4>
							<div className="text-sm space-y-1">
								{address.customerName && (
									<p className="font-medium">
										{address.customerName}
									</p>
								)}
								<p>{address.street1}</p>
								{address.street2 && <p>{address.street2}</p>}
								{address.landmark && (
									<p className="text-card-foreground/70 text-xs">
										Landmark: {address.landmark}
									</p>
								)}
								<p className="text-card-foreground/75">
									{address.city}, {address.state} -{" "}
									{address.postalCode}
								</p>
								{address.phonenumber && (
									<p className="text-card-foreground/70 text-xs">
										Phone: {address.phonenumber}
									</p>
								)}
							</div>
						</div>
						<Button
							variant="outline"
							size="sm"
							onClick={() => setAddress(null)}
						>
							Change
						</Button>
					</div>
				</div>
			</div>
		);
	}

	// For authenticated users, show tabs (saved addresses vs new address)
	if (isAuthenticated) {
		return (
			<Tabs
				value={activeTab}
				onValueChange={setActiveTab}
				className="w-full"
			>
				<TabsList className="grid w-full grid-cols-2">
					<TabsTrigger value="saved">Saved Addresses</TabsTrigger>
					<TabsTrigger value="new">New Address</TabsTrigger>
				</TabsList>

				<TabsContent value="saved" className="mt-6">
					<AddressManagement onAddressSelect={handleAddressSelect} />
				</TabsContent>

				<TabsContent value="new" className="mt-6">
					<AddressForm
						register={register}
						handleSubmit={handleSubmit}
						onSubmit={onSubmit}
						errors={errors}
						isLoading={isLoading}
						onUseCurrentLocation={autofillAddressFromLocation}
						isLocating={isLocating}
						locationMessage={locationMessage}
						stateValue={watch("state")}
						onStateChange={(value) =>
							setValue("state", value, { shouldValidate: true })
						}
					/>
				</TabsContent>
			</Tabs>
		);
	}

	// For guest users, show simple form
	return (
		<AddressForm
			register={register}
			handleSubmit={handleSubmit}
			onSubmit={onSubmit}
			errors={errors}
			isLoading={isLoading}
			onUseCurrentLocation={autofillAddressFromLocation}
			isLocating={isLocating}
			locationMessage={locationMessage}
			stateValue={watch("state")}
			onStateChange={(value) =>
				setValue("state", value, { shouldValidate: true })
			}
		/>
	);
}
