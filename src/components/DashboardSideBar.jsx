import React, { useState } from "react";
import LogoIcon from "../assets/icons/logo.png";
import HomeIcon from "../assets/icons/dashboardIIcons/homeIcon";
import TransferIcon from "../assets/icons/dashboardIIcons/transferIcon";
import HistoryIcon from "../assets/icons/dashboardIIcons/historyIcon";
import SettingsIcon from "../assets/icons/dashboardIIcons/settingsIcon";
import { useLocation, useNavigate } from "react-router-dom";

export default function DashboardSideBar() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const navLinks = [
    {
      name: "Dashboard",
      link: "/dashboard",
      icon: HomeIcon,
    },
    {
      name: "Transfers",
      link: "/transfers",
      icon: TransferIcon,
    },
    {
      name: "Transaction History",
      link: "/history",
      icon: HistoryIcon,
    },
    {
      name: "Settings",
      link: "/settings",
      icon: SettingsIcon,
    },
  ];

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  const handleNavClick = (link) => {
    navigate(link);
    setIsSidebarOpen(false);
  };

  return (
    <>
      {/* Hamburger Menu for Mobile */}
      <div className="min-md:hidden fixed top-[-5px] left-1 z-50">
        <button
          onClick={toggleSidebar}
          className="p-2 rounded-xl bg-white shadow-sm border border-[#efebe6] focus:outline-none transition-colors hover:bg-[#f6f3ee]"
          aria-label="Toggle menu"
        >
          <svg
            className="w-6 h-6 text-[#1a1210]"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M4 6h16M4 12h16m-7 6h7"
            ></path>
          </svg>
        </button>
      </div>

      {/* Sidebar */}
      <div
        className={`fixed min-md:relative min-md:h-full inset-y-0 left-0 w-[267px] min-md:w-full bg-white border-r border-[#efebe6] transform ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        } min-md:translate-x-0 transition-transform duration-200 ease-in-out z-40`}
      >
        <div className="flex h-full w-full flex-col justify-between text-center">
          <div className="min-h-0 flex-1 overflow-y-auto">
            <button
              onClick={() => navigate("/")}
              className="w-full flex items-center justify-center py-8 transition-opacity hover:opacity-80"
              aria-label="Go to home page"
            >
              <img src={LogoIcon} alt="Logo" className="h-8 w-auto" />
            </button>

            <nav className="flex flex-col gap-1.5 px-3">
              {navLinks.map((item, index) => {
                const isActive = location.pathname === item.link;
                const Icon = item.icon;
                return (
                  <button
                    key={index}
                    onClick={() => handleNavClick(item.link)}
                    className={`relative flex flex-col items-center justify-center gap-1.5 rounded-2xl py-4 px-2 transition-all duration-200 ${
                      isActive
                        ? "bg-[#fff3e8] shadow-[inset_0_0_0_1px_rgba(245,98,16,0.15)]"
                        : "hover:bg-[#f6f3ee]"
                    }`}
                  >
                    {isActive && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 h-7 w-[4px] rounded-r-full bg-[#F58220]" />
                    )}
                    <Icon
                      width="20"
                      height="20"
                      color={isActive ? "#F58220" : "#8a817b"}
                      opacity={isActive ? "1" : "0.7"}
                    />
                    <span
                      className={`text-xs font-semibold transition-colors ${
                        isActive ? "text-[#F58220]" : "text-[#464255]"
                      }`}
                    >
                      {item.name}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex flex-col items-center pb-10 min-md:pb-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#efebe6] bg-[#f6f3ee]">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <g clipPath="url(#clip0_564_3317)">
                  <path
                    d="M17 7H7C4.24 7 2 9.24 2 12C2 14.76 4.24 17 7 17H17C19.76 17 22 14.76 22 12C22 9.24 19.76 7 17 7ZM7 15C5.34 15 4 13.66 4 12C4 10.34 5.34 9 7 9C8.66 9 10 10.34 10 12C10 13.66 8.66 15 7 15Z"
                    fill="#464255"
                  />
                </g>
                <defs>
                  <clipPath id="clip0_564_3317">
                    <rect width="24" height="24" fill="white" />
                  </clipPath>
                </defs>
              </svg>
            </div>
            <p className="mt-2 text-[10px] font-medium text-[#8a817b]">
              Dark Mode
            </p>
          </div>
        </div>
      </div>

      {/* Overlay for Mobile */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 min-md:hidden z-30"
          onClick={toggleSidebar}
        ></div>
      )}
    </>
  );
}
