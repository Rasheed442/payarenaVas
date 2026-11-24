import React, { useMemo, useRef, useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  FiArrowLeft,
  FiArrowRight,
  FiCalendar,
  FiCheck,
  FiCopy,
  FiCreditCard,
  FiEye,
  FiEyeOff,
  FiFileText,
  FiHeadphones,
  FiLock,
  FiShare2,
  FiShoppingBag,
  FiTag,
  FiUser,
  FiX,
  FiPrinter,
} from "react-icons/fi";
import payarenaLogo from "../assets/images/logo.svg";
import CookieConsent from "../components/CookieConsent";
import authFetch from "../helpers/authFetch";

function getUserDetails() {
  try {
    const stored = localStorage.getItem("userDetails");
    const user = stored ? JSON.parse(stored) : {};
    return user && typeof user === "object" ? user : {};
  } catch {
    return {};
  }
}

export default function WalletPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useMemo(() => getUserDetails(), []);

  const returnPath =
    location.state?.returnTo ||
    sessionStorage.getItem("returnTo") ||
    "/dashboard-v2";

  // Step flow: "secure" | "details" | "about" | "fund" | "confirm" | "success"
  const [step, setStep] = useState("secure");
  const [isWalletSecured, setIsWalletSecured] = useState(() => {
    return localStorage.getItem("payarena_wallet_active") === "true";
  });
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [profileData, setProfileData] = useState(null);
  const [isSubmittingPin, setIsSubmittingPin] = useState(false);

  // Form states for "Secure your Wallet"
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [showConfirmPin, setShowConfirmPin] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [copyFeedback, setCopyFeedback] = useState("");

  // Funding Flow States
  const [fundAmount, setFundAmount] = useState("25000");
  const [showPinModal, setShowPinModal] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [txnPin, setTxnPin] = useState(["", "", "", ""]);
  const pinInputRefs = [useRef(null), useRef(null), useRef(null), useRef(null)];
  const [referenceId, setReferenceId] = useState("PAY250897059784");
  const [txnDate, setTxnDate] = useState("22nd September 2026, 09:41 AM");

  // Fetch /auth/me immediately when landing on this page
  useEffect(() => {
    let isMounted = true;

    async function fetchUserProfile() {
      setIsLoadingProfile(true);
      try {
        const response = await authFetch("/auth/me", {
          method: "GET",
          headers: {
            Accept: "application/json",
          },
        });

        if (response.ok) {
          const resData = await response.json();
          const profile = resData?.data || resData;
          if (isMounted && profile) {
            setProfileData(profile);
            const isPinSet = Boolean(profile.is_pin_set);
            setIsWalletSecured(isPinSet);
            if (isPinSet) {
              setStep("details");
            } else {
              setStep("secure");
            }
            return;
          }
        }
      } catch (err) {
        console.error("Failed to fetch /auth/me:", err);
      } finally {
        if (isMounted) {
          setIsLoadingProfile(false);
        }
      }

      // Fallback if network or unauthenticated
      if (isMounted) {
        const savedActive = localStorage.getItem("payarena_wallet_active") === "true";
        if (savedActive) {
          setIsWalletSecured(true);
          setStep("details");
        } else {
          setIsWalletSecured(false);
          setStep("secure");
        }
      }
    }

    fetchUserProfile();

    return () => {
      isMounted = false;
    };
  }, []);

  // User details for "Wallet Details" with profileData priority
  const firstName =
    profileData?.first_name?.trim() ||
    user.FirstName?.trim()?.split(/\s+/)[0] ||
    "David";
  const lastName =
    profileData?.last_name?.trim() ||
    user.LastName?.trim()?.split(/\s+/)[0] ||
    "Obalola";
  const walletName =
    profileData?.wallet_account_name ||
    [firstName, lastName].filter(Boolean).join(" ") ||
    "David Obalola";
  const walletNumber =
    profileData?.wallet_account_number ||
    user.PhoneNumber ||
    user.WalletNumber ||
    user.AccountNumber ||
    "0520001470";
  const bankName =
    profileData?.wallet_bank_name ||
    "Hope PSB";

  // Validation rules for "Secure your Wallet" PIN
  const isLengthValid = pin.length === 6;
  const isNumbersOnly = pin.length > 0 && /^\d+$/.test(pin);
  const doPinsMatch = pin.length === 6 && confirmPin.length === 6 && pin === confirmPin;
  const isFormValid = isLengthValid && isNumbersOnly && doPinsMatch;

  const handlePinChange = (e) => {
    const val = e.target.value.replace(/\D/g, "").slice(0, 6);
    setPin(val);
    setErrorMessage("");
  };

  const handleConfirmPinChange = (e) => {
    const val = e.target.value.replace(/\D/g, "").slice(0, 6);
    setConfirmPin(val);
    setErrorMessage("");
  };

  const handleSecureWallet = async (e) => {
    e.preventDefault();
    if (!isLengthValid) {
      setErrorMessage("PIN must be a 6-digit number.");
      return;
    }
    if (!isNumbersOnly) {
      setErrorMessage("PIN must contain numbers only.");
      return;
    }
    if (pin !== confirmPin) {
      setErrorMessage("PINs do not match. Please re-enter.");
      return;
    }

    setIsSubmittingPin(true);
    setErrorMessage("");

    try {
      const response = await authFetch("/auth/pin/set", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ pin }),
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        try {
          localStorage.setItem("payarena_wallet_pin", pin);
          localStorage.setItem("payarena_wallet_active", "true");
        } catch (err) {
          console.error(err);
        }

        setIsWalletSecured(true);

        // Refresh profile data from /auth/me so wallet_account_number and status are freshly synced
        try {
          const meRes = await authFetch("/auth/me", {
            method: "GET",
            headers: { Accept: "application/json" },
          });
          if (meRes.ok) {
            const meData = await meRes.json();
            const profile = meData?.data || meData;
            if (profile) setProfileData(profile);
          }
        } catch {
          setProfileData((prev) => (prev ? { ...prev, is_pin_set: true } : { is_pin_set: true }));
        }

        setStep("details");
        setCopyFeedback("PIN set successfully!");
        setTimeout(() => setCopyFeedback(""), 2500);
      } else {
        const errorMsg =
          data?.message ||
          data?.detail ||
          data?.error ||
          (typeof data === "string" ? data : null) ||
          "Failed to set PIN. Please check your network and try again.";
        setErrorMessage(errorMsg);
      }
    } catch (err) {
      console.error("Set PIN request failed:", err);
      setErrorMessage("An unexpected error occurred while setting your PIN. Please try again.");
    } finally {
      setIsSubmittingPin(false);
    }
  };

  const handleCopy = (text, label) => {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(text);
    setCopyFeedback(`${label} copied!`);
    setTimeout(() => setCopyFeedback(""), 2500);
  };

  const handleShare = async () => {
    const shareData = {
      title: "Payarena Wallet",
      text: "Pay bills, transfer funds, and shop effortlessly with Payarena Wallet!",
      url: window.location.origin,
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        // Ignored
      }
    } else {
      handleCopy(window.location.origin, "App link");
    }
  };

  const handleReturn = () => {
    sessionStorage.removeItem("fromDashboard");
    sessionStorage.removeItem("returnTo");
    navigate(returnPath);
  };

  // Format funding amount with commas
  const formattedAmount = useMemo(() => {
    const num = parseInt(fundAmount.replace(/\D/g, "") || "0", 10);
    return num.toLocaleString();
  }, [fundAmount]);

  // Txn PIN input handler (4-box OTP style)
  const handleTxnPinChange = (index, value) => {
    const clean = value.replace(/\D/g, "").slice(-1);
    const newPin = [...txnPin];
    newPin[index] = clean;
    setTxnPin(newPin);

    // Auto focus next box
    if (clean && index < 3) {
      pinInputRefs[index + 1].current?.focus();
    }

    // If all 4 digits entered, complete transaction automatically
    if (clean && newPin.filter(Boolean).length === 4) {
      setTimeout(() => {
        // Generate ref and timestamp
        const randomRef = "PAY" + Math.floor(100000000000 + Math.random() * 900000000000);
        setReferenceId(randomRef);
        const now = new Date();
        const dateStr = now.toLocaleDateString("en-GB", {
          day: "numeric",
          month: "long",
          year: "numeric",
        });
        const timeStr = now.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
        });
        setTxnDate(`${dateStr}, ${timeStr}`);

        setShowPinModal(false);
        setTxnPin(["", "", "", ""]);
        setStep("success");
      }, 400);
    }
  };

  const handleTxnPinKeyDown = (index, e) => {
    if (e.key === "Backspace" && !txnPin[index] && index > 0) {
      pinInputRefs[index - 1].current?.focus();
    }
  };

  useEffect(() => {
    if (showPinModal) {
      setTimeout(() => pinInputRefs[0].current?.focus(), 150);
    }
  }, [showPinModal]);

  return (
    <div
      className="min-h-screen bg-[#f8fafc] text-[#1a1210] flex flex-col overflow-x-hidden max-w-full"
      style={{ fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif" }}
    >
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 flex h-14 sm:h-16 w-full items-center justify-between border-b border-[#e5e7eb] bg-white/95 px-3 sm:px-6 md:px-8 backdrop-blur-md gap-2">
        <Link
          to={returnPath}
          aria-label="Payarena home"
          className="flex items-center shrink-0"
        >
          <img
            src={payarenaLogo}
            alt="Payarena"
            className="h-6 sm:h-8 w-auto object-contain"
          />
        </Link>

        {/* View Switcher Tabs - Wallet Details is hidden until PIN validation is passed */}
        <div className="flex items-center gap-1 rounded-xl bg-[#f1f5f9] p-1 text-[11px] sm:text-[12px] font-medium shrink-0">
          <button
            type="button"
            onClick={() => setStep("secure")}
            className={`flex items-center gap-1 sm:gap-1.5 rounded-lg px-2 sm:px-3 py-1 sm:py-1.5 transition-all ${step === "secure"
                ? "bg-white text-[#f26a10] shadow-sm font-semibold"
                : "text-[#64748b] hover:text-[#0f172a]"
              }`}
          >
            <FiLock size={12} className="shrink-0 sm:w-[13px] sm:h-[13px]" />
            <span className="whitespace-nowrap">Secure Wallet</span>
          </button>
          {isWalletSecured && (
            <button
              type="button"
              onClick={() => setStep("details")}
              className={`flex items-center gap-1 sm:gap-1.5 rounded-lg px-2 sm:px-3 py-1 sm:py-1.5 transition-all ${step === "details" ||
                  step === "about" ||
                  step === "fund" ||
                  step === "confirm" ||
                  step === "success"
                  ? "bg-white text-[#f26a10] shadow-sm font-semibold"
                  : "text-[#64748b] hover:text-[#0f172a]"
                }`}
            >
              <FiCreditCard size={12} className="shrink-0 sm:w-[13px] sm:h-[13px]" />
              <span className="whitespace-nowrap">Wallet Details</span>
            </button>
          )}
        </div>

        {/* Return Button */}
        <button
          type="button"
          onClick={handleReturn}
          className="flex items-center gap-1.5 rounded-xl bg-[#f26a10] px-2.5 sm:px-4 py-1.5 sm:py-2 text-[11.5px] sm:text-[13px] font-semibold text-white shadow-sm hover:bg-[#e05a06] transition-colors shrink-0"
        >
          <FiArrowLeft size={14} className="shrink-0 sm:w-4 sm:h-4" />
          <span className="hidden min-md:inline">Return to Dashboard</span>
          <span className="min-md:hidden">Back</span>
        </button>
      </header>

      {/* Copy Notification Toast */}
      {copyFeedback && (
        <div className="fixed top-18 sm:top-20 left-1/2 -translate-x-1/2 z-50 rounded-full bg-[#1e293b] px-3.5 sm:px-4 py-1.5 sm:py-2 text-[12px] sm:text-[12.5px] font-medium text-white shadow-lg flex items-center gap-2 animate-fade-in whitespace-nowrap">
          <FiCheck size={14} className="text-[#22c55e]" />
          <span>{copyFeedback}</span>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 flex items-center justify-center px-3 sm:px-4 py-6 sm:py-10 min-md:py-14 w-full">
        {isLoadingProfile ? (
          <div className="w-full max-w-[460px] rounded-[24px] sm:rounded-[32px] border border-[#e5e7eb] bg-white p-8 sm:p-12 shadow-[0_4px_25px_rgba(0,0,0,0.03)] text-center transition-all mx-auto flex flex-col items-center justify-center">
            <div className="h-10 w-10 sm:h-12 sm:w-12 animate-spin rounded-full border-4 border-[#f26a10]/20 border-t-[#f26a10]" />
            <p className="mt-4 text-[14px] sm:text-[15px] font-semibold text-[#111827]">
              Checking wallet status...
            </p>
            <p className="mt-1 text-[12px] sm:text-[13px] text-[#64748b]">
              Please wait a moment
            </p>
          </div>
        ) : (
          <>
            {/* ============================================================== */}
            {/* STEP 1: SECURE YOUR WALLET */}
            {/* ============================================================== */}
            {step === "secure" && (
              <div className="w-full max-w-[460px] rounded-[24px] sm:rounded-[32px] border border-[#e5e7eb] bg-white p-5 sm:p-8 min-md:p-9 shadow-[0_4px_25px_rgba(0,0,0,0.03)] text-center transition-all mx-auto">
                <h1 className="text-[22px] sm:text-[26px] min-md:text-[28px] font-bold text-[#111827] tracking-tight">
                  Secure your Wallet
                </h1>
                <p className="mt-1.5 sm:mt-2 text-[12.5px] sm:text-[13.5px] text-[#4b5563]">
                  Create a 6 - digit PIN for your Payarena wallet.
                </p>

                {/* Blue Info Notice */}
                <div className="mt-5 sm:mt-6 flex items-start gap-2.5 sm:gap-3 rounded-2xl bg-[#eff6ff] border border-[#dbeafe] p-3 sm:p-4 text-left">
                  <div className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#0284c7] text-white text-[10px] font-bold">
                    i
                  </div>
                  <p className="text-[11.5px] sm:text-[12.5px] leading-relaxed text-[#0284c7] font-medium">
                    {profileData?.email
                      ? `Your account (${profileData.email}) does not have a transaction PIN set. Please create your 6-digit PIN to secure and access your wallet.`
                      : "Please create a 6-digit transaction PIN to secure and access your Payarena wallet."}
                  </p>
                </div>

                {/* PIN Inputs Form */}
                <form onSubmit={handleSecureWallet} className="mt-5 sm:mt-6 text-left">
                  {/* Enter PIN */}
                  <div>
                    <label className="block text-[12.5px] sm:text-[13px] font-semibold text-[#374151] mb-1.5 sm:mb-2">
                      Enter PIN
                    </label>
                    <div className="relative flex items-center">
                      <input
                        type={showPin ? "text" : "password"}
                        inputMode="numeric"
                        maxLength={6}
                        value={pin}
                        onChange={handlePinChange}
                        placeholder="••••••••••••"
                        className="w-full rounded-2xl border border-[#d1d5db] px-3.5 sm:px-4 py-3 sm:py-3.5 text-[14px] sm:text-[15px] tracking-[0.25em] text-[#111827] placeholder:text-[#9ca3af] placeholder:tracking-[0.2em] focus:border-[#f26a10] focus:outline-none focus:ring-2 focus:ring-[#f26a10]/20 transition-all font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPin(!showPin)}
                        className="absolute right-3.5 sm:right-4 text-[#9ca3af] hover:text-[#4b5563] transition-colors p-1"
                        aria-label={showPin ? "Hide PIN" : "Show PIN"}
                      >
                        {showPin ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                      </button>
                    </div>
                  </div>

                  {/* Confirm PIN */}
                  <div className="mt-3.5 sm:mt-4">
                    <label className="block text-[12.5px] sm:text-[13px] font-semibold text-[#374151] mb-1.5 sm:mb-2">
                      Confirm PIN
                    </label>
                    <div className="relative flex items-center">
                      <input
                        type={showConfirmPin ? "text" : "password"}
                        inputMode="numeric"
                        maxLength={6}
                        value={confirmPin}
                        onChange={handleConfirmPinChange}
                        placeholder="••••••••••••"
                        className="w-full rounded-2xl border border-[#d1d5db] px-3.5 sm:px-4 py-3 sm:py-3.5 text-[14px] sm:text-[15px] tracking-[0.25em] text-[#111827] placeholder:text-[#9ca3af] placeholder:tracking-[0.2em] focus:border-[#f26a10] focus:outline-none focus:ring-2 focus:ring-[#f26a10]/20 transition-all font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPin(!showConfirmPin)}
                        className="absolute right-3.5 sm:right-4 text-[#9ca3af] hover:text-[#4b5563] transition-colors p-1"
                        aria-label={showConfirmPin ? "Hide PIN" : "Show PIN"}
                      >
                        {showConfirmPin ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                      </button>
                    </div>
                  </div>

                  {/* Error Message */}
                  {errorMessage && (
                    <p className="mt-2 text-[12px] font-medium text-[#dc2626]">
                      {errorMessage}
                    </p>
                  )}

                  {/* Mismatch Warning */}
                  {confirmPin.length === 6 && pin.length === 6 && pin !== confirmPin && (
                    <p className="mt-2 text-[12px] font-medium text-[#dc2626]">
                      PINs do not match
                    </p>
                  )}

                  {/* Validation Requirements Box */}
                  <div className="mt-4 sm:mt-5 rounded-2xl bg-[#eff6ff] border border-[#dbeafe] p-3.5 sm:p-4 text-left">
                    <p className="text-[12.5px] sm:text-[13px] font-bold text-[#0284c7]">PIN must be:</p>
                    <div className="mt-2 space-y-1.5 sm:space-y-2">
                      <div className="flex items-center gap-2.5 text-[12px] sm:text-[13px] text-[#4b5563]">
                        {isLengthValid ? (
                          <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#22c55e] text-white text-[10px] transition-all">
                            <FiCheck strokeWidth={3} size={10} />
                          </span>
                        ) : (
                          <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#9ca3af] bg-transparent transition-all" />
                        )}
                        <span>Must be a 6 - digit number</span>
                      </div>
                      <div className="flex items-center gap-2.5 text-[12px] sm:text-[13px] text-[#4b5563]">
                        {isNumbersOnly ? (
                          <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#22c55e] text-white text-[10px] transition-all">
                            <FiCheck strokeWidth={3} size={10} />
                          </span>
                        ) : (
                          <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#9ca3af] bg-transparent transition-all" />
                        )}
                        <span>Numbers only</span>
                      </div>
                    </div>
                  </div>

                  {/* Continue Button */}
                  <button
                    type="submit"
                    disabled={!isFormValid || isSubmittingPin}
                    className={`mt-5 sm:mt-6 flex h-12 sm:h-13 w-full items-center justify-center gap-2 rounded-2xl py-3 sm:py-3.5 text-[14px] sm:text-[15px] font-semibold text-white transition-all ${
                      isFormValid && !isSubmittingPin
                        ? "bg-[#f26a10] hover:bg-[#e05a06] shadow-md shadow-[#f26a10]/20 cursor-pointer"
                        : "bg-[#fcd3b6] cursor-not-allowed"
                    }`}
                  >
                    {isSubmittingPin ? (
                      <div className="flex items-center gap-2">
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        <span>Setting PIN...</span>
                      </div>
                    ) : (
                      <>
                        <span>Continue</span>
                        <FiArrowRight size={18} />
                      </>
                    )}
                  </button>
                </form>

                {/* Footer Notice */}
                <div className="mt-3.5 sm:mt-4 flex items-center justify-center gap-1.5 text-[11.5px] sm:text-[12px] text-[#0284c7]">
                  <div className="flex h-3.5 w-3.5 items-center justify-center rounded-full border border-[#0284c7] text-[9px] font-bold leading-none">
                    i
                  </div>
                  <span>This will only take a few seconds</span>
                </div>
              </div>
            )}

        {/* ============================================================== */}
        {/* STEP 2: WALLET DETAILS */}
        {/* ============================================================== */}
        {step === "details" && (
          <div className="w-full max-w-[460px] rounded-[24px] sm:rounded-[32px] border border-[#e5e7eb] bg-white p-5 sm:p-8 min-md:p-9 shadow-[0_4px_25px_rgba(0,0,0,0.03)] transition-all mx-auto">
            {/* Account Details Box */}
            <div className="rounded-2xl bg-[#eff6ff] p-4.5 sm:p-6 text-left">
              {/* Wallet Name */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11.5px] sm:text-[12px] font-medium text-[#64748b]">
                    Your Payarena Wallet Name
                  </p>
                  <p className="mt-1 text-[15px] sm:text-[16px] font-bold text-[#111827] truncate">
                    {walletName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(walletName, "Wallet name")}
                  className="text-[#64748b] hover:text-[#111827] p-1.5 rounded-lg hover:bg-black/5 transition-colors shrink-0"
                  title="Copy wallet name"
                  aria-label="Copy wallet name"
                >
                  <FiCopy size={16} />
                </button>
              </div>

              {/* Wallet Number */}
              <div className="mt-4 sm:mt-5 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11.5px] sm:text-[12px] font-medium text-[#64748b]">
                    Your Payarena Wallet Number
                  </p>
                  <p className="mt-1 text-[15px] sm:text-[16px] font-bold tracking-wide text-[#111827] truncate">
                    {walletNumber}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(walletNumber, "Wallet number")}
                  className="text-[#64748b] hover:text-[#111827] p-1.5 rounded-lg hover:bg-black/5 transition-colors shrink-0"
                  title="Copy wallet number"
                  aria-label="Copy wallet number"
                >
                  <FiCopy size={16} />
                </button>
              </div>

              {/* Bank Name */}
              <div className="mt-4 sm:mt-5">
                <p className="text-[11.5px] sm:text-[12px] font-medium text-[#64748b]">Bank Name</p>
                <p className="mt-1 text-[15px] sm:text-[16px] font-bold text-[#111827]">
                  {bankName}
                </p>
              </div>
            </div>

            {/* Instruction Notice */}
            <div className="mt-4 sm:mt-5 flex items-center gap-2 text-[11.5px] sm:text-[12px] text-[#4b5563]">
              <div className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#0284c7] text-white text-[10px] font-bold">
                i
              </div>
              <p>
                Send money to this wallet and choose{" "}
                <span className="font-semibold text-[#111827]">{bankName}</span> as bank
              </p>
            </div>

            {/* Action 1: Fund your wallet */}
            <button
              type="button"
              onClick={() => setStep("fund")}
              className="mt-5 sm:mt-6 flex h-12 sm:h-13 w-full items-center justify-center gap-2 rounded-2xl bg-[#ea580c] py-3 sm:py-3.5 text-[14px] sm:text-[15px] font-semibold text-white shadow-md shadow-[#ea580c]/20 hover:bg-[#c2410c] transition-all cursor-pointer"
            >
              <span>Fund your wallet</span>
              <FiArrowRight size={18} />
            </button>

            {/* Action 2: About payarena wallet */}
            <button
              type="button"
              onClick={() => setStep("about")}
              className="mt-2.5 sm:mt-3 flex h-12 sm:h-13 w-full items-center justify-center rounded-2xl border border-[#38bdf8] py-3 sm:py-3.5 text-[14px] sm:text-[15px] font-semibold text-[#0284c7] hover:bg-[#f0f9ff] transition-colors cursor-pointer"
            >
              About payarena wallet
            </button>

            {/* Action 3: Share App pill */}
            <div className="mt-5 sm:mt-6 flex justify-center">
              <button
                type="button"
                onClick={handleShare}
                className="flex items-center gap-2 rounded-2xl border border-[#e5e7eb] bg-white px-5 sm:px-6 py-2 sm:py-2.5 text-[12.5px] sm:text-[13px] font-semibold text-[#374151] shadow-sm hover:bg-gray-50 transition-all cursor-pointer"
              >
                <FiShare2 size={15} />
                <span>Share App</span>
              </button>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* STEP 3: ABOUT PAYARENA WALLET */}
        {/* ============================================================== */}
        {step === "about" && (
          <div className="w-full max-w-[460px] rounded-[24px] sm:rounded-[32px] border border-[#e5e7eb] bg-white p-5 sm:p-8 min-md:p-10 shadow-[0_4px_25px_rgba(0,0,0,0.03)] text-left transition-all relative mx-auto">
            {/* Back button */}
            <button
              type="button"
              onClick={() => setStep("details")}
              className="mb-3 sm:mb-4 flex items-center gap-1.5 text-[12px] sm:text-[12.5px] font-semibold text-[#64748b] hover:text-[#0f172a] transition-colors"
            >
              <FiArrowLeft size={14} /> Back to wallet
            </button>

            {/* Orange Wallet Icon Badge */}
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#ea580c] mx-auto flex items-center justify-center text-white shadow-md">
              <svg width="36" height="36" viewBox="0 0 48 48" fill="none" className="sm:w-10 sm:h-10">
                <path
                  d="M12 16V13C12 11.3431 13.3431 10 15 10H33C34.6569 10 36 11.3431 36 13V16"
                  stroke="white"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                <rect x="8" y="16" width="32" height="22" rx="5" fill="white" />
                <rect x="25" y="23" width="13" height="8" rx="4" fill="#ea580c" />
                <circle cx="29.5" cy="27" r="1.5" fill="white" />
              </svg>
            </div>

            {/* Section 1 */}
            <h2 className="text-[16px] sm:text-[17px] font-bold text-[#111827] mt-6 sm:mt-8">
              How to fund Payarena wallet
            </h2>

            <div className="mt-2.5 sm:mt-3">
              <p className="text-[12.5px] sm:text-[13px] font-semibold text-[#111827]">Option 1</p>
              <p className="text-[12px] sm:text-[13px] text-[#4b5563] mt-1 leading-relaxed">
                Transfer funds from any bank into your Payarena wallet number and select{" "}
                <span className="font-semibold text-[#111827]">Hope PSB</span> as the bank name
              </p>
            </div>

            <div className="mt-3.5 sm:mt-4">
              <p className="text-[12.5px] sm:text-[13px] font-semibold text-[#111827]">Option 2</p>
              <p className="text-[12px] sm:text-[13px] text-[#4b5563] mt-1 leading-relaxed">
                Under profile setting, click <span className="font-semibold text-[#111827]">Manage Accounts</span> menu, select the bank that has the account you want to link and complete the linking process as determined by your bank.
              </p>
            </div>

            {/* Section 2 */}
            <h2 className="text-[16px] sm:text-[17px] font-bold text-[#111827] mt-5 sm:mt-7">
              How to use Payarena wallet
            </h2>
            <p className="text-[12px] sm:text-[13px] text-[#4b5563] mt-1.5 sm:mt-2 leading-relaxed">
              Use your wallet as the fastest means of paying for items purchased at checkout.
            </p>

            {/* Need Help link */}
            {/* <div className="mt-7 sm:mt-9 flex justify-center">
              <a
                href="#contact"
                onClick={(e) => {
                  e.preventDefault();
                  alert("Payarena Support: 0700-PAYARENA (0700-72927362) | Email: support@payarena.com");
                }}
                className="flex items-center gap-2 text-[12.5px] sm:text-[13px] font-medium text-[#0284c7] hover:underline"
              >
                <FiHeadphones size={15} />
                <span>Need Help? Contact Support</span>
              </a>
            </div> */}
          </div>
        )}

        {/* ============================================================== */}
        {/* STEP 4: FUND YOUR WALLET INPUT */}
        {/* ============================================================== */}
        {step === "fund" && (
          <div className="w-full max-w-[460px] rounded-[24px] sm:rounded-[32px] border border-[#e5e7eb] bg-white p-5 sm:p-8 min-md:p-10 shadow-[0_4px_25px_rgba(0,0,0,0.03)] text-center transition-all relative mx-auto">
            {/* Back button */}
            <div className="text-left mb-2">
              <button
                type="button"
                onClick={() => setStep("details")}
                className="flex items-center gap-1.5 text-[12px] sm:text-[12.5px] font-semibold text-[#64748b] hover:text-[#0f172a] transition-colors"
              >
                <FiArrowLeft size={14} /> Back
              </button>
            </div>

            {/* Orange Wallet Icon Badge */}
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#ea580c] mx-auto flex items-center justify-center text-white shadow-md">
              <svg width="36" height="36" viewBox="0 0 48 48" fill="none" className="sm:w-10 sm:h-10">
                <path
                  d="M12 16V13C12 11.3431 13.3431 10 15 10H33C34.6569 10 36 11.3431 36 13V16"
                  stroke="white"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                <rect x="8" y="16" width="32" height="22" rx="5" fill="white" />
                <rect x="25" y="23" width="13" height="8" rx="4" fill="#ea580c" />
                <circle cx="29.5" cy="27" r="1.5" fill="white" />
              </svg>
            </div>

            <h2 className="text-[18px] sm:text-[20px] min-md:text-[22px] font-semibold text-[#111827] mt-5 sm:mt-6 tracking-tight leading-snug px-2">
              Fund your wallet with payment card & more
            </h2>

            {/* Amount input */}
            <div className="mt-5 sm:mt-7">
              <div className="relative flex items-center">
                <input
                  type="text"
                  inputMode="numeric"
                  value={formattedAmount}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/\D/g, "");
                    setFundAmount(raw);
                  }}
                  placeholder="Enter amount"
                  className="w-full rounded-2xl border border-[#e5e7eb] px-4 py-3 sm:py-3.5 text-[14px] sm:text-[15px] font-semibold text-[#111827] placeholder:text-[#9ca3af] placeholder:font-normal focus:border-[#f26a10] focus:outline-none focus:ring-2 focus:ring-[#f26a10]/20 transition-all text-center"
                />
              </div>
            </div>

            {/* Continue Button */}
            <button
              type="button"
              onClick={() => {
                if (parseInt(fundAmount, 10) > 0) {
                  setStep("confirm");
                }
              }}
              disabled={!fundAmount || parseInt(fundAmount, 10) <= 0}
              className={`mt-5 sm:mt-7 flex h-12 sm:h-13 w-full items-center justify-center gap-2 rounded-2xl py-3 sm:py-3.5 text-[14px] sm:text-[15px] font-semibold text-white transition-all ${fundAmount && parseInt(fundAmount, 10) > 0
                  ? "bg-[#ea580c] hover:bg-[#c2410c] shadow-md shadow-[#ea580c]/20 cursor-pointer"
                  : "bg-[#fcd3b6] cursor-not-allowed"
                }`}
            >
              <span>Continue</span>
              <FiArrowRight size={18} />
            </button>
          </div>
        )}

        {/* ============================================================== */}
        {/* STEP 5: CONFIRM DETAILS */}
        {/* ============================================================== */}
        {step === "confirm" && (
          <div className="w-full max-w-[460px] rounded-[24px] sm:rounded-[32px] border border-[#e5e7eb] bg-white p-5 sm:p-8 min-md:p-10 shadow-[0_4px_25px_rgba(0,0,0,0.03)] text-center transition-all relative mx-auto">
            {/* Back button */}
            <div className="text-left mb-2">
              <button
                type="button"
                onClick={() => setStep("fund")}
                className="flex items-center gap-1.5 text-[12px] sm:text-[12.5px] font-semibold text-[#64748b] hover:text-[#0f172a] transition-colors"
              >
                <FiArrowLeft size={14} /> Back
              </button>
            </div>

            {/* Blue Speech/Lock Badge */}
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#0284c7] ring-6 sm:ring-8 ring-[#e0f2fe] mx-auto flex items-center justify-center text-white shadow-md">
              <svg width="30" height="30" viewBox="0 0 36 36" fill="none" className="sm:w-[34px] sm:h-[34px]">
                <rect x="6" y="8" width="24" height="17" rx="4" fill="white" />
                <path d="M12 25L9 29V25H12Z" fill="white" />
                <circle cx="12" cy="14" r="1.5" fill="#0284c7" />
                <circle cx="16.5" cy="14" r="1.5" fill="#0284c7" />
                <circle cx="21" cy="14" r="1.5" fill="#0284c7" />
                <rect x="18" y="16" width="9" height="7" rx="1.5" fill="#0284c7" />
                <path d="M20 16V14C20 12.9 21.1 12 22.5 12C23.9 12 25 12.9 25 14V16" stroke="#0284c7" strokeWidth="1.5" />
              </svg>
            </div>

            <h2 className="text-[20px] sm:text-[22px] font-bold text-[#111827] mt-5 sm:mt-6 tracking-tight">
              Confirm Details
            </h2>
            <p className="text-[12.5px] sm:text-[13px] text-[#6b7280] mt-1 sm:mt-1.5">
              Review the details below before proceeding to pay
            </p>

            {/* Transaction Details Box */}
            <div className="mt-5 sm:mt-6 rounded-2xl bg-[#f8fafc] border border-[#f1f5f9] p-4 sm:p-5 text-left space-y-3 sm:space-y-3.5">
              <p className="text-[12.5px] sm:text-[13px] font-bold text-[#374151]">Transaction Details</p>

              {/* Merchant */}
              <div className="flex items-center justify-between text-[12.5px] sm:text-[13px] gap-2">
                <span className="flex items-center gap-2 text-[#64748b] shrink-0">
                  <FiShoppingBag size={14} className="text-[#0284c7]" />
                  Merchant
                </span>
                <span className="font-semibold text-[#111827] truncate">Payarena Mall</span>
              </div>

              {/* Amount */}
              <div className="flex items-center justify-between text-[12.5px] sm:text-[13px] gap-2">
                <span className="flex items-center gap-2 text-[#64748b] shrink-0">
                  <FiTag size={14} className="text-[#ea580c]" />
                  Amount
                </span>
                <span className="font-extrabold text-[#111827]">₦{formattedAmount || "25,000"}.00</span>
              </div>

              {/* Payment Method */}
              <div className="flex items-center justify-between text-[12.5px] sm:text-[13px] gap-2">
                <span className="flex items-center gap-2 text-[#64748b] shrink-0">
                  <FiCreditCard size={14} className="text-[#0284c7]" />
                  Payment Method
                </span>
                <span className="font-semibold text-[#111827] truncate">Payarena Wallet</span>
              </div>

              {/* Wallet Owner */}
              <div className="flex items-center justify-between text-[12.5px] sm:text-[13px] gap-2">
                <span className="flex items-center gap-2 text-[#64748b] shrink-0">
                  <FiUser size={14} className="text-[#0284c7]" />
                  Wallet Owner
                </span>
                <span className="font-semibold text-[#111827] truncate">{walletName}</span>
              </div>
            </div>

            {/* Proceed to Pay Button */}
            <button
              type="button"
              onClick={() => setShowPinModal(true)}
              className="mt-6 sm:mt-7 flex h-12 sm:h-13 w-full items-center justify-center gap-2 rounded-2xl bg-[#ea580c] py-3 sm:py-3.5 text-[14px] sm:text-[15px] font-semibold text-white shadow-md shadow-[#ea580c]/20 hover:bg-[#c2410c] transition-all cursor-pointer"
            >
              <span>Proceed to Pay</span>
              <FiArrowRight size={18} />
            </button>
          </div>
        )}

        {/* ============================================================== */}
        {/* STEP 6: ENTER TRANSACTION PIN MODAL */}
        {/* ============================================================== */}
        {showPinModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
          >
            <div className="w-full max-w-[390px] sm:max-w-[420px] rounded-3xl bg-white p-5 sm:p-7 shadow-2xl relative text-center animate-fade-in mx-auto">
              {/* Close Button top-left */}
              <button
                type="button"
                onClick={() => {
                  setShowPinModal(false);
                  setTxnPin(["", "", "", ""]);
                }}
                className="absolute top-4 left-4 sm:top-5 sm:left-5 flex h-7 w-7 items-center justify-center rounded-full bg-gray-100 text-[#9ca3af] hover:text-[#4b5563] transition-colors"
                aria-label="Close"
              >
                <FiX size={15} />
              </button>

              <h3 className="text-[16px] sm:text-[17px] font-bold text-[#111827] mt-2 sm:mt-3">
                Enter Transaction PIN
              </h3>

              {/* Exactly 4 OTP Digit Boxes */}
              <div className="mt-5 sm:mt-6 flex items-center justify-center gap-2.5 sm:gap-3">
                {[0, 1, 2, 3].map((idx) => (
                  <input
                    key={idx}
                    ref={pinInputRefs[idx]}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={txnPin[idx]}
                    onChange={(e) => handleTxnPinChange(idx, e.target.value)}
                    onKeyDown={(e) => handleTxnPinKeyDown(idx, e)}
                    className={`h-11 w-11 sm:h-13 sm:w-13 rounded-xl text-center text-[20px] sm:text-[22px] font-bold text-[#111827] outline-none transition-all ${txnPin[idx]
                        ? "border-2 border-[#ea580c] bg-white shadow-sm"
                        : "border border-gray-300 bg-white focus:border-[#ea580c] focus:ring-2 focus:ring-[#ea580c]/20"
                      }`}
                  />
                ))}
              </div>

              {/* Forgot link */}
              <a
                href="#forgot"
                onClick={(e) => {
                  e.preventDefault();
                  alert("To reset your transaction PIN, please visit Security Settings or contact support.");
                }}
                className="mt-5 sm:mt-6 block text-[12.5px] sm:text-[13px] font-semibold text-[#0284c7] hover:underline"
              >
                Forgot Transaction PIN?
              </a>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* STEP 7: TRANSACTION APPROVED */}
        {/* ============================================================== */}
        {step === "success" && (
          <div className="w-full max-w-[460px] rounded-[24px] sm:rounded-[32px] border border-[#e5e7eb] bg-white p-5 sm:p-8 min-md:p-10 shadow-[0_4px_25px_rgba(0,0,0,0.03)] text-center transition-all mx-auto">
            {/* Green Badge with Festive Confetti Dots */}
            <div className="relative mx-auto w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center">
              {/* Confetti dots */}
              <span className="absolute -top-1 left-4 h-2 w-2 rounded-full bg-[#ef4444]" />
              <span className="absolute top-1 right-3 h-2 w-2 rounded-full bg-[#0ea5e9]" />
              <span className="absolute bottom-2 -left-1 h-2 w-2 rounded-full bg-[#f59e0b]" />
              <span className="absolute -bottom-1 right-5 h-2.5 w-2.5 rounded-full bg-[#ea580c]" />
              <span className="absolute top-8 -left-3 h-1.5 w-1.5 rounded-full bg-[#10b981]" />
              <span className="absolute top-10 -right-2 h-2 w-2 rounded-full bg-[#8b5cf6]" />

              {/* Main Green Check Badge */}
              <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-full bg-[#22c55e] flex items-center justify-center text-white shadow-lg shadow-[#22c55e]/30">
                <FiCheck size={32} strokeWidth={3.5} className="sm:w-9 sm:h-9" />
              </div>
            </div>

            <h2 className="text-[20px] sm:text-[22px] font-bold text-[#111827] mt-4 sm:mt-5 tracking-tight">
              Transaction Approved
            </h2>
            <p className="text-[12.5px] sm:text-[13px] text-[#6b7280] mt-1 sm:mt-1.5">
              Your payment was successful
            </p>

            {/* Approved Details Box */}
            <div className="mt-5 sm:mt-6 rounded-2xl bg-[#f8fafc] border border-[#f1f5f9] p-4 sm:p-5 text-left space-y-3 sm:space-y-3.5">
              <p className="text-[12.5px] sm:text-[13px] font-bold text-[#374151]">Transaction Details</p>

              {/* Merchant */}
              <div className="flex items-center justify-between text-[12.5px] sm:text-[13px] gap-2">
                <span className="flex items-center gap-2 text-[#64748b] shrink-0">
                  <FiShoppingBag size={14} className="text-[#0284c7]" />
                  Merchant
                </span>
                <span className="font-semibold text-[#111827] truncate">Payarena Mall</span>
              </div>

              {/* Amount */}
              <div className="flex items-center justify-between text-[12.5px] sm:text-[13px] gap-2">
                <span className="flex items-center gap-2 text-[#64748b] shrink-0">
                  <FiTag size={14} className="text-[#ea580c]" />
                  Amount
                </span>
                <span className="font-extrabold text-[#111827]">₦{formattedAmount || "25,000"}.00</span>
              </div>

              {/* Payment Method */}
              <div className="flex items-center justify-between text-[12.5px] sm:text-[13px] gap-2">
                <span className="flex items-center gap-2 text-[#64748b] shrink-0">
                  <FiCreditCard size={14} className="text-[#0284c7]" />
                  Payment Method
                </span>
                <span className="font-semibold text-[#111827] truncate">Payarena Wallet</span>
              </div>

              {/* Wallet Owner */}
              <div className="flex items-center justify-between text-[12.5px] sm:text-[13px] gap-2">
                <span className="flex items-center gap-2 text-[#64748b] shrink-0">
                  <FiUser size={14} className="text-[#0284c7]" />
                  Wallet Owner
                </span>
                <span className="font-semibold text-[#111827] truncate">{walletName}</span>
              </div>

              {/* Date & Time */}
              <div className="flex items-center justify-between text-[12.5px] sm:text-[13px] gap-2">
                <span className="flex items-center gap-2 text-[#64748b] shrink-0">
                  <FiCalendar size={14} className="text-[#10b981]" />
                  Date & Time
                </span>
                <span className="font-medium text-[#111827] text-right truncate">{txnDate}</span>
              </div>

              {/* Reference ID */}
              <div className="flex items-center justify-between text-[12.5px] sm:text-[13px] gap-2">
                <span className="flex items-center gap-2 text-[#64748b] shrink-0">
                  <FiFileText size={14} className="text-[#64748b]" />
                  Reference ID
                </span>
                <span className="font-mono text-[11px] sm:text-[12px] font-semibold text-[#111827] flex items-center gap-1.5 truncate">
                  <span className="truncate">{referenceId}</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(referenceId, "Reference ID")}
                    className="text-[#64748b] hover:text-[#111827] shrink-0"
                    title="Copy reference ID"
                    aria-label="Copy reference ID"
                  >
                    <FiCopy size={13} />
                  </button>
                </span>
              </div>
            </div>

            {/* Action 1: View Receipt */}
            <button
              type="button"
              onClick={() => setShowReceiptModal(true)}
              className="mt-6 sm:mt-7 flex h-12 sm:h-13 w-full items-center justify-center gap-2 rounded-2xl bg-[#ea580c] py-3 sm:py-3.5 text-[14px] sm:text-[15px] font-semibold text-white shadow-md shadow-[#ea580c]/20 hover:bg-[#c2410c] transition-all cursor-pointer"
            >
              <span>View Receipt</span>
              <FiArrowRight size={18} />
            </button>

            {/* Action 2: Done */}
            <button
              type="button"
              onClick={() => setStep("details")}
              className="mt-2.5 sm:mt-3 flex h-12 sm:h-13 w-full items-center justify-center rounded-2xl border border-[#38bdf8] py-3 sm:py-3.5 text-[14px] sm:text-[15px] font-semibold text-[#0284c7] hover:bg-[#f0f9ff] transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        )}
          </>
        )}
      </main>

      {/* ============================================================== */}
      {/* RECEIPT MODAL */}
      {/* ============================================================== */}
      {showReceiptModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-4 backdrop-blur-sm overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-[480px] rounded-3xl bg-white p-5 sm:p-7 md:p-8 shadow-2xl relative text-left animate-fade-in my-auto max-h-[92vh] overflow-y-auto">
            {/* Close button */}
            <button
              type="button"
              onClick={() => setShowReceiptModal(false)}
              className="absolute top-4 right-4 sm:top-5 sm:right-5 flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:text-gray-900 transition-colors"
              aria-label="Close receipt"
            >
              <FiX size={16} />
            </button>

            {/* Receipt Header */}
            <div className="flex items-center justify-between border-b border-gray-100 pb-3.5 sm:pb-4 pr-8">
              <img src={payarenaLogo} alt="Payarena" className="h-6 sm:h-7 w-auto object-contain" />
              <span className="rounded-full bg-emerald-50 px-2 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-[11px] font-semibold text-emerald-700 whitespace-nowrap">
                Payment Successful
              </span>
            </div>

            {/* Receipt Summary */}
            <div className="mt-4 sm:mt-5 text-center">
              <p className="text-[11px] sm:text-[12px] font-medium text-gray-500 uppercase tracking-wider">
                Total Amount Paid
              </p>
              <p className="mt-1 text-[24px] sm:text-[28px] font-black text-gray-900">
                ₦{formattedAmount || "25,000"}.00
              </p>
            </div>

            {/* Receipt Details Table */}
            <div className="mt-5 sm:mt-6 rounded-2xl bg-[#f8fafc] border border-gray-100 p-3.5 sm:p-4 space-y-2.5 sm:space-y-3 text-[12px] sm:text-[13px]">
              <div className="flex justify-between gap-2">
                <span className="text-gray-500 shrink-0">Merchant</span>
                <span className="font-semibold text-gray-900 truncate">Payarena Mall</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-500 shrink-0">Payment Channel</span>
                <span className="font-semibold text-gray-900 truncate">Payarena Wallet</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-500 shrink-0">Payer Name</span>
                <span className="font-semibold text-gray-900 truncate">{walletName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-500 shrink-0">Wallet Number</span>
                <span className="font-semibold text-gray-900 truncate">{walletNumber}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-500 shrink-0">Bank</span>
                <span className="font-semibold text-gray-900">{bankName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-500 shrink-0">Transaction Date</span>
                <span className="font-medium text-gray-900 text-right truncate">{txnDate}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-500 shrink-0">Reference Number</span>
                <span className="font-mono font-semibold text-gray-900 truncate">{referenceId}</span>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="mt-5 sm:mt-6 flex items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 flex items-center justify-center gap-1.5 sm:gap-2 rounded-2xl border border-gray-300 py-2.5 sm:py-3 text-[12.5px] sm:text-[13.5px] font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <FiPrinter size={15} />
                <span>Print Receipt</span>
              </button>
              <button
                type="button"
                onClick={() => setShowReceiptModal(false)}
                className="flex-1 flex items-center justify-center rounded-2xl bg-[#ea580c] py-2.5 sm:py-3 text-[12.5px] sm:text-[13.5px] font-semibold text-white shadow-md hover:bg-[#c2410c] transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <CookieConsent />
    </div>
  );
}
