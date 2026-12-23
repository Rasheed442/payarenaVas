import React, { useEffect, useState } from "react";
import DashboardHeader from "../../components/DashboardHeader";
import Card from "../../assets/images/card.png";
import NairaIcon2 from "../../assets/icons/dashboardIIcons/nairaIcon2";
import NairaIcon from "../../assets/icons/dashboardIIcons/nairaIcon";
import AppModal from "../../components/Modal/AppModal";
import SendMoneyModal from "../../modals/SendMoneyModal";
import MainSection from "../../components/MainSection.jsx";
import FundWalletModal from "../../modals/FundWalletModal";
import AirtimeVendingModal from "../../modals/AirtimeVendingModal";
import DataVendingModal from "../../modals/DataVendingModal";
import NotificationPanel from "../../components/NotificationPanel.jsx";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import Pagination from "../../components/Pagination.jsx";
import ActivateWalletModal from "../../modals/ActivateWallet.jsx";
import {
  getGraphData,
  otpWallet,
  walletBalance,
} from "../../store/services/Wallet.jsx";
import http from "../../helpers/http";
import {
  FiFileText,
  FiSend,
  FiSmartphone,
  FiWifi,
  FiZap,
} from "react-icons/fi";
import { toast } from "sonner";
import { CalendarDays, TrendingUp, TrendingDown } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import BulkPaymentsModal from "../../modals/BulkPaymentsModal.jsx";
import { useNavigate } from "react-router-dom";

const isCreditTransaction = (trx) => {
  const status = (trx.Status || "").toUpperCase();
  const description = (trx.Description || "").toLowerCase();
  return (
    status === "CREDIT" ||
    description.includes("received") ||
    description.includes("credit")
  );
};

const isFailedTransaction = (status) =>
  ["FAILED", "DECLINED", "ERROR", "REVERSED"].includes((status || "").toUpperCase());

/* Maps a /transaction/list record onto the table columns. */
const getTransactionType = (trx) => {
  const text = `${trx.Description || ""} ${trx.Type || ""} ${trx.Channel || ""}`.toLowerCase();
  if (text.includes("transfer")) return "Transfer";
  if (text.includes("airtime")) return "Airtime";
  if (text.includes("data")) return "Data";
  if (text.includes("electricity") || text.includes("ekedc") || text.includes("ikedc")) return "Electricity";
  if (text.includes("dstv") || text.includes("gotv") || text.includes("bill") || text.includes("payment")) return "Bill Payment";
  if (isCreditTransaction(trx)) return "Credit";
  return trx.Type || trx.TransactionType || "Payment";
};

const TYPE_STYLES = {
  Transfer: { icon: FiSend, fg: "#10a36b", bg: "#e6f8f0" },
  Airtime: { icon: FiSmartphone, fg: "#f26a10", bg: "#fff0e6" },
  Data: { icon: FiWifi, fg: "#1b9ad6", bg: "#e8f5fd" },
  Electricity: { icon: FiZap, fg: "#f59e0b", bg: "#fff8e1" },
  "Bill Payment": { icon: FiFileText, fg: "#7c4dff", bg: "#f1ecff" },
  Credit: { icon: FiSend, fg: "#10a36b", bg: "#e6f8f0" },
  Payment: { icon: FiFileText, fg: "#7c4dff", bg: "#f1ecff" },
};

const getTypeStyle = (type) =>
  TYPE_STYLES[type] || { icon: FiFileText, fg: "#7c4dff", bg: "#f1ecff" };

const getStatusStyle = (status) => {
  const s = (status || "").toUpperCase();
  if (["FAILED", "DECLINED", "ERROR", "REVERSED"].includes(s)) {
    return "bg-red-50 text-red-600";
  }
  if (["PENDING", "PROCESSING", "SCHEDULED"].includes(s)) {
    return "bg-[#fff8e1] text-[#b45309]";
  }
  if (s === "DEBIT") {
    return "bg-[#f2f0ee] text-[#5c534d]";
  }
  return "bg-[#e6f8f0] text-[#0f9d63]";
};

const STATUS_FILTERS = [
  { key: "all", label: "All" },
  { key: "credit", label: "Money In" },
  { key: "debit", label: "Money Out" },
  { key: "failed", label: "Failed" },
];

const formatCompact = (value) => {
  const num = Number(value) || 0;
  return `₦${new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(num)}`;
};

