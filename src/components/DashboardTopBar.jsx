import React, { useState } from "react";
import Profile from "../assets/images/profilePicture.png";
import { useProfile } from "../context/ProfileProvider";
import {
  Search,
  CalendarDays,
  ChevronDown,
  LogOut,
  X,
  AlertTriangle,
} from "lucide-react";

export default function DashboardTopBar() {
  const { profileFirstName, profileLastName, profilePic } = useProfile();
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("userDetails");
    window.location.href = "/login";
  };

  const todayLabel = new Date().toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <>
      <div className="sticky top-0 z-30 flex items-center justify-between gap-6 border-b border-[#efebe6] bg-[#F8F8F9]/85 px-6 py-4 backdrop-blur-md">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="relative w-full max-w-[420px]">
            <Search
              size={16}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8a817b]"
            />
            <input
              type="text"
              className="h-[42px] w-full rounded-xl border border-[#E3E3E8] bg-white pl-10 pr-4 text-sm text-[#464255] shadow-[0_1px_2px_rgba(26,18,16,0.04)] outline-none transition placeholder:text-[#a8a29a] focus:border-[#F58220] focus:ring-2 focus:ring-[#F58220]/15"
              placeholder="Search institutions, users, or transactions..."
            />
          </div>
          <div className="flex h-[42px] shrink-0 items-center gap-2 rounded-xl border border-[#E3E3E8] bg-white px-3.5 shadow-[0_1px_2px_rgba(26,18,16,0.04)]">
            <CalendarDays size={15} className="text-[#F58220]" />
            <span className="text-[12.5px] font-semibold text-[#464255]">
              {todayLabel}
            </span>
            <ChevronDown size={13} className="text-[#8a817b]" />
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <div className="relative">
            <img
              src={profilePic || Profile}
              alt="Profile"
              className="h-10 w-10 rounded-full border-2 border-[#fff0e6] object-cover"
            />
            <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-[#0f9d63]" />
          </div>
          <div className="flex flex-col">
            <p className="text-[12.5px] font-semibold uppercase leading-tight text-[#1a1210]">
              {profileFirstName} {profileLastName}
            </p>
            <button
              onClick={() => setShowLogoutModal(true)}
              className="mt-0.5 flex items-center gap-1 text-[10.5px] font-semibold text-[#8a817b] transition-colors hover:text-[#dc2626]"
            >
              <LogOut size={10} />
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Logout confirmation modal */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-[360px] rounded-2xl border border-[#efebe6] bg-white p-6 shadow-[0_20px_50px_rgba(26,18,16,0.18)]">
            <div className="flex items-start justify-between">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#fff0e6] text-[#F58220]">
                <AlertTriangle size={20} />
              </span>
              <button
                onClick={() => setShowLogoutModal(false)}
                className="rounded-lg p-1 text-[#8a817b] transition-colors hover:bg-[#f6f3ee] hover:text-[#1a1210]"
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>

            <h3 className="mt-4 text-[16px] font-bold text-[#1a1210]">
              Log out of Payarena?
            </h3>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#8a817b]">
              You'll need to sign in again to access your dashboard, wallet,
              and transaction history.
            </p>

            <div className="mt-5 flex gap-2.5">
              <button
                onClick={() => setShowLogoutModal(false)}
                className="flex-1 rounded-xl border border-[#E3E3E8] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#464255] transition-colors hover:bg-[#f6f3ee]"
              >
                Cancel
              </button>
              <button
                onClick={logout}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#F58220] px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#e05f00]"
              >
                <LogOut size={14} />
                Log out
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
