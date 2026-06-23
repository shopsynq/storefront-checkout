"use client";

import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { IndianStateSelect } from "../shared/indian-state-select";
import { Card, CardContent } from "../ui/card";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "../ui/dialog";
import { toast } from "sonner";
import {
	Loader2,
	Plus,
	MapPin,
	Edit,
	Check,
	Phone,
	Home,
	Trash2,
} from "lucide-react";
import { addressSchema, AddressFormData } from "../lib/validators/checkout";
import type { Address, AddressDto } from "../types";
import {
	useAddresses,
	useCreateAddress,
	useUpdateAddress,
	useDeleteAddress,
} from "../hooks/useCheckoutQueries";

interface AddressManagementProps {
	onAddressSelect: (address: Address | AddressDto) => void;
}

export function AddressManagement({ onAddressSelect }: AddressManagementProps) {
	const [isDialogOpen, setIsDialogOpen] = useState(false);
	const [editingAddress, setEditingAddress] = useState<Address | null>(null);

	// Form hook
	const form = useForm<AddressFormData>({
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

	// API hooks
	const {
		data: addresses = [],
		isLoading: isLoadingAddresses,
		refetch: refetchAddresses,
	} = useAddresses();

	const { mutateAsync: addAddress, isPending: isAddingAddress } =
		useCreateAddress();
	const { mutateAsync: updateAddress, isPending: isUpdatingAddress } =
		useUpdateAddress();
	const { mutateAsync: deleteAddress, isPending: isDeletingAddress } =
		useDeleteAddress();

	// Handle form submission
	const handleSubmit = async (data: AddressFormData) => {
		try {
			if (editingAddress) {
				// Update existing address
				const response = await updateAddress({
					addressId: editingAddress.id,
					data,
				});
				toast.success("Address updated successfully!");
				setIsDialogOpen(false);
				setEditingAddress(null);
				form.reset();
				refetchAddresses();
				// Auto-select the updated address
				if (response) {
					onAddressSelect(response as Address);
				}
			} else {
				// Add new address
				const response = await addAddress(data);
				toast.success("Address added successfully!");
				setIsDialogOpen(false);
				form.reset();
				refetchAddresses();
				// Auto-select the newly added address
				if (response) {
					onAddressSelect(response as Address);
				}
			}
		} catch (error: any) {
			toast.error(
				error?.response?.data?.message ||
					error?.message ||
					`Failed to ${editingAddress ? "update" : "add"} address`
			);
		}
	};

	// Handle edit address
	const handleEditAddress = (address: Address) => {
		setEditingAddress(address);
		form.reset({
			customerName: address.customerName || "",
			phonenumber: address.phonenumber,
			street1: address.street1,
			street2: address.street2 || "",
			landmark: address.landmark || "",
			city: address.city,
			state: address.state,
			country: address.country,
			postalCode: address.postalCode,
		});
		setIsDialogOpen(true);
	};

	// Handle delete address
	const handleDeleteAddress = async (addressId: number) => {
		if (!confirm("Are you sure you want to delete this address?")) {
			return;
		}

		try {
			await deleteAddress({
				addressId,
			});
			toast.success("Address deleted successfully!");
			refetchAddresses();
		} catch (error: any) {
			toast.error(
				error?.response?.data?.message ||
					error?.message ||
					"Failed to delete address"
			);
		}
	};

	// Handle add new address
	const handleAddNew = () => {
		setEditingAddress(null);
		form.reset();
		setIsDialogOpen(true);
	};

	// Address card component
	const AddressCard = ({ address }: { address: Address }) => {
		return (
			<Card
				className="cursor-pointer transition-all hover:shadow-md hover:border-primary/50"
				onClick={() => onAddressSelect(address)}
			>
				<CardContent className="p-4">
					<div className="flex items-start justify-between gap-4">
						<div className="space-y-2 flex-1">
							<div className="flex items-center gap-2">
								<Home className="h-4 w-4 text-muted-foreground flex-shrink-0" />
								<span className="font-medium text-sm">
									{address.customerName && `${address.customerName} — `}
									{address.street1}
									{address.street2 && `, ${address.street2}`}
								</span>
							</div>

							{address.landmark && (
								<div className="flex items-center gap-2">
									<MapPin className="h-4 w-4 text-muted-foreground flex-shrink-0" />
									<span className="text-sm text-muted-foreground">
										{address.landmark}
									</span>
								</div>
							)}

							<div className="text-sm text-muted-foreground">
								{address.city}, {address.state} -{" "}
								{address.postalCode}
							</div>

							<div className="flex items-center gap-2">
								<Phone className="h-4 w-4 text-muted-foreground flex-shrink-0" />
								<span className="text-sm text-muted-foreground">
									{address.phonenumber}
								</span>
							</div>
						</div>

						<div className="flex gap-1 flex-shrink-0">
							<Button
								variant="ghost"
								size="sm"
								onClick={(e) => {
									e.stopPropagation();
									handleEditAddress(address);
								}}
							>
								<Edit className="h-4 w-4" />
							</Button>
							<Button
								variant="ghost"
								size="sm"
								onClick={(e) => {
									e.stopPropagation();
									handleDeleteAddress(address.id);
								}}
								disabled={isDeletingAddress}
							>
								<Trash2 className="h-4 w-4 text-destructive" />
							</Button>
						</div>
					</div>
				</CardContent>
			</Card>
		);
	};

	// Address form dialog
	const AddressDialog = () => (
		<Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
			<DialogTrigger asChild>
				<Button variant="outline" size="sm" onClick={handleAddNew}>
					<Plus className="h-4 w-4 mr-2" />
					Add New Address
				</Button>
			</DialogTrigger>
			<DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
				<DialogHeader>
					<DialogTitle>
						{editingAddress ? "Edit Address" : "Add New Address"}
					</DialogTitle>
					<DialogDescription>
						{editingAddress
							? "Update your delivery address details"
							: "Add a new delivery address for your order"}
					</DialogDescription>
				</DialogHeader>

				<form
					onSubmit={form.handleSubmit(handleSubmit)}
					className="space-y-4"
				>
					<div className="space-y-2">
						<Label htmlFor="customerName">
							Full Name{" "}
							<span className="text-red-500">*</span>
						</Label>
						<Input
							id="customerName"
							placeholder="Enter your full name"
							{...form.register("customerName")}
						/>
						{form.formState.errors.customerName && (
							<p className="text-xs text-red-600">
								{form.formState.errors.customerName.message}
							</p>
						)}
					</div>

					<div className="grid grid-cols-2 gap-4">
						<div className="space-y-2">
							<Label htmlFor="phonenumber">
								Phone Number{" "}
								<span className="text-red-500">*</span>
							</Label>
							<Input
								id="phonenumber"
								type="tel"
								inputMode="numeric"
								maxLength={15}
								placeholder="Phone number"
								{...form.register("phonenumber", {
									onChange: (e) => {
										e.target.value = e.target.value.replace(/\D/g, '').slice(0, 15);
									},
								})}
							/>
							{form.formState.errors.phonenumber && (
								<p className="text-xs text-red-600">
									{form.formState.errors.phonenumber.message}
								</p>
							)}
						</div>

						<div className="space-y-2">
							<Label htmlFor="postalCode">
								Postal Code{" "}
								<span className="text-red-500">*</span>
							</Label>
							<Input
								id="postalCode"
								type="tel"
								inputMode="numeric"
								placeholder="6-digit code"
								maxLength={6}
								{...form.register("postalCode")}
							/>
							{form.formState.errors.postalCode && (
								<p className="text-xs text-red-600">
									{form.formState.errors.postalCode.message}
								</p>
							)}
						</div>
					</div>

					<div className="space-y-2">
						<Label htmlFor="street1">
							Street Address{" "}
							<span className="text-red-500">*</span>
						</Label>
						<Input
							id="street1"
							placeholder="House no, Building, Street"
							{...form.register("street1")}
						/>
						{form.formState.errors.street1 && (
							<p className="text-xs text-red-600">
								{form.formState.errors.street1.message}
							</p>
						)}
					</div>

					<div className="space-y-2">
						<Label htmlFor="street2">
							Street Address 2 (Optional)
						</Label>
						<Input
							id="street2"
							placeholder="Apartment, suite, etc."
							{...form.register("street2")}
						/>
					</div>

					<div className="space-y-2">
						<Label htmlFor="landmark">Landmark (Optional)</Label>
						<Input
							id="landmark"
							placeholder="Near landmark"
							{...form.register("landmark")}
						/>
					</div>

					<div className="grid grid-cols-2 gap-4">
						<div className="space-y-2">
							<Label htmlFor="city">
								City <span className="text-red-500">*</span>
							</Label>
							<Input
								id="city"
								placeholder="City"
								{...form.register("city")}
								onChange={(e) => {
									e.target.value = e.target.value.replace(/[^a-zA-Z\s]/g, "");
									form.register("city").onChange(e);
								}}
							/>
							{form.formState.errors.city && (
								<p className="text-xs text-red-600">
									{form.formState.errors.city.message}
								</p>
							)}
						</div>

						<div className="space-y-2">
							<Label htmlFor="state">
								State <span className="text-red-500">*</span>
							</Label>
							<IndianStateSelect
								id="state"
								value={form.watch("state")}
								onValueChange={(value) =>
									form.setValue("state", value, { shouldValidate: true })
								}
							/>
							{form.formState.errors.state && (
								<p className="text-xs text-red-600">
									{form.formState.errors.state.message}
								</p>
							)}
						</div>
					</div>

					<div className="space-y-2">
						<Label htmlFor="country">
							Country <span className="text-red-500">*</span>
						</Label>
						<Input
							id="country"
							placeholder="Country"
							{...form.register("country")}
						/>
						{form.formState.errors.country && (
							<p className="text-xs text-red-600">
								{form.formState.errors.country.message}
							</p>
						)}
					</div>

					<div className="flex gap-2 pt-4">
						<Button
							type="button"
							variant="outline"
							onClick={() => {
								setIsDialogOpen(false);
								setEditingAddress(null);
								form.reset();
							}}
							className="flex-1"
						>
							Cancel
						</Button>
						<Button
							type="submit"
							disabled={isAddingAddress || isUpdatingAddress}
							className="flex-1"
						>
							{isAddingAddress || isUpdatingAddress ? (
								<>
									<Loader2 className="mr-2 h-4 w-4 animate-spin" />
									{editingAddress
										? "Updating..."
										: "Adding..."}
								</>
							) : editingAddress ? (
								"Update Address"
							) : (
								"Add Address"
							)}
						</Button>
					</div>
				</form>
			</DialogContent>
		</Dialog>
	);

	// Loading state
	if (isLoadingAddresses) {
		return (
			<div className="flex items-center justify-center py-8">
				<Loader2 className="h-6 w-6 animate-spin" />
				<span className="ml-2">Loading addresses...</span>
			</div>
		);
	}

	// Empty state
	if (addresses.length === 0) {
		return (
			<div className="space-y-4">
				<Card>
					<CardContent className="flex flex-col items-center justify-center py-8">
						<MapPin className="h-12 w-12 text-muted-foreground mb-4" />
						<h3 className="text-lg font-medium mb-2">
							No addresses found
						</h3>
						<p className="text-muted-foreground text-center mb-4">
							Add your first delivery address to continue with
							your order
						</p>
						<AddressDialog />
					</CardContent>
				</Card>
			</div>
		);
	}

	// List of addresses
	return (
		<div className="space-y-4">
			<div className="flex items-center justify-between">
				<h3 className="text-sm font-semibold">Your Saved Addresses</h3>
				<AddressDialog />
			</div>

			<div className="space-y-3">
				{addresses
					.filter((address) => address.street1 !== "Digital Delivery")
					.map((address) => (
					<AddressCard key={address.id} address={address} />
				))}
			</div>
		</div>
	);
}