const formatFull = (value) => `₦${(Number(value) || 0).toLocaleString()}`;

const formatAxisDate = (value) => {
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? value
    : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};

const ChartTooltip = ({ active, payload, label, data }) => {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  const index = data ? data.findIndex((d) => d === point) : -1;
  const current = Number(point?.Sum) || 0;
  const previous =
    index > 0 ? Number(data[index - 1]?.Sum) || 0 : null;
  const delta =
    previous && previous !== 0 ? ((current - previous) / previous) * 100 : null;
  const DeltaIcon = delta === null ? null : delta >= 0 ? TrendingUp : TrendingDown;

  return (
    <div className="min-w-[150px] rounded-xl border border-[#efebe6] bg-white px-3.5 py-2.5 shadow-[0_8px_24px_rgba(26,18,16,0.10)]">
      <p className="text-[10.5px] font-semibold uppercase tracking-wide text-[#8a817b]">
        {label}
      </p>
      <p className="mt-1 flex items-center gap-1.5 text-[15px] font-bold text-[#1a1210]">
        <span className="h-2 w-2 rounded-full bg-[#F58220]" />
        {formatFull(current)}
      </p>
      {delta !== null && DeltaIcon && (
        <p
          className={`mt-1 flex items-center gap-1 text-[10.5px] font-semibold ${
            delta >= 0 ? "text-[#0f9d63]" : "text-[#dc2626]"
          }`}
        >
          <DeltaIcon size={11} />
          {Math.abs(delta).toFixed(1)}% vs prev day
        </p>
      )}
    </div>
  );
};

const mapTransaction = (trx, index) => {
  const beneficiary = trx.Beneficiary && typeof trx.Beneficiary === "object" ? trx.Beneficiary : {};
  const amount = parseFloat(String(trx.Amount ?? "0").replace(/,/g, "")) || 0;
  const isCredit = isCreditTransaction(trx);
  return {
    id: trx.Id || trx.id || trx.Reference || trx.TransactionRef || `#${index + 1}`,
    Institution: trx.Merchant?.Name || trx.Merchant?.name || trx.Institution || "Payarena",
    BeneficiaryBank: beneficiary.BankName || beneficiary.Bank || trx.BeneficiaryBank || trx.RecipientBank || "—",
    BeneficiaryName: beneficiary.Name || beneficiary.AccountName || trx.BeneficiaryName || trx.RecipientName || "—",
    AccountNumber: beneficiary.AccountNumber || trx.AccountNumber || trx.RecipientAccount || "—",
    TransactionType: getTransactionType(trx),
    Description: trx.Description || "",
    Amount: `${isCredit ? "+" : "−"}N${amount.toLocaleString()}`,
    isCredit,
    Date: trx.Date || "—",
    Status: trx.Status || "Completed",
  };
};

