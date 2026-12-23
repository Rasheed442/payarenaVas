import React, { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import CryptoJS from "crypto-js";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  Check,
  ChevronDown,
  ChevronsRight,
  Lock,
  Search as LucideSearch,
  X,
} from "lucide-react";
import http from "../helpers/http";

function getUserDetails() {
  try {
    const stored = localStorage.getItem("userDetails");
    const user = stored ? JSON.parse(stored) : {};
    return user && typeof user === "object" ? user : {};
  } catch {
    return {};
  }
}

export default function SendMoneyModal({ modal, closeModal }) {
  const queryClient = useQueryClient();
  const user = useMemo(() => getUserDetails(), []);

  const [step, setStep] = useState(1); // 1: details, 2: summary, 3: PIN
  const [balance, setBalance] = useState(null);

  const [banks, setBanks] = useState([]);
  const [banksLoading, setBanksLoading] = useState(false);
  const [banksError, setBanksError] = useState("");
  const [selectedBankCode, setSelectedBankCode] = useState("");
  const [bankDropdownOpen, setBankDropdownOpen] = useState(false);
  const [bankSearch, setBankSearch] = useState("");
  const bankDropdownRef = useRef(null);

  const [accountNumber, setAccountNumber] = useState("");
  const [beneficiaryName, setBeneficiaryName] = useState("");
  const [nameEnquiryLoading, setNameEnquiryLoading] = useState(false);
  const [nameEnquiryError, setNameEnquiryError] = useState("");

  const [amount, setAmount] = useState("");
  const [narration, setNarration] = useState("");
  const [commission, setCommission] = useState(0);
  const [commissionLoading, setCommissionLoading] = useState(false);

  const [pin, setPin] = useState(["", "", "", "", "", ""]);
  const pinRefs = useRef([]);
  const [isProcessing, setIsProcessing] = useState(false);

  const fullName = [user.FirstName, user.Surname || user.LastName]
    .filter(Boolean)
    .join(" ");

  const getApiBaseUrl = () =>
    (import.meta.env.VITE_BASE_URL || "https://backend.payarena.com/").replace(
      /\/$/,
      ""
    );

  const getAuthHeaders = () => {
    const token = localStorage.getItem("token");
    return {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  const fetchBanks = async () => {
    setBanksLoading(true);
    setBanksError("");
    try {
      const res = await axios.get(`${getApiBaseUrl()}/transfer/banks`, {
        headers: getAuthHeaders(),
      });
      const list = res.data?.Data || res.data?.data || [];
      setBanks(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error("Failed to fetch banks:", err);
      setBanksError(
        err.response?.data?.Message ||
          err.response?.data?.message ||
          "Could not load banks. Please try again."
      );
    } finally {
      setBanksLoading(false);
    }
  };

  const fetchBalance = async () => {
    try {
      const res = await http().get("/wallet/balance");
      setBalance(res.data?.Data || res.data);
    } catch (err) {
      console.error("Failed to fetch balance:", err);
    }
  };

  useEffect(() => {
    if (!modal) return;
    fetchBanks();
    fetchBalance();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modal]);

  const closeModalSafe = () => {
    if (isProcessing) return;
    setBankDropdownOpen(false);
    closeModal?.();
  };

  const selectedBank = useMemo(
    () => banks.find((b) => String(b.Code) === String(selectedBankCode)) || null,
    [banks, selectedBankCode]
  );

  const filteredBanks = useMemo(() => {
    const q = bankSearch.trim().toLowerCase();
    if (!q) return banks;
    return banks.filter((b) => (b.Name || "").toLowerCase().includes(q));
  }, [banks, bankSearch]);

  // Close bank dropdown on outside click
  useEffect(() => {
    if (!bankDropdownOpen) return;
    const handleOutside = (e) => {
      if (
        bankDropdownRef.current &&
        !bankDropdownRef.current.contains(e.target)
      ) {
        setBankDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [bankDropdownOpen]);

  // Auto name enquiry when bank + 10-digit account number are present
  useEffect(() => {
    if (!modal || !selectedBankCode || accountNumber.length !== 10) {
      setBeneficiaryName("");
      setNameEnquiryError("");
      return;
    }

    let cancelled = false;
    const runNameEnquiry = async () => {
      setNameEnquiryLoading(true);
      setNameEnquiryError("");
      setBeneficiaryName("");
      try {
        const res = await axios.post(
          `${getApiBaseUrl()}/transfer/name-enquiry`,
          { BankCode: selectedBankCode, AccountNumber: accountNumber },
          { headers: getAuthHeaders() }
        );
        if (cancelled) return;
        const data = res.data;
        const name =
          data?.Data?.BeneficiaryName || data?.data?.BeneficiaryName || "";
        if (data?.Success === false || !name) {
          setNameEnquiryError(
            data?.Message || "Account name could not be verified."
          );
        } else {
          setBeneficiaryName(name);
        }
      } catch (err) {
        if (cancelled) return;
        setNameEnquiryError(
          err.response?.data?.Message ||
            err.response?.data?.message ||
            "Account name verification failed."
        );
      } finally {
        if (!cancelled) setNameEnquiryLoading(false);
      }
    };

    runNameEnquiry();
    return () => {
      cancelled = true;
    };
  }, [modal, selectedBankCode, accountNumber]);

  const handleContinue = async () => {
    const cleanAmount = parseFloat(amount);
    if (!beneficiaryName || !cleanAmount || cleanAmount <= 0) return;

    setCommissionLoading(true);
    try {
      const res = await axios.get(`${getApiBaseUrl()}/transfer/commission`, {
        params: { amount: cleanAmount },
        headers: getAuthHeaders(),
      });
      const fee = Number(res.data?.Data ?? res.data?.data ?? 0);
      setCommission(Number.isFinite(fee) ? fee : 0);
      setStep(2);
    } catch (err) {
      toast.error(
        err.response?.data?.Message ||
          err.response?.data?.message ||
          "Could not calculate transfer fee."
      );
    } finally {
      setCommissionLoading(false);
    }
  };

  const encryptPin = (pinValue) => {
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
      console.error("Error encrypting PIN:", e);
      return "";
    }
  };

  const handleProcess = async (enteredPin) => {
    setIsProcessing(true);
    try {
      const payload = {
        BankCode: selectedBankCode,
        AccountNumber: accountNumber,
        BeneficiaryName: beneficiaryName,
        Amount: parseFloat(amount),
        Narration: narration.trim() || "Send Money",
        Description: narration.trim() || "Send Money",
        Commission: commission,
        PaymentInformation: encryptPin(enteredPin),
      };

      const res = await axios.post(
        `${getApiBaseUrl()}/transfer/process`,
        payload,
        { headers: getAuthHeaders() }
      );
      const data = res.data;

      if (data?.Success === false) {
        toast.error(data?.Message || "Transfer failed.");
        setPin(["", "", "", "", "", ""]);
        setTimeout(() => pinRefs.current[0]?.focus(), 60);
        return;
      }

      toast.success(data?.Message || "Transfer successful!");
      closeModal?.();
      queryClient.invalidateQueries({ queryKey: ["getBalance"] });
    } catch (err) {
      const errData = err.response?.data;
      toast.error(
        errData?.Message ||
          errData?.message ||
          errData?.error ||
          "Transfer failed. Please try again."
      );
      setPin(["", "", "", "", "", ""]);
      setTimeout(() => pinRefs.current[0]?.focus(), 60);
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePinChange = (index, value) => {
    const clean = value.replace(/\D/g, "").slice(-1);
    const next = [...pin];
    next[index] = clean;
    setPin(next);

    if (clean && index < 5) pinRefs.current[index + 1]?.focus();
    if (clean && next.filter(Boolean).length === 6) {
      handleProcess(next.join(""));
    }
  };

  const handlePinKeyDown = (index, e) => {
    if (e.key === "Backspace" && !pin[index] && index > 0) {
      pinRefs.current[index - 1]?.focus();
    }
  };

  const goToPinStep = () => {
    setPin(["", "", "", "", "", ""]);
    setStep(3);
    setTimeout(() => pinRefs.current[0]?.focus(), 100);
  };

  if (!modal) return null;

  const inputLine =
    "w-full border-b border-[#d9d3cb] bg-transparent py-2.5 text-[14px] font-medium text-[#1a1210] outline-none transition-colors focus:border-[#f26a10] placeholder:text-[#b8b0a8] placeholder:font-normal";
  const labelCls = "block text-[12px] font-medium text-[#8a817b] mb-1.5";
  const totalDebit = parseFloat(amount || "0") + commission;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black bg-opacity-50">
      <div className="absolute right-0 flex min-h-screen w-full max-w-md flex-col bg-white p-6 sm:p-8">
        {/* Close */}
        <button
          type="button"
          onClick={closeModalSafe}
          disabled={isProcessing}
          aria-label="Close"
          className="ml-auto rounded-lg p-1.5 text-[#8a817b] transition-colors hover:bg-[#f6f3ee] hover:text-[#1a1210] disabled:opacity-50"
        >
          <X size={20} />
        </button>

        {/* Header */}
        <div>
          <h2
            id="send-money-title"
            className="text-2xl font-semibold tracking-tight text-[#1a1210]"
          >
            Send Money
          </h2>
          <p className="mt-1 text-[13px] text-[#8a817b]">
            Transfer funds to a bank account
          </p>
        </div>

        {/* Wallet balance */}
        <div className="mt-5 flex items-center justify-between rounded-xl bg-[#faf8f5] px-4 py-3">
          <span className="text-[12px] font-medium text-[#8a817b]">
            Wallet Balance
          </span>
          <span className="text-[15px] font-bold text-[#E66500]">
            ₦
            {parseFloat(
              balance?.balance || balance?.currentBalance || 0
            ).toLocaleString()}
          </span>
        </div>

        {/* Progress */}
        <div className="mt-4 h-[2px] w-full overflow-hidden rounded-full bg-[#efebe6]">
          <div
            className="h-full bg-[#f26a10] transition-all duration-300"
            style={{
              width: step === 1 ? "40%" : step === 2 ? "75%" : "100%",
            }}
          />
        </div>

        {/* ===== Step 1: Details ===== */}
        {step === 1 && (
          <div className="mt-6 space-y-5">
            {/* Bank dropdown */}
            <div ref={bankDropdownRef} className="relative">
              <label className={labelCls}>Bank Name</label>
              <button
                type="button"
                disabled={banksLoading}
                onClick={() => setBankDropdownOpen((o) => !o)}
                aria-expanded={bankDropdownOpen}
                aria-haspopup="listbox"
                className={`flex w-full items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                  bankDropdownOpen
                    ? "border-[#f26a10] bg-white ring-2 ring-[#f26a10]/15"
                    : "border-[#e8e3dc] bg-[#faf8f5] hover:border-[#d9d3cb]"
                } disabled:opacity-60`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#fff0e6] text-[#f26a10]">
                    <Building2 className="h-4 w-4" />
                  </span>
                  <span
                    className={`truncate text-[14px] font-medium ${
                      selectedBank ? "text-[#1a1210]" : "text-[#8a817b]"
                    }`}
                  >
                    {banksLoading
                      ? "Loading banks..."
                      : selectedBank
                      ? selectedBank.Name
                      : "Select Bank"}
                  </span>
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-[#8a817b] transition-transform duration-200 ${
                    bankDropdownOpen ? "rotate-180 text-[#f26a10]" : ""
                  }`}
                />
              </button>

              {bankDropdownOpen && !banksLoading && (
                <div className="absolute left-0 right-0 z-30 mt-2 overflow-hidden rounded-xl border border-[#e8e3dc] bg-white shadow-xl">
                  <div className="border-b border-[#efebe6] p-2">
                    <div className="flex items-center gap-2 rounded-lg border border-[#e8e3dc] bg-[#faf8f5] px-2.5 py-1.5 focus-within:border-[#f26a10] focus-within:bg-white">
                      <LucideSearch className="h-3.5 w-3.5 shrink-0 text-[#8a817b]" />
                      <input
                        type="text"
                        autoFocus
                        value={bankSearch}
                        onChange={(e) => setBankSearch(e.target.value)}
                        placeholder="Search bank..."
                        className="w-full bg-transparent text-[13px] text-[#1a1210] outline-none placeholder:text-[#a39a93]"
                      />
                    </div>
                  </div>
                  <ul
                    role="listbox"
                    className="max-h-52 overflow-y-auto py-1 [scrollbar-width:thin]"
                  >
                    {filteredBanks.length === 0 ? (
                      <li className="px-3.5 py-3 text-center text-[12.5px] text-[#8a817b]">
                        No banks match "{bankSearch}"
                      </li>
                    ) : (
                      filteredBanks.map((bank) => {
                        const isSelected =
                          String(bank.Code) === String(selectedBankCode);
                        return (
                          <li key={bank.Code}>
                            <button
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => {
                                setSelectedBankCode(bank.Code);
                                setBankDropdownOpen(false);
                                setBankSearch("");
                                setAccountNumber("");
                                setBeneficiaryName("");
                                setNameEnquiryError("");
                              }}
                              className={`flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-[13.5px] transition-colors ${
                                isSelected
                                  ? "bg-[#fff0e6] font-semibold text-[#e04e05]"
                                  : "text-[#1a1210] hover:bg-[#faf8f5]"
                              }`}
                            >
                              <span className="flex min-w-0 items-center gap-2.5">
                                <Building2
                                  className={`h-4 w-4 shrink-0 ${
                                    isSelected
                                      ? "text-[#e04e05]"
                                      : "text-[#8a817b]"
                                  }`}
                                />
                                <span className="truncate">{bank.Name}</span>
                              </span>
                              {isSelected && (
                                <Check className="h-4 w-4 shrink-0 text-[#e04e05]" />
                              )}
                            </button>
                          </li>
                        );
                      })
                    )}
                  </ul>
                </div>
              )}

              {banksError && (
                <div className="mt-2 flex items-center justify-between text-[12px] text-red-600">
                  <span>{banksError}</span>
                  <button
                    type="button"
                    onClick={fetchBanks}
                    className="font-semibold text-[#f26a10] hover:underline"
                  >
                    Retry
                  </button>
                </div>
              )}
            </div>

            {/* Account number */}
            {selectedBankCode && (
              <div>
                <label className={labelCls}>Account Number</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={10}
                  value={accountNumber}
                  onChange={(e) =>
                    setAccountNumber(
                      e.target.value.replace(/\D/g, "").slice(0, 10)
                    )
                  }
                  placeholder="Enter 10-digit account number"
                  className={inputLine}
                />
                {nameEnquiryLoading && (
                  <p className="mt-1.5 flex items-center gap-2 text-[12px] text-[#f26a10]">
                    <span className="h-3 w-3 animate-spin rounded-full border-2 border-[#f26a10]/30 border-t-[#f26a10]" />
                    Verifying account name...
                  </p>
                )}
                {nameEnquiryError && (
                  <p className="mt-1.5 text-[12px] font-medium text-red-600">
                    {nameEnquiryError}
                  </p>
                )}
              </div>
            )}

            {/* Beneficiary + amount + narration */}
            {beneficiaryName && (
              <>
                <div>
                  <label className={labelCls}>Beneficiary Name</label>
                  <input
                    type="text"
                    readOnly
                    value={beneficiaryName}
                    className={`${inputLine} font-semibold`}
                  />
                </div>
                <div>
                  <label className={labelCls}>Amount</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={amount}
                    onChange={(e) => {
                      const val = e.target.value.replace(/[^0-9.]/g, "");
                      if ((val.match(/\./g) || []).length <= 1)
                        setAmount(val);
                    }}
                    placeholder="0.00"
                    className={inputLine}
                  />
                </div>
                <div>
                  <label className={labelCls}>Description</label>
                  <input
                    type="text"
                    value={narration}
                    onChange={(e) => setNarration(e.target.value)}
                    placeholder="Enter description"
                    className={inputLine}
                  />
                </div>
              </>
            )}

            {/* Continue */}
            <div className="pt-2">
              <button
                type="button"
                disabled={
                  !beneficiaryName ||
                  !amount ||
                  parseFloat(amount) <= 0 ||
                  commissionLoading
                }
                onClick={handleContinue}
                className={`flex h-12 w-full items-center justify-center gap-2 rounded-xl text-[14px] font-semibold text-white transition-all ${
                  beneficiaryName &&
                  amount &&
                  parseFloat(amount) > 0 &&
                  !commissionLoading
                    ? "cursor-pointer bg-gradient-to-r from-[#f56a10] to-[#e04e05] shadow-[0_6px_18px_rgba(242,106,16,0.28)] hover:brightness-105"
                    : "cursor-not-allowed bg-[#f26a10]/45"
                }`}
              >
                {commissionLoading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    <span>Calculating fee...</span>
                  </>
                ) : (
                  <>
                    <span>Continue</span>
                    <ChevronsRight size={17} />
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* ===== Step 2: Summary ===== */}
        {step === 2 && (
          <div className="mt-6">
            <h3 className="text-center text-[18px] font-semibold text-[#1a1210]">
              Summary
            </h3>

            <div className="mt-5 grid grid-cols-3 items-center gap-2 text-[12px]">
              <div className="min-w-0 text-left">
                <p className="text-[11px] text-[#8a817b]">From</p>
                <p className="mt-0.5 truncate font-mono text-[13px] font-bold text-[#1a1210]">
                  {user.WalletNumber || user.AccountNumber || "Wallet"}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-[#5d544e]">
                  {fullName || "—"}
                </p>
              </div>

              <div className="flex flex-col items-center justify-center">
                <p className="text-[15px] font-bold text-[#1a1210]">
                  ₦
                  {parseFloat(amount || "0").toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </p>
                <div className="mt-1.5 flex w-full items-center justify-center">
                  <span className="h-2 w-2 rounded-full bg-[#f26a10]" />
                  <span className="h-[2px] flex-1 bg-[#f26a10]" />
                  <span className="h-2 w-2 rounded-full bg-[#f26a10]" />
                </div>
              </div>

              <div className="min-w-0 text-right">
                <p className="text-[11px] text-[#8a817b]">To</p>
                <p className="mt-0.5 truncate font-mono text-[13px] font-bold text-[#1a1210]">
                  {accountNumber}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-[#5d544e]">
                  {beneficiaryName}
                </p>
              </div>
            </div>

            <div className="mt-6 divide-y divide-[#efebe6] border-y border-[#efebe6] text-[13px]">
              <div className="flex items-center justify-between py-3">
                <span className="text-[#8a817b]">Bank</span>
                <span className="font-medium text-[#1a1210]">
                  {selectedBank?.Name}
                </span>
              </div>
              <div className="flex items-center justify-between py-3">
                <span className="text-[#8a817b]">Narration</span>
                <span className="font-medium text-[#1a1210]">
                  {narration.trim() || "—"}
                </span>
              </div>
              <div className="flex items-center justify-between py-3">
                <span className="text-[#8a817b]">Fee</span>
                <span className="font-medium text-[#1a1210]">
                  ₦
                  {commission.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
              <div className="flex items-center justify-between py-3.5">
                <span className="font-semibold text-[#1a1210]">
                  Total Debit
                </span>
                <span className="text-[15px] font-bold text-[#1a1210]">
                  ₦
                  {totalDebit.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="flex h-12 w-24 shrink-0 items-center justify-center rounded-xl border border-[#e8e3dc] bg-white text-[13.5px] font-semibold text-[#1a1210] transition-colors hover:bg-[#f6f3ee]"
              >
                Back
              </button>
              <button
                type="button"
                onClick={goToPinStep}
                className="flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#f56a10] to-[#e04e05] text-[14px] font-semibold text-white shadow-[0_6px_18px_rgba(242,106,16,0.28)] transition-all hover:brightness-105"
              >
                <span>Send Money</span>
                <ChevronsRight size={17} />
              </button>
            </div>
          </div>
        )}

        {/* ===== Step 3: PIN ===== */}
        {step === 3 && (
          <div className="mt-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fff0e6] text-[#f26a10]">
              <Lock size={22} />
            </div>
            <h3 className="mt-4 text-[17px] font-semibold text-[#1a1210]">
              Enter Transaction PIN
            </h3>
            <p className="mt-1 text-[12.5px] text-[#8a817b]">
              Confirm transfer of ₦
              {totalDebit.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              to {beneficiaryName}
            </p>

            <div className="mt-6 flex items-center justify-center gap-2 sm:gap-2.5">
              {[0, 1, 2, 3, 4, 5].map((idx) => (
                <input
                  key={idx}
                  ref={(el) => (pinRefs.current[idx] = el)}
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={1}
                  disabled={isProcessing}
                  aria-label={`PIN digit ${idx + 1}`}
                  value={pin[idx]}
                  onChange={(e) => handlePinChange(idx, e.target.value)}
                  onKeyDown={(e) => handlePinKeyDown(idx, e)}
                  className={`h-11 w-11 rounded-xl border text-center text-[18px] font-bold text-[#1a1210] outline-none transition sm:h-12 sm:w-12 ${
                    pin[idx]
                      ? "border-[#f26a10] bg-[#fff0e6]/50"
                      : "border-[#d9d3cb] bg-white focus:border-[#f26a10] focus:ring-2 focus:ring-[#f26a10]/20"
                  } ${isProcessing ? "cursor-not-allowed opacity-50" : ""}`}
                />
              ))}
            </div>

            {isProcessing && (
              <div className="mt-4 flex items-center justify-center gap-2 text-[13px] font-semibold text-[#f26a10]">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#f26a10]/30 border-t-[#f26a10]" />
                <span>Processing transfer...</span>
              </div>
            )}

            <button
              type="button"
              disabled={isProcessing}
              onClick={() => setStep(2)}
              className="mt-6 text-[13px] font-semibold text-[#8a817b] transition-colors hover:text-[#1a1210] disabled:opacity-50"
            >
              Back to Summary
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
