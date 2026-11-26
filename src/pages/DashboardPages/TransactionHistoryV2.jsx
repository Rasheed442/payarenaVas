import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import http from "../../helpers/http";
import { getAvatar } from "../../helpers/getAvatar";
import authFetch from "../../helpers/authFetch";
import payarenaLogo from "../../assets/images/logo.svg";
import CookieConsent from "../../components/CookieConsent";
import {
  FiArrowDownLeft,
  FiArrowLeft,
  FiBell,
  FiChevronLeft,
  FiChevronRight,
  FiCreditCard,
  FiFileText,
  FiGrid,
  FiHeadphones,
  FiHome,
  FiLogOut,
  FiMenu,
  FiRefreshCw,
  FiSearch,
  FiSend,
  FiShield,
  FiShoppingBag,
  FiSmartphone,
  FiUser,
  FiWifi,
  FiX,
  FiZap,
} from "react-icons/fi";

/* ---------- helpers ---------- */

function getUserDetails() {
  try {
    const raw = localStorage.getItem("userDetails");
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function getMallAuthLink() {
  try {
    const token = localStorage.getItem("token") || localStorage.getItem("mall-token");
    const mallUrl = "https://mall.payarena.com";
    if (!token) return mallUrl;
    return `${mallUrl}/?token=${token}`;
  } catch {
    return "https://mall.payarena.com/";
  }
}

const formatTransaction = (trx) => {
  const description = trx.Description || "";
  const amount = parseFloat(String(trx.Amount ?? "0").replace(/,/g, "")) || 0;
  const status = trx.Status || "";
  const isCredit =
    status.toUpperCase() === "CREDIT" ||
    description.toLowerCase().includes("received") ||
    description.toLowerCase().includes("credit");

  const typeConfig = {
    dstv: { icon: FiFileText, fg: "#7c4dff", bg: "#f1ecff" },
    airtime: { icon: FiSmartphone, fg: "#f26a10", bg: "#fff0e6" },
    data: { icon: FiWifi, fg: "#1b9ad6", bg: "#e8f5fd" },
    electricity: { icon: FiZap, fg: "#f59e0b", bg: "#fff8e1" },
    transfer: { icon: FiSend, fg: "#10a36b", bg: "#e6f8f0" },
    credit: { icon: FiArrowDownLeft, fg: "#10a36b", bg: "#e6f8f0" },
    bulk: { icon: FiGrid, fg: "#8b5cf6", bg: "#f3e8ff" },
    default: { icon: FiFileText, fg: "#f26a10", bg: "#fff6ef" },
  };

  const descLower = description.toLowerCase();
  let config = typeConfig.default;
  if (descLower.includes("dstv") || descLower.includes("gotv")) config = typeConfig.dstv;
  else if (descLower.includes("airtime")) config = typeConfig.airtime;
  else if (descLower.includes("data")) config = typeConfig.data;
  else if (descLower.includes("electricity") || descLower.includes("ekedc") || descLower.includes("ikedc")) config = typeConfig.electricity;
  else if (descLower.includes("transfer")) config = typeConfig.transfer;
  else if (descLower.includes("bulk")) config = typeConfig.bulk;
  else if (isCredit) config = typeConfig.credit;

  return {
    id: trx.Id || trx.id || "",
    title: description || "Transaction",
    merchant: trx.Merchant?.Name || trx.Merchant?.name || "Payarena",
    amount: isCredit ? `+₦${amount.toLocaleString()}` : `−₦${amount.toLocaleString()}`,
    icon: config.icon,
    fg: config.fg,
    bg: config.bg,
    positive: isCredit,
    date: trx.Date || "—",
    status: trx.Status || "Completed",
    reference: trx.Reference || trx.TransactionRef || "",
  };
};

const TABS = [
  { key: "all", label: "All" },
  { key: "credit", label: "Credit" },
  { key: "debit", label: "Debit" },
];

const chip = "bg-white shadow-[0_1px_2px_rgba(26,18,16,0.04)]";

/* ---------- Component ---------- */
export default function TransactionHistoryV2() {
  const navigate = useNavigate();
  const user = useMemo(() => getUserDetails(), []);
  const firstName = user.FirstName?.toUpperCase()?.trim()?.split(/\s+/)[0] || "User";
  const lastName = user.LastName?.trim()?.split(/\s+/)[0] || "";
  const fullName = `${firstName} ${lastName}`.trim();

  const [profile, setProfile] = useState(null);
  const profilePhoto = getAvatar(profile?.gender || user.Gender, user.ProfilePhoto || profile?.profile_photo);

  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;

  /* Fetch profile */
  useEffect(() => {
    (async () => {
      try {
        const res = await authFetch("/auth/me", { method: "GET", headers: { Accept: "application/json" } });
        if (res.ok) {
          const json = await res.json();
          setProfile(json?.data || json);
        }
      } catch (e) {
        console.error("[TransactionHistory] /auth/me failed:", e);
      }
    })();
  }, []);

  const fetchTransactions = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await http().get("/transaction/list");
      const list = res.data?.Data || res.data?.data || res.data || [];
      setTransactions(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error("[TransactionHistory] fetch failed:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchTransactions(false);
  }, []);

  /* Filtered + formatted */
  const formatted = useMemo(
    () => (Array.isArray(transactions) ? transactions : []).slice().reverse().map(formatTransaction),
    [transactions]
  );

  const filtered = useMemo(() => {
    let list = formatted;
    if (activeTab === "credit") list = list.filter((t) => t.positive);
    else if (activeTab === "debit") list = list.filter((t) => !t.positive);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.merchant.toLowerCase().includes(q) ||
          t.date.toLowerCase().includes(q) ||
          t.amount.toLowerCase().includes(q) ||
          t.reference.toLowerCase().includes(q) ||
          t.status.toLowerCase().includes(q)
      );
    }
    return list;
  }, [formatted, activeTab, search]);

  /* Pagination */
  const totalPages = Math.max(1, Math.ceil(filtered.length / itemsPerPage));
  const startIdx = (currentPage - 1) * itemsPerPage;
  const paginatedItems = filtered.slice(startIdx, startIdx + itemsPerPage);

  useEffect(() => setCurrentPage(1), [activeTab, search]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("userDetails");
    localStorage.removeItem("mall-token");
    localStorage.removeItem("mallUserInfo");
    navigate("/login/new");
  };

  const sideLinks = [
    { label: "Home", icon: FiHome, type: "route", to: "/dashboard-app" },
    { label: "VAS", icon: FiGrid, type: "route", to: "/payment/airtime_recharge" },
    { label: "Mall", icon: FiShoppingBag, type: "external", to: getMallAuthLink(), isNew: true },
    { label: "Wallet", icon: FiCreditCard, type: "route", to: "/wallet" },
    { label: "Profile", icon: FiUser, type: "route", to: "/profile" },
    { label: "Settings", icon: FiShield, type: "route", to: "/settings-v2" },
  ];

  const renderNavItem = ({ label, icon: Icon, type, to, active, isNew }) => {
    const base =
      "flex h-10 w-full items-center gap-3 rounded-xl px-3.5 text-left text-[13px] font-medium transition-colors";
    const idle = "text-white/60 hover:bg-white/5";
    const on = "bg-[#2a201c] text-white";

    const inner = (
      <>
        <Icon size={16} className={`shrink-0 ${active ? "text-[#f26a10]" : ""}`} />
        <span className="flex-1">{label}</span>
        {isNew && (
          <span className="rounded-full bg-[#f26a10] px-2 py-0.5 text-[9px] font-semibold text-white">New</span>
        )}
        {active && <span className="h-1.5 w-1.5 rounded-full bg-[#f26a10]" />}
      </>
    );

    if (type === "external") {
      return (
        <a key={label} href={to} target="_blank" rel="noopener noreferrer" className={`${base} ${idle}`}>
          {inner}
        </a>
      );
    }

    return (
      <Link
        key={label}
        to={to}
        state={{ fromDashboard: true, returnTo: "/dashboard-app" }}
        onClick={() => {
          sessionStorage.setItem("fromDashboard", "true");
          sessionStorage.setItem("returnTo", "/dashboard-app");
          setMobileMenuOpen(false);
        }}
        className={`${base} ${active ? on : idle}`}
      >
        {inner}
      </Link>
    );
  };

  const getStatusBadge = (status) => {
    const s = (status || "").toUpperCase();
    if (s === "APPROVED" || s === "SUCCESS" || s === "SUCCESSFUL" || s === "CREDIT" || s === "COMPLETED") {
      return "bg-[#e6f8f0] text-[#0f9d63]";
    }
    if (s === "FAILED" || s === "DECLINED" || s === "ERROR") {
      return "bg-red-50 text-red-600";
    }
    return "bg-[#fff8e1] text-[#b45309]";
  };

  return (
    <div
      className="min-h-screen min-md:h-screen min-md:overflow-hidden bg-[#f6f3ee] p-3 pb-10 min-md:p-4 min-md:pb-4 text-[13px] text-[#1a1210] flex flex-col min-md:flex-row gap-4 overflow-x-hidden max-w-full"
      style={{ fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif" }}
    >
      <CookieConsent />

      {/* ===== Desktop Sidebar ===== */}
      <aside
        className="flex md:hidden sticky top-4 w-[232px] shrink-0 flex-col self-start rounded-3xl bg-[#1a1210] p-4"
        style={{ height: "calc(100vh - 2rem)" }}
      >
        <Link to="/dashboard-app" aria-label="Payarena home" className="flex items-center px-1.5 pt-1">
          <img src={payarenaLogo} alt="Payarena" className="h-8 w-auto object-contain brightness-0 invert" />
        </Link>

        <p className="mt-7 px-3 text-[10px] font-semibold tracking-wider text-white/40">MENU</p>
        <nav aria-label="Dashboard navigation" className="mt-2 flex flex-col gap-1">
          {sideLinks.map(renderNavItem)}
        </nav>

        <div className="relative mt-auto overflow-hidden rounded-2xl bg-gradient-to-br from-[#f56a10] to-[#e04e05] p-4 text-white">
          <span className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-white/10" />
          <FiHeadphones size={18} />
          <p className="mt-3 text-[14px] font-semibold">Need help?</p>
          <p className="mt-1 text-[11px] leading-snug text-white/80">Chat with support every day, 7am to 10pm.</p>
          <button
            type="button"
            className="mt-3 h-9 w-full rounded-lg bg-white text-[12px] font-semibold text-[#e04e05] hover:bg-white/90"
          >
            Start chat
          </button>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="mt-4 flex h-10 items-center gap-3 rounded-xl px-3.5 text-[13px] font-medium text-white/60 transition-colors hover:bg-white/5"
        >
          <FiLogOut size={16} className="shrink-0" />
          <span className="flex-1 text-left">Logout</span>
        </button>
      </aside>

      {/* ===== Mobile Navigation Drawer Backdrop ===== */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm min-md:hidden transition-opacity"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* ===== Mobile Navigation Drawer ===== */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-[270px] max-w-[85vw] flex flex-col bg-[#1a1210] p-5 shadow-2xl transition-transform duration-300 ease-in-out min-md:hidden ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        role="dialog"
        aria-modal="true"
        aria-label="Mobile Navigation"
      >
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <Link to="/dashboard-app" onClick={() => setMobileMenuOpen(false)} aria-label="Payarena home" className="flex items-center">
            <img src={payarenaLogo} alt="Payarena" className="h-8 w-auto object-contain brightness-0 invert" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close menu"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white/80 hover:bg-white/20"
          >
            <FiX size={18} />
          </button>
        </div>

        <p className="mt-6 px-3 text-[10px] font-semibold tracking-wider text-white/40">MENU</p>
        <nav aria-label="Mobile Dashboard navigation" className="mt-2 flex flex-col gap-1.5 overflow-y-auto">
          {sideLinks.map(renderNavItem)}
        </nav>

        <div className="relative mt-auto overflow-hidden rounded-2xl bg-gradient-to-br from-[#f56a10] to-[#e04e05] p-4 text-white">
          <span className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-white/10" />
          <FiHeadphones size={18} />
          <p className="mt-2 text-[13px] font-semibold">Need help?</p>
          <p className="mt-1 text-[11px] leading-snug text-white/80">Chat with support every day, 7am to 10pm.</p>
          <button
            type="button"
            className="mt-3 h-8 w-full rounded-lg bg-white text-[12px] font-semibold text-[#e04e05] hover:bg-white/90"
          >
            Start chat
          </button>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="mt-3 flex h-10 items-center gap-3 rounded-xl px-3.5 text-[13px] font-medium text-white/60 transition-colors hover:bg-white/5"
        >
          <FiLogOut size={16} className="shrink-0" />
          <span className="flex-1 text-left">Logout</span>
        </button>
      </div>

      {/* ===== Right Content Column ===== */}
      <div className="min-w-0 flex-1 min-md:flex min-md:flex-col min-md:h-full min-md:overflow-hidden">
        {/* ===== Top bar ===== */}
        <header className="shrink-0 flex flex-wrap items-center gap-3 md:gap-2.5">
          {/* Mobile Top Row */}
          <div className="flex min-md:hidden items-center justify-between w-full">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${chip}`}
              >
                <FiMenu size={18} />
              </button>
              <Link to="/dashboard-app" aria-label="Payarena home">
                <img src={payarenaLogo} alt="Payarena" className="h-7 w-auto object-contain" />
              </Link>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Notifications"
                className={`relative flex h-10 w-10 items-center justify-center rounded-xl ${chip}`}
              >
                <FiBell size={16} />
                <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full border-[1.5px] border-white bg-[#f26a10]" />
              </button>
              <Link to="/profile" className={`flex h-10 items-center gap-2 rounded-xl py-1 pl-1 pr-2.5 ${chip}`}>
                <img src={profilePhoto} alt="Profile" className="h-7 w-7 rounded-lg object-cover" />
                <span className="max-w-[80px] truncate text-[12px] font-semibold">{firstName}</span>
              </Link>
            </div>
          </div>

          {/* Search bar */}
          <label className={`flex h-11 w-full min-md:min-w-[220px] min-md:max-w-[520px] min-md:flex-1 items-center gap-2.5 rounded-xl px-4 ${chip}`}>
            <FiSearch size={15} className="shrink-0 text-[#8a817b]" />
            <input
              type="search"
              aria-label="Search transactions"
              placeholder="Search by description, merchant, reference, or amount..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="min-w-0 flex-1 bg-transparent text-[13px] placeholder:font-light outline-none placeholder:text-[#8a817b]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="text-[#8a817b] hover:text-[#1a1210]"
              >
                <FiX size={14} />
              </button>
            )}
          </label>

          {/* Desktop right profile */}
          <div className="flex md:hidden ml-auto items-center gap-2.5">
            <button
              type="button"
              aria-label="Notifications"
              className={`relative flex h-11 w-11 items-center justify-center rounded-xl ${chip}`}
            >
              <FiBell size={16} />
              <span className="absolute right-3 top-3 h-2 w-2 rounded-full border-[1.5px] border-white bg-[#f26a10]" />
            </button>
            <Link to="/profile" className={`flex h-11 items-center gap-2.5 rounded-xl py-1.5 pl-1.5 pr-4 ${chip}`}>
              <img src={profilePhoto} alt="Profile" className="h-8 w-8 rounded-lg object-cover" />
              <div className="leading-tight">
                <p className="text-[12.5px] font-semibold">{fullName}</p>
                <p className="text-[10.5px] text-[#8a817b]">{new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" })}</p>
              </div>
            </Link>
          </div>
        </header>

        {/* ===== Main Content ===== */}
        <main className="mt-4 flex flex-1 flex-col min-h-0 overflow-hidden">
          {/* Page title bar */}
          <div className="mb-4 flex shrink-0 flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigate("/dashboard-app")}
                aria-label="Back to dashboard"
                className={`flex h-9 w-9 items-center justify-center rounded-xl hover:bg-[#faf8f6] transition-colors ${chip}`}
              >
                <FiArrowLeft size={16} />
              </button>
              <div>
                <h1 className="text-[20px] sm:text-[22px] font-light tracking-tight text-[#1a1210]">
                  Transaction History
                </h1>
                <p className="text-[12px] text-[#8a817b] font-light">Complete record of your wallet &amp; bill payments</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="rounded-full bg-white px-3.5 py-1.5 text-[11.5px] font-medium text-[#5c534d] shadow-[0_1px_2px_rgba(26,18,16,0.04)]">
                {filtered.length} {filtered.length === 1 ? "transaction" : "transactions"}
              </span>
              <button
                type="button"
                onClick={() => fetchTransactions(true)}
                disabled={refreshing || loading}
                aria-label="Refresh transactions"
                className={`flex h-9 w-9 items-center justify-center rounded-xl hover:bg-[#faf8f6] transition-colors disabled:opacity-50 ${chip}`}
              >
                <FiRefreshCw size={14} className={refreshing ? "animate-spin text-[#f26a10]" : ""} />
              </button>
            </div>
          </div>

          {/* Table Card */}
          <section className="flex flex-1 flex-col min-h-0 overflow-hidden rounded-2xl bg-white shadow-[0_1px_3px_rgba(26,18,16,0.05)] border border-[#efebe6]">
            {/* Filter Toolbar */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#f3efe9] px-5 py-3.5">
              <div className="flex items-center gap-1 rounded-xl bg-[#f6f3ee] p-1">
                {TABS.map(({ key, label }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveTab(key)}
                    className={`rounded-lg px-4 py-1.5 text-[12px] font-semibold transition-all ${activeTab === key
                      ? "bg-white text-[#1a1210] shadow-[0_1px_2px_rgba(26,18,16,0.06)]"
                      : "text-[#8a817b] hover:text-[#1a1210]"
                      }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {filtered.length > 0 && (
                <p className="text-[11.5px] text-[#8a817b]">
                  Showing <span className="font-semibold text-[#1a1210]">{startIdx + 1}</span>–
                  <span className="font-semibold text-[#1a1210]">{Math.min(startIdx + itemsPerPage, filtered.length)}</span> of{" "}
                  <span className="font-semibold text-[#1a1210]">{filtered.length}</span>
                </p>
              )}
            </div>

            {/* Table Body */}
            <div className="flex-1 overflow-auto [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#1a1210]/15">
              {loading ? (
                <div className="flex h-64 flex-col items-center justify-center gap-3">
                  <span className="h-20 w-20 animate-spin rounded-full border-[2.5px] border-[#f2f0ee] border-t-[#f26a10]" />
                  <p className="text-[18px] font-light text-[#8a817b]">Loading Transactions…</p>
                </div>
              ) : paginatedItems.length === 0 ? (
                <div className="flex h-64 flex-col items-center justify-center gap-2.5 px-4 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#faf8f6] text-[#c4bfb8]">
                    <FiFileText size={24} />
                  </span>
                  <p className="text-[13.5px] font-semibold text-[#1a1210]">
                    {search ? "No matching transactions" : "No transactions yet"}
                  </p>
                  <p className="max-w-xs text-[12px] text-[#8a817b]">
                    {search
                      ? "Try adjusting your search query or switching filter tabs."
                      : "Your completed transfers, airtime, and bill payments will appear here."}
                  </p>
                </div>
              ) : (
                <table className="w-full min-w-[640px] border-collapse text-left">
                  <thead className="sticky top-0 z-10 bg-[#faf8f6] text-[11px] font-semibold uppercase tracking-wider text-[#8a817b]">
                    <tr className="border-b border-[#f3efe9]">
                      <th className="py-3 pl-5 pr-3">Transaction</th>
                      <th className="px-3 py-3">Reference</th>
                      <th className="px-3 py-3">Date &amp; Time</th>
                      <th className="px-3 py-3">Status</th>
                      <th className="py-3 pl-3 pr-5 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f5f1ec] text-[13px]">
                    {paginatedItems.map((trx, i) => {
                      const Icon = trx.icon;
                      return (
                        <tr
                          key={trx.id || `${trx.reference}-${i}`}
                          className="group transition-colors hover:bg-[#fcfaf7]"
                        >
                          <td className="py-3.5 pl-5 pr-3">
                            <div className="flex items-center gap-3">
                              <span
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                                style={{ backgroundColor: trx.bg, color: trx.fg }}
                              >
                                <Icon size={15} />
                              </span>
                              <div className="min-w-0">
                                <p className="truncate max-w-[280px] font-semibold text-[#1a1210]">
                                  {trx.title}
                                </p>
                                <p className="mt-0.5 truncate text-[11.5px] text-[#8a817b]">{trx.merchant}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3.5">
                            {trx.reference ? (
                              <span className="inline-block rounded-md bg-[#f6f3ee] px-2 py-0.5 font-mono text-[11px] text-[#5c534d]">
                                {trx.reference}
                              </span>
                            ) : (
                              <span className="text-[12px] text-[#c4bfb8]">—</span>
                            )}
                          </td>
                          <td className="px-3 py-3.5 whitespace-nowrap text-[12px] text-[#6d645e]">
                            {trx.date}
                          </td>
                          <td className="px-3 py-3.5 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getStatusBadge(
                                trx.status
                              )}`}
                            >
                              {trx.status}
                            </span>
                          </td>
                          <td
                            className={`py-3.5 pl-3 pr-5 text-right whitespace-nowrap font-semibold tabular-nums ${trx.positive ? "text-[#0f9d63]" : "text-[#1a1210]"
                              }`}
                          >
                            {trx.amount}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex shrink-0 items-center justify-between border-t border-[#f3efe9] bg-[#faf8f6]/60 px-5 py-3">
                <p className="text-[12px] text-[#8a817b]">
                  Page <span className="font-semibold text-[#1a1210]">{currentPage}</span> of{" "}
                  <span className="font-semibold text-[#1a1210]">{totalPages}</span>
                </p>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="flex h-8 items-center gap-1 rounded-lg border border-[#e9e3dc] bg-white px-3 text-[12px] font-medium text-[#1a1210] hover:bg-[#faf8f6] disabled:opacity-40"
                  >
                    <FiChevronLeft size={14} />
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="flex h-8 items-center gap-1 rounded-lg border border-[#e9e3dc] bg-white px-3 text-[12px] font-medium text-[#1a1210] hover:bg-[#faf8f6] disabled:opacity-40"
                  >
                    Next
                    <FiChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
