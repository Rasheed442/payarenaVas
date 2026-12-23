import React, { useState, useEffect } from "react";
import axios from "axios";
import { Eye, EyeOff, X } from "lucide-react";
import { toast } from "sonner";

export default function ChangePasswordModal({ modal, closeModal }) {
  const [loading, setLoading] = useState(false);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [matchError, setMatchError] = useState("");
  const [submitError, setSubmitError] = useState("");

  const getPasswordStrength = (password) => {
    let score = 0;
    if (password.length >= 14) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    return score;
  };

  const strength = getPasswordStrength(newPassword);
  const strengthPercent = strength * 25;
  const strengthLabel = ["Weak", "Medium", "Strong", "Very Strong"][strength - 1] || "Very Weak";
  const strengthColor =
    strength <= 1 ? "#dc2626" : strength === 2 ? "#f59e0b" : strength === 3 ? "#0f9d63" : "#0f9d63";

  useEffect(() => {
    if (newPassword && confirmPassword && newPassword !== confirmPassword) {
      setMatchError("Passwords do not match");
    } else {
      setMatchError("");
    }
  }, [newPassword, confirmPassword]);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "auto";
    };
  }, []);

  const resetForm = () => {
    setOldPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setMatchError("");
    setSubmitError("");
    setShowOldPassword(false);
    setShowNewPassword(false);
    setShowConfirmPassword(false);
  };

  const handleClose = () => {
    if (loading) return;
    resetForm();
    closeModal();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!oldPassword.trim()) {
      setSubmitError("Please enter your current password.");
      return;
    }
    if (!newPassword.trim()) {
      setSubmitError("Please enter a new password.");
      return;
    }
    if (newPassword.length < 14) {
      setSubmitError("New password must be at least 14 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setMatchError("Passwords do not match");
      return;
    }

    setLoading(true);
    setSubmitError("");

    try {
      const baseUrl = (import.meta.env.VITE_BASE_URL || "https://backend.payarena.com/").replace(/\/$/, "");
      const token = localStorage.getItem("token");
      const res = await axios.post(
        `${baseUrl}/account/changepassword`,
        { OldPassword: oldPassword, NewPassword: newPassword },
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
        setSubmitError(data?.Message || "Failed to update password.");
        toast.error(data?.Message || "Failed to update password.");
        return;
      }

      toast.success(data?.Message || "Password updated successfully.");
      resetForm();
      closeModal();
    } catch (err) {
      const errData = err.response?.data;
      const message =
        errData?.Message ||
        errData?.message ||
        errData?.error ||
        "Unable to update password. Please try again.";
      setSubmitError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  if (!modal) return null;

  const inputClass =
    "w-full h-12 rounded-xl border border-[#e8e3dc] bg-white px-4 pr-12 text-sm text-[#1a1210] outline-none transition focus:border-[#F58220] focus:ring-2 focus:ring-[#F58220]/15";
  const labelClass = "text-[13px] font-medium text-[#1a1210]";

  const PasswordField = ({ id, label, value, onChange, visible, onToggle }) => (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <div className="relative mt-1.5">
        <input
          id={id}
          type={visible ? "text" : "password"}
          className={inputClass}
          value={value}
          onChange={onChange}
          autoComplete="new-password"
        />
        <button
          type="button"
          onClick={onToggle}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8a817b] transition-colors hover:text-[#1a1210]"
          aria-label={visible ? "Hide password" : "Show password"}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black bg-opacity-50">
      <div className="absolute right-0 flex min-h-screen w-full max-w-md flex-col bg-white p-6 sm:p-10">
        {/* Close Icon */}
        <button
          onClick={handleClose}
          className="ml-auto rounded-lg p-1.5 text-[#8a817b] transition-colors hover:bg-[#f6f3ee] hover:text-[#1a1210]"
          aria-label="Close"
        >
          <X size={20} />
        </button>

        <div>
          <p className="text-2xl font-semibold text-[#1a1210]">Change Password</p>
          <p className="mt-1 text-[14px] text-[#8a817b]">
            Provide the required info below to change your password
          </p>
          <div className="mt-4 w-24 border-b border-[#F58220]"></div>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-5">
          <PasswordField
            id="oldPassword"
            label="Current Password"
            value={oldPassword}
            onChange={(e) => setOldPassword(e.target.value)}
            visible={showOldPassword}
            onToggle={() => setShowOldPassword(!showOldPassword)}
          />

          <div>
            <PasswordField
              id="newPassword"
              label="New Password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              visible={showNewPassword}
              onToggle={() => setShowNewPassword(!showNewPassword)}
            />

            {/* Strength Meter */}
            {newPassword && (
              <div className="mt-3">
                <div className="flex items-center justify-between text-[12px] text-[#5d544e]">
                  <span>Password strength:</span>
                  <span className="font-semibold" style={{ color: strengthColor }}>
                    {strengthLabel} ({strengthPercent}%)
                  </span>
                </div>
                <div className="mt-1.5 flex gap-1">
                  {[1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className="h-1.5 flex-1 rounded-full transition-colors"
                      style={{
                        background: strength >= i ? strengthColor : "#ede9e4",
                      }}
                    />
                  ))}
                </div>
              </div>
            )}

            <div className="mt-3 text-[12px] leading-relaxed text-[#8a817b]">
              <p className="font-medium text-[#5d544e]">Your password must contain:</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-5">
                <li>At least 14 characters</li>
                <li>Mix of upper and lowercase letters</li>
                <li>Numbers and special characters</li>
              </ul>
            </div>
          </div>

          <div>
            <PasswordField
              id="confirmPassword"
              label="Confirm New Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              visible={showConfirmPassword}
              onToggle={() => setShowConfirmPassword(!showConfirmPassword)}
            />
            {matchError && (
              <p className="mt-1.5 text-[12px] font-medium text-red-600">
                {matchError}
              </p>
            )}
          </div>

          {submitError && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-[12.5px] font-medium text-red-600">
              {submitError}
            </p>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="mt-2 w-full rounded-xl bg-[#F58220] py-3.5 text-[14px] font-semibold text-white transition hover:bg-[#e05f00] disabled:opacity-60"
          >
            {loading ? "UPDATING..." : "UPDATE PASSWORD"}
          </button>
        </form>
      </div>
    </div>
  );
}
