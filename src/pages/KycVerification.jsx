import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, ChevronDown, Loader2, LockKeyhole, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import payarenaLogo from "../assets/images/logo.svg";
import { toast } from "sonner";
import authFetch from "../helpers/authFetch";

const KYC_VERIFY_PATH = "/auth/kyc/verify";

const NIGERIAN_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue",
  "Borno", "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu",
  "FCT", "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi",
  "Kogi", "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun",
  "Oyo", "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara",
];

const STEPS = [
  { title: "Personal details", hint: "Use your name exactly as it appears on your ID." },
  { title: "Home address", hint: "Where you currently live." },
  { title: "ID Number", hint: "We use this only to confirm it's you." },
];

const GENDER_OPTIONS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
];
const STATE_OPTIONS = NIGERIAN_STATES.map((s) => ({ value: s, label: s }));

const todayISO = () => new Date().toISOString().slice(0, 10);

const getStoredProfile = () => {
  try {
    return JSON.parse(localStorage.getItem("userDetails")) || {};
  } catch (e) {
    return {};
  }
};

const inputClass =
  "h-[44px] w-full rounded-[10px] border border-[#d8d8db] bg-white px-3.5 text-[14px] text-[#252528] outline-none transition placeholder:text-[#b0b0b6] placeholder:font-thin font-light focus:border-[#EA642F] focus:ring-2 focus:ring-[#EA642F]/15 disabled:opacity-60";

const datePickerTheme = createTheme({
  palette: {
    primary: {
      main: "#EA642F",
      light: "#fff2eb",
      dark: "#d95422",
    },
  },
  typography: {
    fontFamily: '"Host Grotesk", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  },
  components: {
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: 16,
          boxShadow: "0 16px 40px rgba(30, 30, 45, 0.12)",
          border: "1px solid #e4e4e6",
          marginTop: 6,
        },
      },
    },
    MuiPickersDay: {
      styleOverrides: {
        root: {
          fontFamily: '"Host Grotesk", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          fontSize: 13,
          fontWeight: 500,
          color: "#252528",
          borderRadius: 8,
          transition: "all 0.15s ease",
          "&:hover": {
            backgroundColor: "#fff2eb",
            color: "#EA642F",
          },
          "&.Mui-selected": {
            backgroundColor: "#EA642F !important",
            color: "#fff !important",
            fontWeight: 600,
            "&:hover": {
              backgroundColor: "#d95422 !important",
            },
          },
          "&.MuiPickersDay-today": {
            borderColor: "#EA642F",
            borderWidth: 1.5,
          },
        },
      },
    },
    MuiPickersYear: {
      styleOverrides: {
        yearButton: {
          fontFamily: '"Host Grotesk", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          fontSize: 14,
          borderRadius: 8,
          "&.Mui-selected": {
            backgroundColor: "#EA642F !important",
            color: "#fff !important",
            fontWeight: 600,
          },
          "&:hover": {
            backgroundColor: "#fff2eb",
          },
        },
      },
    },
    MuiPickersMonth: {
      styleOverrides: {
        monthButton: {
          fontFamily: '"Host Grotesk", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          fontSize: 13,
          borderRadius: 8,
          "&.Mui-selected": {
            backgroundColor: "#EA642F !important",
            color: "#fff !important",
            fontWeight: 600,
          },
          "&:hover": {
            backgroundColor: "#fff2eb",
          },
        },
      },
    },
  },
});

