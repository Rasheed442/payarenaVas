import React, { useMemo, useRef, useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  FiArrowLeft,
  FiArrowRight,
  FiCalendar,
  FiCheck,
  FiAlertCircle,
  FiCopy,
  FiCreditCard,
  FiEye,
  FiEyeOff,
  FiFileText,
  FiInfo,
  FiLock,
  FiPrinter,
  FiSearch,
  FiShare2,
  FiShoppingBag,
  FiTag,
  FiUser,
  FiX,
} from "react-icons/fi";
import payarenaLogo from "../assets/images/logo.svg";
import paytentLogo from "../assets/desktop/paytent.png";
import CookieConsent from "../components/CookieConsent";
import authFetch from "../helpers/authFetch";
import http from "../helpers/http";
import CryptoJS from "crypto-js";
import axios from "axios";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function getUserDetails() {
  try {
    const stored = localStorage.getItem("userDetails");
    const user = stored ? JSON.parse(stored) : {};
    return user && typeof user === "object" ? user : {};
  } catch {
    return {};
  }
}

const emptyPin = () => ["", "", "", "", "", ""];
const digitsOnly = (v) => v.replace(/\D/g, "");

function formatTxnDate(date = new Date()) {
  const d = date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const t = date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  return `${d}, ${t}`;
}

/* -------------------------------------------------------------------------- */
/* Design primitives                                                          */
/* Light screens: white cards on slate. Funding screens: dark shell.          */
/* Orange (#ea580c) is the single brand colour.                               */
/* -------------------------------------------------------------------------- */

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ea580c]/40 focus-visible:ring-offset-2";

function Card({ children, className = "" }) {
  return (
    <div
      className={`mx-auto w-full max-w-[460px] rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_12px_32px_-12px_rgba(15,23,42,0.10)] sm:p-8 ${className}`}
    >
      {children}
    </div>
  );
}

function PrimaryButton({ children, icon = true, className = "", ...props }) {
  return (
    <button
      type="button"
      {...props}
      className={`flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#ea580c] text-[15px] font-semibold text-white transition hover:bg-[#c2410c] active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-orange-200 disabled:active:scale-100 ${focusRing} ${className}`}
    >
      {children}
      {icon && <FiArrowRight size={17} />}
    </button>
  );
}

function SecondaryButton({ children, className = "", ...props }) {
  return (
    <button
      type="button"
      {...props}
      className={`flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white text-[15px] font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-[0.99] ${focusRing} ${className}`}
    >
      {children}
    </button>
  );
}

function BackLink({ onClick, children = "Back" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`-ml-1 mb-5 inline-flex items-center gap-1.5 rounded-lg px-1 py-1 text-[13px] font-medium text-slate-500 transition hover:text-slate-900 ${focusRing}`}
    >
      <FiArrowLeft size={15} />
      {children}
    </button>
  );
}

function IconButton({ label, onClick, children, className = "", ...props }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      {...props}
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition ${focusRing} ${className}`}
    >
      {children}
    </button>
  );
}

function BadgeIcon({ tone = "orange", children }) {
  const tones = {
    orange: "bg-orange-50 text-[#ea580c] ring-orange-100",
    blue: "bg-sky-50 text-sky-600 ring-sky-100",
    green: "bg-emerald-50 text-emerald-600 ring-emerald-100",
  };
  return (
    <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl ring-8 ${tones[tone]}`}>
      {children}
    </div>
  );
}

function WalletGlyph({ size = 30 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path
        d="M12 16V13a3 3 0 0 1 3-3h18a3 3 0 0 1 3 3v3"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <rect x="8" y="16" width="32" height="22" rx="5" fill="currentColor" />
      <rect x="25" y="23" width="13" height="8" rx="4" fill="white" />
      <circle cx="29.5" cy="27" r="1.5" fill="currentColor" />
    </svg>
  );
}

function Heading({ title, subtitle, dark = false }) {
  return (
    <div className="text-center">
      <h1 className={`text-[22px] font-bold tracking-tight sm:text-[24px] ${dark ? "text-white" : "text-slate-900"}`}>
        {title}
      </h1>
      {subtitle && (
        <p className={`mx-auto mt-1.5 max-w-[34ch] text-[13.5px] leading-relaxed ${dark ? "text-slate-400" : "text-slate-500"}`}>
          {subtitle}
        </p>
      )}
    </div>
  );
}

function Notice({ children }) {
  return (
    <div className="flex items-start gap-2.5 rounded-xl bg-sky-50 px-3.5 py-3 text-left text-[12.5px] leading-relaxed text-sky-800">
      <FiInfo size={15} className="mt-0.5 shrink-0 text-sky-600" />
      <p>{children}</p>
    </div>
  );
}

function DetailRow({ icon: Icon, label, children }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 text-[13px]">
      <span className="flex shrink-0 items-center gap-2.5 text-slate-500">
        <Icon size={15} className="text-slate-400" />
        {label}
      </span>
      <span className="min-w-0 truncate text-right font-semibold text-slate-900">{children}</span>
    </div>
  );
}

function DetailList({ children }) {
  return (
    <div className="mt-6 divide-y divide-slate-100 rounded-2xl border border-slate-100 bg-slate-50/60 px-4 text-left">
      {children}
    </div>
  );
}

