"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "../ui/card";
import { Alert, AlertDescription } from "../ui/alert";
import { toast } from "sonner";
import {
	Loader2,
	Lock,
	Mail,
	ArrowLeft,
	CheckCircle,
	Phone,
	KeyRound,
} from "lucide-react";
import { useCheckout } from "../providers/CheckoutProvider";
import { useAuth } from "@shopsynq/storefront-sdk/react";
import {
	useCheckoutGoogleAuth,
	useCheckoutSignIn,
	useCheckoutSignInWithPassword,
	useCheckoutSignUpWithPassword,
	useRequestPhoneOtp,
	useResendOtp,
	useResendPhoneOtp,
	useVerifyOtp,
	useVerifyPhoneOtp,
} from "../hooks/useCheckoutAuth";
import type { StorefrontAuthMethod } from "../types";

const emailSchema = z.object({
	email: z.string().email("Please enter a valid email address"),
});

const otpSchema = z.object({
	otp: z
		.string()
		.length(6, "OTP must be 6 digits")
		.regex(/^\d+$/, "OTP must contain only digits"),
});

const passwordSchema = z.object({
	email: z.string().email("Please enter a valid email address"),
	password: z.string().min(6, "Password must be at least 6 characters"),
});

const phoneSchema = z.object({
	phoneNumber: z
		.string()
		.min(10, "Please enter a valid phone number")
		.max(15, "Please enter a valid phone number"),
});

type EmailFormData = z.infer<typeof emailSchema>;
type OtpFormData = z.infer<typeof otpSchema>;
type PasswordFormData = z.infer<typeof passwordSchema>;
type PhoneFormData = z.infer<typeof phoneSchema>;

type EmailOtpStep = "email" | "otp";
type PhoneOtpStep = "phone" | "otp";

const METHOD_LABELS: Record<StorefrontAuthMethod, string> = {
	emailOtp: "Email OTP",
	emailPassword: "Email & Password",
	phoneOtp: "Phone OTP",
	google: "Google",
};

function GoogleSignInButton({
	clientId,
	onCredential,
	disabled,
}: {
	clientId: string;
	onCredential: (idToken: string) => void;
	disabled?: boolean;
}) {
	const buttonRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (!clientId || !buttonRef.current || disabled) return;

		let cancelled = false;

		const initializeGoogle = () => {
			if (cancelled || !buttonRef.current || !window.google?.accounts?.id) {
				return;
			}

			buttonRef.current.innerHTML = "";
			window.google.accounts.id.initialize({
				client_id: clientId,
				callback: (response: { credential?: string }) => {
					if (response.credential) {
						onCredential(response.credential);
					}
				},
			});
			window.google.accounts.id.renderButton(buttonRef.current, {
				theme: "outline",
				size: "large",
				width: buttonRef.current.offsetWidth || 320,
			});
		};

		if (window.google?.accounts?.id) {
			initializeGoogle();
			return () => {
				cancelled = true;
			};
		}

		const existingScript = document.querySelector(
			'script[src="https://accounts.google.com/gsi/client"]',
		);
		if (existingScript) {
			existingScript.addEventListener("load", initializeGoogle);
			return () => {
				cancelled = true;
				existingScript.removeEventListener("load", initializeGoogle);
			};
		}

		const script = document.createElement("script");
		script.src = "https://accounts.google.com/gsi/client";
		script.async = true;
		script.defer = true;
		script.onload = initializeGoogle;
		document.body.appendChild(script);

		return () => {
			cancelled = true;
		};
	}, [clientId, disabled, onCredential]);

	return <div ref={buttonRef} className="w-full flex justify-center" />;
}

interface CheckoutAuthProps {
	nextStep: number;
}

