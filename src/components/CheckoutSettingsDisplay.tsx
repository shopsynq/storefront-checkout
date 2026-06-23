import React from 'react';
import type { PublicCheckoutSettings } from '@shopsynq/storefront-sdk';
import { Truck, AlertCircle, CheckCircle, Info } from 'lucide-react';

interface CheckoutSettingsDisplayProps {
    settings: PublicCheckoutSettings | null;
    orderTotal: number;
    deliveryCharge: number;
    className?: string;
}

const CheckoutSettingsDisplay: React.FC<CheckoutSettingsDisplayProps> = ({
    settings,
    orderTotal,
    deliveryCharge,
    className = ""
}) => {
    if (!settings || !settings.isActive) {
        return null;
    }

    const isFreeDelivery = settings.freeDeliveryThreshold > 0 && orderTotal >= Number(settings.freeDeliveryThreshold);
    const remainingForFreeDelivery = settings.freeDeliveryThreshold > 0 ? settings.freeDeliveryThreshold - orderTotal : 0;

    return (
        <div className={`space-y-4 ${className}`}>

            {/* Delivery Information */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <div className="flex items-start space-x-3">
                    <Truck className="w-5 h-5 text-gray-600 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                        <h4 className="text-sm font-medium text-gray-900 mb-2">
                            Delivery Information
                        </h4>

                        {/* Free Delivery Threshold */}
                        {Number(settings.freeDeliveryThreshold) > 0 && (
                            <div className="mb-3">
                                {isFreeDelivery ? (
                                    <div className="flex items-center space-x-2 text-primary">
                                        <CheckCircle className="w-4 h-4" />
                                        <span className="text-sm font-medium">
                                            Free delivery on orders over ₹{Number(settings.freeDeliveryThreshold)?.toFixed(2)}
                                        </span>
                                    </div>
                                ) : (
                                    <div className="flex items-center space-x-2 text-orange-700">
                                        <AlertCircle className="w-4 h-4" />
                                        <span className="text-sm">
                                            Add ₹{Number(remainingForFreeDelivery)?.toFixed(2)} more for free delivery
                                        </span>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Delivery Charge Details */}
                        <div className="space-y-1">
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-600">Delivery Charge:</span>
                                <span className="font-medium">
                                    {isFreeDelivery ? (
                                        <span className="text-primary">Free</span>
                                    ) : (
                                        `₹${Number(deliveryCharge)?.toFixed(2)}`
                                    )}
                                </span>
                            </div>

                            {/* Delivery Charge Type Info */}
                            <div className="text-xs text-gray-500">
                                {settings.chargeType === 'FLAT' && 'Flat rate delivery'}
                                {settings.chargeType === 'PERCENTAGE' && `${Number(settings.charge)}% of order value`}
                                {settings.chargeType === 'SET' && `₹${Number(settings.charge)} per ₹${Number(settings.setSize)} set`}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CheckoutSettingsDisplay;