function Progress({ current, total = 3 }) {
  return (
    <div className="mb-6 flex items-center gap-1.5" aria-label={`Step ${current} of ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={`h-1 flex-1 rounded-full transition-colors ${i < current ? "bg-[#ea580c]" : "bg-slate-200"}`}
        />
      ))}
    </div>
  );
}

function PinField({ label, value, onChange, show, onToggle }) {
  return (
    <div>
      <label className="mb-1.5 block text-[13px] font-semibold text-slate-700">{label}</label>
      <div className="relative">
        <input
          type={show ? "text" : "password"}
          inputMode="numeric"
          autoComplete="off"
          maxLength={6}
          value={value}
          onChange={onChange}
          placeholder="••••••"
          className="h-12 w-full rounded-xl border border-slate-300 bg-white px-4 pr-12 font-mono text-[16px] tracking-[0.35em] text-slate-900 transition placeholder:tracking-[0.35em] placeholder:text-slate-300 focus:border-[#ea580c] focus:outline-none focus:ring-4 focus:ring-[#ea580c]/10"
        />
        <button
          type="button"
          onClick={onToggle}
          aria-label={show ? "Hide PIN" : "Show PIN"}
          className={`absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:text-slate-700 ${focusRing}`}
        >
          {show ? <FiEyeOff size={17} /> : <FiEye size={17} />}
        </button>
      </div>
    </div>
  );
}

function Requirement({ met, children }) {
  return (
    <li className="flex items-center gap-2.5 text-[12.5px] text-slate-600">
      <span
        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full transition-colors ${met ? "bg-emerald-500 text-white" : "border-[1.5px] border-slate-300"
          }`}
      >
        {met && <FiCheck size={10} strokeWidth={3.5} />}
      </span>
      {children}
    </li>
  );
}

/* Dark shell shared by both funding screens (full-bleed on mobile) */
function DarkShell({ onBack, backLabel, children }) {
  return (
    <div className="relative mx-auto flex min-h-screen w-full max-w-[460px] flex-col bg-[#0d0e12] p-5 text-left text-white sm:min-h-0 sm:rounded-3xl sm:border sm:border-[#232631] sm:bg-[#111317] sm:p-7 sm:shadow-2xl">
      <button
        type="button"
        onClick={onBack}
        aria-label={backLabel}
        className={`-ml-1 mb-2 flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:text-white ${focusRing}`}
      >
        <FiArrowLeft size={20} />
      </button>
      {children}
    </div>
  );
}

function DarkInput(props) {
  return (
    <input
      {...props}
      className="h-12 w-full rounded-xl border border-[#282b36] bg-[#161820] px-4 text-[15px] text-white transition placeholder:text-slate-500 focus:border-[#ea580c] focus:outline-none focus:ring-4 focus:ring-[#ea580c]/15"
    />
  );
}

