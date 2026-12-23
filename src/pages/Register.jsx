import React, { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Checkbox from "@mui/material/Checkbox";
import { orange } from "@mui/material/colors";
import { PiEye, PiEyeSlash } from "react-icons/pi";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { useFormik } from "formik";
import * as Yup from "yup";
import { TailSpin } from "react-loader-spinner";

import line1 from "../assets/images/line1.png";
import line2 from "../assets/images/line2.png";
import line3 from "../assets/images/line3.png";
import scan from "../assets/icons/scan.svg";
import Button from "../components/bits/Button";

/* ------------------------------------------------------------------ */
/* Field config: one entry per input. Add/remove fields here only.     */
/* `name` is the exact key sent in the payload.                        */
/* ------------------------------------------------------------------ */
/* Values match what the rest of the app sends for gender (lowercase). */
const GENDER_OPTIONS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
];

const validationSchema = Yup.object({
  LastName: Yup.string().trim().required("Surname is required"),
  FirstName: Yup.string().trim().required("First name is required"),
  OtherName: Yup.string(),
  Dob: Yup.date()
    .typeError("Enter a valid date of birth")
    .max(new Date(), "Date of birth cannot be in the future")
    .required("Date of birth is required"),
  Email: Yup.string()
    .trim()
    .email("Enter a valid email address")
    .required("Email is required"),
  password: Yup.string()
    .min(14, "Password must be at least 14 characters")
    .required("Password is required"),
  confirmPassword: Yup.string()
    .oneOf([Yup.ref("password")], "Passwords do not match")
    .required("Please confirm your password"),
  Gender: Yup.string()
    .oneOf(["male", "female", "other"], "Please select your gender")
    .required("Please select your gender"),
  PhoneNumber: Yup.string()
    .trim()
    .min(10, "Enter a valid phone number")
    .required("Phone number is required"),
});

const FIELDS = [
  { name: "LastName", label: "Surname", scan: true },
  { name: "FirstName", label: "First Name", scan: true },
  { name: "OtherName", label: "Other Name", scan: true },
  { name: "Dob", label: "Date of birth", type: "date" },
  { name: "Email", label: "Email Address", type: "email", scan: true },
  { name: "password", label: "Password", type: "password" },
  { name: "confirmPassword", label: "Confirm Password", type: "password" },
  { name: "Gender", label: "Gender", type: "select", options: GENDER_OPTIONS },
  { name: "PhoneNumber", label: "Phonenumber", type: "tel", scan: true },
];

/* ------------------------------------------------------------------ */
/* Custom date picker (replaces the native date input popup).          */
/* ------------------------------------------------------------------ */
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

const toISODate = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const formatDisplayDate = (iso) => {
  const [year, month, day] = iso.split("-");
  return `${day}/${month}/${year}`;
};

