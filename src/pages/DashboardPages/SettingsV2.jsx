import { useMemo, useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import authFetch from "../../helpers/authFetch";
import {
  FiBell,
  FiCheckCircle,
  FiChevronDown,
  FiCreditCard,
  FiExternalLink,
  FiEye,
  FiEyeOff,
  FiFileText,
  FiGrid,
  FiHeadphones,
  FiHelpCircle,
  FiHome,
  FiLock,
  FiLogOut,
  FiMail,
  FiMenu,
  FiPhone,
  FiSearch,
  FiSend,
  FiShield,
  FiShoppingBag,
  FiUser,
  FiX,
} from "react-icons/fi";
import payarenaLogo from "../../assets/images/logo.svg";
import { getAvatar } from "../../helpers/getAvatar";
import CookieConsent from "../../components/CookieConsent";
import ProfileSettingsModal from "../../modals/ProfileSettings";

/* -------------------------------------------------------------------------- */
/* Helpers & shared styles                                                    */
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

const card = "rounded bg-white shadow-[0_1px_2px_rgba(26,18,16,0.04),0_6px_18px_rgba(26,18,16,0.04)]";
const chip = "bg-white shadow-[0_1px_2px_rgba(26,18,16,0.04)]";
const focus = "outline-none focus-visible:ring-2 focus-visible:ring-[#f26a10]/50";
const outlineBtn = `inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#e8e3dc] bg-white px-4 text-[12px] font-semibold text-[#1a1210] transition-colors hover:bg-[#f6f3ee] ${focus}`;

/* -------------------------------------------------------------------------- */
/* Contact details + FAQ content                                              */
/* -------------------------------------------------------------------------- */

const SUPPORT_EMAIL = "helpdesk@up-ng.com";
const SUPPORT_MAIN_PHONE = { label: "0700 UNIFIED", number: "07008643433" };
const SUPPORT_OTHER_PHONES = [
  { label: "+234 (0201) 2272872", number: "+2342012272872" },
  { label: "+234 (0201) 2703010", number: "+2342012703010" },
  { label: "+234 (0201) 2778930", number: "+2342012778930" },
];

const FAQ_TOPICS = ["All", "Getting started", "Payments", "Wallet", "Security", "Support"];

/* body: strings render as paragraphs, arrays render as bullet lists */
const FAQS = [
  {
    id: "services",
    topic: "Getting started",
    q: "What types of services are available on Payarena?",
    body: [
      "The following services are available on Payarena:",
      [
        "Airtime recharge",
        "Bills payment",
        "Pay taxes, loans and levies",
        "Shopping mall",
        "Verification services",
        "Educational payments",
        "Corporate payments and others",
        "Sell on Payarena (shopping mall, payment gateway, invoice generation)",
      ],
    ],
  },
  {
    id: "free",
    topic: "Getting started",
    q: "Will I be charged for registering on Payarena?",
    body: ["No. Registration is free."],
  },
  {
    id: "register",
    topic: "Getting started",
    q: "How do I register and how long does it take?",
    body: [
      "Registration takes only a few seconds.",
      [
        "Tap Sign Up on the homepage, fill in the few details required and submit.",
        "Open your email inbox and click the activation link Payarena sent you.",
        "Go back to the app and log in with your email address and password.",
      ],
    ],
  },
  {
    id: "locate",
    topic: "Getting started",
    q: "How do I locate services to pay for?",
    body: [
      "Do either of the following:",
      [
        "Tap the icon of the service you want to pay for.",
        "Under Airtime Recharge, tap the logo of the provider (for example MTN or Airtel) and follow the steps to complete payment.",
      ],
    ],
  },
  {
    id: "payment-options",
    topic: "Payments",
    q: "What payment options are accepted on the app?",
    body: [
      "PayAttitude, Visa, Mastercard, Verve and your Payarena e-Wallet. More payment options will be added.",
    ],
  },
  {
    id: "wrong-number",
    topic: "Payments",
    q: "What happens if I enter a wrong number when buying airtime?",
    body: ["Contact your telco to find out about a possible resolution."],
  },
  {
    id: "no-value",
    topic: "Payments",
    q: "Who do I contact if I paid for a service but didn't receive value?",
    body: [
      "If you paid with your phone number (PayAttitude), tap “speak/chat with our Agent” and give the details of the transaction.",
      "If you paid by card, contact your issuing bank, which is the bank that issued the card you used.",
    ],
  },
  {
    id: "history",
    topic: "Payments",
    q: "How do I view my transaction history?",
    body: [
      "Tap “Transaction history”. You need to be a registered user and logged in to use this feature.",
    ],
  },
  {
    id: "notifications",
    topic: "Payments",
    q: "Will I be notified when my transactions are successful?",
    body: [
      "Yes. You will see a notification in the app and we also send one to your email address once the transaction is complete.",
    ],
  },
  {
    id: "what-wallet",
    topic: "Wallet",
    q: "What is the Payarena e-Wallet?",
    body: [
      "The Payarena e-Wallet is an electronic purse that holds your funds. Its balance goes up when you load money and goes down when you use it to pay.",
      "You can use it for secure e-commerce transactions at ATMs, POS terminals, on mobile and on the web. To register, complete the account profile page on the e-Wallet and submit.",
    ],
  },
  {
    id: "fund-wallet",
    topic: "Wallet",
    q: "How do I fund my Payarena e-Wallet?",
    body: ["You can fund your wallet by bank transfer or by paying with your phone number (PayAttitude)."],
  },
  {
    id: "safe",
    topic: "Security",
    q: "Is Payarena safe and secure?",
    body: [
      "Yes. The app runs on a platform that complies with EMV and PCI DSS standards, which are among the highest international security standards available.",
    ],
  },
  {
    id: "otp",
    topic: "Security",
    q: "What is a Safetoken or OTP?",
    body: [
      "Safetoken is a system that generates a 6 to 8 digit one-time password (OTP). You will need it when you register and when you activate your wallet.",
    ],
  },
  {
    id: "forgot",
    topic: "Security",
    q: "What if I can't remember my password?",
    body: ["Tap “Forgot Password” and a new password will be sent to your email address."],
  },
  {
    id: "contact",
    topic: "Support",
    q: "Who can I contact for support and more information?",
    body: [
      `Email: ${SUPPORT_EMAIL}`,
      "Phone:",
      [
        `${SUPPORT_MAIN_PHONE.label} (${SUPPORT_MAIN_PHONE.number})`,
        ...SUPPORT_OTHER_PHONES.map((p) => p.label),
      ],
    ],
  },
];

const faqText = (f) => [f.q, ...f.body.flat()].join(" ").toLowerCase();

/* -------------------------------------------------------------------------- */
/* Small building blocks                                                      */
/* -------------------------------------------------------------------------- */

function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${focus} ${checked ? "bg-[#f26a10]" : "bg-[#d9d3cb]"}`}
    >
      <span
        className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : ""}`}
      />
    </button>
  );
}