function KycDatePicker({ value, onChange, disabled, error }) {
  const dayjsValue = value ? dayjs(value) : null;

  return (
    <ThemeProvider theme={datePickerTheme}>
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <DatePicker
          value={dayjsValue && dayjsValue.isValid() ? dayjsValue : null}
          onChange={(newVal) => {
            if (newVal && newVal.isValid()) {
              onChange(newVal.format("YYYY-MM-DD"));
            } else {
              onChange("");
            }
          }}
          disabled={disabled}
          disableFuture
          openTo="year"
          views={["year", "month", "day"]}
          format="DD / MM / YYYY"
          maxDate={dayjs()}
          minDate={dayjs("1900-01-01")}
          slotProps={{
            textField: {
              fullWidth: true,
              placeholder: "DD / MM / YYYY",
              error: !!error,
              sx: {
                "& .MuiOutlinedInput-root": {
                  height: 44,
                  borderRadius: "10px",
                  backgroundColor: "#fff",
                  fontFamily: '"Host Grotesk", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                  fontSize: 14,
                  color: "#252528",
                  transition: "all 0.15s ease-in-out",
                  "& fieldset": {
                    borderColor: error ? "#dc2626" : "#d8d8db",
                    borderWidth: 1,
                  },
                  "&:hover fieldset": {
                    borderColor: error ? "#dc2626" : "#b0b0b6",
                  },
                  "&.Mui-focused fieldset": {
                    borderColor: "#EA642F",
                    borderWidth: "1.5px",
                    boxShadow: "0 0 0 3px rgba(234, 100, 47, 0.12)",
                  },
                  "& input": {
                    padding: "0 14px",
                    height: 44,
                    boxSizing: "border-box",
                    "&::placeholder": {
                      color: "#b0b0b6",
                      opacity: 1,
                    },
                  },
                  "& .MuiIconButton-root": {
                    color: "#8a8a92",
                    padding: "6px",
                    marginRight: "4px",
                    transition: "color 0.15s ease-in-out, background-color 0.15s ease-in-out",
                    "&:hover": {
                      color: "#EA642F",
                      backgroundColor: "rgba(234, 100, 47, 0.08)",
                    },
                  },
                },
              },
            },
            popper: {
              sx: {
                zIndex: 9999,
              },
            },
          }}
        />
      </LocalizationProvider>
    </ThemeProvider>
  );
}

function KycSelect({ value, onChange, options, placeholder, disabled }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onClickOutside = (event) => {
      if (ref.current && !ref.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [open]);

  const selectedLabel = options.find((o) => o.value === value)?.label;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`flex h-[44px] w-full items-center justify-between rounded-[10px] border bg-white px-3.5 text-[14px] outline-none transition focus:border-[#EA642F] focus:ring-2 focus:ring-[#EA642F]/15 disabled:opacity-60 ${value ? "border-[#d8d8db] text-[#252528]" : "border-[#d8d8db] text-[#b0b0b6]"
          }`}
      >
        <span className="truncate">{selectedLabel || placeholder}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-[#8a8a92] transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 max-h-56 overflow-auto rounded-[10px] border border-[#e4e4e6] bg-white py-1.5 shadow-[0_12px_32px_rgba(30,30,40,0.14)]"
        >
          {options.map((option) => {
            const isSelected = option.value === value;
            return (
              <li key={option.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between px-3.5 py-2 text-left text-[14px] transition ${isSelected ? "bg-[#fff2eb] font-medium text-[#d95422]" : "text-[#35353a] hover:bg-[#f6f6f8]"
                    }`}
                >
                  {option.label}
                  {isSelected && <Check className="h-4 w-4" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Field({ label, optional, error, children }) {
  return (
    <div className="block">
      <span className="mb-1.5 flex items-baseline gap-1.5 text-[13px] font-medium text-[#3d3d44]">
        {label}
        {optional && <span className="text-[12px] font-normal text-[#9a9aa1]">Optional</span>}
      </span>
      {children}
      {error && <span className="mt-1.5 block text-[12px] text-red-600">{error}</span>}
    </div>
  );
}

function Stepper({ step, onJump }) {
  return (
    <ol className="mb-7 flex items-center">
      {STEPS.map((s, i) => {
        const done = i < step;
        const current = i === step;
        return (
          <li key={s.title} className={`flex items-center ${i < STEPS.length - 1 ? "flex-1" : ""}`}>
            <button
              type="button"
              disabled={!done}
              onClick={() => onJump(i)}
              aria-current={current ? "step" : undefined}
              className="flex items-center gap-2 disabled:cursor-default"
            >
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full text-[12px] font-semibold transition ${done
                  ? "bg-[#EA642F] text-white"
                  : current
                    ? "border-2 border-[#EA642F] bg-white text-[#EA642F]"
                    : "border border-[#d8d8db] bg-white text-[#a0a0a8]"
                  }`}
              >
                {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : i + 1}
              </span>
              <span className={`hidden text-[13px] sm:block ${current ? "font-semibold text-[#252528]" : "text-[#8a8a92]"}`}>
                {s.title.split(" ")[0]}
              </span>
            </button>
            {i < STEPS.length - 1 && (
              <span className={`mx-3 h-px flex-1 transition-colors ${done ? "bg-[#EA642F]" : "bg-[#e4e4e6]"}`} />
            )}
          </li>
        );
      })}
    </ol>
  );
}

