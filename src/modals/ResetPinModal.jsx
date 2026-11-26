import React, { useEffect, useRef, useState } from "react";
import AppModal from "../components/Modal/AppModal";
import { Form, Formik } from "formik";
import { Input, PinInput } from "../components/Fields";
import Button from "../components/bits/Button";
import * as Yup from "yup";
import http from "../helpers/http";
import { toast } from "sonner";

export default function ResetPinModal({ modal, closeModal }) {
  const formRef = useRef();
  const [step, setStep] = useState(1); // 1: initiate (/mobile/initiate-pin-reset), 2: reset (/mobile/reset-pin)
  const [resetToken, setResetToken] = useState("");
  const [validityMinutes, setValidityMinutes] = useState(10);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!modal) return;
    setStep(1);
    setResetToken("");
    setError("");
  }, [modal]);

  const initialValues = {
    authCode: "",
    new_pin: "",
    confirm_pin: "",
  };

  const validateSchema = Yup.object().shape({
    authCode: Yup.string().required("Verification code is required!"),
    new_pin: Yup.string()
      .required("PIN is required!")
      .length(6, "PIN must be exactly 6 digits"),
    confirm_pin: Yup.string()
      .required("Please confirm your PIN!")
      .oneOf([Yup.ref("new_pin")], "PINs do not match"),
  });

  const handleInitiateReset = async (e) => {
    if (e) e.preventDefault();
    setError("");
    setSendingOtp(true);
    try {
      const res = await http().post("/mobile/initiate-pin-reset");
      const data = res?.data || {};
      if (data?.Success === false) {
        const msg = data?.Message || data?.message || "Failed to initiate PIN reset.";
        setError(msg);
        toast.error(msg);
        return;
      }
      const payloadData = data?.Data || data?.data || {};
      const token = payloadData?.Token || payloadData?.token || data?.Token || data?.token || "";
      if (!token) {
        const msg = "Verification token missing from server response.";
        setError(msg);
        toast.error(msg);
        return;
      }
      setResetToken(token);
      if (payloadData?.validityMinutes) {
        setValidityMinutes(payloadData.validityMinutes);
      }
      toast.success(data?.Message || data?.message || "Verification code sent.");
      setStep(2);
    } catch (err) {
      const data = err?.response?.data || {};
      const msg = data?.Message || data?.message || data?.detail || data?.error || "Unable to send verification code. Please try again.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSendingOtp(false);
    }
  };

  const handleResetPin = async (values, { setSubmitting, resetForm }) => {
    setError("");
    try {
      const res = await http().post("/mobile/reset-pin", {
        token: resetToken,
        AuthCode: String(values.authCode).trim(),
        Pin: values.new_pin,
      });
      const data = res?.data || {};
      if (data?.Success === false) {
        const msg = data?.Message || data?.message || "Failed to reset PIN.";
        setError(msg);
        toast.error(msg);
        return;
      }
      toast.success(data?.Message || data?.message || "Transaction PIN reset successfully.");
      resetForm();
      setResetToken("");
      setStep(1);
      closeModal();
    } catch (err) {
      const data = err?.response?.data || {};
      const msg = data?.Message || data?.message || data?.detail || data?.error || "Unable to reset PIN. Please try again.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppModal
      modalState={modal}
      heading="Reset PIN"
      desc={
        step === 1
          ? "Request a verification code to reset your transaction PIN."
          : "Enter the verification code and your new 6-digit PIN."
      }
      closeModal={closeModal}
      walletBalance={false}
    >
      {step === 1 ? (
        <form onSubmit={handleInitiateReset} className="mt-6 space-y-4">
          <div className="rounded-lg bg-orange-50 px-4 py-3 text-[13px] text-gray-700">
            We will send a one-time verification code to your registered contact to authorize your PIN reset.
          </div>

          {error && <p className="text-[12.5px] font-medium text-red-600">{error}</p>}

          <Button
            text={sendingOtp ? "SENDING CODE..." : "SEND VERIFICATION CODE"}
            background="#F58220"
            color="#ffffff"
            style={{ flexDirection: "row-reverse", marginTop: "1.5rem" }}
            height="50px"
            fontSize="13px"
            disabled={sendingOtp}
          />
        </form>
      ) : (
        <Formik
          innerRef={formRef}
          initialValues={initialValues}
          validationSchema={validateSchema}
          onSubmit={handleResetPin}
        >
          {({ isSubmitting }) => (
            <div className="flex-[1] py-[0]">
              <Form className="mt-6 space-y-4">
                {/* <div className="flex items-center justify-between rounded-lg bg-orange-50 px-3 py-2 text-[12px] text-gray-700">
                  <span className="truncate">
                    Code valid for <strong>{validityMinutes} mins</strong>
                  </span>
                  <button
                    type="button"
                    onClick={handleInitiateReset}
                    disabled={sendingOtp}
                    className="ml-2 shrink-0 font-semibold text-[#F58220] hover:underline"
                  >
                    {sendingOtp ? "Sending..." : "Resend"}
                  </button>
                </div> */}

                <Input
                  error={error}
                  showError={Boolean(error)}
                  label="Verification Code (Auth Code)"
                  type="text"
                  name="authCode"
                  placeHolder="Enter verification code"
                />

                <PinInput
                  name="new_pin"
                  label="Enter New 6-digit PIN"
                  numInputs={6}
                />
                <PinInput
                  name="confirm_pin"
                  label="Confirm New 6-digit PIN"
                  numInputs={6}
                />

                {error && <p className="text-[12.5px] font-medium text-red-600">{error}</p>}

                <Button
                  text={isSubmitting ? "UPDATING..." : "RESET PIN"}
                  background="#F58220"
                  color="#ffffff"
                  style={{ flexDirection: "row-reverse", marginTop: "2rem" }}
                  height="50px"
                  fontSize="13px"
                  disabled={isSubmitting}
                />
              </Form>
            </div>
          )}
        </Formik>
      )}
    </AppModal>
  );
}