const BANK_CHIPS = [
  { text: "UBA", bg: "#cc0000", color: "#fff" },
  { text: "kuda", bg: "#40196d", color: "#40e0d0" },
  { text: "Z", bg: "#da291c", color: "#fff" },
  { text: "eco", bg: "#005b82", color: "#fff" },
];

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function WalletPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useMemo(() => getUserDetails(), []);

  const returnPath =
    location.state?.returnTo || sessionStorage.getItem("returnTo") || "/dashboard-app";

  // Steps: secure | details | about | fund | fund_paytent | confirm | success
  const [step, setStep] = useState("secure");
  const [isWalletSecured, setIsWalletSecured] = useState(
    () => localStorage.getItem("payarena_wallet_active") === "true"
  );
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [profileData, setProfileData] = useState(null);
  const [balance, setBalance] = useState(null);
  const [isSubmittingPin, setIsSubmittingPin] = useState(false);

  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [showConfirmPin, setShowConfirmPin] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [toast, setToast] = useState(null); // { message, error }

  const [fundAmount, setFundAmount] = useState("");
  const [fundSearch, setFundSearch] = useState("");
  const [showBankSheet, setShowBankSheet] = useState(true);
  const [paytentPhone, setPaytentPhone] = useState("");
  const [paymentMethodName, setPaymentMethodName] = useState("Paytent");
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  const [showPinModal, setShowPinModal] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [txnPin, setTxnPin] = useState(emptyPin);
  const pinInputRefs = useRef([]);
  const [referenceId, setReferenceId] = useState("");
  const [txnDate, setTxnDate] = useState("");

  const showToast = (message, error = false, ms = 2500) => {
    setToast({ message, error });
    setTimeout(() => setToast(null), ms);
  };

  const fetchWalletBalance = async () => {
    try {
      const res = await http().get("/wallet/balance");
      const balData = res.data?.Data || res.data;
      if (balData) setBalance(balData);
    } catch (err) {
      console.error("Failed to fetch /wallet/balance:", err);
    }
  };

  // Load profile + balance on mount
  useEffect(() => {
    let isMounted = true;

    async function loadProfile() {
      setIsLoadingProfile(true);
      let resolved = false;
      try {
        const response = await authFetch("/auth/me", {
          method: "GET",
          headers: { Accept: "application/json" },
        });
        if (response.ok) {
          const resData = await response.json();
          const profile = resData?.data || resData;
          if (isMounted && profile) {
            const isPinSet = Boolean(profile.is_pin_set);
            setProfileData(profile);
            setIsWalletSecured(isPinSet);
            setStep(isPinSet ? "details" : "secure");
            resolved = true;
          }
        }
      } catch (err) {
        console.error("Failed to fetch /auth/me:", err);
      }

      // Fall back to the locally saved flag if the server couldn't tell us
      if (isMounted && !resolved) {
        const savedActive = localStorage.getItem("payarena_wallet_active") === "true";
        setIsWalletSecured(savedActive);
        setStep(savedActive ? "details" : "secure");
      }
      if (isMounted) setIsLoadingProfile(false);
    }

    loadProfile();
    fetchWalletBalance();
    return () => {
      isMounted = false;
    };
  }, []);

  const firstName =
    profileData?.first_name?.trim() || user.FirstName?.trim()?.split(/\s+/)[0] || "David";
  const lastName =
    profileData?.last_name?.trim() || user.LastName?.trim()?.split(/\s+/)[0] || "Obalola";
  const walletName =
    profileData?.wallet_account_name ||
    balance?.accountName ||
    [firstName, lastName].filter(Boolean).join(" ") ||
    "David Obalola";
  const walletNumber =
    profileData?.wallet_account_number ||
    balance?.accountNumber ||
    user.PhoneNumber ||
    user.WalletNumber ||
    user.AccountNumber ||
    "0520001470";
  const bankName = profileData?.wallet_bank_name || "Hope PSB";

  const rawBalance = balance?.balance ?? balance?.currentBalance ?? 0;
  const balanceLabel = `₦${(parseFloat(rawBalance) || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

  // PIN setup validation
  const isLengthValid = pin.length === 6;
  const isNumbersOnly = pin.length > 0 && /^\d+$/.test(pin);
  const doPinsMatch = pin.length === 6 && confirmPin.length === 6 && pin === confirmPin;
  const isFormValid = isLengthValid && isNumbersOnly && doPinsMatch;

  const handlePinChange = (setter) => (e) => {
    setter(digitsOnly(e.target.value).slice(0, 6));
    setErrorMessage("");
  };

  const handleSecureWallet = async (e) => {
    e.preventDefault();
    if (!isLengthValid) return setErrorMessage("PIN must be a 6-digit number.");
    if (!isNumbersOnly) return setErrorMessage("PIN must contain numbers only.");
    if (pin !== confirmPin) return setErrorMessage("PINs do not match. Please re-enter.");

    setIsSubmittingPin(true);
    setErrorMessage("");
    try {
      const response = await authFetch("/auth/pin/set", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ pin }),
      });
      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        try {
          localStorage.setItem("payarena_wallet_active", "true");
        } catch (err) {
          console.error(err);
        }
        setIsWalletSecured(true);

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
          setProfileData((prev) => ({ ...(prev || {}), is_pin_set: true }));
        }

        setStep("details");
        setPin("");
        setConfirmPin("");
        fetchWalletBalance();
        showToast("PIN set successfully");
      } else {
        setErrorMessage(
          data?.message ||
          data?.detail ||
          data?.error ||
          (typeof data === "string" ? data : null) ||
          "Couldn't set your PIN. Check your connection and try again."
        );
      }
    } catch (err) {
      console.error("Set PIN request failed:", err);
      setErrorMessage("Something went wrong while setting your PIN. Please try again.");
    } finally {
      setIsSubmittingPin(false);
    }
  };

  const handleCopy = (text, label) => {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(text);
    showToast(`${label} copied`);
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
      } catch {
        /* dismissed */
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

  const formattedAmount = useMemo(
    () => parseInt(digitsOnly(fundAmount) || "0", 10).toLocaleString(),
    [fundAmount]
  );
  const amountIsValid = parseInt(fundAmount || "0", 10) > 0;
  const amountLabel = `₦${formattedAmount}.00`;

  const paytentPhoneValue = (paytentPhone || user.PhoneNumber || user.Phone || "").trim();
  const phoneIsValid = digitsOnly(paytentPhoneValue).length >= 10;

  /* ------------------------------ Payment --------------------------------- */

  const encryptPaymentInfo = (pinValue) => {
    try {
      const key = CryptoJS.enc.Utf8.parse("240B07179B22C8B5");
      const iv = CryptoJS.enc.Utf8.parse("C267E4C6C84F1A40");
      const encrypted = CryptoJS.AES.encrypt(
        JSON.stringify({ Scheme: "wallet", Pin: pinValue }),
        key,
        { iv, mode: CryptoJS.mode.CBC, padding: CryptoJS.pad.Pkcs7 }
      );
      return encrypted.ciphertext.toString(CryptoJS.enc.Hex);
    } catch (e) {
      console.error("Error encrypting payment info:", e);
      return "";
    }
  };

  const processCreditWallet = async (enteredPin) => {
    setIsProcessingPayment(true);
    try {
      const payload = {
        PaymentInformation: encryptPaymentInfo(enteredPin),
        Amount: parseInt(digitsOnly(fundAmount) || "0", 10),
        Phone: paytentPhoneValue,
      };

      // Build the full URL explicitly from the env variable so it is always correct
      const baseUrl = (import.meta.env.VITE_BASE_URL || "https://backend.payarena.com/").replace(/\/$/, "");
      const token = localStorage.getItem("token");
      const res = await axios.post(`https://backend.payarena.com/mobile/credit-wallet`, payload, {
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      const resData = res.data;

      setReferenceId(
        resData?.Reference ||
        resData?.Data?.Reference ||
        resData?.data?.reference ||
        resData?.TransactionReference ||
        "PAY" + Math.floor(100000000000 + Math.random() * 900000000000)
      );
      setTxnDate(formatTxnDate());
      fetchWalletBalance();

      setShowPinModal(false);
      setTxnPin(emptyPin());
      setStep("success");
    } catch (err) {
      console.error("Failed to credit wallet:", err);
      showToast(
        err.response?.data?.Message ||
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Payment failed. Check your PIN and try again.",
        true,
        4000
      );
      setTxnPin(emptyPin());
      setTimeout(() => pinInputRefs.current[0]?.focus(), 60);
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const handleTxnPinChange = (index, value) => {
    const clean = digitsOnly(value).slice(-1);
    const next = [...txnPin];
    next[index] = clean;
    setTxnPin(next);

    if (clean && index < 5) pinInputRefs.current[index + 1]?.focus();
    if (clean && next.filter(Boolean).length === 6) processCreditWallet(next.join(""));
  };

  const handleTxnPinKeyDown = (index, e) => {
    if (e.key === "Backspace" && !txnPin[index] && index > 0) {
      pinInputRefs.current[index - 1]?.focus();
    }
  };

  const closePinModal = () => {
    if (isProcessingPayment) return;
    setShowPinModal(false);
    setTxnPin(emptyPin());
  };

  useEffect(() => {
    if (showPinModal) setTimeout(() => pinInputRefs.current[0]?.focus(), 150);
  }, [showPinModal]);

  /* ------------------------------ Derived UI ------------------------------ */

  const inDetailsGroup = ["details", "about", "fund", "fund_paytent", "confirm", "success"].includes(step);
  const isDarkFundScreen = step === "fund" || step === "fund_paytent";
  const q = fundSearch.toLowerCase().trim();
  const matchesBank = !q || "bank transfer hope via".includes(q);
  const matchesPaytent = !q || "paytent card payment".includes(q);

  /* ------------------------------------------------------------------------ */
  /* Render                                                                   */
  /* ------------------------------------------------------------------------ */

  return (
    <div
      className={`flex min-h-screen max-w-full flex-col overflow-x-hidden antialiased transition-colors duration-300 ${isDarkFundScreen ? "bg-[#0d0e12] text-white" : "bg-slate-50 text-slate-900"
        }`}
      style={{ fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif" }}
    >
      {/* Top bar (hidden on the dark funding screens, which have their own back arrow) */}
      {!isDarkFundScreen && (
        <header className="sticky top-0 z-20 flex h-16 w-full items-center justify-between gap-2 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-8">
          <Link to={returnPath} aria-label="Payarena home" className="flex shrink-0 items-center">
            <img src={payarenaLogo} alt="Payarena" className="h-6 w-auto object-contain sm:h-7" />
          </Link>

          {/* Wallet Details tab stays hidden until a PIN exists */}
          <nav className="flex shrink-0 items-center gap-1 rounded-xl bg-slate-100 p-1 text-[12px] font-medium">
            {[
              { key: "secure", label: "Secure Wallet", icon: FiLock, active: step === "secure", show: true },
              { key: "details", label: "Wallet Details", icon: FiCreditCard, active: inDetailsGroup, show: isWalletSecured },
            ]
              .filter((t) => t.show)
              .map(({ key, label, icon: Icon, active }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStep(key)}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition sm:px-3.5 ${focusRing} ${active
                    ? "bg-white font-semibold text-[#ea580c] shadow-sm"
                    : "text-slate-500 hover:text-slate-900"
                    }`}
                >
                  <Icon size={13} className="shrink-0" />
                  <span className="whitespace-nowrap">{label}</span>
                </button>
              ))}
          </nav>

          <button
            type="button"
            onClick={handleReturn}
            className={`flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[12.5px] font-semibold text-slate-700 transition hover:bg-slate-50 ${focusRing}`}
          >
            <FiArrowLeft size={14} />
            <span className="hidden md:inline">Return to Dashboard</span>
            <span className="md:hidden">Back</span>
          </button>
        </header>
      )}

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className="animate-fade-in fixed left-1/2 top-5 z-[60] flex max-w-[92vw] -translate-x-1/2 items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-[12.5px] font-medium text-white shadow-lg ring-1 ring-white/10 sm:top-20"
        >
          {toast.error ? (
            <FiAlertCircle size={14} className="shrink-0 text-red-400" />
          ) : (
            <FiCheck size={14} className="shrink-0 text-emerald-400" />
          )}
          <span className="truncate">{toast.message}</span>
        </div>
      )}

      <main
        className={`flex w-full flex-1 items-start justify-center ${isDarkFundScreen ? "p-0 sm:items-center sm:px-4 sm:py-8" : "px-4 py-8 sm:items-center sm:py-12"
          }`}
      >
        {isLoadingProfile ? (
          <Card className="flex flex-col items-center py-12 text-center">
            <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-orange-100 border-t-[#ea580c]" />
            <p className="mt-4 text-[15px] font-semibold text-slate-900">Checking wallet status</p>
            <p className="mt-1 text-[13px] text-slate-500">This will only take a moment.</p>
          </Card>
        ) : (
          <>
            {/* ---------------------------- SECURE ---------------------------- */}
            {step === "secure" && (
              <Card>
                <BadgeIcon>
                  <FiLock size={26} />
                </BadgeIcon>
                <div className="mt-6">
                  <Heading
                    title="Secure your wallet"
                    subtitle="Create a 6-digit PIN to protect your Payarena wallet."
                  />
                </div>
                <div className="mt-6">
                  <Notice>
                    {profileData?.email
                      ? `Your account (${profileData.email}) has no transaction PIN yet. Create one to access your wallet.`
                      : "Create a 6-digit transaction PIN to access your Payarena wallet."}
                  </Notice>
                </div>

                <form onSubmit={handleSecureWallet} className="mt-6 space-y-4 text-left">
                  <PinField
                    label="Enter PIN"
                    value={pin}
                    onChange={handlePinChange(setPin)}
                    show={showPin}
                    onToggle={() => setShowPin((s) => !s)}
                  />
                  <PinField
                    label="Confirm PIN"
                    value={confirmPin}
                    onChange={handlePinChange(setConfirmPin)}
                    show={showConfirmPin}
                    onToggle={() => setShowConfirmPin((s) => !s)}
                  />

                  {(errorMessage || (confirmPin.length === 6 && pin.length === 6 && pin !== confirmPin)) && (
                    <p role="alert" className="text-[12.5px] font-medium text-red-600">
                      {errorMessage || "PINs don't match"}
                    </p>
                  )}

                  <ul className="space-y-2 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3.5">
                    <Requirement met={isLengthValid}>6 digits long</Requirement>
                    <Requirement met={isNumbersOnly}>Numbers only</Requirement>
                    <Requirement met={doPinsMatch}>Both PINs match</Requirement>
                  </ul>

                  <PrimaryButton
                    type="submit"
                    icon={!isSubmittingPin}
                    disabled={!isFormValid || isSubmittingPin}
                  >
                    {isSubmittingPin ? (
                      <>
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        Setting PIN…
                      </>
                    ) : (
                      "Set PIN"
                    )}
                  </PrimaryButton>
                </form>
              </Card>
            )}

            {/* ---------------------------- DETAILS --------------------------- */}
            {step === "details" && (
              <Card>
                <Heading title="Your wallet" subtitle="Share these details to receive money." />

                {/* Wallet card: the one expressive element on the light screens */}
                <div className="mt-6 overflow-hidden rounded-2xl bg-slate-900 p-5 text-left text-white shadow-[0_16px_32px_-16px_rgba(15,23,42,0.6)] sm:p-6">
                  <p className="text-[12px] text-slate-400">Available balance</p>
                  <p className="mt-1 text-[28px] font-bold tracking-tight">{balanceLabel}</p>

                  <div className="mt-5 flex items-start justify-between border-t border-white/10 pt-4">
                    <div className="min-w-0">
                      <p className="text-[12px] text-slate-400">Wallet name</p>
                      <p className="mt-1 truncate text-[15px] font-semibold">{walletName}</p>
                    </div>
                    <IconButton
                      label="Copy wallet name"
                      onClick={() => handleCopy(walletName, "Wallet name")}
                      className="text-slate-400 hover:bg-white/10 hover:text-white"
                    >
                      <FiCopy size={15} />
                    </IconButton>
                  </div>

                  <div className="mt-4 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[12px] text-slate-400">Wallet number</p>
                      <p className="mt-1 truncate font-mono text-[22px] font-semibold tracking-[0.12em]">
                        {walletNumber}
                      </p>
                    </div>
                    <IconButton
                      label="Copy wallet number"
                      onClick={() => handleCopy(walletNumber, "Wallet number")}
                      className="text-slate-400 hover:bg-white/10 hover:text-white"
                    >
                      <FiCopy size={15} />
                    </IconButton>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-[13px]">
                    <span className="text-slate-400">Bank</span>
                    <span className="font-semibold text-orange-400">{bankName}</span>
                  </div>
                </div>

                <p className="mt-4 flex items-start justify-center gap-2 text-center text-[12.5px] leading-relaxed text-slate-500">
                  <FiInfo size={14} className="mt-0.5 shrink-0 text-slate-400" />
                  <span>
                    To send money here, choose{" "}
                    <span className="font-semibold text-slate-800">{bankName}</span> as the bank.
                  </span>
                </p>

                <div className="mt-6 space-y-2.5">
                  <PrimaryButton onClick={() => setStep("fund")}>Fund wallet</PrimaryButton>
                  <SecondaryButton onClick={() => setStep("about")}>How the wallet works</SecondaryButton>
                </div>

                <button
                  type="button"
                  onClick={handleShare}
                  className={`mx-auto mt-5 flex items-center gap-2 rounded-lg px-3 py-1.5 text-[13px] font-medium text-slate-500 transition hover:text-slate-900 ${focusRing}`}
                >
                  <FiShare2 size={14} />
                  Share app
                </button>
              </Card>
            )}

            {/* ----------------------------- ABOUT ---------------------------- */}
            {step === "about" && (
              <Card className="text-left">
                <BackLink onClick={() => setStep("details")}>Back to wallet</BackLink>
                <BadgeIcon>
                  <WalletGlyph />
                </BadgeIcon>

                <h2 className="mt-6 text-[17px] font-bold text-slate-900">
                  How to Fund Payarena Wallet
                </h2>
                <div className="mt-4 space-y-4">
                  {[
                    {
                      label: "Option 1:",
                      text: (
                        <>
                          Transfer funds from any bank into your Payarena wallet number and select{" "}
                          <span className="font-semibold text-slate-900">Hope PSB</span> as the bank name.
                        </>
                      ),
                    },
                    {
                      label: "Option 2:",
                      text: (
                        <>
                          Under Profile Setting, click{" "}
                          <span className="font-semibold text-slate-900">"Manage Accounts"</span> menu,
                          select the bank that has the account you want to link and complete the linking
                          process as determined by your bank.
                        </>
                      ),
                    },
                  ].map(({ label, text }) => (
                    <div key={label} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                      <p className="text-[12.5px] font-bold text-[#ea580c]">{label}</p>
                      <p className="mt-1 text-[13.5px] leading-relaxed text-slate-600">{text}</p>
                    </div>
                  ))}
                </div>

                <h2 className="mt-7 text-[17px] font-bold text-slate-900">
                  How to use Payarena Wallet
                </h2>
                <p className="mt-2 text-[13.5px] leading-relaxed text-slate-600">
                  Use your Wallet as the fastest means of paying for items purchased at Checkout.
                </p>
              </Card>
            )}

            {/* ------------------------ FUND: SELECT METHOD ------------------- */}
            {step === "fund" && (
              <DarkShell onBack={() => setStep("details")} backLabel="Back to wallet details">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#ea580c] text-white shadow-md shadow-[#ea580c]/25">
                  <WalletGlyph size={26} />
                </div>
                <h2 className="mt-3 text-center text-[20px] font-semibold tracking-tight sm:text-[22px]">
                  Select fund method
                </h2>

                <div className="relative mt-5">
                  <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                  <input
                    type="text"
                    placeholder="Search"
                    aria-label="Search fund methods"
                    value={fundSearch}
                    onChange={(e) => setFundSearch(e.target.value)}
                    className="h-11 w-full rounded-xl border border-[#282b36] bg-[#181a20] pl-10 pr-4 text-[14px] text-white transition placeholder:text-slate-500 focus:border-[#ea580c] focus:outline-none focus:ring-4 focus:ring-[#ea580c]/15"
                  />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  {matchesBank && (
                    <button
                      type="button"
                      onClick={() => setShowBankSheet((s) => !s)}
                      aria-pressed={showBankSheet}
                      className={`flex h-[104px] flex-col items-center justify-center gap-2 rounded-2xl bg-[#16181f] p-2 transition ${focusRing} ${showBankSheet
                        ? "border-2 border-[#ea580c] shadow-[0_0_20px_rgba(234,88,12,0.18)]"
                        : "border border-[#232631] hover:border-[#ea580c]/50"
                        }`}
                    >
                      <div className="flex items-center -space-x-2.5">
                        <div className="z-10 flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-white">
                          <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                            <path d="M4 12 L12 4 L20 12 L16 12 L12 8 L8 12 Z" fill="#003882" />
                            <path d="M4 16 L12 8 L20 16 L16 16 L12 12 L8 16 Z" fill="#f26a10" />
                          </svg>
                        </div>
                        {BANK_CHIPS.map((b, i) => (
                          <div
                            key={b.text}
                            style={{ background: b.bg, color: b.color, zIndex: 20 + i }}
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 text-[8px] font-bold tracking-tighter"
                          >
                            {b.text}
                          </div>
                        ))}
                      </div>
                      <span className="text-[12px] font-medium text-slate-400">Bank transfer</span>
                    </button>
                  )}

                  {matchesPaytent && (
                    <button
                      type="button"
                      onClick={() => {
                        setPaymentMethodName("Paytent");
                        setStep("fund_paytent");
                      }}
                      className={`flex h-[104px] flex-col items-center justify-center gap-2 rounded-2xl border border-[#232631] bg-[#16181f] p-4 transition hover:border-[#ea580c]/50 ${focusRing}`}
                    >
                      <img src={paytentLogo} alt="Paytent" className="h-8 w-auto object-contain" />
                      <span className="text-[12px] font-medium text-slate-400">Card & more</span>
                    </button>
                  )}
                </div>

                {!matchesBank && !matchesPaytent && (
                  <p className="mt-6 text-center text-[13px] text-slate-500">
                    No fund methods match “{fundSearch}”.
                  </p>
                )}

                {showBankSheet && matchesBank && (
                  <div className="animate-fade-in mt-6 border-t border-[#232631] pt-5 text-center">
                    <h3 className="text-[17px] font-semibold">Via bank transfer</h3>

                    <p className="mt-4 text-[12px] font-medium text-slate-400">Wallet balance</p>
                    <p className="mt-0.5 text-[28px] font-bold tracking-tight text-[#ea580c]">{balanceLabel}</p>

                    <div className="mt-5 rounded-2xl border border-[#242834] bg-[#171a22] p-4 sm:p-5">
                      <p className="text-[12px] text-slate-500">Transfer to this account</p>
                      <p className="mt-1.5 text-[15px] font-semibold">{walletName}</p>
                      <p className="mt-0.5 text-[13px] text-slate-400">{bankName}</p>

                      <button
                        type="button"
                        onClick={() => handleCopy(walletNumber, "Account number")}
                        title="Copy account number"
                        className={`group mt-4 inline-flex items-center gap-2.5 rounded-xl border border-[#282c38] bg-[#101217] px-4 py-2.5 transition hover:border-[#ea580c]/50 ${focusRing}`}
                      >
                        <span className="font-mono text-[17px] font-bold tracking-wider text-[#ea580c]">
                          {walletNumber}
                        </span>
                        <FiCopy size={15} className="text-[#ea580c] transition-transform group-hover:scale-110" />
                      </button>

                      <p className="mx-auto mt-4 max-w-[36ch] text-[12px] leading-relaxed text-slate-400">
                        Choose {bankName} as the bank and enter {walletNumber} as the account number. Funds
                        arrive in seconds.
                      </p>
                    </div>
                  </div>
                )}
              </DarkShell>
            )}

            {/* ------------------------- FUND: PAYTENT ------------------------ */}
            {step === "fund_paytent" && (
              <DarkShell
                onBack={() => {
                  setShowBankSheet(true);
                  setStep("fund");
                }}
                backLabel="Back to fund methods"
              >
                <img src={paytentLogo} alt="Paytent" className="mx-auto my-3 h-10 w-auto object-contain sm:h-12" />
                <h2 className="text-center text-[20px] font-semibold tracking-tight sm:text-[22px]">
                  Fund your wallet with Paytent
                </h2>

                <div className="mt-8 space-y-3.5">
                  <DarkInput
                    type="text"
                    inputMode="numeric"
                    aria-label="Amount"
                    placeholder="Enter amount (₦)"
                    value={fundAmount ? formattedAmount : ""}
                    onChange={(e) => setFundAmount(digitsOnly(e.target.value))}
                  />
                  <DarkInput
                    type="tel"
                    aria-label="Phone number"
                    placeholder="Phone number"
                    value={paytentPhone}
                    onChange={(e) => setPaytentPhone(e.target.value)}
                  />
                </div>

                <button
                  type="button"
                  disabled={!amountIsValid || !phoneIsValid || isProcessingPayment}
                  onClick={() => {
                    setPaymentMethodName("Paytent");
                    setStep("confirm");
                  }}
                  className={`mt-7 flex h-12 w-full items-center justify-center gap-2 rounded-xl text-[15px] font-semibold text-white transition ${focusRing} ${amountIsValid && phoneIsValid
                    ? "bg-[#ea580c] shadow-lg shadow-[#ea580c]/25 hover:bg-[#c2410c] active:scale-[0.99]"
                    : "cursor-not-allowed bg-[#592614] text-white/40"
                    }`}
                >
                  Continue
                  <FiArrowRight size={17} />
                </button>
              </DarkShell>
            )}

            {/* ----------------------------- CONFIRM -------------------------- */}
            {step === "confirm" && (
              <Card>
                <BackLink onClick={() => setStep(paymentMethodName === "Paytent" ? "fund_paytent" : "fund")} />
                <Progress current={2} total={3} />
                <BadgeIcon tone="blue">
                  <FiLock size={26} />
                </BadgeIcon>
                <div className="mt-6">
                  <Heading title="Confirm details" subtitle="Check everything below before you pay." />
                </div>

                <DetailList>
                  <DetailRow icon={FiShoppingBag} label="Merchant">Payarena Mall</DetailRow>
                  <DetailRow icon={FiTag} label="Amount">
                    <span className="text-[15px] font-extrabold">{amountLabel}</span>
                  </DetailRow>
                  <DetailRow icon={FiCreditCard} label="Payment method">{paymentMethodName}</DetailRow>
                  <DetailRow icon={FiUser} label="Wallet owner">{walletName}</DetailRow>
                </DetailList>

                <PrimaryButton className="mt-6" onClick={() => setShowPinModal(true)}>
                  Pay {amountLabel}
                </PrimaryButton>
              </Card>
            )}

            {/* ----------------------------- SUCCESS -------------------------- */}
            {step === "success" && (
              <Card>
                <Progress current={3} total={3} />
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg shadow-emerald-500/30 ring-8 ring-emerald-50">
                  <FiCheck size={30} strokeWidth={3} />
                </div>
                <div className="mt-6">
                  <Heading title="Payment successful" subtitle="Your wallet has been funded." />
                </div>

                <DetailList>
                  <DetailRow icon={FiShoppingBag} label="Merchant">Payarena Mall</DetailRow>
                  <DetailRow icon={FiTag} label="Amount">
                    <span className="text-[15px] font-extrabold">{amountLabel}</span>
                  </DetailRow>
                  <DetailRow icon={FiCreditCard} label="Payment method">{paymentMethodName}</DetailRow>
                  <DetailRow icon={FiUser} label="Wallet owner">{walletName}</DetailRow>
                  <DetailRow icon={FiCalendar} label="Date & time">
                    <span className="font-medium">{txnDate}</span>
                  </DetailRow>
                  <DetailRow icon={FiFileText} label="Reference">
                    <span className="inline-flex max-w-full items-center gap-1.5 font-mono text-[12px]">
                      <span className="truncate">{referenceId}</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(referenceId, "Reference ID")}
                        aria-label="Copy reference ID"
                        className="shrink-0 text-slate-400 hover:text-slate-900"
                      >
                        <FiCopy size={13} />
                      </button>
                    </span>
                  </DetailRow>
                </DetailList>

                <div className="mt-6 space-y-2.5">
                  <PrimaryButton onClick={() => setShowReceiptModal(true)}>View receipt</PrimaryButton>
                  <SecondaryButton
                    onClick={() => {
                      setFundAmount("");
                      setStep("details");
                    }}
                  >
                    Done
                  </SecondaryButton>
                </div>
              </Card>
            )}
          </>
        )}
      </main>

      {/* ------------------------- TRANSACTION PIN MODAL ------------------------ */}
      {showPinModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="txn-pin-title"
        >
          <div className="animate-fade-in relative w-full max-w-[440px] rounded-3xl bg-white p-6 text-center shadow-2xl sm:p-8">
            <IconButton
              label="Close"
              onClick={closePinModal}
              disabled={isProcessingPayment}
              className="absolute right-4 top-4 bg-slate-100 text-slate-500 hover:text-slate-900 disabled:opacity-40"
            >
              <FiX size={15} />
            </IconButton>

            <BadgeIcon>
              <FiLock size={24} />
            </BadgeIcon>
            <h3 id="txn-pin-title" className="mt-5 text-[18px] font-bold text-slate-900">
              Enter transaction PIN
            </h3>
            <p className="mt-1 text-[13px] text-slate-500">Confirm your payment of {amountLabel}.</p>

            <div className="mt-6 flex items-center justify-center gap-2 sm:gap-2.5">
              {txnPin.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => (pinInputRefs.current[idx] = el)}
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={1}
                  disabled={isProcessingPayment}
                  aria-label={`PIN digit ${idx + 1}`}
                  value={digit}
                  onChange={(e) => handleTxnPinChange(idx, e.target.value)}
                  onKeyDown={(e) => handleTxnPinKeyDown(idx, e)}
                  className={`h-12 w-11 rounded-xl border text-center text-[20px] font-bold text-slate-900 outline-none transition sm:w-12 ${digit
                    ? "border-[#ea580c] bg-orange-50/50"
                    : "border-slate-300 bg-white focus:border-[#ea580c] focus:ring-4 focus:ring-[#ea580c]/10"
                    } ${isProcessingPayment ? "cursor-not-allowed opacity-50" : ""}`}
                />
              ))}
            </div>

            {isProcessingPayment ? (
              <div className="mt-5 flex items-center justify-center gap-2 text-[13.5px] font-semibold text-[#ea580c]">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#ea580c]/30 border-t-[#ea580c]" />
                Processing payment…
              </div>
            ) : (
              ""
              // <button
              //   type="button"
              //   onClick={() =>
              //     alert("To reset your transaction PIN, visit Security Settings or contact support.")
              //   }
              //   className={`mt-6 rounded-lg px-2 py-1 text-[13px] font-semibold text-sky-700 hover:underline ${focusRing}`}
              // >
              //   Forgot transaction PIN?
              // </button>
            )}
          </div>
        </div>
      )}

      {/* ----------------------------- RECEIPT MODAL ---------------------------- */}
      {showReceiptModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Payment receipt"
        >
          <div className="animate-fade-in relative my-auto max-h-[92vh] w-full max-w-[460px] overflow-y-auto rounded-3xl bg-white p-6 text-left shadow-2xl sm:p-8">
            <IconButton
              label="Close receipt"
              onClick={() => setShowReceiptModal(false)}
              className="absolute right-4 top-4 bg-slate-100 text-slate-500 hover:text-slate-900"
            >
              <FiX size={15} />
            </IconButton>

            <div className="flex items-center justify-between border-b border-slate-100 pb-4 pr-10">
              <img src={payarenaLogo} alt="Payarena" className="h-6 w-auto object-contain" />
              <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                <FiCheck size={11} strokeWidth={3} />
                Successful
              </span>
            </div>

            <div className="py-6 text-center">
              <p className="text-[12.5px] text-slate-500">Total amount paid</p>
              <p className="mt-1 text-[32px] font-extrabold tracking-tight text-slate-900">{amountLabel}</p>
            </div>

            <dl className="divide-y divide-slate-100 rounded-2xl border border-slate-100 bg-slate-50/60 px-4 text-[13px]">
              {[
                ["Merchant", "Payarena Mall"],
                ["Payment channel", paymentMethodName],
                ["Payer name", walletName],
                ["Wallet number", walletNumber],
                ["Bank", bankName],
                ["Transaction date", txnDate],
                ["Reference", referenceId, true],
              ].map(([label, value, mono]) => (
                <div key={label} className="flex justify-between gap-4 py-3">
                  <dt className="shrink-0 text-slate-500">{label}</dt>
                  <dd
                    className={`min-w-0 truncate text-right font-semibold text-slate-900 ${mono ? "font-mono text-[12px]" : ""
                      }`}
                  >
                    {value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-6 flex gap-2.5">
              <SecondaryButton onClick={() => window.print()}>
                <FiPrinter size={15} />
                Print
              </SecondaryButton>
              <PrimaryButton icon={false} onClick={() => setShowReceiptModal(false)}>
                Close
              </PrimaryButton>
            </div>
          </div>
        </div>
      )}

      <CookieConsent />
    </div>
  );
}