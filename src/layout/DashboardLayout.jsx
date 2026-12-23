import React from "react";
import { Outlet } from "react-router-dom";
import DashboardTopBar from "../components/DashboardTopBar";
import DashboardSideBar from "../components/DashboardSideBar";
import Dots from "../assets/icons/dashboardIIcons/Dots";
import NotificationPanel from "../components/NotificationPanel";
import CookieConsent from "../components/CookieConsent";

const DashboardLayout = () => {
  return (
    <div className="flex h-screen w-full overflow-hidden font-poppins-regular">
      <div className="h-full w-[267px] min-md2:w-[10%] shrink-0 overflow-hidden">
        <DashboardSideBar />
      </div>
      <div className="h-full min-md:w-[90%] w-full overflow-y-auto bg-[#F8F8F9]">
        <DashboardTopBar />
        <div className="p-6 pb-10">
          <Outlet />
        </div>
      </div>
      <CookieConsent />
    </div>
  );
};

export default DashboardLayout;
