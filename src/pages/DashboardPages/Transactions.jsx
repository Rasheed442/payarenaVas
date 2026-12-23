import React, { useCallback, useEffect, useState } from "react";
import DashboardHeader from "../../components/DashboardHeader";
import NairaIcon from "../../assets/icons/dashboardIIcons/nairaIcon";
import NairaIcon2 from "../../assets/icons/dashboardIIcons/nairaIcon2";
import Card from "../../assets/images/card.png";
import MainSection from "../../components/MainSection";
import DataVendingModal from "../../modals/DataVendingModal";
import AirtimeVendingModal from "../../modals/AirtimeVendingModal";
import SendMoneyModal from "../../modals/SendMoneyModal";
import ScheduleTransferModal from "../../modals/ScheduleTransferModal";
import Pagination from "../../components/Pagination";
import { toast } from "sonner";
import {
  FiCheckCircle,
  FiDollarSign,
  FiFileText,
  FiGrid,
  FiSend,
  FiSmartphone,
  FiWifi,
  FiZap,
} from "react-icons/fi";
import { getTransactions } from "../../store/services/transactionsService";
import { getDashboardData } from "../../store/services/transactions";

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

const getTransactionType = (trx) => {
  const text = `${trx.Description || ""} ${trx.Type || ""} ${trx.Channel || ""} ${trx.Merchant?.Category || ""}`.toLowerCase();
  if (text.includes("transfer")) return "Transfer";
  if (text.includes("airtime")) return "Airtime";
  if (text.includes("data")) return "Data";
  if (text.includes("electricity") || text.includes("ekedc") || text.includes("ikedc")) return "Electricity";
  if (text.includes("dstv") || text.includes("gotv") || text.includes("bill") || text.includes("payment")) return "Bill Payment";
  if (isCreditTransaction(trx)) return "Credit";
  return "Payment";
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

const formatMoney = (value) => {
  const num = parseFloat(String(value ?? "0").replace(/[^0-9.-]/g, ""));
  if (Number.isNaN(num)) return value ? String(value) : "—";
  return `N${num.toLocaleString()}`;
};

const formatShortDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

const formatCount = (value) => {
  if (value === undefined || value === null || value === "") return "—";
  const num = Number(value);
  return Number.isNaN(num) ? String(value) : num.toLocaleString();
};

const STAT_CARDS = [
  { label: "Total Transactions", key: "count", icon: FiFileText, fg: "#f26a10", bg: "#fff0e6", cardBg: "#F58220", cardColor: "#ffffff", format: formatCount },
  { label: "Approved Sum", key: "approvedSum", icon: FiDollarSign, fg: "#0f9d63", bg: "#e6f8f0", cardBg: "#ffffff", cardColor: "#1a1210", format: formatMoney },
  { label: "Approved Transactions", key: "approved", icon: FiCheckCircle, fg: "#1b9ad6", bg: "#e8f5fd", cardBg: "#2B86C7", cardColor: "#ffffff", format: formatCount },
  { label: "Product Count", key: "productCount", icon: FiGrid, fg: "#7c4dff", bg: "#f1ecff", cardBg: "#ffffff", cardColor: "#1a1210", format: formatCount },
];

export default function TransactionsPage() {
  const [modal, setModal] = useState(false);
  const [modal2, setModal2] = useState(false);
  const [modal3, setModal3] = useState(false);
  const [modal4, setModal4] = useState(false);

  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [statusFilter, setStatusFilter] = useState("all");

  const [transactions, setTransactions] = useState([]);
  const [dashboardData, setDashboardData] = useState({});
  const [dashboardLoading, setDashboardLoading] = useState(true);
  // const [data, setData] = useState({});


  // const transactions = [
  //   {
  //     id: "#CM9801",
  //     Institution: "First Bank",
  //     BeneficiaryBank: "Zenith Bank",
  //     BeneficiaryName: "Meadow Lane",
  //     AccountNumber: "3886564237",
  //     TransactionType: "Transfer",
  //     Amount: "N150,000",
  //     Date: "Just now",
  //   },
  //   {
  //     id: "#CM9801",
  //     Institution: "First Bank",
  //     BeneficiaryBank: "Zenith Bank",
  //     BeneficiaryName: "Meadow Lane",
  //     AccountNumber: "3886564237",
  //     TransactionType: "Transfer",
  //     Amount: "N150,000",
  //     Date: "Just now",
  //   },
  //   {
  //     id: "#CM9801",
  //     Institution: "First Bank",
  //     BeneficiaryBank: "Zenith Bank",
  //     BeneficiaryName: "Meadow Lane",
  //     AccountNumber: "3886564237",
  //     TransactionType: "Transfer",
  //     Amount: "N150,000",
  //     Date: "Just now",
  //   },
  //   {
  //     id: "#CM9801",
  //     Institution: "First Bank",
  //     BeneficiaryBank: "Zenith Bank",
  //     BeneficiaryName: "Meadow Lane",
  //     AccountNumber: "3886564237",
  //     TransactionType: "Transfer",
  //     Amount: "N150,000",
  //     Date: "Just now",
  //   },
  //   {
  //     id: "#CM9801",
  //     Institution: "First Bank",
  //     BeneficiaryBank: "Zenith Bank",
  //     BeneficiaryName: "Meadow Lane",
  //     AccountNumber: "3886564237",
  //     TransactionType: "Transfer",
  //     Amount: "N150,000",
  //     Date: "Just now",
  //   },
  //   {
  //     id: "#CM9801",
  //     Institution: "First Bank",
  //     BeneficiaryBank: "Zenith Bank",
  //     BeneficiaryName: "Meadow Lane",
  //     AccountNumber: "3886564237",
  //     TransactionType: "Transfer",
  //     Amount: "N150,000",
  //     Date: "Just now",
  //   },
  //   {
  //     id: "#CM9801",
  //     Institution: "First Bank",
  //     BeneficiaryBank: "Zenith Bank",
  //     BeneficiaryName: "Meadow Lane",
  //     AccountNumber: "3886564237",
  //     TransactionType: "Transfer",
  //     Amount: "N150,000",
  //     Date: "Just now",
  //   },
  //   {
  //     id: "#CM9801",
  //     Institution: "First Bank",
  //     BeneficiaryBank: "Zenith Bank",
  //     BeneficiaryName: "Meadow Lane",
  //     AccountNumber: "3886564237",
  //     TransactionType: "Transfer",
  //     Amount: "N150,000",
  //     Date: "Just now",
  //   },
  //   {
  //     id: "#CM9801",
  //     Institution: "First Bank",
  //     BeneficiaryBank: "Zenith Bank",
  //     BeneficiaryName: "Meadow Lane",
  //     AccountNumber: "3886564237",
  //     TransactionType: "Transfer",
  //     Amount: "N150,000",
  //     Date: "Just now",
  //   },
  //   {
  //     id: "#CM9801",
  //     Institution: "First Bank",
  //     BeneficiaryBank: "Zenith Bank",
  //     BeneficiaryName: "Meadow Lane",
  //     AccountNumber: "3886564237",
  //     TransactionType: "Transfer",
  //     Amount: "N150,000",
  //     Date: "Just now",
  //   },
  //   {
  //     id: "#CM9801",
  //     Institution: "First Bank",
  //     BeneficiaryBank: "Zenith Bank",
  //     BeneficiaryName: "Meadow Lane",
  //     AccountNumber: "3886564237",
  //     TransactionType: "Transfer",
  //     Amount: "N150,000",
  //     Date: "Just now",
  //   },

  // ];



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



  // Logic to get current items based on pagination

  const handleTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getTransactions();
      const list = res?.Data || res?.data || res || [];
      setTransactions(Array.isArray(list) ? list : []);
    } catch (error) {
      if (error.response) {
        toast.error(error.response.data.message);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    handleTransactions();
  }, [handleTransactions]);


  const filteredTransactions = transactions.filter((transaction) => {
    const isCredit = isCreditTransaction(transaction);
    if (statusFilter === "failed") return isFailedTransaction(transaction.Status);
    if (statusFilter === "credit") return isCredit && !isFailedTransaction(transaction.Status);
    if (statusFilter === "debit") return !isCredit && !isFailedTransaction(transaction.Status);
    return true;
  });

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredTransactions.slice(indexOfFirstItem, indexOfLastItem);

  useEffect(() => setCurrentPage(1), [statusFilter]);

  // Change page
  const paginate = (pageNumber) => setCurrentPage(pageNumber);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  const fetchDashboardData = async () => {
    setDashboardLoading(true);
    try {
      const res = await getDashboardData();
      setDashboardData(res);
    } catch (error) {
      if (error.response) {
        toast.error(error.response.data.message);
      }
    } finally {
      setDashboardLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  return (
    <div>

      {/* <div className="bg-white w-full mt-6">
        <div className="flex items-center justify-end gap-3 px-2">
          <p className="border-l border-[#00000033] pl-5 font-normal text-[12px]">
            1 Selected
          </p>

          <span>
            <svg
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M16.875 3.75H3.125C2.77982 3.75 2.5 4.02982 2.5 4.375C2.5 4.72018 2.77982 5 3.125 5H16.875C17.2202 5 17.5 4.72018 17.5 4.375C17.5 4.02982 17.2202 3.75 16.875 3.75Z"
                fill="#1C1C1C"
              />
              <path
                d="M7.5 8.125V13.125C7.5 13.4702 7.77982 13.75 8.125 13.75C8.47018 13.75 8.75 13.4702 8.75 13.125V8.125C8.75 7.77982 8.47018 7.5 8.125 7.5C7.77982 7.5 7.5 7.77982 7.5 8.125Z"
                fill="#1C1C1C"
              />
              <path
                d="M11.25 8.125V13.125C11.25 13.4702 11.5298 13.75 11.875 13.75C12.2202 13.75 12.5 13.4702 12.5 13.125V8.125C12.5 7.77982 12.2202 7.5 11.875 7.5C11.5298 7.5 11.25 7.77982 11.25 8.125Z"
                fill="#1C1C1C"
              />
              <path
                d="M5 16.25V4.375C5 4.02982 4.72018 3.75 4.375 3.75C4.02982 3.75 3.75 4.02982 3.75 4.375V16.25C3.75 16.7678 4.11612 17.1339 4.11612 17.1339C4.48223 17.5 5 17.5 5 17.5H15C15.5178 17.5 15.8839 17.1339 15.8839 17.1339C16.25 16.7678 16.25 16.25 16.25 16.25V4.375C16.25 4.02982 15.9702 3.75 15.625 3.75C15.2798 3.75 15 4.02982 15 4.375V16.25H5Z"
                fill="#1C1C1C"
              />
              <path
                d="M6.79918 1.79917C6.25 2.34835 6.25 3.125 6.25 3.125V4.375C6.25 4.72018 6.52982 5 6.875 5C7.22018 5 7.5 4.72018 7.5 4.375V3.125C7.5 2.86612 7.68306 2.68306 7.68306 2.68306C7.86612 2.5 8.125 2.5 8.125 2.5H11.875C12.1339 2.5 12.3169 2.68306 12.3169 2.68306C12.5 2.86612 12.5 3.125 12.5 3.125V4.375C12.5 4.72018 12.7798 5 13.125 5C13.4702 5 13.75 4.72018 13.75 4.375V3.125C13.75 2.34835 13.2008 1.79917 13.2008 1.79917C12.6517 1.25 11.875 1.25 11.875 1.25H8.125C7.34835 1.25 6.79918 1.79917 6.79918 1.79917Z"
                fill="#1C1C1C"
              />
            </svg>
          </span>
          <span>
            <svg
              width="28"
              height="28"
              viewBox="0 0 28 28"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M9 12.75C9.69036 12.75 10.25 13.3096 10.25 14C10.25 14.6904 9.69036 15.25 9 15.25C8.30964 15.25 7.75 14.6904 7.75 14C7.75 13.3096 8.30964 12.75 9 12.75Z"
                fill="#1C1C1C"
              />
              <path
                d="M14 12.75C14.6904 12.75 15.25 13.3096 15.25 14C15.25 14.6904 14.6904 15.25 14 15.25C13.3096 15.25 12.75 14.6904 12.75 14C12.75 13.3096 13.3096 12.75 14 12.75Z"
                fill="#1C1C1C"
              />
              <path
                d="M20.25 14C20.25 13.3096 19.6904 12.75 19 12.75C18.3096 12.75 17.75 13.3096 17.75 14C17.75 14.6904 18.3096 15.25 19 15.25C19.6904 15.25 20.25 14.6904 20.25 14Z"
                fill="#1C1C1C"
              />
            </svg>
          </span>
        </div>
        <div className="flex items-center justify-between px-3 gap-2">
          <div className="flex items-center gap-2">
            <p className="border-r pr-5 text-sm font-semibold">
              Transaction History
            </p>
            <div className="flex items-center gap-2 border-r border-[#1C1C1C33] pr-5">
              <p className="text-[12px] text-[#1C1C1C]">Transfer</p>
              <span>
                <svg
                  width="12"
                  height="6"
                  viewBox="0 0 12 6"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M1.5 0.75L6 5.25L10.5 0.75"
                    stroke="#464255"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </div>
            <div className="flex items-center gap-2 cursor-pointer">
              <div className="bg-orange w-[6px] h-[6px] rounded-full"></div>
              <p className="text-[12px] text-orange">All Transaction</p>
            </div>
            <div className="flex items-center gap-2 cursor-pointer">
              <div className="bg-black w-[6px] h-[6px] rounded-full"></div>
              <p className="text-[12px] text-[#1C1C1C]">Approved</p>
            </div>
            <div className="flex items-center gap-2 cursor-pointer">
              <div className="bg-black w-[6px] h-[6px] rounded-full"></div>
              <p className="text-[12px] text-[#1C1C1C]">Failed</p>
            </div>
            <div className="flex items-center gap-2 cursor-pointer border-r border-[#1C1C1C33] pr-5">
              <div className="bg-black w-[6px] h-[6px] rounded-full"></div>
              <p className="text-[12px] text-[#1C1C1C]">Schedule</p>
            </div>
            <span>
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M15 9.375H5C4.83424 9.375 4.67527 9.44085 4.55806 9.55806C4.44085 9.67527 4.375 9.83424 4.375 10C4.375 10.1658 4.44085 10.3247 4.55806 10.4419C4.67527 10.5592 4.83424 10.625 5 10.625H15C15.1658 10.625 15.3247 10.5592 15.4419 10.4419C15.5592 10.3247 15.625 10.1658 15.625 10C15.625 9.83424 15.5592 9.67527 15.4419 9.55806C15.3247 9.44085 15.1658 9.375 15 9.375Z"
                  fill="#1C1C1C"
                />
                <path
                  d="M18.125 5.625H1.875C1.70924 5.625 1.55027 5.69085 1.43306 5.80806C1.31585 5.92527 1.25 6.08424 1.25 6.25C1.25 6.41576 1.31585 6.57473 1.43306 6.69194C1.55027 6.80915 1.70924 6.875 1.875 6.875H18.125C18.2908 6.875 18.4497 6.80915 18.5669 6.69194C18.6842 6.57473 18.75 6.41576 18.75 6.25C18.75 6.08424 18.6842 5.92527 18.5669 5.80806C18.4497 5.69085 18.2908 5.625 18.125 5.625Z"
                  fill="#1C1C1C"
                />
                <path
                  d="M11.875 13.125H8.125C7.95924 13.125 7.80027 13.1908 7.68306 13.3081C7.56585 13.4253 7.5 13.5842 7.5 13.75C7.5 13.9158 7.56585 14.0747 7.68306 14.1919C7.80027 14.3092 7.95924 14.375 8.125 14.375H11.875C12.0408 14.375 12.1997 14.3092 12.3169 14.1919C12.4342 14.0747 12.5 13.9158 12.5 13.75C12.5 13.5842 12.4342 13.4253 12.3169 13.3081C12.1997 13.1908 12.0408 13.125 11.875 13.125Z"
                  fill="#1C1C1C"
                />
              </svg>
            </span>
          </div>
          <Pagination
            totalItems={transactions.length}
            itemsPerPage={itemsPerPage}
            paginate={paginate}
            currentPage={currentPage}
          />
        </div>

        <table className="w-full">
          <thead>
            <tr className="text-left border-b border-[#1C1C1C33]/20">
              <th className="px-3">
                <div className="border-r border-[#0000000D]">
                  <label class="container" style={{ fontWeight: "normal" }}>
                    Tnx ID
                    <input type="checkbox" />
                    <span class="checkmark"></span>
                  </label>
                </div>
              </th>

              <th className="px-3 py-1 overflow-hidden whitespace-nowrap text-ellipsis font-normal text-[12px] border-r border-[#0000000D] text-[#1C1C1C66]/40">
                <p>Institution</p>
              </th>
              <th className="px-3 py-1 font-normal text-[12px] border-r border-[#0000000D] text-[#1C1C1C66]/40">
                <p>Beneficiary Bank</p>
              </th>
              <th className="px-3 py-1 font-normal text-[12px] border-r border-[#0000000D] text-[#1C1C1C66]/40">
                <p>Beneficiary Name</p>
              </th>
              <th className="px-3 py-1  font-normal text-[12px] border-r border-[#0000000D] text-[#1C1C1C66]/40">
                <p>Account Number</p>
              </th>
              <th className="px-3 border-r border-[#0000000D] w-[140px] font-normal text-[12px] text-[#1C1C1C66]/40">
                <p>Transaction Type</p>
              </th>
              <th className="px-3 border-r border-[#0000000D] w-[140px] font-normal text-[12px] text-[#1C1C1C66]/40">
                <p>Amount</p>
              </th>
              <th className="text-[#1C1C1C66]/40 border-r border-[#0000000D] text-[12px] px-3 font-normal">
                Date
              </th>
              <th className="text-[#1C1C1C66]/40 text-[12px] px-3 font-normal">
                Status
              </th>
              <th></th>
            </tr>
          </thead>
          {loading ? (
            <tbody>
              <tr>
                <td colSpan="10" className="text-center text-[#1C1C1C66]">
                  Loading...
                </td>
              </tr>
            </tbody>
          ) : (
            <tbody className="cursor-pointer relative">
              {transactions.length === 0 && (
                <tr>
                  <td colSpan="10" className="text-center text-black-shade">
                    No transactions found
                  </td>
                </tr>
              )}
              {currentItems.map((transaction, index) => (
                <tr
                  key={transaction.id}
                  className="bg-white border-b border-[#1C1C1C0D]/5 text-[12px] text-[#1C1C1C] font-normal hover:bg-[#F7F9FB]"
                >
                  <td className="py-4 px-3 w-40">
                    <label class="container" style={{ color: "#1C1C1C" }}>
                      {transaction.id}
                      <input type="checkbox" />
                      <span class="checkmark"></span>
                    </label>
                  </td>
                  <td className="py-2 max-w-[140px] overflow-hidden whitespace-nowrap text-ellipsis">
                    {transaction.Institution}
                  </td>

                  <td className="py-2 px-3">
                    <div>{transaction.BeneficiaryBank}</div>
                  </td>
                  <td className="py-2 px-3 w-[142px]">
                    <div className="text-wrap">
                      {transaction.BeneficiaryName}
                    </div>
                  </td>
                  <td className="py-2 px-3">
                    <span className="">{transaction.AccountNumber}</span>
                  </td>
                  <td className="py-2 px-3">
                    <span className="">{transaction.TransactionType}</span>
                  </td>
                  <td className="py-2 px-3">
                    <span className="">{transaction.Amount}</span>
                  </td>
                  <td className="py-2 px-3">
                    <div className="flex items-center gap-1">
                      <span>
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 16 16"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            fill-rule="evenodd"
                            clip-rule="evenodd"
                            d="M10.5 2V1.5C10.5 1.22386 10.7239 1 11 1C11.2761 1 11.5 1.22386 11.5 1.5V2H13C13 2 13.4142 2 13.7071 2.29289C13.7071 2.29289 14 2.58579 14 3V13C14 13 14 13.4142 13.7071 13.7071C13.7071 13.7071 13.4142 14 13 14H3C3 14 2.58579 14 2.29289 13.7071C2.29289 13.7071 2 13.4142 2 13V3C2 3 2 2.58579 2.29289 2.29289C2.29289 2.29289 2.58579 2 3 2H4.5V1.5C4.5 1.22386 4.72386 1 5 1C5.27614 1 5.5 1.22386 5.5 1.5V2H10.5ZM3 6V13H13V6H3ZM13 5H3V3H4.5V3.5C4.5 3.77614 4.72386 4 5 4C5.27614 4 5.5 3.77614 5.5 3.5V3H10.5V3.5C10.5 3.77614 10.7239 4 11 4C11.2761 4 11.5 3.77614 11.5 3.5V3H13V5Z"
                            fill="#1C1C1C"
                            fill-opacity="0.4"
                          />
                        </svg>
                      </span>
                      <span className="">{transaction.Date}</span>
                    </div>
                  </td>

                  <td className="py-2 px-3">
                    <div className="bg-orange h-[13px] w-[13px] rounded-full"></div>
                  </td>

                  <td className="relative">
                    <svg
                      className="mt-2"
                      width="20"
                      height="8"
                      viewBox="0 0 19 4"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <g opacity="0.3">
                        <path
                          d="M13.4874 0.512567C12.804 -0.170848 11.696 -0.170848 11.0126 0.512567C10.3291 1.19598 10.3291 2.30402 11.0126 2.98744C11.696 3.67085 12.804 3.67085 13.4874 2.98744C14.1709 2.30405 14.1709 1.19601 13.4874 0.512567Z"
                          fill="#030229"
                        />
                        <path
                          d="M8.23744 0.512567C7.55402 -0.170848 6.44598 -0.170848 5.76257 0.512567C5.07915 1.19598 5.07915 2.30402 5.76257 2.98744C6.44598 3.67085 7.55402 3.67085 8.23744 2.98744C8.92085 2.30405 8.92085 1.19601 8.23744 0.512567Z"
                          fill="#030229"
                        />
                        <path
                          d="M2.98744 0.512567C2.30402 -0.170848 1.19598 -0.170848 0.512564 0.512567C-0.170852 1.19598 -0.170852 2.30402 0.512564 2.98744C1.19598 3.67085 2.30402 3.67085 2.98744 2.98744C3.67085 2.30405 3.67085 1.19601 2.98744 0.512567Z"
                          fill="#030229"
                        />
                      </g>
                    </svg>
                  </td>
                </tr>
              ))}
            </tbody>
          )}
        </table>
      </div> */}

      <DashboardHeader
        title="Transaction History Dashboard"
        desc="Realtime Insight on various transactions"
      />

      <section className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {dashboardLoading
          ? Array.from({ length: 4 }).map((_, cardIndex) => (
              <div
                key={cardIndex}
                className="rounded-2xl border border-[#efebe6] bg-white px-5 py-6 shadow-[0_1px_3px_rgba(26,18,16,0.05)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 space-y-2.5">
                    <div className="h-3 w-24 animate-pulse rounded bg-[#f0ede8]" />
                    <div className="h-6 w-20 animate-pulse rounded bg-[#f0ede8]" />
                  </div>
                  <div className="h-10 w-10 animate-pulse rounded-xl bg-[#f0ede8]" />
                </div>
              </div>
            ))
          : STAT_CARDS.map((stat) => {
              const StatIcon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-[#efebe6] px-5 py-6 shadow-[0_1px_3px_rgba(26,18,16,0.05)] transition-shadow hover:shadow-[0_4px_16px_rgba(26,18,16,0.06)]"
                  style={{ background: stat.cardBg, color: stat.cardColor }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p
                        className="text-[11.5px] font-medium"
                        style={{ color: stat.cardColor === "#ffffff" ? "rgba(255,255,255,0.75)" : "#8a817b" }}
                      >
                        {stat.label}
                      </p>
                      <p className="mt-1.5 truncate text-[22px] font-bold leading-none">
                        {stat.format(dashboardData?.[stat.key])}
                      </p>
                    </div>
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                      style={
                        stat.cardColor === "#ffffff"
                          ? { background: "rgba(255,255,255,0.18)", color: "#ffffff" }
                          : { background: stat.bg, color: stat.fg }
                      }
                    >
                      <StatIcon size={18} />
                    </span>
                  </div>
                </div>
              );
            })}
      </section>

      {/* <section className="flex flex-col bg-white mt-10 pt-6 ">

      <div className="flex items-center justify-between px-3 gap-2">
          <div className="flex items-center gap-2">
            <p className="border-r pr-5 text-sm font-semibold">
              Transaction History
            </p>
            <div className="flex items-center gap-2 border-r border-[#1C1C1C33] pr-5">
              <p className="text-[12px] text-[#1C1C1C]">Transfer</p>
              <span>
                <svg
                  width="12"
                  height="6"
                  viewBox="0 0 12 6"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M1.5 0.75L6 5.25L10.5 0.75"
                    stroke="#464255"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </div>
            <div className="flex items-center gap-2 cursor-pointer">
              <div className="bg-orange w-[6px] h-[6px] rounded-full"></div>
              <p className="text-[12px] text-orange">All Transaction</p>
            </div>
            <div className="flex items-center gap-2 cursor-pointer">
              <div className="bg-black w-[6px] h-[6px] rounded-full"></div>
              <p className="text-[12px] text-[#1C1C1C]">Approved</p>
            </div>
            <div className="flex items-center gap-2 cursor-pointer">
              <div className="bg-black w-[6px] h-[6px] rounded-full"></div>
              <p className="text-[12px] text-[#1C1C1C]">Failed</p>
            </div>
            <div className="flex items-center gap-2 cursor-pointer border-r border-[#1C1C1C33] pr-5">
              <div className="bg-black w-[6px] h-[6px] rounded-full"></div>
              <p className="text-[12px] text-[#1C1C1C]">Schedule</p>
            </div>
            <span>
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M15 9.375H5C4.83424 9.375 4.67527 9.44085 4.55806 9.55806C4.44085 9.67527 4.375 9.83424 4.375 10C4.375 10.1658 4.44085 10.3247 4.55806 10.4419C4.67527 10.5592 4.83424 10.625 5 10.625H15C15.1658 10.625 15.3247 10.5592 15.4419 10.4419C15.5592 10.3247 15.625 10.1658 15.625 10C15.625 9.83424 15.5592 9.67527 15.4419 9.55806C15.3247 9.44085 15.1658 9.375 15 9.375Z"
                  fill="#1C1C1C"
                />
                <path
                  d="M18.125 5.625H1.875C1.70924 5.625 1.55027 5.69085 1.43306 5.80806C1.31585 5.92527 1.25 6.08424 1.25 6.25C1.25 6.41576 1.31585 6.57473 1.43306 6.69194C1.55027 6.80915 1.70924 6.875 1.875 6.875H18.125C18.2908 6.875 18.4497 6.80915 18.5669 6.69194C18.6842 6.57473 18.75 6.41576 18.75 6.25C18.75 6.08424 18.6842 5.92527 18.5669 5.80806C18.4497 5.69085 18.2908 5.625 18.125 5.625Z"
                  fill="#1C1C1C"
                />
                <path
                  d="M11.875 13.125H8.125C7.95924 13.125 7.80027 13.1908 7.68306 13.3081C7.56585 13.4253 7.5 13.5842 7.5 13.75C7.5 13.9158 7.56585 14.0747 7.68306 14.1919C7.80027 14.3092 7.95924 14.375 8.125 14.375H11.875C12.0408 14.375 12.1997 14.3092 12.3169 14.1919C12.4342 14.0747 12.5 13.9158 12.5 13.75C12.5 13.5842 12.4342 13.4253 12.3169 13.3081C12.1997 13.1908 12.0408 13.125 11.875 13.125Z"
                  fill="#1C1C1C"
                />
              </svg>
            </span>
          </div>
          <Pagination
            totalItems={transactions.length}
            itemsPerPage={itemsPerPage}
            paginate={paginate}
            currentPage={currentPage}
          />

        </div>

           <table className="w-full">    
          <thead>
            <tr className="text-left border-b border-[#1C1C1C33]/20">
              <th className="px-3">
                <div className="border-r border-[#0000000D]">
                  <label class="container" style={{ fontWeight: "normal" }}>
                    Tnx ID
                    <input type="checkbox" />
                    <span class="checkmark"></span>
                  </label>
                </div>
              </th>

              <th className="px-3 py-1 overflow-hidden whitespace-nowrap text-ellipsis font-normal text-[12px] border-r border-[#0000000D] text-[#1C1C1C66]/40">
                <p>Institution</p>
              </th>
              <th className="px-3 py-1 font-normal text-[12px] border-r border-[#0000000D] text-[#1C1C1C66]/40">
                <p>Beneficiary Bank</p>
              </th>
              <th className="px-3 py-1 font-normal text-[12px] border-r border-[#0000000D] text-[#1C1C1C66]/40">
                <p>Beneficiary Name</p>
              </th>
              <th className="px-3 py-1  font-normal text-[12px] border-r border-[#0000000D] text-[#1C1C1C66]/40">
                <p>Account Number</p>
              </th>
              <th className="px-3 border-r border-[#0000000D] w-[140px] font-normal text-[12px] text-[#1C1C1C66]/40">
                <p>Transaction Type</p>
              </th>
              <th className="px-3 border-r border-[#0000000D] w-[140px] font-normal text-[12px] text-[#1C1C1C66]/40">
                <p>Amount</p>
              </th>
              <th className="text-[#1C1C1C66]/40 border-r border-[#0000000D] text-[12px] px-3 font-normal">
                Date
              </th>
              <th className="text-[#1C1C1C66]/40 text-[12px] px-3 font-normal">
                Status
              </th>
              <th></th>
            </tr>
          </thead>
          {loading ? (
            <tbody>
              <tr>
                <td colSpan="10" className="text-center text-[#1C1C1C66]">
                  Loading...
                </td>
              </tr>
            </tbody>
          ) : (
            <tbody className="cursor-pointer relative">
              {transactions.length === 0 && (
                <tr>
                  <td colSpan="10" className="text-center text-black-shade">
                    No transactions found
                  </td>
                </tr>
              )}
              {currentItems.map((transaction, index) => (
                <tr
                  key={transaction.id}
                  className="bg-white border-b border-[#1C1C1C0D]/5 text-[12px] text-[#1C1C1C] font-normal hover:bg-[#F7F9FB]"
                >
                  <td className="py-4 px-3 w-40">
                    <label class="container" style={{ color: "#1C1C1C" }}>
                      {transaction.id}
                      <span class="checkmark"></span>
                    </label>
                  </td>
                  <td className="py-2 max-w-[140px] overflow-hidden whitespace-nowrap text-ellipsis">
                    {transaction.Institution}
                  </td>

                  <td className="py-2 px-3">
                    <div>{transaction.BeneficiaryBank}</div>
                  </td>
                  <td className="py-2 px-3 w-[142px]">
                    <div className="text-wrap">
                      {transaction.BeneficiaryName}
                    </div>
                  </td>
                  <td className="py-2 px-3">
                    <span className="">{transaction.AccountNumber}</span>
                  </td>
                  <td className="py-2 px-3">
                    <span className="">{transaction.TransactionType}</span>
                  </td>
                  <td className="py-2 px-3">
                    <span className="">{transaction.Amount}</span>
                  </td>
                  <td className="py-2 px-3">
                    <div className="flex items-center gap-1">
                      <span>
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 16 16"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            fill-rule="evenodd"
                            clip-rule="evenodd"
                            d="M10.5 2V1.5C10.5 1.22386 10.7239 1 11 1C11.2761 1 11.5 1.22386 11.5 1.5V2H13C13 2 13.4142 2 13.7071 2.29289C13.7071 2.29289 14 2.58579 14 3V13C14 13 14 13.4142 13.7071 13.7071C13.7071 13.7071 13.4142 14 13 14H3C3 14 2.58579 14 2.29289 13.7071C2.29289 13.7071 2 13.4142 2 13V3C2 3 2 2.58579 2.29289 2.29289C2.29289 2.29289 2.58579 2 3 2H4.5V1.5C4.5 1.22386 4.72386 1 5 1C5.27614 1 5.5 1.22386 5.5 1.5V2H10.5ZM3 6V13H13V6H3ZM13 5H3V3H4.5V3.5C4.5 3.77614 4.72386 4 5 4C5.27614 4 5.5 3.77614 5.5 3.5V3H10.5V3.5C10.5 3.77614 10.7239 4 11 4C11.2761 4 11.5 3.77614 11.5 3.5V3H13V5Z"
                            fill="#1C1C1C"
                            fill-opacity="0.4"
                          />
                        </svg>
                      </span>
                      <span className="">{transaction.Date}</span>
                    </div>
                  </td>

                  <td className="py-2 px-3">
                    <div className="bg-orange h-[13px] w-[13px] rounded-full"></div>
                  </td>

                  <td className="relative">
                    <svg
                      className="mt-2"
                      width="20"
                      height="8"
                      viewBox="0 0 19 4"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <g opacity="0.3">
                        <path
                          d="M13.4874 0.512567C12.804 -0.170848 11.696 -0.170848 11.0126 0.512567C10.3291 1.19598 10.3291 2.30402 11.0126 2.98744C11.696 3.67085 12.804 3.67085 13.4874 2.98744C14.1709 2.30405 14.1709 1.19601 13.4874 0.512567Z"
                          fill="#030229"
                        />
                        <path
                          d="M8.23744 0.512567C7.55402 -0.170848 6.44598 -0.170848 5.76257 0.512567C5.07915 1.19598 5.07915 2.30402 5.76257 2.98744C6.44598 3.67085 7.55402 3.67085 8.23744 2.98744C8.92085 2.30405 8.92085 1.19601 8.23744 0.512567Z"
                          fill="#030229"
                        />
                        <path
                          d="M2.98744 0.512567C2.30402 -0.170848 1.19598 -0.170848 0.512564 0.512567C-0.170852 1.19598 -0.170852 2.30402 0.512564 2.98744C1.19598 3.67085 2.30402 3.67085 2.98744 2.98744C3.67085 2.30405 3.67085 1.19601 2.98744 0.512567Z"
                          fill="#030229"
                        />
                      </g>
                    </svg>
                  </td>
                </tr>
              ))}
            </tbody>
          )}
           </table>
        </section> */}


      <div className="bg-white w-full rounded-2xl border border-[#efebe6] shadow-[0_1px_3px_rgba(26,18,16,0.05)] mt-6 overflow-hidden">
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
          <table className="w-full min-w-[860px]">
            <thead>
              <tr className="border-b border-[#efebe6] bg-[#faf8f6]/70">
                <th className="px-5 py-3 text-left text-[10.5px] font-semibold uppercase tracking-wider text-[#8a817b]">
                  Transaction
                </th>
                <th className="px-4 py-3 text-left text-[10.5px] font-semibold uppercase tracking-wider text-[#8a817b]">
                  Beneficiary
                </th>
                <th className="px-4 py-3 text-left text-[10.5px] font-semibold uppercase tracking-wider text-[#8a817b]">
                  Merchant
                </th>
                <th className="px-4 py-3 text-right text-[10.5px] font-semibold uppercase tracking-wider text-[#8a817b]">
                  Fee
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
                    <td colSpan={7} className="px-5 py-4">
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
                  <td colSpan={7} className="px-5 py-14 text-center">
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
                  const typeStyle = getTypeStyle(getTransactionType(transaction));
                  const TypeIcon = typeStyle.icon;
                  const isCredit = isCreditTransaction(transaction);
                  const merchant = transaction.Merchant || {};
                  return (
                    <tr
                      key={transaction.ProductId || transaction.id}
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
                            <p className="max-w-[220px] truncate text-[12.5px] font-semibold text-[#1a1210]">
                              {transaction.Description || "Transaction"}
                            </p>
                            <p className="mt-0.5 font-mono text-[10.5px] text-[#8a817b]">
                              {transaction.ProductId || transaction.id || "—"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="max-w-[160px] truncate text-[12.5px] font-medium text-[#1a1210]">
                          {transaction.Beneficiary || "—"}
                        </p>
                        {merchant.ParameterLabel && (
                          <p className="mt-0.5 text-[11px] text-[#8a817b]">
                            {merchant.ParameterLabel}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="max-w-[140px] truncate text-[12px] font-medium text-[#1a1210]">
                          {merchant.Name || "—"}
                        </p>
                        {merchant.Category && (
                          <p className="mt-0.5 text-[11px] text-[#8a817b]">
                            {merchant.Category}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <span className="text-[12px] font-medium text-[#5c534d]">
                          {formatMoney(transaction.Fee)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <span
                          className={`text-[12.5px] font-semibold ${
                            isCredit ? "text-[#0f9d63]" : "text-[#1a1210]"
                          }`}
                        >
                          {isCredit ? "+" : "−"}
                          {formatMoney(transaction.Amount)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="whitespace-nowrap text-[11.5px] text-[#5c534d]">
                          {formatShortDate(transaction.Date)}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-semibold capitalize ${getStatusStyle(
                            transaction.Status
                          )}`}
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />
                          {transaction.Status || "Completed"}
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
