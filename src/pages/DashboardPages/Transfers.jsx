import React, { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import DashboardHeader from "../../components/DashboardHeader";
import NairaIcon from "../../assets/icons/dashboardIIcons/nairaIcon";
import NairaIcon2 from "../../assets/icons/dashboardIIcons/nairaIcon2";
import Card from "../../assets/images/card.png";
import MainSection from "../../components/MainSection";
import DataVendingModal from "../../modals/DataVendingModal";
import AirtimeVendingModal from "../../modals/AirtimeVendingModal";
import SendMoneyModal from "../../modals/SendMoneyModal";
import MainSectionTransfer from "../../components/MainSectionTransfer";
import Pagination from "../../components/Pagination";
import ActivateWalletModal from "../../modals/ActivateWallet.jsx";
import { otpWallet, walletBalance } from "../../store/services/Wallet.jsx";
import http from "../../helpers/http";
import {
  getStatusStyle,
  getTypeStyle,
  isCreditTransaction,
  isFailedTransaction,
  mapTransaction,
  STATUS_FILTERS,
} from "../../utils/transactionMappers";
import { FiFileText } from "react-icons/fi";

export default function TransfersPage() {
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [statusFilter, setStatusFilter] = useState("all");

  const [transactions, setTransactions] = useState([]);

  const filteredTransactions = transactions.filter((transaction) => {
    if (statusFilter === "failed")
      return isFailedTransaction(transaction.Status);
    if (statusFilter === "credit")
      return transaction.isCredit && !isFailedTransaction(transaction.Status);
    if (statusFilter === "debit")
      return !transaction.isCredit && !isFailedTransaction(transaction.Status);
    return true;
  });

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
    fetchTransactions();
  }, []);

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
  const [hasWallet, setHasWallet] = useState(true);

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

  const query = useQuery({
    queryKey: ["getBalance"],
    queryFn: checkBalance,
  });
  return (
    <div>
      <DashboardHeader
        title="Transfer Dashboard"
        desc="Realtime Insight on various transactions"
      />
      {modal && (
        <SendMoneyModal
          modal={modal}
          closeModal={() => {
            setModal(false);
          }}
        />
      )}
      {modal5 && (
        <ActivateWalletModal
          modal={modal5}
          closeModal={() => {
            setModal5(false);
          }}
          token={token}
        />
      )}
      <MainSectionTransfer
        action1={setModal}
        actionTitle1="Send Money"
        action2={setModal2}
        actionTitle2="Receive Money"
        action3={setModal3}
        actionTitle3="Airtime Vending"
        action4={setModal4}
        actionTitle4="Data Vending"
        action5={getOtp}
        hasWallet={hasWallet}
        data={query.data}
      />

      <div className="bg-white w-full rounded-2xl border border-[#efebe6] shadow-[0_1px_3px_rgba(26,18,16,0.05)] mt-6 overflow-hidden">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f3efe9] px-5 py-4">
          <div>
            <h3 className="text-[15px] font-semibold text-[#1a1210]">
              Transaction History
            </h3>
            <p className="mt-0.5 text-[11.5px] text-[#8a817b]">
              {filteredTransactions.length}{" "}
              {filteredTransactions.length === 1
                ? "transaction"
                : "transactions"}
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
                  <tr
                    key={rowIndex}
                    className="border-b border-[#f6f3ee] last:border-0"
                  >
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
                            style={{
                              background: typeStyle.bg,
                              color: typeStyle.fg,
                            }}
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
                            transaction.isCredit
                              ? "text-[#0f9d63]"
                              : "text-[#1a1210]"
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