const DatePickerControl = ({ id, name, value, onChange, onFocus, onBlur, onOpenChange }) => {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState("days");
  const pickerRef = useRef(null);
  const today = new Date();
  const selected = value ? new Date(`${value}T00:00:00`) : null;
  const [viewDate, setViewDate] = useState(() => selected ?? today);

  useEffect(() => {
    onOpenChange?.(open);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open) return;
    setViewDate(selected ?? new Date());
    setView("days");
    const onPointerDown = (event) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const leadingBlanks = (new Date(year, month, 1).getDay() + 6) % 7;
  const cells = [
    ...Array.from({ length: leadingBlanks }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
  const todayTime = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const todayISO = toISODate(today);

  const shiftMonth = (delta) =>
    setViewDate((current) => new Date(current.getFullYear(), current.getMonth() + delta, 1));

  const shiftYear = (delta) =>
    setViewDate((current) => new Date(current.getFullYear() + delta, current.getMonth(), 1));

  const labelButtonStyle = {
    border: "none",
    background: "transparent",
    padding: "0.2rem 0.4rem",
    borderRadius: "0.45rem",
    fontSize: "12px",
    fontWeight: 600,
    color: "#3d3d3d",
    cursor: "pointer",
    fontFamily: "inherit",
  };

  const selectDay = (day) => {
    onChange({ target: { name, value: toISODate(new Date(year, month, day)) } });
    setOpen(false);
    onBlur?.();
  };

  const navButtonStyle = {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "1.75rem",
    height: "1.75rem",
    border: "none",
    borderRadius: "0.45rem",
    background: "transparent",
    color: "#3d3d3d",
    cursor: "pointer",
  };

  return (
    <div ref={pickerRef} style={{ position: "relative", width: "100%" }}>
      <button
        id={id}
        type="button"
        onClick={() => setOpen((current) => !current)}
        onFocus={onFocus}
        onBlur={onBlur}
        style={{
          background: "transparent",
          width: "100%",
          height: "30px",
          marginTop: "0.8rem",
          padding: "8px 0 5px 0",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.5rem",
          fontSize: "16px",
          color: "#3d3d3d",
          border: 0,
          outline: "none",
          cursor: "pointer",
          fontFamily: "inherit",
        }}
      >
        <span
          style={{
            color: value ? "#3d3d3d" : "#afb4c0",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {value ? formatDisplayDate(value) : ""}
        </span>
        <CalendarDays size={18} style={{ color: "#afb4c0", flexShrink: 0 }} />
      </button>

      {open && (
        <div
          style={{
            position: "absolute",
            top: "100%",
            left: 0,
            zIndex: 30,
            marginTop: "0.25rem",
            width: "16.5rem",
            background: "#ffffff",
            border: "1px solid #e3e3e3",
            borderRadius: "0.75rem",
            boxShadow: "0 8px 24px rgba(0, 0, 0, 0.1)",
            padding: "0.75rem",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "0.5rem",
            }}
          >
            <button
              type="button"
              aria-label={view === "days" ? "Previous month" : "Previous year"}
              onClick={() => (view === "days" ? shiftMonth(-1) : shiftYear(-1))}
              style={navButtonStyle}
            >
              <ChevronLeft size={16} />
            </button>
            {view === "days" ? (
              <button
                type="button"
                onClick={() => setView("months")}
                style={labelButtonStyle}
              >
                {MONTHS[month]} {year}
              </button>
            ) : (
              <span style={{ fontSize: "12px", fontWeight: 600, color: "#3d3d3d" }}>
                {year}
              </span>
            )}
            <button
              type="button"
              aria-label={view === "days" ? "Next month" : "Next year"}
              onClick={() => (view === "days" ? shiftMonth(1) : shiftYear(1))}
              style={navButtonStyle}
            >
              <ChevronRight size={16} />
            </button>
          </div>

          {view === "months" ? (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, 1fr)",
                gap: "4px",
              }}
            >
              {MONTHS.map((monthName, index) => (
                <button
                  key={monthName}
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    setViewDate(new Date(year, index, 1));
                    setView("days");
                  }}
                  style={{
                    padding: "0.45rem 0",
                    border: "none",
                    borderRadius: "0.45rem",
                    fontSize: "11px",
                    cursor: "pointer",
                    fontFamily: "inherit",
                    background: index === month ? "#F58220" : "transparent",
                    color: index === month ? "#ffffff" : "#3d3d3d",
                    fontWeight: index === month ? 600 : 400,
                  }}
                >
                  {monthName.slice(0, 3)}
                </button>
              ))}
            </div>
          ) : (
            <>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(7, 1fr)",
              gap: "2px",
              marginBottom: "2px",
            }}
          >
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                style={{
                  textAlign: "center",
                  fontSize: "10px",
                  color: "#9aa0ae",
                  padding: "2px 0",
                }}
              >
                {day}
              </div>
            ))}
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(7, 1fr)",
              gap: "2px",
            }}
          >
            {cells.map((day, index) => {
              if (day === null) return <div key={`blank-${index}`} />;
              const iso = toISODate(new Date(year, month, day));
              const isFuture = new Date(year, month, day).getTime() > todayTime;
              const isSelected = value === iso;
              const isToday = iso === todayISO;
              return (
                <button
                  key={iso}
                  type="button"
                  disabled={isFuture}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => selectDay(day)}
                  style={{
                    height: "1.9rem",
                    border: "none",
                    borderRadius: "0.45rem",
                    fontSize: "12px",
                    cursor: isFuture ? "default" : "pointer",
                    background: isSelected ? "#F58220" : "transparent",
                    color: isSelected ? "#ffffff" : isFuture ? "#d5d8de" : "#3d3d3d",
                    fontWeight: isSelected || isToday ? 600 : 400,
                    boxShadow: isToday && !isSelected ? "inset 0 0 0 1px #F58220" : "none",
                  }}
                >
                  {day}
                </button>
              );
            })}
          </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Reusable floating-label field.                                      */
