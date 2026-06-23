"use client";
import * as React from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { CheckCircle, ShoppingBag } from "lucide-react";
import { formatCurrency } from "../lib/product-utils";

interface OrderSuccessModalProps {
    open: boolean;
    onClose: () => void;
    orderData?: {
        orderId: string;
        netOrderTotal: number;
    };
    onCreateAnother: () => void;
}

export default function OrderSuccessModal({
    open,
    onClose,
    orderData,
    onCreateAnother,
}: OrderSuccessModalProps) {
    const handleCreateAnother = () => {
        onCreateAnother();
        onClose();
    };

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <div className="flex flex-col items-center text-center space-y-4">
                        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                            <CheckCircle className="w-10 h-10 text-primary" />
                        </div>
                        <div>
                            <DialogTitle className="text-2xl">Order Placed Successfully!</DialogTitle>
                            <DialogDescription className="mt-2">
                                Thank you for your order. We&apos;ll start preparing it right away.
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                {orderData && (
                    <div className="space-y-4 py-4">
                        {/* Order Details */}
                        <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                            <div className="flex justify-between items-center">
                                <span className="text-sm text-gray-600">Order ID</span>
                                <span className="font-semibold text-gray-900">{orderData.orderId}</span>
                            </div>
                            <div className="flex justify-between items-center pt-3 border-t border-gray-200">
                                <span className="text-sm text-gray-600">Order Total</span>
                                <span className="text-lg font-bold text-gray-900">
                                    {formatCurrency(orderData.netOrderTotal)}
                                </span>
                            </div>
                        </div>

                        {/* Payment Info */}
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                            <p className="text-sm text-blue-800">
                                <strong>Payment:</strong> Cash on Delivery
                            </p>
                            <p className="text-sm text-blue-700 mt-1">
                                Please keep {formatCurrency(orderData.netOrderTotal)} ready when your order arrives.
                            </p>
                        </div>
                    </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-col gap-3">
                    <Button
                        onClick={handleCreateAnother}
                        className="w-full bg-primary hover:bg-primary"
                    >
                        <ShoppingBag className="w-4 h-4 mr-2" />
                        Continue Shopping
                    </Button>
                    <Button
                        onClick={onClose}
                        variant="outline"
                        className="w-full"
                    >
                        Close
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}