export default function KycVerification() {
  const navigate = useNavigate();
  const profile = getStoredProfile();

  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    firstName: profile.FirstName || "",
    lastName: profile.Surname || "",
    middleName: "",
    phoneNumber: "",
    gender: "",
    dob: "",
    streetAddress: "",
    city: "",
    state: "",
    idType: "NIN",
    idNumber: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const dobDate = form.dob ? new Date(`${form.dob}T00:00:00`) : null;
  const dobValid = !!dobDate && !isNaN(dobDate) && dobDate.getFullYear() >= 1900 && dobDate <= new Date();
  const phoneValid = /^\d{10,11}$/.test(form.phoneNumber.replace(/\D/g, ""));
  const idValid = /^\d{11}$/.test(form.idNumber);

  const stepValid = [
    form.firstName.trim() && form.lastName.trim() && phoneValid && form.gender && dobValid,
    form.streetAddress.trim() && form.city.trim() && form.state,
    idValid,
  ].map(Boolean);

  const isLast = step === STEPS.length - 1;

  const handleSignOut = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("mall-token");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("kycVerified");
    navigate("/login/new", { replace: true });
  };

  const submitVerification = async (event) => {
    event.preventDefault();
    if (!stepValid[step] || isSubmitting) return;
    if (!isLast) {
      setStep((s) => s + 1);
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await authFetch(KYC_VERIFY_PATH, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          first_name: form.firstName.trim(),
          last_name: form.lastName.trim(),
          middle_name: form.middleName.trim(),
          phone_number: form.phoneNumber.replace(/\D/g, ""),
          gender: form.gender,
          dob: form.dob,
          street_address: form.streetAddress.trim(),
          city: form.city.trim(),
          state: form.state,
          id_type: form.idType.toLowerCase(),
          id_number: form.idNumber,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        const fieldError = Object.values(result)
          .flatMap((value) => (Array.isArray(value) ? value : []))
          .find((value) => typeof value === "string");
        throw new Error(
          fieldError || result.message || result.detail || "We couldn’t verify your identity. Please check your details and try again."
        );
      }

      // An explicit kyc_verified: false means verification failed
      if (result.kyc_verified === false) {
        throw new Error(result.message || "Your identity could not be verified. Please check your details and try again.");
      }

      localStorage.setItem("kycVerified", "true");
      toast.success(result.message || "Your identity has been verified.");
      navigate("/dashboard-app", { replace: true });
    } catch (error) {
      const message =
        error instanceof TypeError
          ? "We couldn’t connect to Payarena. Check your internet connection and try again."
          : error.message || "We couldn’t verify your identity. Please try again.";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const common = { disabled: isSubmitting };

  return (
    <main className="min-h-screen bg-[#f6f6f8] font-host-grotesk text-[#252528]">
      <header className="sticky top-0 z-30 flex h-[56px] items-center justify-between border-b border-[#e4e4e6] bg-white/90 px-4 backdrop-blur sm:px-6">
        <img className="h-[34px] w-[78px] object-contain" src={payarenaLogo} alt="Payarena" />
        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-[13px] font-medium text-[#666] transition hover:bg-[#f0f0f2] hover:text-[#333] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#079cff]"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </header>

      <section className="flex justify-center px-4 pb-12 pt-8 sm:px-6 sm:pt-14">
        <div className="w-full max-w-[520px]">
          <div className="mb-6">
            <h1 className="font-montserrat text-[24px] font-semibold tracking-[-0.01em] sm:text-[28px]">Verify your identity</h1>
            <p className="mt-1.5 text-[14px] leading-relaxed text-[#6b6b73]">
              It takes about two minutes. Your details must match your official records.
            </p>
          </div>

          <div className="rounded-[16px] border border-[#e4e4e6] bg-white p-5 shadow-[0_2px_16px_rgba(30,30,40,0.05)] sm:p-8">
            <Stepper step={step} onJump={setStep} />

            <form onSubmit={submitVerification} noValidate>
              <div className="mb-5">
                <h2 className="text-[17px] font-semibold">{STEPS[step].title}</h2>
                <p className="mt-0.5 text-[13px] text-[#6b6b73]">{STEPS[step].hint}</p>
              </div>

              {step === 0 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label="First name">
                      <input className={inputClass} value={form.firstName} onChange={(e) => updateField("firstName", e.target.value)} autoComplete="given-name" {...common} />
                    </Field>
                    <Field label="Last name">
                      <input className={inputClass} value={form.lastName} onChange={(e) => updateField("lastName", e.target.value)} autoComplete="family-name" {...common} />
                    </Field>
                  </div>
                  <Field label="Middle name" optional>
                    <input className={inputClass} value={form.middleName} onChange={(e) => updateField("middleName", e.target.value)} autoComplete="additional-name" {...common} />
                  </Field>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label="Phone number" error={form.phoneNumber && !phoneValid ? "Enter a 10 or 11 digit number" : null}>
                      <input
                        className={inputClass}
                        type="tel"
                        inputMode="numeric"
                        value={form.phoneNumber}
                        onChange={(e) => updateField("phoneNumber", e.target.value.replace(/\D/g, "").slice(0, 11))}
                        placeholder="08012345678"
                        autoComplete="tel-national"
                        {...common}
                      />
                    </Field>
                    <Field label="Gender">
                      <KycSelect value={form.gender} onChange={(v) => updateField("gender", v)} options={GENDER_OPTIONS} placeholder="Select" {...common} />
                    </Field>
                  </div>
                  <Field label="Date of birth" error={form.dob && !dobValid ? "Enter a valid past date" : null}>
                    <KycDatePicker
                      value={form.dob}
                      onChange={(val) => updateField("dob", val)}
                      disabled={isSubmitting}
                      error={form.dob && !dobValid}
                    />
                  </Field>
                </div>
              )}

              {step === 1 && (
                <div className="space-y-4">
                  <Field label="Street address">
                    <input className={inputClass} value={form.streetAddress} onChange={(e) => updateField("streetAddress", e.target.value)} placeholder="House number and street" autoComplete="street-address" {...common} />
                  </Field>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label="City">
                      <input className={inputClass} value={form.city} onChange={(e) => updateField("city", e.target.value)} autoComplete="address-level2" {...common} />
                    </Field>
                    <Field label="State">
                      <KycSelect value={form.state} onChange={(v) => updateField("state", v)} options={STATE_OPTIONS} placeholder="Select state" {...common} />
                    </Field>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <Field label="ID type">
                    <div className="grid grid-cols-2 gap-1 rounded-[10px] bg-[#f0f0f2] p-1" role="radiogroup" aria-label="ID type">
                      {["NIN", "BVN"].map((type) => {
                        const selected = form.idType === type;
                        return (
                          <button
                            key={type}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => updateField("idType", type)}
                            className={`h-[38px] rounded-[8px] text-[14px] font-light transition ${selected ? "bg-white text-[#252528] shadow-sm" : "text-[#6b6b73] hover:text-[#252528]"
                              }`}
                            {...common}
                          >
                            {type}
                          </button>
                        );
                      })}
                    </div>
                  </Field>
                  <Field label={`${form.idType} number`} error={form.idNumber && !idValid ? "Enter all 11 digits" : null}>
                    <input
                      className={`${inputClass} tracking-[0.12em]`}
                      value={form.idNumber}
                      onChange={(e) => updateField("idNumber", e.target.value.replace(/\D/g, "").slice(0, 11))}
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={11}
                      placeholder="11 digits"
                      {...common}
                    />
                  </Field>
                  <p className="flex items-start gap-2 text-[12px] leading-relaxed text-[#6b6b73]">
                    <LockKeyhole className="mt-0.5 h-3.5 w-3.5 font-thin shrink-0 text-[#EA642F]" />
                    Your details are encrypted and used only to verify your identity. By continuing, you confirm they belong to you.
                  </p>
                </div>
              )}

              <div className="mt-7 flex items-center gap-3">
                {step > 0 && (
                  <button
                    type="button"
                    onClick={() => setStep((s) => s - 1)}
                    disabled={isSubmitting}
                    className="inline-flex h-[46px] items-center gap-1.5 rounded-[10px] border border-[#d8d8db] px-4 text-[14px] font-medium text-[#45454c] transition hover:bg-[#f6f6f8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#079cff]"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </button>
                )}
                <button
                  type="submit"
                  disabled={!stepValid[step] || isSubmitting}
                  aria-busy={isSubmitting}
                  className={`flex h-[46px] flex-1 items-center justify-center gap-2 rounded-[10px] text-[14px] font-medium text-white transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#079cff] ${stepValid[step] && !isSubmitting ? "bg-[#EA642F] hover:bg-[#d95422]" : "cursor-not-allowed bg-[#f4b99c]"
                    }`}
                >
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {isSubmitting ? "Verifying..." : isLast ? "Verify identity" : "Continue"}
                </button>
              </div>
            </form>
          </div>

          <p className="mt-4 text-center text-[12px] text-[#9a9aa1]">Step {step + 1} of {STEPS.length}</p>
        </div>
      </section>
    </main>
  );
}