/* Defined OUTSIDE Register so it isn't remounted on every render      */
/* (which would make inputs lose focus while typing).                  */
/* ------------------------------------------------------------------ */
const Field = ({ name, label, type = "text", options = [], value, onChange, onBlur, error, scan: showScan }) => {
  const id = useId();
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);

  const handleBlur = () => {
    setFocused(false);
    onBlur?.();
  };

  const isPassword = type === "password";
  const isSelect = type === "select";
  const isDate = type === "date";
  const floated = focused || open || Boolean(value);
  const iconStyle = { opacity: focused || open ? 1 : 0.5 };

  useEffect(() => {
    if (!open || !isSelect) return;
    const onPointerDown = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);
  const controlProps = {
    id,
    name,
    value,
    onChange,
    onFocus: () => setFocused(true),
    onBlur: handleBlur,
    autoComplete: "off",
    style: {
      background: "transparent",
      width: "100%",
      height: "30px",
      marginTop: "0.8rem",
      padding: "8px 0 5px 0",
      fontSize: "16px",
      color: "#3d3d3d",
      border: 0,
      outline: "none",
    },
  };

  return (
    <>
    <div
      className="input-container"
      style={{
        border: focused
          ? "1px solid #000000"
          : error
            ? "1px solid #ef4444"
            : undefined,
      }}
    >
      {isSelect ? (
        <div ref={dropdownRef} style={{ position: "relative", width: "100%" }}>
          <button
            id={id}
            type="button"
            onClick={() => setOpen((current) => !current)}
            onFocus={() => setFocused(true)}
            onBlur={handleBlur}
            style={{
              ...controlProps.style,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              paddingRight: "2rem",
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            <span style={{ color: value ? "#3d3d3d" : "#afb4c0" }}>
              {options.find((option) => option.value === value)?.label ?? ""}
            </span>
          </button>

          {open && (
            <ul
              style={{
                position: "absolute",
                top: "100%",
                left: 0,
                right: 0,
                marginTop: "0.25rem",
                marginBottom: 0,
                padding: "0.25rem 0",
                listStyle: "none",
                background: "#ffffff",
                border: "1px solid #e3e3e3",
                borderRadius: "0.5rem",
                boxShadow: "0 8px 24px rgba(0, 0, 0, 0.1)",
                zIndex: 20,
                maxHeight: "220px",
                overflowY: "auto",
              }}
            >
              {options.map((option) => (
                <li key={option.value}>
                  <button
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      onChange({ target: { name, value: option.value } });
                      setOpen(false);
                    }}
                    style={{
                      display: "block",
                      width: "100%",
                      padding: "0.55rem 1rem",
                      border: "none",
                      background:
                        option.value === value ? "#fff3ea" : "transparent",
                      color: "#3d3d3d",
                      fontSize: "14px",
                      textAlign: "left",
                      cursor: "pointer",
                      fontFamily: "inherit",
                    }}
                  >
                    {option.label}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : isDate ? (
        <DatePickerControl
          id={id}
          name={name}
          value={value}
          onChange={onChange}
          onFocus={() => setFocused(true)}
          onBlur={handleBlur}
          onOpenChange={setOpen}
        />
      ) : (
        <input
          {...controlProps}
          type={isPassword && visible ? "text" : type}
          autoComplete={isPassword ? "new-password" : "off"}
        />
      )}

      {isSelect && (
        <ChevronDown
          size={18}
          className="absolute pointer-events-none"
          style={{
            ...iconStyle,
            right: showScan ? "2.5rem" : "1rem",
            top: "50%",
            transform: `translateY(-60%) rotate(${open ? 180 : 0}deg)`,
            transition: "transform 0.2s ease",
            color: "#afb4c0",
          }}
        />
      )}

      <label
        htmlFor={id}
        style={{
          position: "absolute",
          left: "1rem",
          top: floated ? "0.2rem" : "25%",
          fontSize: floated ? "10px" : "16px",
          color: "#afb4c0",
          pointerEvents: "none",
          transition: "all 0.5s ease-in-out",
        }}
      >
        {label}
      </label>

      {showScan && (
        <img
          src={scan}
          alt=""
          className="w-[20px] absolute right-[1rem] cursor-pointer"
          style={iconStyle}
        />
      )}

      {isPassword &&
        (visible ? (
          <PiEye
            className="w-[20px] absolute right-[1rem] cursor-pointer z-[0]"
            style={iconStyle}
            onClick={() => setVisible(false)}
          />
        ) : (
          <PiEyeSlash
            className="w-[20px] absolute right-[1rem] cursor-pointer z-[0]"
            style={iconStyle}
            onClick={() => setVisible(true)}
          />
        ))}
    </div>
    {error && (
      <p style={{ margin: "-18px 0 18px", fontSize: "11px", color: "#ef4444" }}>
        {error}
      </p>
    )}
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
const Register = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const formatMessage = (msg) =>
    typeof msg === "string" ? msg : msg ? JSON.stringify(msg) : "";

  const formik = useFormik({
    initialValues: {
      LastName: location.state?.details?.lastName ?? "",
      FirstName: location.state?.details?.firstName ?? "",
      OtherName: location.state?.details?.middleName ?? "",
      Dob: location.state?.details?.dateOfBirth ?? "",
      Email: location.state?.email ?? "", // single email key (no more duplicate in payload)
      password: location.state?.password ?? "",
      confirmPassword: location.state?.confirmPassword ?? "",
      Gender: location.state?.details?.gender ?? "",
      PhoneNumber: location.state?.details?.phoneNumber ?? "",
    },
    validationSchema,
    onSubmit: async (values) => {
      try {
        const response = await fetch(
          `${import.meta.env.VITE_BASE_URL}account/register`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify(values),
          }
        );
        const server = await response.json();

        if (server?.Success) {
          toast.success("", {
            description: formatMessage(server?.Message),
            style: { color: "green" },
          });
          navigate("/login");
        } else {
          toast.error("error", {
            description: formatMessage(server?.Message),
            style: { color: "red" },
          });
        }
      } catch (err) {
        console.error(err);
        toast.error("error", {
          description: "Something went wrong. Please try again.",
          style: { color: "red" },
        });
      }
    },
  });

  /* The form is built once and used in both the desktop and mobile layouts. */
  const renderForm = ({ compact = false } = {}) => (
    <form className="mt-[1.5rem]" onSubmit={formik.handleSubmit}>
      {FIELDS.map((field) => (
        <Field
          key={field.name}
          {...field}
          value={formik.values[field.name]}
          onChange={formik.handleChange}
          onBlur={() => formik.setFieldTouched(field.name, true)}
          error={
            formik.touched[field.name] ? formik.errors[field.name] : undefined
          }
        />
      ))}

      <div className="flex items-center gap-[0.2rem] mt-[1rem]">
        <Checkbox
          sx={{
            color: orange[800],
            "&.Mui-checked": { color: orange[600] },
          }}
          inputProps={{ "aria-label": "controlled" }}
        />
        <p className={compact ? "text-[.7rem] text-[#090A0B]" : "text-[.9rem] text-[#090A0B]"}>
          Save your Login Details for future attempts
        </p>
      </div>

      <Button
        type="submit"
        disabled={formik.isSubmitting}
        text={
          formik.isSubmitting ? (
            <TailSpin
              height="30"
              width="30"
              color="#ffffff"
              ariaLabel="tail-spin-loading"
              radius="1"
              wrapperStyle={{}}
              wrapperClass=""
              visible={true}
            />
          ) : (
            "Continue"
          )
        }
        background="#F58220"
        style={{
          marginTop: "3rem",
          borderRadius: "1rem",
          fontFamily: "GeneralSans-SemiBold",
        }}
        height="60px"
      />

      {compact && (
        <p className="text-center mt-[0.8rem] text-[0.8rem]">
          Have an account?{" "}
          <Link to="/login">
            <span className="font-generalsans-semiBold text-accent1">
              Login here.
            </span>
          </Link>
        </p>
      )}
    </form>
  );

  return (
    <div className="py-[9rem] mb-[20rem] sm:px-[1.5rem] sm:mb-[1rem] sm:py-0 sm:pt-[9rem]">
      {/* ---------- Desktop ---------- */}
      <div className="bg-accent1 h-[26rem] max-h-[26rem] relative px-[8rem] md:px-[2rem] sm:hidden">
        <img
          src={line1}
          alt=""
          className="absolute left-0 opacity-[.7] h-[26rem]"
        />
        <img
          src={line2}
          alt=""
          className="absolute right-0 opacity-[.7] h-[26rem]"
        />
        <img
          src={line3}
          alt=""
          className="absolute right-0 bottom-0 opacity-[.7] h-[60%]"
        />

        <div className="flex flex-col justify-center h-[100%] w-full max-w-[1440px] mx-auto">
          <p className="text-white font-generalsans-regular mb-[1rem]">
            Create 
          </p>
          <h2 className="text-[2.5rem] leading-tight text-white font-roboto md:text-[2rem] min-16:text-[4rem]">
            Payarena Payment <br /> Account
          </h2>
        </div>

        <div
          style={{ height: "130%", overflow: "scroll" }}
          className="bg-white absolute top-0 right-[8rem] py-[6rem] px-[3rem] border-b border-l border-r border-[#E3E3E3] rounded-b-[1rem] md:right-2 min-16:right-[20rem] min-imac:right-[46rem]"
        >
          <h2 className="text-[1.6rem] leading-tight font-roboto-regular text-[#090A0B]">
            Create  <br /> Login Credential
          </h2>
          <p className="mt-[1rem] text-[#767E93]">
            Please enter your credential to log into your <br /> account.
          </p>
          {renderForm()}
        </div>
      </div>

      {/* ---------- Mobile ---------- */}
      <div className="hidden sm:block bg-white right-[8rem] py-[1rem] px-[1rem] border border-[#E3E3E3] rounded-[1rem]">
        <h2 className="text-[1.3rem] leading-tight font-roboto-regular text-[#090A0B]">
          Create your Login Credential
        </h2>
        <p className="mt-[1rem] text-[#767E93] text-[0.8rem]">
          Please enter your credential to log into your account.
        </p>
        {renderForm({ compact: true })}
      </div>
    </div>
  );
};

export default Register;