export function CheckoutAuth({ nextStep }: CheckoutAuthProps) {
	const { authSettings, setCurrentStep } = useCheckout();
	const { refreshUser } = useAuth();

	const {
		allowAnonymousCheckout,
		requiresAuth,
		enabledMethods,
		allowEmailOtpCheckout,
		allowEmailPasswordAuth,
		allowPhoneOtpCheckout,
		allowGoogleAuth,
		googleClientId,
	} = authSettings;

	const [activeMethod, setActiveMethod] =
		useState<StorefrontAuthMethod | null>(null);
	const [emailOtpStep, setEmailOtpStep] = useState<EmailOtpStep>("email");
	const [phoneOtpStep, setPhoneOtpStep] = useState<PhoneOtpStep>("phone");
	const [isSignUp, setIsSignUp] = useState(false);
	const [userEmail, setUserEmail] = useState("");
	const [userPhone, setUserPhone] = useState("");
	const [resendCooldown, setResendCooldown] = useState(0);

	const emailForm = useForm<EmailFormData>({
		resolver: zodResolver(emailSchema),
		defaultValues: { email: "" },
	});
	const otpForm = useForm<OtpFormData>({
		resolver: zodResolver(otpSchema),
		defaultValues: { otp: "" },
	});
	const passwordForm = useForm<PasswordFormData>({
		resolver: zodResolver(passwordSchema),
		defaultValues: { email: "", password: "" },
	});
	const phoneForm = useForm<PhoneFormData>({
		resolver: zodResolver(phoneSchema),
		defaultValues: { phoneNumber: "" },
	});
	const phoneOtpForm = useForm<OtpFormData>({
		resolver: zodResolver(otpSchema),
		defaultValues: { otp: "" },
	});

	const { mutateAsync: checkEmail, isPending: isEmailLoading } =
		useCheckoutSignIn();
	const { mutateAsync: verifyOtp, isPending: isVerifyingEmailOtp } =
		useVerifyOtp();
	const { mutateAsync: resendEmailOtp, isPending: isResendingEmailOtp } =
		useResendOtp();
	const { mutateAsync: signInPassword, isPending: isSigningInPassword } =
		useCheckoutSignInWithPassword();
	const { mutateAsync: signUpPassword, isPending: isSigningUpPassword } =
		useCheckoutSignUpWithPassword();
	const { mutateAsync: requestPhoneOtp, isPending: isRequestingPhoneOtp } =
		useRequestPhoneOtp();
	const { mutateAsync: verifyPhoneOtp, isPending: isVerifyingPhoneOtp } =
		useVerifyPhoneOtp();
	const { mutateAsync: resendPhoneOtp, isPending: isResendingPhoneOtp } =
		useResendPhoneOtp();
	const { mutateAsync: googleAuth, isPending: isGoogleLoading } =
		useCheckoutGoogleAuth();

	useEffect(() => {
		if (requiresAuth && enabledMethods.length === 1 && activeMethod === null) {
			setActiveMethod(enabledMethods[0]);
		}
	}, [requiresAuth, enabledMethods, activeMethod]);

	useEffect(() => {
		if (resendCooldown <= 0) return;
		const timer = setInterval(() => {
			setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
		}, 1000);
		return () => clearInterval(timer);
	}, [resendCooldown]);

	const completeAuth = useCallback(() => {
		setActiveMethod(null);
		setEmailOtpStep("email");
		setPhoneOtpStep("phone");
		setCurrentStep(nextStep);
	}, [nextStep, setCurrentStep]);

	const handleAuthSuccess = useCallback(
		async (response: { access_token?: string; refresh_token?: string; sessionId?: string }) => {
			if (!response?.access_token) {
				toast.error("Sign in failed. Please try again.");
				return;
			}
			await refreshUser();
			toast.success("Signed in successfully!");
			completeAuth();
		},
		[completeAuth, refreshUser],
	);

	const handleContinueAsGuest = () => {
		if (!allowAnonymousCheckout) return;
		setActiveMethod(null);
		setCurrentStep(nextStep);
	};

	const handleEmailOtpSubmit = async (data: EmailFormData) => {
		setUserEmail(data.email);
		try {
			const response = await checkEmail({ email: data.email });
			if (response?.verified && response?.access_token) {
				handleAuthSuccess(response);
				return;
			}
			setEmailOtpStep("otp");
			setResendCooldown(60);
			toast.success("OTP sent to your email");
		} catch (error: any) {
			toast.error(
				error?.response?.data?.message ||
					error?.message ||
					"Something went wrong",
			);
		}
	};

	const handleEmailOtpVerify = async (data: OtpFormData) => {
		try {
			const response = await verifyOtp({
				email: userEmail,
				otp: data.otp,
			});
			handleAuthSuccess(response);
		} catch (error: any) {
			toast.error(
				error?.response?.data?.message ||
					error?.message ||
					"Invalid OTP",
			);
			otpForm.reset();
		}
	};

	const handleResendEmailOtp = async () => {
		if (resendCooldown > 0) return;
		try {
			await resendEmailOtp({ email: userEmail });
			setResendCooldown(60);
			toast.success("OTP sent successfully");
		} catch (error: any) {
			toast.error(
				error?.response?.data?.message ||
					error?.message ||
					"Failed to resend OTP",
			);
		}
	};

	const handlePasswordSubmit = async (data: PasswordFormData) => {
		try {
			const response = isSignUp
				? await signUpPassword({
						email: data.email,
						password: data.password,
					})
				: await signInPassword({
						email: data.email,
						password: data.password,
					});
			handleAuthSuccess(response);
		} catch (error: any) {
			toast.error(
				error?.response?.data?.message ||
					error?.message ||
					isSignUp ? "Sign up failed" : "Sign in failed",
			);
		}
	};

	const handlePhoneSubmit = async (data: PhoneFormData) => {
		setUserPhone(data.phoneNumber);
		try {
			await requestPhoneOtp({
				phoneNumber: data.phoneNumber,
			});
			setPhoneOtpStep("otp");
			setResendCooldown(60);
			toast.success("OTP sent to your phone");
		} catch (error: any) {
			toast.error(
				error?.response?.data?.message ||
					error?.message ||
					"Failed to send OTP",
			);
		}
	};

	const handlePhoneOtpVerify = async (data: OtpFormData) => {
		try {
			const response = await verifyPhoneOtp({
				phoneNumber: userPhone,
				otp: data.otp,
			});
			handleAuthSuccess(response);
		} catch (error: any) {
			toast.error(
				error?.response?.data?.message ||
					error?.message ||
					"Invalid OTP",
			);
			phoneOtpForm.reset();
		}
	};

	const handleResendPhoneOtp = async () => {
		if (resendCooldown > 0) return;
		try {
			await resendPhoneOtp({ phoneNumber: userPhone });
			setResendCooldown(60);
			toast.success("OTP sent successfully");
		} catch (error: any) {
			toast.error(
				error?.response?.data?.message ||
					error?.message ||
					"Failed to resend OTP",
			);
		}
	};

	const handleGoogleCredential = async (idToken: string) => {
		try {
			const response = await googleAuth({ idToken });
			handleAuthSuccess(response);
		} catch (error: any) {
			toast.error(
				error?.response?.data?.message ||
					error?.message ||
					"Google sign in failed",
			);
		}
	};

	const resetToPicker = () => {
		setActiveMethod(null);
		setEmailOtpStep("email");
		setPhoneOtpStep("phone");
		otpForm.reset();
		phoneOtpForm.reset();
	};

	const renderGuestOption = () => {
		if (!allowAnonymousCheckout) return null;

		return (
			<>
				<div className="relative my-4">
					<div className="absolute inset-0 flex items-center">
						<div className="w-full border-t border-muted" />
					</div>
					<div className="relative flex justify-center text-sm">
						<span className="px-2 bg-background text-muted-foreground">
							or
						</span>
					</div>
				</div>
				<Button
					variant="outline"
					className="w-full"
					onClick={handleContinueAsGuest}
				>
					Continue as Guest
				</Button>
			</>
		);
	};

	const renderMethodPicker = () => (
		<div className="space-y-4">
			<Alert>
				<CheckCircle className="h-4 w-4" />
				<AlertDescription>
					{allowAnonymousCheckout
						? "Sign in to save addresses and track orders, or continue as guest."
						: "Sign in to continue with checkout."}
				</AlertDescription>
			</Alert>

			<div className="flex flex-col gap-3">
				{allowEmailOtpCheckout && (
					<Button onClick={() => setActiveMethod("emailOtp")}>
						<Mail className="mr-2 h-4 w-4" />
						{METHOD_LABELS.emailOtp}
					</Button>
				)}
				{allowEmailPasswordAuth && (
					<Button onClick={() => setActiveMethod("emailPassword")}>
						<KeyRound className="mr-2 h-4 w-4" />
						{METHOD_LABELS.emailPassword}
					</Button>
				)}
				{allowPhoneOtpCheckout && (
					<Button onClick={() => setActiveMethod("phoneOtp")}>
						<Phone className="mr-2 h-4 w-4" />
						{METHOD_LABELS.phoneOtp}
					</Button>
				)}
				{allowGoogleAuth && googleClientId && (
					<Button onClick={() => setActiveMethod("google")}>
						{METHOD_LABELS.google}
					</Button>
				)}
			</div>

			{renderGuestOption()}
		</div>
	);

	const renderEmailOtpFlow = () => (
		<Card className="w-full">
			<CardHeader>
				<CardTitle className="text-2xl font-bold">
					{emailOtpStep === "email"
						? "Sign in with Email OTP"
						: "Verify your email"}
				</CardTitle>
				<CardDescription>
					{emailOtpStep === "email"
						? "Enter your email to receive a verification code"
						: `We've sent a 6-digit code to ${userEmail}`}
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-4">
				{emailOtpStep === "email" ? (
					<form
						onSubmit={emailForm.handleSubmit(handleEmailOtpSubmit)}
						className="space-y-4"
					>
						<div className="space-y-2">
							<Label htmlFor="email-otp">Email address</Label>
							<div className="relative">
								<Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
								<Input
									id="email-otp"
									type="email"
									placeholder="Enter your email"
									className="pl-10"
									{...emailForm.register("email")}
								/>
							</div>
							{emailForm.formState.errors.email && (
								<p className="text-sm text-red-600">
									{emailForm.formState.errors.email.message}
								</p>
							)}
						</div>
						<Button
							type="submit"
							className="w-full"
							disabled={isEmailLoading}
						>
							{isEmailLoading ? (
								<>
									<Loader2 className="mr-2 h-4 w-4 animate-spin" />
									Sending...
								</>
							) : (
								"Continue"
							)}
						</Button>
					</form>
				) : (
					<form
						onSubmit={otpForm.handleSubmit(handleEmailOtpVerify)}
						className="space-y-4"
					>
						<div className="space-y-2">
							<Label htmlFor="email-otp-code">Verification Code</Label>
							<div className="relative">
								<Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
								<Input
									id="email-otp-code"
									type="text"
									placeholder="000000"
									inputMode="numeric"
									maxLength={6}
									className="pl-10 text-center text-2xl tracking-widest font-mono"
									{...otpForm.register("otp")}
								/>
							</div>
							{otpForm.formState.errors.otp && (
								<p className="text-sm text-red-600">
									{otpForm.formState.errors.otp.message}
								</p>
							)}
						</div>
						<p className="text-center text-sm text-muted-foreground">
							Didn&apos;t receive the code?{" "}
							<button
								type="button"
								onClick={handleResendEmailOtp}
								disabled={resendCooldown > 0 || isResendingEmailOtp}
								className="text-primary hover:underline font-medium disabled:opacity-50"
							>
								{isResendingEmailOtp
									? "Sending..."
									: resendCooldown > 0
										? `Resend in ${resendCooldown}s`
										: "Resend code"}
							</button>
						</p>
						<Button
							type="submit"
							className="w-full"
							disabled={isVerifyingEmailOtp}
						>
							{isVerifyingEmailOtp ? (
								<>
									<Loader2 className="mr-2 h-4 w-4 animate-spin" />
									Verifying...
								</>
							) : (
								"Verify & Continue"
							)}
						</Button>
						<Button
							type="button"
							variant="outline"
							className="w-full"
							onClick={() => {
								setEmailOtpStep("email");
								otpForm.reset();
							}}
						>
							<ArrowLeft className="mr-2 h-4 w-4" />
							Back
						</Button>
					</form>
				)}
				{!requiresAuth && (
					<Button
						type="button"
						variant="ghost"
						className="w-full"
						onClick={resetToPicker}
					>
						Choose another sign-in method
					</Button>
				)}
				{emailOtpStep === "email" && renderGuestOption()}
			</CardContent>
		</Card>
	);

	const renderPasswordFlow = () => (
		<Card className="w-full">
			<CardHeader>
				<CardTitle className="text-2xl font-bold">
					{isSignUp ? "Create an account" : "Sign in"}
				</CardTitle>
				<CardDescription>
					{isSignUp
						? "Create an account with your email and password"
						: "Sign in with your email and password"}
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-4">
				<form
					onSubmit={passwordForm.handleSubmit(handlePasswordSubmit)}
					className="space-y-4"
				>
					<div className="space-y-2">
						<Label htmlFor="password-email">Email address</Label>
						<Input
							id="password-email"
							type="email"
							placeholder="Enter your email"
							{...passwordForm.register("email")}
						/>
						{passwordForm.formState.errors.email && (
							<p className="text-sm text-red-600">
								{passwordForm.formState.errors.email.message}
							</p>
						)}
					</div>
					<div className="space-y-2">
						<Label htmlFor="password">Password</Label>
						<Input
							id="password"
							type="password"
							placeholder="Enter your password"
							{...passwordForm.register("password")}
						/>
						{passwordForm.formState.errors.password && (
							<p className="text-sm text-red-600">
								{passwordForm.formState.errors.password.message}
							</p>
						)}
					</div>
					<Button
						type="submit"
						className="w-full"
						disabled={isSigningInPassword || isSigningUpPassword}
					>
						{isSigningInPassword || isSigningUpPassword ? (
							<>
								<Loader2 className="mr-2 h-4 w-4 animate-spin" />
								{isSignUp ? "Creating account..." : "Signing in..."}
							</>
						) : isSignUp ? (
							"Create Account"
						) : (
							"Sign In"
						)}
					</Button>
				</form>
				<Button
					type="button"
					variant="link"
					className="w-full"
					onClick={() => setIsSignUp((prev) => !prev)}
				>
					{isSignUp
						? "Already have an account? Sign in"
						: "Don't have an account? Sign up"}
				</Button>
				{!requiresAuth && (
					<Button
						type="button"
						variant="ghost"
						className="w-full"
						onClick={resetToPicker}
					>
						Choose another sign-in method
					</Button>
				)}
				{renderGuestOption()}
			</CardContent>
		</Card>
	);

	const renderPhoneOtpFlow = () => (
		<Card className="w-full">
			<CardHeader>
				<CardTitle className="text-2xl font-bold">
					{phoneOtpStep === "phone"
						? "Sign in with Phone OTP"
						: "Verify your phone"}
				</CardTitle>
				<CardDescription>
					{phoneOtpStep === "phone"
						? "Enter your phone number to receive a verification code"
						: `We've sent a 6-digit code to ${userPhone}`}
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-4">
				{phoneOtpStep === "phone" ? (
					<form
						onSubmit={phoneForm.handleSubmit(handlePhoneSubmit)}
						className="space-y-4"
					>
						<div className="space-y-2">
							<Label htmlFor="phone">Phone number</Label>
							<div className="relative">
								<Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
								<Input
									id="phone"
									type="tel"
									placeholder="Enter your phone number"
									className="pl-10"
									{...phoneForm.register("phoneNumber")}
								/>
							</div>
							{phoneForm.formState.errors.phoneNumber && (
								<p className="text-sm text-red-600">
									{phoneForm.formState.errors.phoneNumber.message}
								</p>
							)}
						</div>
						<Button
							type="submit"
							className="w-full"
							disabled={isRequestingPhoneOtp}
						>
							{isRequestingPhoneOtp ? (
								<>
									<Loader2 className="mr-2 h-4 w-4 animate-spin" />
									Sending...
								</>
							) : (
								"Send OTP"
							)}
						</Button>
					</form>
				) : (
					<form
						onSubmit={phoneOtpForm.handleSubmit(handlePhoneOtpVerify)}
						className="space-y-4"
					>
						<div className="space-y-2">
							<Label htmlFor="phone-otp-code">Verification Code</Label>
							<div className="relative">
								<Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
								<Input
									id="phone-otp-code"
									type="text"
									placeholder="000000"
									inputMode="numeric"
									maxLength={6}
									className="pl-10 text-center text-2xl tracking-widest font-mono"
									{...phoneOtpForm.register("otp")}
								/>
							</div>
							{phoneOtpForm.formState.errors.otp && (
								<p className="text-sm text-red-600">
									{phoneOtpForm.formState.errors.otp.message}
								</p>
							)}
						</div>
						<p className="text-center text-sm text-muted-foreground">
							Didn&apos;t receive the code?{" "}
							<button
								type="button"
								onClick={handleResendPhoneOtp}
								disabled={resendCooldown > 0 || isResendingPhoneOtp}
								className="text-primary hover:underline font-medium disabled:opacity-50"
							>
								{isResendingPhoneOtp
									? "Sending..."
									: resendCooldown > 0
										? `Resend in ${resendCooldown}s`
										: "Resend code"}
							</button>
						</p>
						<Button
							type="submit"
							className="w-full"
							disabled={isVerifyingPhoneOtp}
						>
							{isVerifyingPhoneOtp ? (
								<>
									<Loader2 className="mr-2 h-4 w-4 animate-spin" />
									Verifying...
								</>
							) : (
								"Verify & Continue"
							)}
						</Button>
						<Button
							type="button"
							variant="outline"
							className="w-full"
							onClick={() => {
								setPhoneOtpStep("phone");
								phoneOtpForm.reset();
							}}
						>
							<ArrowLeft className="mr-2 h-4 w-4" />
							Back
						</Button>
					</form>
				)}
				{!requiresAuth && (
					<Button
						type="button"
						variant="ghost"
						className="w-full"
						onClick={resetToPicker}
					>
						Choose another sign-in method
					</Button>
				)}
				{phoneOtpStep === "phone" && renderGuestOption()}
			</CardContent>
		</Card>
	);

	const renderGoogleFlow = () => (
		<Card className="w-full">
			<CardHeader>
				<CardTitle className="text-2xl font-bold">Sign in with Google</CardTitle>
				<CardDescription>
					Use your Google account to continue checkout
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-4">
				{googleClientId ? (
					<GoogleSignInButton
						clientId={googleClientId}
						onCredential={handleGoogleCredential}
						disabled={isGoogleLoading}
					/>
				) : (
					<p className="text-sm text-muted-foreground">
						Google sign-in is not configured for this store.
					</p>
				)}
				{isGoogleLoading && (
					<div className="flex justify-center">
						<Loader2 className="h-5 w-5 animate-spin" />
					</div>
				)}
				{!requiresAuth && (
					<Button
						type="button"
						variant="ghost"
						className="w-full"
						onClick={resetToPicker}
					>
						Choose another sign-in method
					</Button>
				)}
				{renderGuestOption()}
			</CardContent>
		</Card>
	);

	if (activeMethod === null) {
		return renderMethodPicker();
	}

	return (
		<div className="space-y-4">
			{activeMethod === "emailOtp" && renderEmailOtpFlow()}
			{activeMethod === "emailPassword" && renderPasswordFlow()}
			{activeMethod === "phoneOtp" && renderPhoneOtpFlow()}
			{activeMethod === "google" && renderGoogleFlow()}
		</div>
	);
}

declare global {
	interface Window {
		google?: {
			accounts: {
				id: {
					initialize: (config: {
						client_id: string;
						callback: (response: { credential?: string }) => void;
					}) => void;
					renderButton: (
						parent: HTMLElement,
						options: Record<string, string | number>,
					) => void;
				};
			};
		};
	}
}
