import { ErrorMessage, Field } from "formik";
import React, { useEffect, useState } from "react";
import OTPInput from "react-otp-input";

export default function Component({
  name,
  label,
  helpText,
  extraClasses = "",
  altLink,
  format,
  placeHolder,
  icon,
  showError = true,
  rightIcon,
  error,
  numInputs = 6,
  isMasked = false,
  inputType,
  className = "",
  ...props
}) {
  const [exError, setShowExError] = useState(error);
  const [showPin, setShowPin] = useState(!isMasked);

  useEffect(() => {
    const timeout = setTimeout(() => setShowExError(error), 1000);

    return () => {
      clearTimeout(timeout);
    };
  }, [error]);

  const resolvedInputType = inputType || (showPin ? "tel" : "password");

  return (
    <Field name={name}>
      {({
        field: { value },
        meta: { touched, error: fieldError },
        form: { setFieldValue },
      }) => {
        const formatValue = (val) => (format ? format(val) : (val ?? ""));
        const hasError = (touched && fieldError) || exError;

        return (
          <fieldset className={`mb-5 ${extraClasses}`}>
            {(label || altLink) && (
              <div className="flex justify-between items-center mb-2">
                {label ? (
                  <label
                    htmlFor={name}
                    className="text-[13px] font-semibold text-gray-800 tracking-wide"
                  >
                    {label}
                  </label>
                ) : (
                  <span />
                )}
                <div className="flex items-center gap-3">
                  {altLink && <span>{altLink}</span>}
                  <button
                    type="button"
                    onClick={() => setShowPin((prev) => !prev)}
                    className="text-[11.5px] font-medium text-[#F58220] hover:text-[#d96a0f] hover:underline transition-colors cursor-pointer select-none"
                  >
                    {showPin ? "Hide" : "Show"}
                  </button>
                </div>
              </div>
            )}
            <div className="relative w-full">
              <OTPInput
                value={formatValue(value)}
                onChange={(otp) => {
                  setFieldValue(name, otp);
                }}
                numInputs={numInputs}
                inputType={resolvedInputType}
                containerStyle={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "8px",
                  width: "100%",
                  margin: "0 auto",
                }}
                inputStyle={{
                  flex: "1 1 0",
                  width: "100%",
                  maxWidth: numInputs > 4 ? "46px" : "56px",
                  minWidth: "34px",
                  height: numInputs > 4 ? "48px" : "52px",
                  fontSize: "19px",
                  fontWeight: "600",
                  color: "#1a1210",
                  textAlign: "center",
                  borderRadius: "10px",
                  border: hasError ? "1.5px solid #ef4444" : "1.5px solid #d8d8db",
                  backgroundColor: "#fafafa",
                  outline: "none",
                  transition: "all 0.15s ease-in-out",
                  boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
                }}
                renderInput={(inputProps) => (
                  <input
                    {...inputProps}
                    className={`focus:!border-[#F58220] focus:!bg-white focus:ring-2 focus:ring-[#F58220]/20 ${className}`}
                  />
                )}
                renderSeparator={null}
              />
            </div>
            {helpText && <p className="mt-1.5 text-xs text-gray-400">{helpText}</p>}
            {showError && (
              <ErrorMessage name={name}>
                {(msg) => (
                  <div className="mt-1.5 text-xs text-red-500 font-medium">
                    {msg}
                  </div>
                )}
              </ErrorMessage>
            )}
            {exError && !fieldError && (
              <div className="mt-1.5 text-xs text-red-500 font-medium">
                {exError}
              </div>
            )}
          </fieldset>
        );
      }}
    </Field>
  );
}