export default function HomePage() {
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [data, setData] = useState([]);
  const [hasWallet, setHasWallet] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");

  const navigate = useNavigate();
  const [transactions, setTransactions] = useState([]);

  const filteredTransactions = transactions.filter((transaction) => {
    if (statusFilter === "failed") return isFailedTransaction(transaction.Status);
    if (statusFilter === "credit") return transaction.isCredit && !isFailedTransaction(transaction.Status);
    if (statusFilter === "debit") return !transaction.isCredit && !isFailedTransaction(transaction.Status);
    return true;
  });

  // Logic to get current items based on pagination
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredTransactions.slice(indexOfFirstItem, indexOfLastItem);

  useEffect(() => setCurrentPage(1), [statusFilter]);

  // Change page
  const paginate = (pageNumber) => setCurrentPage(pageNumber);

  const [modal, setModal] = useState(false);
  const [modal2, setModal2] = useState(false);
  const [modal3, setModal3] = useState(false);
  const [modal4, setModal4] = useState(false);
  const [modal5, setModal5] = useState(false);
  const [token, setToken] = useState("");

  // const data = [
  //   {
  //     date: "Feb 20",
  //     amount: 1210.0,
  //   },
  //   {
  //     date: "Feb 19",
  //     amount: 4740.0,
  //   },
  //   {
  //     date: "Feb 18",
  //     amount: 1100.0,
  //   },
  //   {
  //     date: "Feb 17",
  //     amount: 1148.0,
  //   },
  //   {
  //     date: "Feb 16",
  //     amount: 1790.0,
  //   },
  //   {
  //     date: "Feb 15",
  //     amount: 1647.0,
  //   },
  //   {
  //     date: "Feb 14",
  //     amount: 5285.0,
  //   },
  // ];

  const [graphLoading, setGraphLoading] = useState(true);

  const retrieveGraphData = async () => {
    setGraphLoading(true);
    try {
      const res = await getGraphData();
      const list = res?.Data || res?.data || res || [];
      const sortedGraphData = (Array.isArray(list) ? list : []).sort(
        (a, b) => new Date(a.Date) - new Date(b.Date)
      );
      setData(sortedGraphData);
    } catch (error) {
      console.error("Failed to load analytics:", error);
      toast.error("Failed to load transaction analytics");
    } finally {
      setGraphLoading(false);
    }
  };

  const getOtp = async () => {
    try {
      const res = await otpWallet();
      setToken(res.Data.Token);
      setModal5(true);
    } catch (error) {
      if (error.response) {
        toast.error(error.response.message);
      }
    }
  };

  const checkBalance = async () => {
    try {
      const res = await walletBalance();
      if (res.Success === false) {
        setHasWallet(false);
      } else {
        setHasWallet(true);
      }
      return res;
    } catch (error) {
      if (error.response) {
        toast.error(error.response.message);
      }
    }
  };

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const res = await http().get("/transaction/list");
      const list = res.data?.Data || res.data?.data || res.data || [];
      setTransactions((Array.isArray(list) ? list : []).map(mapTransaction));
    } catch (error) {
      console.error("Failed to load transactions:", error);
      toast.error("Failed to load transactions");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    retrieveGraphData();
    fetchTransactions();
  }, []);

  const query = useQuery({
    queryKey: ["getBalance"],
    queryFn: checkBalance,
  });

  const chartData = data.map((d) => ({
    ...d,
    label: formatAxisDate(d.Date),
  }));


  return (
    <div>
      <DashboardHeader
        title="Dashboard"
        desc="Realtime Insight on various transactions"
      />
      {/* <SendMoneyModal
        modal={modal}
        closeModal={() => {
          setModal(false);
        }}
      />

      <AirtimeVendingModal
        modal={modal3}
        closeModal={() => {
          setModal3(false);
        }}
      />

      <DataVendingModal
        modal={modal4}
        closeModal={() => {
          setModal4(false);
        }}
      /> */}
      {modal5 && (
        <ActivateWalletModal
          modal={modal5}
          closeModal={() => {
            setModal5(false);
          }}
          token={token}
        />
      )}
      {modal2 && (
        <FundWalletModal
          modal={modal2}
          closeModal={() => setModal2(false)}
          hasWallet={hasWallet}
          data={query.data}
        />
      )}
      {modal4 && (
        <BulkPaymentsModal
          modal={modal4}
          closeModal={() => setModal4(false)}
          hasWallet={hasWallet}
          dataBalance={query.data}
        />
      )}
      <div className="min-md:flex gap-5">
        <div className="flex flex-col min-md:flex-[3]">
          <MainSection
            action1={setModal}
            actionTitle1="Send Money"
            action2={setModal2}
            actionTitle2="Fund Wallet"
            action3={()=> navigate("/payment/airtime_recharge")}
            actionTitle3="Bill Payment"
            action4={setModal4}
            actionTitle4="Bulk Payments"
            action5={getOtp}
            hasWallet={hasWallet}
            data={query.data}
          />
          <div className="mt-4 hidden min-md:block rounded-2xl border border-[#efebe6] bg-white shadow-[0_1px_3px_rgba(26,18,16,0.05)]">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f3efe9] px-5 py-4">
              <div className="flex items-center gap-3">
                <div>
                  <h3 className="text-[15px] font-semibold text-[#1a1210]">
                    Transaction Analytics
                  </h3>
                  <p className="mt-0.5 text-[11.5px] text-[#8a817b]">
                    Transaction volume over time
                  </p>
                </div>
                <span className="ml-1 flex items-center gap-1.5 rounded-full bg-[#fff3e8] px-3 py-1 text-[11px] font-semibold text-[#c2410c]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#F58220]" />
                  Total Volume
                </span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-[#f0d9c4] bg-[#fff7f0] px-3 py-1.5 text-[12px] font-semibold text-[#c2410c]">
                <CalendarDays size={14} />
                {data.length
                  ? `${formatAxisDate(data[0].Date)} – ${formatAxisDate(
                      data[data.length - 1].Date
                    )}`
                  : "No data"}
              </div>
            </div>

            {/* Chart */}
            <div className="h-[380px] px-3 pb-4 pt-3">
              {graphLoading ? (
                <div className="flex h-full flex-col justify-end gap-3 px-4 pb-6">
                  <div className="h-full w-full animate-pulse rounded-xl bg-[#f6f3ee]" />
                </div>
              ) : data.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f6f3ee] text-[#8a817b]">
                    <CalendarDays size={20} />
                  </div>
                  <p className="text-[13px] font-semibold text-[#1a1210]">
                    No analytics data yet
                  </p>
                  <p className="text-[11.5px] text-[#8a817b]">
                    Transaction volume will appear here once available.
                  </p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={chartData}
                    margin={{ top: 16, right: 14, left: 4, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient
                        id="analyticsFill"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="0%"
                          stopColor="#F58220"
                          stopOpacity="0.25"
                        />
                        <stop
                          offset="55%"
                          stopColor="#F58220"
                          stopOpacity="0.10"
                        />
                        <stop
                          offset="100%"
                          stopColor="#F58220"
                          stopOpacity="0.02"
                        />
                      </linearGradient>
                      <linearGradient
                        id="analyticsStroke"
                        x1="0"
                        y1="0"
                        x2="1"
                        y2="0"
                      >
                        <stop offset="0%" stopColor="#ff8c42" />
                        <stop offset="50%" stopColor="#F58220" />
                        <stop offset="100%" stopColor="#e05f00" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      vertical={false}
                      stroke="#f3efe9"
                      strokeDasharray="4 6"
                    />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: "#8a817b", fontSize: 11.5 }}
                      axisLine={false}
                      tickLine={false}
                      dy={8}
                      minTickGap={28}
                    />
                    <YAxis
                      width={60}
                      tickCount={5}
                      domain={[0, "auto"]}
                      tickFormatter={formatCompact}
                      tick={{ fill: "#8a817b", fontSize: 11.5 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={<ChartTooltip data={chartData} />}
                      cursor={{
                        stroke: "#F58220",
                        strokeDasharray: "4 4",
                        strokeOpacity: 0.35,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="Sum"
                      stroke="url(#analyticsStroke)"
                      strokeWidth={2.5}
                      strokeLinecap="round"
                      fill="url(#analyticsFill)"
                      connectNulls
                      dot={{
                        r: 2,
                        fill: "#F58220",
                        fillOpacity: 0.35,
                        strokeWidth: 0,
                      }}
                      activeDot={{
                        r: 5.5,
                        strokeWidth: 2.5,
                        stroke: "#ffffff",
                        fill: "#F58220",
                      }}
                      animationDuration={700}
                      animationEasing="ease-in-out"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
          {/* <div className="grid grid-cols-10 gap-[1vw]"></div> */}
        </div>
        <div className="min-md:flex-[1] sm:hidden mt-[-5%] min-16:mt-[-3%]">
          <NotificationPanel />
        </div>
      </div>
      <div className="bg-white w-full rounded-2xl border border-[#efebe6] shadow-[0_1px_3px_rgba(26,18,16,0.05)] mt-10 overflow-hidden">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f3efe9] px-5 py-4">
          <div>
            <h3 className="text-[15px] font-semibold text-[#1a1210]">
              Transaction History
            </h3>
            <p className="mt-0.5 text-[11.5px] text-[#8a817b]">
              {filteredTransactions.length}{" "}
              {filteredTransactions.length === 1 ? "transaction" : "transactions"}
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-xl bg-[#f6f3ee] p-1">
            {STATUS_FILTERS.map((filter) => (
              <button
                key={filter.key}
                type="button"
                onClick={() => setStatusFilter(filter.key)}
                className={`rounded-lg px-3.5 py-1.5 text-[11.5px] font-semibold transition-colors ${
                  statusFilter === filter.key
                    ? "bg-white text-[#1a1210] shadow-[0_1px_2px_rgba(26,18,16,0.06)]"
                    : "text-[#8a817b] hover:text-[#1a1210]"
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px]">
            <thead>
              <tr className="border-b border-[#efebe6] bg-[#faf8f6]/70">
                <th className="px-5 py-3 text-left text-[10.5px] font-semibold uppercase tracking-wider text-[#8a817b]">
                  Transaction
                </th>
                <th className="px-4 py-3 text-left text-[10.5px] font-semibold uppercase tracking-wider text-[#8a817b]">
                  Beneficiary
                </th>
                <th className="px-4 py-3 text-left text-[10.5px] font-semibold uppercase tracking-wider text-[#8a817b]">
                  Institution
                </th>
                <th className="px-4 py-3 text-right text-[10.5px] font-semibold uppercase tracking-wider text-[#8a817b]">
                  Amount
                </th>
                <th className="px-4 py-3 text-left text-[10.5px] font-semibold uppercase tracking-wider text-[#8a817b]">
                  Date
                </th>
                <th className="px-5 py-3 text-left text-[10.5px] font-semibold uppercase tracking-wider text-[#8a817b]">
                  Status
                </th>
              </tr>
            </thead>
            {loading ? (
              <tbody>
                {Array.from({ length: 5 }).map((_, rowIndex) => (
                  <tr key={rowIndex} className="border-b border-[#f6f3ee] last:border-0">
                    <td colSpan={6} className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 animate-pulse rounded-xl bg-[#f0ede8]" />
                        <div className="flex-1 space-y-2">
                          <div className="h-3 w-1/3 animate-pulse rounded bg-[#f0ede8]" />
                          <div className="h-2.5 w-1/4 animate-pulse rounded bg-[#f0ede8]" />
                        </div>
                        <div className="h-3 w-16 animate-pulse rounded bg-[#f0ede8]" />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            ) : filteredTransactions.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan={6} className="px-5 py-14 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f6f3ee] text-[#8a817b]">
                      <FiFileText size={20} />
                    </div>
                    <p className="mt-3 text-[13px] font-medium text-[#1a1210]">
                      No transactions found
                    </p>
                    <p className="mt-1 text-[11.5px] text-[#8a817b]">
                      {statusFilter === "all"
                        ? "Your transaction history will appear here."
                        : "Try a different filter to see more transactions."}
                    </p>
                  </td>
                </tr>
              </tbody>
            ) : (
              <tbody>
                {currentItems.map((transaction) => {
                  const typeStyle = getTypeStyle(transaction.TransactionType);
                  const TypeIcon = typeStyle.icon;
                  return (
                    <tr
                      key={transaction.id}
                      className="border-b border-[#f6f3ee] transition-colors last:border-0 hover:bg-[#faf8f6]"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <span
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                            style={{ background: typeStyle.bg, color: typeStyle.fg }}
                          >
                            <TypeIcon size={15} />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-[12.5px] font-semibold text-[#1a1210]">
                              {transaction.TransactionType}
                            </p>
                            <p className="truncate text-[11px] text-[#8a817b]">
                              {transaction.Description || transaction.id}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="max-w-[180px] truncate text-[12.5px] font-medium text-[#1a1210]">
                          {transaction.BeneficiaryName}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#8a817b]">
                          {transaction.BeneficiaryBank}
                          {transaction.AccountNumber !== "—" &&
                            ` · ${transaction.AccountNumber}`}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex max-w-[160px] items-center truncate rounded-lg bg-[#f6f3ee] px-2.5 py-1 text-[11px] font-medium text-[#5c534d]">
                          {transaction.Institution}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <span
                          className={`text-[12.5px] font-semibold ${
                            transaction.isCredit ? "text-[#0f9d63]" : "text-[#1a1210]"
                          }`}
                        >
                          {transaction.Amount}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="whitespace-nowrap text-[11.5px] text-[#5c534d]">
                          {transaction.Date}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-semibold capitalize ${getStatusStyle(
                            transaction.Status
                          )}`}
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />
                          {transaction.Status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            )}
          </table>
        </div>

        {/* Footer */}
        {!loading && filteredTransactions.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f3efe9] px-5 py-3.5">
            <p className="text-[11.5px] text-[#8a817b]">
              Showing {indexOfFirstItem + 1}–
              {Math.min(indexOfLastItem, filteredTransactions.length)} of{" "}
              {filteredTransactions.length}
            </p>
            <Pagination
              totalItems={filteredTransactions.length}
              itemsPerPage={itemsPerPage}
              paginate={paginate}
              currentPage={currentPage}
            />
          </div>
        )}
      </div>
    </div>
  );
}