function Row({ title, desc, children }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-[#efebe6] px-5 py-4 last:border-0">
      <div className="min-w-0">
        <p className="text-[13.5px] font-medium">{title}</p>
        {desc && <p className="mt-0.5 text-[12px] leading-snug text-[#8a817b]">{desc}</p>}
      </div>
      {children}
    </div>
  );
}

function Panel({ title, desc, children }) {
  return (
    <section className={`${card} overflow-hidden`}>
      <div className="border-b border-[#efebe6] px-5 py-4">
        <h2 className="text-[16px] font-medium">{title}</h2>
        <p className="mt-0.5 text-[12px] text-[#8a817b]">{desc}</p>
      </div>
      {children}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* FAQ                                                                        */
/* -------------------------------------------------------------------------- */

function FaqItem({ faq, open, onToggle }) {
  const panelId = `faq-panel-${faq.id}`;
  const buttonId = `faq-button-${faq.id}`;
  return (
    <div className="border-b border-[#efebe6] last:border-0">
      <h3>
        <button
          type="button"
          id={buttonId}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className={`flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[#faf8f5] ${focus} focus-visible:ring-inset`}
        >
          <span className={`text-[13.5px] font-medium leading-snug ${open ? "text-[#e04e05]" : ""}`}>{faq.q}</span>
          <FiChevronDown
            size={17}
            className={`shrink-0 transition-transform duration-200 ${open ? "rotate-180 text-[#e04e05]" : "text-[#8a817b]"}`}
          />
        </button>
      </h3>
      <div
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        className={`grid transition-[grid-template-rows] duration-200 ease-out ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
      >
        <div className="overflow-hidden">
          <div className="space-y-2.5 px-5 pb-5 text-[13px] leading-relaxed text-[#5d544e]">
            {faq.body.map((block, i) =>
              Array.isArray(block) ? (
                <ul key={i} className="space-y-1.5">
                  {block.map((item) => (
                    <li key={item} className="flex gap-2.5">
                      <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-[#f26a10]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p key={i}>{block}</p>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function FaqPanel({ onContactSupport }) {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("All");
  const [openId, setOpenId] = useState(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQS.filter((f) => (topic === "All" || f.topic === topic) && (!q || faqText(f).includes(q)));
  }, [query, topic]);

  return (
    <Panel title="Frequently asked questions" desc="Quick answers about using Payarena.">
      {/* Search + topic filters */}
      <div className="space-y-3 border-b border-[#efebe6] px-5 py-4">
        <label className="flex h-10 items-center gap-2.5 rounded-lg border border-[#e8e3dc] bg-[#faf8f5] px-3.5 transition-colors focus-within:border-[#f26a10] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#f26a10]/20">
          <FiSearch size={15} className="shrink-0 text-[#8a817b]" />
          <input
            type="search"
            aria-label="Search frequently asked questions"
            placeholder="Search questions"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-[#a39a93]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className={`flex h-6 w-6 items-center justify-center rounded-md text-[#8a817b] hover:text-[#1a1210] ${focus}`}
            >
              <FiX size={14} />
            </button>
          )}
        </label>

        <div role="group" aria-label="Filter by topic" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]">
          {FAQ_TOPICS.map((t) => {
            const on = topic === t;
            return (
              <button
                key={t}
                type="button"
                aria-pressed={on}
                onClick={() => setTopic(t)}
                className={`h-8 shrink-0 rounded-full border px-3.5 text-[12px] font-medium transition-colors ${focus} ${on
                  ? "border-[#f26a10] bg-[#fff0e6] text-[#e04e05]"
                  : "border-[#e8e3dc] bg-white text-[#5d544e] hover:bg-[#f6f3ee]"
                  }`}
              >
                {t}
              </button>
            );
          })}
        </div>

        <p className="text-[11.5px] text-[#8a817b]" aria-live="polite">
          {results.length} {results.length === 1 ? "question" : "questions"}
          {topic !== "All" && ` in ${topic}`}
        </p>
      </div>

      {/* Accordion */}
      {results.length > 0 ? (
        results.map((f) => (
          <FaqItem key={f.id} faq={f} open={openId === f.id} onToggle={() => setOpenId(openId === f.id ? null : f.id)} />
        ))
      ) : (
        <div className="flex flex-col items-center px-5 py-12 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#f6f3ee] text-[#8a817b]">
            <FiSearch size={18} />
          </span>
          <p className="mt-3 text-[14px] font-medium">No questions found</p>
          <p className="mt-1 max-w-[32ch] text-[12.5px] leading-snug text-[#8a817b]">
            Try a different word, or pick another topic.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setTopic("All");
            }}
            className={`${outlineBtn} mt-4`}
          >
            Reset filters
          </button>
        </div>
      )}

      {/* Still need help */}
      <div className="flex flex-col gap-3 border-t border-[#efebe6] bg-[#faf8f5] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#fff0e6] text-[#e04e05]">
            <FiHeadphones size={16} />
          </span>
          <div>
            <p className="text-[13.5px] font-medium">Still need help?</p>
            <p className="text-[12px] text-[#8a817b]">Our support team is available every day, 7am to 10pm.</p>
          </div>
        </div>
        <button type="button" onClick={onContactSupport} className={outlineBtn}>
          Contact support
        </button>
      </div>
    </Panel>
  );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function SettingsV2Page() {
  const navigate = useNavigate();
  const user = useMemo(() => getUserDetails(), []);

  /* ---- /me profile state ---- */
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);

  const fetchProfile = async () => {
    try {
      const res = await authFetch("/auth/me", {
        method: "GET",
        headers: { Accept: "application/json" },
      });
      if (res.ok) {
        const json = await res.json();
        setProfile(json?.data || json);
      }
    } catch (e) {
      console.error("[SettingsV2] /auth/me failed:", e);
    } finally {
      setProfileLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  /* ---- Derived display values (prefer /me, fall back to localStorage) ---- */
  const firstName = (profile?.first_name || user.FirstName || "").trim();
  const lastName = (profile?.last_name || user.LastName || "").trim();
  const fullName = [firstName, lastName].filter(Boolean).join(" ") || "—";
  const email = profile?.email || user.Email || "Not added";
  const phone = profile?.phone_number || user.PhoneNumber || "Not added";
  const profilePhoto = getAvatar(profile?.gender || user.Gender, user.ProfilePhoto || profile?.profile_photo);

  /* ---- KYC / verification badge ---- */
  const isKycVerified = profile?.kyc_verified ?? false;
  const badgeText = isKycVerified ? "KYC Verified" : "Unverified";
  const badgeStyle = isKycVerified ? "bg-[#e6f8f0] text-[#0b7a51]" : "bg-[#fef3e2] text-[#b45309]";

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeView, setActiveView] = useState("account");
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [showPasswords, setShowPasswords] = useState({ current: false, next: false, confirm: false });
  const [toast, setToast] = useState(null); // { type: "success" | "error", message }
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinStep, setPinStep] = useState(1); // 1: request OTP (/auth/pin/forgot), 2: reset PIN (/auth/pin/reset)
  const [pinForm, setPinForm] = useState({ email: "", otp_code: "", new_pin: "", confirm_pin: "" });
  const [showPins, setShowPins] = useState({ next: false, confirm: false });
  const [isSendingPinOtp, setIsSendingPinOtp] = useState(false);
  const [isResettingPin, setIsResettingPin] = useState(false);

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast((prev) => (prev?.message === message ? null : prev)), 4000);
  };

  const [prefs, setPrefs] = useState({
    twoFactor: false,
    txnAlerts: true,
    securityAlerts: true,
    push: true,
    offers: false,
  });
  const flip = (key) => setPrefs((p) => ({ ...p, [key]: !p[key] }));

  const resetPasswordModal = () => {
    setPasswordModalOpen(false);
    setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    setShowPasswords({ current: false, next: false, confirm: false });
  };

  const closePasswordModal = () => {
    if (!isUpdatingPassword) resetPasswordModal();
  };

  const openPinModal = () => {
    setPinStep(1);
    setPinForm({
      email: email && email !== "Not added" ? email : "",
      otp_code: "",
      new_pin: "",
      confirm_pin: "",
    });
    setShowPins({ next: false, confirm: false });
    setPinModalOpen(true);
  };

  const closePinModal = () => {
    if (isSendingPinOtp || isResettingPin) return;
    setPinModalOpen(false);
    setPinStep(1);
    setPinForm({ email: "", otp_code: "", new_pin: "", confirm_pin: "" });
    setShowPins({ next: false, confirm: false });
  };

  const handleSendPinOtp = async (e) => {
    if (e) e.preventDefault();
    const cleanEmail = pinForm.email.trim();
    if (!cleanEmail) return showToast("error", "Please enter your email address.");

    setIsSendingPinOtp(true);
    try {
      const res = await authFetch("/auth/pin/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        showToast("error", data?.message || data?.detail || data?.error || "Could not send verification code.");
        return;
      }

      showToast(
        "success",
        data?.message || "If an account exists with this email, a PIN reset verification code has been sent."
      );
      setPinStep(2);
    } catch {
      showToast("error", "Unable to send verification code. Please try again.");
    } finally {
      setIsSendingPinOtp(false);
    }
  };

  const handlePinReset = async (e) => {
    e.preventDefault();
    const cleanEmail = pinForm.email.trim();
    const cleanOtp = pinForm.otp_code.trim();

    if (!cleanEmail) return showToast("error", "Please enter your email address.");
    if (!cleanOtp) return showToast("error", "Please enter the OTP code.");
    if (!/^\d{6}$/.test(pinForm.new_pin)) return showToast("error", "New PIN must be 6 digits.");
    if (pinForm.new_pin !== pinForm.confirm_pin) return showToast("error", "PINs do not match.");

    setIsResettingPin(true);
    try {
      const res = await authFetch("/auth/pin/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          otp_code: cleanOtp,
          new_pin: pinForm.new_pin,
          pin: pinForm.new_pin,
          confirm_pin: pinForm.confirm_pin,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        showToast("error", data?.message || data?.detail || data?.error || "Failed to reset PIN.");
        return;
      }

      showToast("success", data?.message || "Transaction PIN reset successfully.");
      setPinModalOpen(false);
      setPinForm({ email: "", otp_code: "", new_pin: "", confirm_pin: "" });
      setShowPins({ next: false, confirm: false });
    } catch (err) {
      showToast("error", "Unable to reset PIN. Please try again.");
    } finally {
      setIsResettingPin(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();

    if (!passwordForm.currentPassword.trim()) return showToast("error", "Please enter your current password.");
    if (!passwordForm.newPassword.trim()) return showToast("error", "Please enter a new password.");
    if (passwordForm.newPassword !== passwordForm.confirmPassword)
      return showToast("error", "New password and confirm password do not match.");

    setIsUpdatingPassword(true);
    try {
      const baseUrl = (import.meta.env.VITE_BASE_URL || "https://backend.payarena.com/").replace(/\/$/, "");
      const token = localStorage.getItem("token");
      const res = await axios.post(
        `${baseUrl}/account/changepassword`,
        { OldPassword: passwordForm.currentPassword, NewPassword: passwordForm.newPassword },
        {
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        }
      );

      const data = res.data;
      if (data?.Success === false) {
        showToast("error", data?.Message || "Failed to update password.");
        return;
      }
      showToast("success", data?.Message || "Password updated successfully.");
      resetPasswordModal();
    } catch (err) {
      const errData = err.response?.data;
      showToast(
        "error",
        errData?.Message || errData?.message || errData?.error || "Unable to update password. Please try again."
      );
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleLogout = () => {
    ["token", "refreshToken", "userDetails", "mall-token", "mallUserInfo"].forEach((k) => localStorage.removeItem(k));
    navigate("/login/new");
  };

  const sideLinks = [
    { label: "Home", icon: FiHome, type: "route", to: "/dashboard-app" },
    { label: "VAS", icon: FiGrid, type: "route", to: "/payment/airtime_recharge" },
    { label: "Mall", icon: FiShoppingBag, type: "external", to: "https://mall.payarena.com", isNew: true },
    { label: "Wallet", icon: FiCreditCard, type: "route", to: "/wallet" },
    { label: "Profile", icon: FiUser, type: "route", to: "/profile" },
    { label: "Settings", icon: FiShield, type: "route", to: "/settings-v2", active: true },
  ];

  const renderNavItem = ({ label, icon: Icon, type, to, active, isNew }) => {
    const base = `flex h-10 w-full items-center gap-3 rounded-xl px-3.5 text-left text-[13px] font-medium transition-colors ${focus}`;
    const cls = `${base} ${active ? "bg-[#2a201c] text-white" : "text-white/60 hover:bg-white/5"}`;
    const inner = (
      <>
        <Icon size={16} className={`shrink-0 ${active ? "text-[#f26a10]" : ""}`} />
        <span className="flex-1">{label}</span>
        {isNew && <span className="rounded-full bg-[#f26a10] px-2 py-0.5 text-[9px] font-semibold text-white">New</span>}
        {active && <span className="h-1.5 w-1.5 rounded-full bg-[#f26a10]" />}
      </>
    );
    return type === "external" ? (
      <a key={label} href={to} target="_blank" rel="noopener noreferrer" className={cls}>
        {inner}
      </a>
    ) : (
      <Link key={label} to={to} onClick={() => setMobileMenuOpen(false)} className={cls} aria-current={active ? "page" : undefined}>
        {inner}
      </Link>
    );
  };

  /* Shared by the desktop sidebar and the mobile drawer */
  const renderSidebarBody = () => (
    <>
      <p className="mt-6 px-3 text-[11px] font-medium text-white/40">Menu</p>
      <nav aria-label="Dashboard navigation" className="mt-2 flex flex-col gap-1 overflow-y-auto">
        {sideLinks.map(renderNavItem)}
      </nav>

      <div className="relative mt-auto overflow-hidden rounded-2xl bg-gradient-to-br from-[#f56a10] to-[#e04e05] p-4 text-white">
        <span className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-white/10" />
        <FiHeadphones size={18} />
        <p className="mt-2 text-[14px] font-semibold">Need help?</p>
        <p className="mt-1 text-[11px] leading-snug text-white/80">Chat with support every day, 7am to 10pm.</p>
        <button
          type="button"
          onClick={() => {
            setActiveView("support");
            setMobileMenuOpen(false);
          }}
          className={`mt-3 h-9 w-full rounded-lg bg-white text-[12px] font-semibold text-[#e04e05] hover:bg-white/90 ${focus}`}
        >
          Contact support
        </button>
      </div>

      <button
        type="button"
        onClick={handleLogout}
        className={`mt-3 flex h-10 items-center gap-3 rounded-xl px-3.5 text-[13px] font-medium text-white/60 transition-colors hover:bg-white/5 ${focus}`}
      >
        <FiLogOut size={16} className="shrink-0" />
        Log out
      </button>
    </>
  );

  const categories = [
    { id: "account", label: "Account", icon: FiUser, description: "Your profile and details" },
    { id: "security", label: "Security", icon: FiLock, description: "Password, PIN and sign-in" },
    { id: "notifications", label: "Notifications", icon: FiBell, description: "Alerts and updates" },
    { id: "faq", label: "FAQs", icon: FiHelpCircle, description: "Answers to common questions" },
    { id: "support", label: "Help and support", icon: FiHeadphones, description: "Get in touch with us" },
    {
      id: "privacy",
      label: "Privacy policy",
      icon: FiFileText,
      description: "How we protect your data",
      href: "https://payarena.com/privacy-policy",
    },
  ];

  const accountFields = [
    ["Full name", fullName],
    ["Email address", email],
    ["Phone number", phone],
    ["Date of birth", profile?.dob || "Not added"],
    ["Gender", profile?.gender ? profile.gender.charAt(0).toUpperCase() + profile.gender.slice(1) : "Not added"],
    [
      "Address",
      profile?.street_address
        ? `${profile.street_address}, ${profile?.city || ""}, ${profile?.state || ""}`.replace(/, $/, "").replace(/,\s*,/g, ",")
        : "Not added",
    ],
    // ["Account tier", "Tier 2"],
  ];

  const passwordFields = [
    { id: "currentPassword", visKey: "current", label: "Current Password", placeholder: "Enter current password" },
    { id: "newPassword", visKey: "next", label: "New Password", placeholder: "Enter new password" },
    { id: "confirmPassword", visKey: "confirm", label: "Confirm Password", placeholder: "Confirm new password" },
  ];

  return (
    <div
      className="min-h-screen min-md:h-screen min-md:overflow-hidden bg-[#f6f3ee] p-3 pb-24 min-md:p-4 text-[13px] text-[#1a1210] flex flex-col min-md:flex-row gap-4"
      style={{ fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif" }}
    >
      {/* ===== Desktop sidebar ===== */}
      <aside
        className="flex md:hidden sticky top-4 w-[232px] shrink-0 flex-col self-start rounded-3xl bg-[#1a1210] p-4"
        style={{ height: "calc(100vh - 2rem)" }}
      >
        <Link to="/dashboard-app" aria-label="Payarena home" className="flex items-center px-1.5 pt-1">
          <img src={payarenaLogo} alt="Payarena" className="h-8 w-auto object-contain brightness-0 invert" />
        </Link>
        {renderSidebarBody()}
      </aside>

      {/* ===== Mobile drawer ===== */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm min-md:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}
      <div
        className={`fixed inset-y-0 left-0 z-50 flex w-[270px] max-w-[85vw] flex-col bg-[#1a1210] p-5 shadow-2xl transition-transform duration-300 ease-in-out min-md:hidden ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        role="dialog"
        aria-modal="true"
        aria-label="Mobile navigation"
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <Link to="/dashboard-app" onClick={() => setMobileMenuOpen(false)} aria-label="Payarena home">
            <img src={payarenaLogo} alt="Payarena" className="h-8 w-auto object-contain brightness-0 invert" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close menu"
            className={`flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white/80 hover:bg-white/20 ${focus}`}
          >
            <FiX size={18} />
          </button>
        </div>
        {renderSidebarBody()}
      </div>

      <div className="min-w-0 flex-1 min-md:flex min-md:flex-col min-md:h-full min-md:overflow-hidden">
        {/* ===== Top bar ===== */}
        <header className="shrink-0 flex flex-wrap items-center gap-3 md:gap-2.5">
          <div className="flex min-md:hidden w-full items-center justify-between">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${chip} ${focus}`}
              >
                <FiMenu size={18} />
              </button>
              <Link to="/dashboard-app" aria-label="Payarena home">
                <img src={payarenaLogo} alt="Payarena" className="h-7 w-auto object-contain" />
              </Link>
            </div>
            <div className={`flex h-10 items-center gap-2 rounded-xl py-1 pl-1 pr-2.5 ${chip}`}>
              <img src={profilePhoto} alt="" className="h-7 w-7 rounded-lg object-cover" />
              <span className="max-w-[80px] truncate text-[12px] font-semibold">{firstName || "—"}</span>
            </div>
          </div>

          <label className={`flex h-11 w-full min-md:min-w-[220px] min-md:max-w-[520px] min-md:flex-1 items-center gap-2.5 rounded-xl px-4 focus-within:ring-2 focus-within:ring-[#f26a10]/40 ${chip}`}>
            <FiSearch size={15} className="shrink-0 text-[#8a817b]" />
            <input
              type="search"
              aria-label="Search"
              placeholder="Search"
              className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-[#8a817b]"
            />
          </label>

          <div className="flex md:hidden ml-auto items-center">
            <div className={`flex h-11 items-center gap-2.5 rounded-xl py-1.5 pl-1.5 pr-4 ${chip}`}>
              <img src={profilePhoto} alt="" className="h-8 w-8 rounded-lg object-cover" />
              <div className="leading-tight">
                <p className="text-[12.5px] font-semibold">{fullName || "—"}</p>
                <p className="text-[10.5px] text-[#8a817b]">{new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" })}</p>
              </div>
            </div>
          </div>
        </header>

        {/* ===== Main content ===== */}
        <div className="mt-4 flex min-h-0 flex-1 flex-col min-md:overflow-hidden">
          <div className="flex min-w-0 flex-col gap-5 min-md:h-full min-md:overflow-y-auto min-md:pr-2 min-md:pb-4 [scrollbar-width:thin]">
            <div className="shrink-0">
              <h1 className="text-[24px] font-semibold leading-tight tracking-tight">Settings</h1>
              <p className="mt-1 text-[13px] text-[#8a817b]">Manage your account, security and preferences.</p>
            </div>

            <div className="flex flex-col gap-4 min-md:flex-row min-md:items-start">
              {/* Category list: pills on mobile, vertical list on desktop */}
              <nav
                aria-label="Settings sections"
                className={`flex gap-2 overflow-x-auto p-1.5 [scrollbar-width:none] min-md:w-[250px] min-md:shrink-0 min-md:flex-col min-md:gap-1 min-md:overflow-visible ${card}`}
              >
                {categories.map(({ id, label, icon: Icon, description, href }) => {
                  const on = activeView === id;
                  const cls = `flex shrink-0 items-center gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors min-md:w-full ${focus} ${on ? "bg-[#fff0e6]" : "hover:bg-[#f6f3ee]"}`;
                  const inner = (
                    <>
                      <Icon size={17} className={`shrink-0 ${on ? "text-[#e04e05]" : "text-[#8a817b]"}`} />
                      <span className="min-w-0 flex-1">
                        <span className={`block whitespace-nowrap text-[14px] font-medium ${on ? "text-[#e04e05]" : ""}`}>{label}</span>
                        <span className="hidden text-[12px] text-[#8a817b] min-md:block">{description}</span>
                      </span>
                      {href && <FiExternalLink size={14} className="shrink-0 text-[#8a817b]" />}
                    </>
                  );
                  return href ? (
                    <a
                      key={id}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cls}
                    >
                      {inner}
                    </a>
                  ) : (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setActiveView(id)}
                      aria-current={on ? "page" : undefined}
                      className={cls}
                    >
                      {inner}
                    </button>
                  );
                })}
              </nav>r

              {/* Active panel */}
              <div className="min-w-0 flex-1">
                {activeView === "account" && (
                  <Panel title="Account" desc="Your personal details on Payarena.">
                    <div className="flex items-center gap-4 border-b border-[#efebe6] px-5 py-5">
                      <img src={profilePhoto} alt="" className="h-16 w-16 rounded-2xl object-cover" />
                      <div className="min-w-0 flex-1">
                        {profileLoading ? (
                          <div className="h-5 w-32 animate-pulse rounded bg-[#ede9e4]" />
                        ) : (
                          <p className="truncate text-[16px] font-semibold">{fullName}</p>
                        )}
                        <span className={`mt-1 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${badgeStyle}`}>
                          <FiCheckCircle size={11} /> {badgeText}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setProfileModalOpen(true)}
                        className={outlineBtn}
                      >
                        Edit profile
                      </button>
                    </div>
                    {profileLoading ? (
                      <div className="divide-y divide-[#efebe6]">
                        {[1, 2, 3, 4, 5].map((i) => (
                          <div key={i} className="flex items-center justify-between px-5 py-4">
                            <div className="h-4 w-24 animate-pulse rounded bg-[#ede9e4]" />
                            <div className="h-4 w-32 animate-pulse rounded bg-[#ede9e4]" />
                          </div>
                        ))}
                      </div>
                    ) : (
                      accountFields.map(([label, value]) => (
                        <Row key={label} title={label}>
                          <p className="min-w-0 max-w-[55%] truncate text-right text-[13px] text-[#5d544e]">{value}</p>
                        </Row>
                      ))
                    )}
                  </Panel>
                )}

                {activeView === "security" && (
                  <Panel title="Security" desc="Keep your money and your sign-in protected.">
                    <Row title="Password" desc="Use a strong password you don't use anywhere else.">
                      <button type="button" onClick={() => setPasswordModalOpen(true)} className={outlineBtn}>
                        Change password
                      </button>
                    </Row>
                    <Row title="Transaction PIN" desc="Required to confirm every payment and transfer.">
                      <button type="button" onClick={openPinModal} className={outlineBtn}>Change PIN</button>
                    </Row>
                    <Row title="Two-factor authentication" desc="Ask for a one-time code when you sign in on a new device.">
                      <Toggle checked={prefs.twoFactor} onChange={() => flip("twoFactor")} label="Two-factor authentication" />
                    </Row>
                  </Panel>
                )}

                {activeView === "notifications" && (
                  <Panel title="Notifications" desc="Choose what you hear from us.">
                    <Row title="Transaction alerts" desc="Get notified when money enters or leaves your wallet.">
                      <Toggle checked={prefs.txnAlerts} onChange={() => flip("txnAlerts")} label="Transaction alerts" />
                    </Row>
                    <Row title="Security alerts" desc="New sign-ins and changes to your account.">
                      <Toggle checked={prefs.securityAlerts} onChange={() => flip("securityAlerts")} label="Security alerts" />
                    </Row>
                    <Row title="Push notifications" desc="Reminders and status updates on your device.">
                      <Toggle checked={prefs.push} onChange={() => flip("push")} label="Push notifications" />
                    </Row>
                    <Row title="Offers and news" desc="Product updates and promotions.">
                      <Toggle checked={prefs.offers} onChange={() => flip("offers")} label="Offers and news" />
                    </Row>
                  </Panel>
                )}

                {activeView === "faq" && <FaqPanel onContactSupport={() => setActiveView("support")} />}

                {activeView === "support" && (
                  <Panel title="Help and support" desc="We're here when you need us.">
                    <Row title="Live chat" desc="Talk to support every day, 7am to 10pm.">
                      <button type="button" className={outlineBtn}>Start chat</button>
                    </Row>
                    <Row title="Email us" desc={SUPPORT_EMAIL}>
                      <a href={`mailto:${SUPPORT_EMAIL}`} className={outlineBtn}>
                        <FiMail size={13} /> Send email
                      </a>
                    </Row>
                    <Row title="Call us" desc={`${SUPPORT_MAIN_PHONE.label} (${SUPPORT_MAIN_PHONE.number})`}>
                      <a href={`tel:${SUPPORT_MAIN_PHONE.number}`} className={outlineBtn}>
                        <FiPhone size={13} /> Call
                      </a>
                    </Row>
                    <Row title="Other phone lines" desc="Tap a number to call.">
                      <div className="flex flex-col items-end gap-1 text-[12.5px] font-medium">
                        {SUPPORT_OTHER_PHONES.map((p) => (
                          <a key={p.number} href={`tel:${p.number}`} className={`rounded text-[#e04e05] hover:underline ${focus}`}>
                            {p.label}
                          </a>
                        ))}
                      </div>
                    </Row>
                    <Row title="Report a problem" desc="Tell us about a failed payment or an issue with your account.">
                      <button type="button" className={outlineBtn}>Report</button>
                    </Row>
                    <Row title="Browse FAQs" desc="Answers to the questions we hear most.">
                      <button type="button" onClick={() => setActiveView("faq")} className={outlineBtn}>View FAQs</button>
                    </Row>
                  </Panel>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ===== Mobile bottom navigation ===== */}
      <nav
        aria-label="Quick mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-30 flex h-16 items-center justify-around border-t border-[#e8e3dc] bg-white/95 px-2 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] backdrop-blur-md min-md:hidden"
      >
        {[
          { to: "/dashboard-app", icon: FiHome, label: "Home" },
          { to: "/payment/airtime_recharge", icon: FiGrid, label: "VAS" },
          { to: "https://mall.payarena.com", icon: FiShoppingBag, label: "Mall", external: true },
          { to: "/transfers", icon: FiSend, label: "Send" },
        ].map(({ to, icon: Icon, label, external }) => {
          const cls = "flex flex-col items-center gap-1 px-3 py-1 text-[10.5px] font-medium text-[#8a817b] transition-colors hover:text-[#f26a10]";
          return external ? (
            <a key={label} href={to} target="_blank" rel="noopener noreferrer" className={cls}>
              <Icon size={18} />
              <span>{label}</span>
            </a>
          ) : (
            <Link key={label} to={to} className={cls}>
              <Icon size={18} />
              <span>{label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center gap-1 px-3 py-1 text-[10.5px] font-medium text-[#8a817b] transition-colors hover:text-[#f26a10]"
        >
          <FiMenu size={18} />
          <span>More</span>
        </button>
      </nav>

      {/* ===== Toast (green = success, red = error) ===== */}
      {toast && (
        <div
          role={toast.type === "error" ? "alert" : "status"}
          className={`fixed right-5 top-5 z-[60] flex max-w-sm items-center gap-2.5 rounded-xl px-4 py-3 text-[13px] font-medium text-white shadow-xl transition-all ${toast.type === "success" ? "bg-emerald-600" : "bg-red-600"
            }`}
        >
          {toast.type === "success" ? <FiCheckCircle size={16} className="shrink-0" /> : <FiX size={16} className="shrink-0" />}
          <span className="flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="ml-1 rounded p-0.5 text-white/80 hover:bg-white/15 hover:text-white"
          >
            <FiX size={14} />
          </button>
        </div>
      )}

      {/* ===== Change Password Modal ===== */}
      {passwordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="pw-title">
            <div className="mb-6 flex items-center justify-between">
              <h2 id="pw-title" className="text-[18px] font-semibold">Change Password</h2>
              <button
                type="button"
                onClick={closePasswordModal}
                disabled={isUpdatingPassword}
                aria-label="Close modal"
                className={`flex h-8 w-8 items-center justify-center rounded-lg bg-[#f2f0ee] text-[#8a817b] hover:bg-[#e9e5e0] disabled:opacity-50 ${focus}`}
              >
                <FiX size={16} />
              </button>
            </div>

            <form onSubmit={handlePasswordChange} className="space-y-4">
              {passwordFields.map(({ id, visKey, label, placeholder }) => {
                const visible = showPasswords[visKey];
                return (
                  <div key={id}>
                    <label htmlFor={id} className="mb-1.5 block text-[12px] font-medium">
                      {label}
                    </label>
                    <div className="relative">
                      <input
                        id={id}
                        type={visible ? "text" : "password"}
                        disabled={isUpdatingPassword}
                        value={passwordForm[id]}
                        onChange={(e) => setPasswordForm({ ...passwordForm, [id]: e.target.value })}
                        placeholder={placeholder}
                        className="h-10 w-full rounded-lg border border-[#e8e3dc] bg-white pl-3.5 pr-10 text-[13px] outline-none transition-colors placeholder:text-[#c4bdb5] focus:border-[#f26a10] focus:ring-2 focus:ring-[#f26a10]/20 disabled:bg-[#f6f3ee]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPasswords((s) => ({ ...s, [visKey]: !s[visKey] }))}
                        aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
                        className={`absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[#8a817b] hover:text-[#1a1210] ${focus}`}
                      >
                        {visible ? <FiEyeOff size={15} /> : <FiEye size={15} />}
                      </button>
                    </div>
                  </div>
                );
              })}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={closePasswordModal}
                  disabled={isUpdatingPassword}
                  className={`h-10 flex-1 rounded-lg border border-[#e8e3dc] bg-white px-4 text-[13px] font-semibold transition-colors hover:bg-[#f6f3ee] disabled:opacity-50 ${focus}`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingPassword}
                  className={`h-10 flex-1 rounded-lg bg-[#f26a10] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#e05e00] disabled:opacity-60 ${focus}`}
                >
                  {isUpdatingPassword ? "Updating…" : "Update Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===== Reset Transaction PIN Modal ===== */}
      {pinModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="pin-reset-title">
            <div className="flex items-center justify-between">
              <div>
                <h2 id="pin-reset-title" className="text-[18px] font-semibold">Reset Transaction PIN</h2>
                <p className="mt-0.5 text-[12px] text-[#8a817b]">
                  {pinStep === 1
                    ? "Step 1 of 2 — Verify your email to receive an OTP."
                    : "Step 2 of 2 — Enter the OTP and your new 6-digit PIN."}
                </p>
              </div>
              <button
                type="button"
                onClick={closePinModal}
                disabled={isSendingPinOtp || isResettingPin}
                aria-label="Close modal"
                className={`flex h-8 w-8 items-center justify-center rounded-lg bg-[#f2f0ee] text-[#8a817b] hover:bg-[#e9e5e0] disabled:opacity-50 ${focus}`}
              >
                <FiX size={16} />
              </button>
            </div>

            {/* 2-step progress bar */}
            <div className="mt-4 mb-5 h-1 w-full overflow-hidden rounded-full bg-[#efebe6]">
              <div
                className="h-full bg-[#f26a10] transition-all duration-300"
                style={{ width: pinStep === 1 ? "50%" : "100%" }}
              />
            </div>

            {pinStep === 1 ? (
              <form onSubmit={handleSendPinOtp} className="space-y-4">
                <div>
                  <label htmlFor="pin-email" className="mb-1.5 block text-[12px] font-medium">
                    Email Address
                  </label>
                  <input
                    id="pin-email"
                    type="email"
                    disabled={isSendingPinOtp}
                    value={pinForm.email}
                    onChange={(e) => setPinForm({ ...pinForm, email: e.target.value })}
                    placeholder="Enter your email address"
                    className="h-10 w-full rounded-lg border border-[#e8e3dc] bg-white px-3.5 text-[13px] outline-none transition-colors placeholder:text-[#c4bdb5] focus:border-[#f26a10] focus:ring-2 focus:ring-[#f26a10]/20 disabled:bg-[#f6f3ee]"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={closePinModal}
                    disabled={isSendingPinOtp}
                    className={`h-10 flex-1 rounded-lg border border-[#e8e3dc] bg-white px-4 text-[13px] font-semibold transition-colors hover:bg-[#f6f3ee] disabled:opacity-50 ${focus}`}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSendingPinOtp}
                    className={`h-10 flex-1 rounded-lg bg-[#f26a10] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#e05e00] disabled:opacity-60 ${focus}`}
                  >
                    {isSendingPinOtp ? "Sending OTP…" : "Send OTP"}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handlePinReset} className="space-y-4">
                {/* <div className="flex items-center justify-between gap-2 rounded-lg border border-[#efebe6] bg-[#faf8f5] px-3.5 py-2.5 text-[12px]">
                  <span className="truncate text-[#5d544e]">
                    Code sent to <strong className="text-[#1a1210]">{pinForm.email}</strong>
                  </span>
                  <button
                    type="button"
                    disabled={isSendingPinOtp || isResettingPin}
                    onClick={() => setPinStep(1)}
                    className="shrink-0 font-semibold text-[#e04e05] hover:underline disabled:opacity-50"
                  >
                    Change
                  </button>
                </div> */}

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label htmlFor="pin-otp" className="block text-[12px] font-medium">
                      OTP Code
                    </label>
                    <button
                      type="button"
                      disabled={isSendingPinOtp || isResettingPin}
                      onClick={() => handleSendPinOtp()}
                      className="text-[11.5px] font-semibold text-[#e04e05] hover:underline disabled:opacity-50"
                    >
                      {isSendingPinOtp ? "Resending…" : "Resend OTP"}
                    </button>
                  </div>
                  <input
                    id="pin-otp"
                    type="text"
                    inputMode="numeric"
                    disabled={isResettingPin}
                    value={pinForm.otp_code}
                    onChange={(e) => setPinForm({ ...pinForm, otp_code: e.target.value.trim() })}
                    placeholder="Enter OTP code"
                    className="h-10 w-full rounded-lg border border-[#e8e3dc] bg-white px-3.5 text-[13px] outline-none transition-colors placeholder:text-[#c4bdb5] focus:border-[#f26a10] focus:ring-2 focus:ring-[#f26a10]/20 disabled:bg-[#f6f3ee]"
                  />
                </div>

                {[
                  { id: "new_pin", visKey: "next", label: "New 6-digit PIN", placeholder: "Enter new 6-digit PIN" },
                  { id: "confirm_pin", visKey: "confirm", label: "Confirm PIN", placeholder: "Confirm new 6-digit PIN" },
                ].map(({ id, visKey, label, placeholder }) => {
                  const visible = showPins[visKey];
                  return (
                    <div key={id}>
                      <label htmlFor={`pin-${id}`} className="mb-1.5 block text-[12px] font-medium">
                        {label}
                      </label>
                      <div className="relative">
                        <input
                          id={`pin-${id}`}
                          type={visible ? "text" : "password"}
                          inputMode="numeric"
                          maxLength={6}
                          disabled={isResettingPin}
                          value={pinForm[id]}
                          onChange={(e) =>
                            setPinForm({ ...pinForm, [id]: e.target.value.replace(/\D/g, "").slice(0, 6) })
                          }
                          placeholder={placeholder}
                          className="h-10 w-full rounded-lg border border-[#e8e3dc] bg-white pl-3.5 pr-10 text-[13px] outline-none transition-colors placeholder:text-[#c4bdb5] focus:border-[#f26a10] focus:ring-2 focus:ring-[#f26a10]/20 disabled:bg-[#f6f3ee]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPins((s) => ({ ...s, [visKey]: !s[visKey] }))}
                          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
                          className={`absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[#8a817b] hover:text-[#1a1210] ${focus}`}
                        >
                          {visible ? <FiEyeOff size={15} /> : <FiEye size={15} />}
                        </button>
                      </div>
                    </div>
                  );
                })}

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setPinStep(1)}
                    disabled={isResettingPin}
                    className={`h-10 flex-1 rounded-lg border border-[#e8e3dc] bg-white px-4 text-[13px] font-semibold transition-colors hover:bg-[#f6f3ee] disabled:opacity-50 ${focus}`}
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={isResettingPin}
                    className={`h-10 flex-1 rounded-lg bg-[#f26a10] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#e05e00] disabled:opacity-60 ${focus}`}
                  >
                    {isResettingPin ? "Resetting…" : "Reset PIN"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
      {profileModalOpen && (
        <ProfileSettingsModal
          modal={profileModalOpen}
          closeModal={() => {
            setProfileModalOpen(false);
            fetchProfile();
          }}
        />
      )}
      <CookieConsent />
    </div>
  );
}