import {
  FiFileText,
  FiSend,
  FiSmartphone,
  FiWifi,
  FiZap,
} from "react-icons/fi";

export const TYPE_STYLES = {
  Transfer: { icon: FiSend, fg: "#10a36b", bg: "#e6f8f0" },
  Airtime: { icon: FiSmartphone, fg: "#f26a10", bg: "#fff0e6" },
  Data: { icon: FiWifi, fg: "#1b9ad6", bg: "#e8f5fd" },
  Electricity: { icon: FiZap, fg: "#f59e0b", bg: "#fff8e1" },
  "Bill Payment": { icon: FiFileText, fg: "#7c4dff", bg: "#f1ecff" },
  Credit: { icon: FiSend, fg: "#10a36b", bg: "#e6f8f0" },
  Payment: { icon: FiFileText, fg: "#7c4dff", bg: "#f1ecff" },
};

export const getTypeStyle = (type) =>
  TYPE_STYLES[type] || { icon: FiFileText, fg: "#7c4dff", bg: "#f1ecff" };

export const STATUS_FILTERS = [
  { key: "all", label: "All" },
  { key: "credit", label: "Money In" },
  { key: "debit", label: "Money Out" },
  { key: "failed", label: "Failed" },
];

export const isCreditTransaction = (trx) => {
  const status = (trx.Status || "").toUpperCase();
  const description = (trx.Description || "").toLowerCase();
  return (
    status === "CREDIT" ||
    description.includes("received") ||
    description.includes("credit")
  );
};

export const isFailedTransaction = (status) =>
  ["FAILED", "DECLINED", "ERROR", "REVERSED"].includes(
    (status || "").toUpperCase()
  );

/* Maps a /transaction/list record onto the table columns. */
export const getTransactionType = (trx) => {
  const text = `${trx.Description || ""} ${trx.Type || ""} ${trx.Channel || ""}`.toLowerCase();
  if (text.includes("transfer")) return "Transfer";
  if (text.includes("airtime")) return "Airtime";
  if (text.includes("data")) return "Data";
  if (text.includes("electricity") || text.includes("ekedc") || text.includes("ikedc")) return "Electricity";
  if (text.includes("dstv") || text.includes("gotv") || text.includes("bill") || text.includes("payment")) return "Bill Payment";
  if (isCreditTransaction(trx)) return "Credit";
  return trx.Type || trx.TransactionType || "Payment";
};

export const mapTransaction = (trx, index) => {
  const beneficiary =
    trx.Beneficiary && typeof trx.Beneficiary === "object"
      ? trx.Beneficiary
      : {};
  const amount =
    parseFloat(String(trx.Amount ?? "0").replace(/,/g, "")) || 0;
  const isCredit = isCreditTransaction(trx);
  return {
    id: trx.Id || trx.id || trx.Reference || trx.TransactionRef || `#${index + 1}`,
    Institution:
      trx.Merchant?.Name || trx.Merchant?.name || trx.Institution || "Payarena",
    BeneficiaryBank:
      beneficiary.BankName ||
      beneficiary.Bank ||
      trx.BeneficiaryBank ||
      trx.RecipientBank ||
      "—",
    BeneficiaryName:
      beneficiary.Name ||
      beneficiary.AccountName ||
      trx.BeneficiaryName ||
      trx.RecipientName ||
      "—",
    AccountNumber:
      beneficiary.AccountNumber || trx.AccountNumber || trx.RecipientAccount || "—",
    TransactionType: getTransactionType(trx),
    Description: trx.Description || "",
    Amount: `${isCredit ? "+" : "−"}N${amount.toLocaleString()}`,
    isCredit,
    Date: trx.Date || "—",
    Status: trx.Status || "Completed",
  };
};

export const getStatusStyle = (status) => {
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
