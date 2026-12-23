import React, { useEffect, useRef, useState } from "react";
import defaultPic from "../assets/images/defaultPic.png";
import { updatePhoto } from "../store/services/auth/forgotPassword";
import authFetch from "../helpers/authFetch";
import { useProfile } from "../context/ProfileProvider";
import { toast } from "sonner";
import { X } from "lucide-react";

const PROFILE_UPDATE_PATH = "/auth/profile";

const parseDate = (dateStr) => {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().split("T")[0];
};

export default function ProfileSettingsModal({ modal, closeModal }) {
  const [error, setError] = useState();
  const [loading, setLoading] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [middleName, setMiddleName] = useState("");
  const [dob, setDob] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [gender, setGender] = useState("");
  const [previewImage, setPreviewImage] = useState(null);
  const [file, setFile] = useState(null);
  const fileInputRef = useRef(null);
  const { setProfileFirstName, setProfileLastName, setProfilePic } = useProfile();

  const applyProfile = (data, fallback) => {
    setFirstName(data?.first_name || fallback.FirstName || "");
    setLastName(data?.last_name || fallback.Surname || fallback.LastName || "");
    setMiddleName(data?.middle_name || "");
    setDob(parseDate(data?.dob) || parseDate(fallback.BirthDate));
    setAddress(data?.street_address || fallback.Address || "");
    setCity(data?.city || "");
    setState(data?.state || "");
    setGender(data?.gender || fallback.Gender || "");
  };

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("userDetails") || "{}") || {};
    applyProfile(null, storedUser);

    (async () => {
      try {
        const res = await authFetch("/auth/me", {
          method: "GET",
          headers: { Accept: "application/json" },
        });
        if (res.ok) {
          const json = await res.json();
          applyProfile(json?.data || json, storedUser);
        }
      } catch (err) {
        console.error("[ProfileSettings] /auth/me failed:", err);
      }
    })();
  }, []);

  const handleImageChange = (e) => {
    const selected = e.target.files[0];
    setFile(selected);
    if (selected) {
      const reader = new FileReader();
      reader.onload = async () => {
        setPreviewImage(reader.result);
        try {
          const formData = new FormData();
          formData.append("file", selected);
          const response = await updatePhoto(formData);
          setProfilePic(response.Data);
          toast.success("Profile photo updated.");
        } catch (error) {
          console.error("Upload failed:", error);
          toast.error("Failed to upload photo.");
        }
      };
      reader.readAsDataURL(selected);
    }
  };

  const handleImageClick = () => {
    fileInputRef.current?.click();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const payload = {
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      middle_name: middleName.trim(),
      gender: gender || "male",
      dob,
      street_address: address.trim(),
      city: city.trim(),
      state: state.trim(),
    };

    try {
      const res = await authFetch(PROFILE_UPDATE_PATH, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        const message = data?.message || data?.detail || data?.error || "Failed to update profile.";
        setError(message);
        toast.error(message);
        return;
      }

      const oldDetails = JSON.parse(localStorage.getItem("userDetails")) || {};
      const merged = {
        ...oldDetails,
        FirstName: payload.first_name,
        LastName: payload.last_name,
        Surname: payload.last_name,
        BirthDate: payload.dob,
        Address: payload.street_address,
        Gender: payload.gender,
      };
      localStorage.setItem("userDetails", JSON.stringify(merged));
      setProfileFirstName(payload.first_name);
      setProfileLastName(payload.last_name);
      toast.success(data?.message || "Profile updated successfully.");
      closeModal?.();
    } catch (err) {
      console.error("[ProfileSettings] update failed:", err);
      const message = "Unable to update profile. Please try again.";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "auto";
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black bg-opacity-50">
      <div className="absolute right-0 flex min-h-screen w-full max-w-md flex-col bg-white p-6 sm:p-10">
        {/* Close Icon */}
        <button
          onClick={closeModal}
          className="ml-auto rounded-lg p-1.5 text-[#8a817b] transition-colors hover:bg-[#f6f3ee] hover:text-[#1a1210]"
          aria-label="Close"
        >
          <X size={20} />
        </button>

        <div>
          <p className="text-2xl font-semibold text-[#1a1210]">Update Profile</p>
          <p className="mt-1 text-[14px] text-[#8a817b]">
            Provide the required info below to update your profile
          </p>
          <div className="mt-4 w-24 border-b border-[#F58220]"></div>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-5">
          <input
            type="file"
            id="upload"
            name="upload"
            accept="image/*"
            className="hidden"
            ref={fileInputRef}
            onChange={handleImageChange}
          />

          <div
            className="relative flex h-36 w-36 cursor-pointer flex-col items-center justify-center"
            onClick={handleImageClick}
          >
            {previewImage ? (
              <img
                src={previewImage}
                alt="Preview"
                className="h-28 w-28 rounded-full object-cover"
              />
            ) : (
              <div className="relative flex h-28 w-28 items-center justify-center rounded-full bg-[#f6f3ee]">
                <img
                  src={defaultPic}
                  alt="preview"
                  className="h-10 w-10 object-contain"
                />
              </div>
            )}
            <p className="mt-2 w-40 text-center text-[11px] leading-snug text-[#8a817b]">
              Tap to change photo
            </p>
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-[12.5px] font-medium text-red-600">
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-[13px] font-medium text-[#1a1210]">First Name</label>
              <input
                placeholder="Enter First Name"
                type="text"
                required
                className="mt-1.5 w-full rounded-xl border border-[#e8e3dc] px-4 py-3 text-sm outline-none transition focus:border-[#F58220] focus:ring-2 focus:ring-[#F58220]/15"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
            </div>

            <div>
              <label className="text-[13px] font-medium text-[#1a1210]">Last Name</label>
              <input
                placeholder="Enter Last Name"
                type="text"
                required
                className="mt-1.5 w-full rounded-xl border border-[#e8e3dc] px-4 py-3 text-sm outline-none transition focus:border-[#F58220] focus:ring-2 focus:ring-[#F58220]/15"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="text-[13px] font-medium text-[#1a1210]">Middle Name</label>
            <input
              placeholder="Enter Middle Name (optional)"
              type="text"
              className="mt-1.5 w-full rounded-xl border border-[#e8e3dc] px-4 py-3 text-sm outline-none transition focus:border-[#F58220] focus:ring-2 focus:ring-[#F58220]/15"
              value={middleName}
              onChange={(e) => setMiddleName(e.target.value)}
            />
          </div>

          {/* Date Of Birth */}
          <div>
            <label className="text-[13px] font-medium text-[#1a1210]">Date of Birth</label>
            <input
              type="date"
              className="mt-1.5 w-full rounded-xl border border-[#e8e3dc] px-4 py-3 text-sm outline-none transition focus:border-[#F58220] focus:ring-2 focus:ring-[#F58220]/15"
              value={dob}
              onChange={(e) => setDob(e.target.value)}
            />
          </div>

          {/* Address */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="text-[13px] font-medium text-[#1a1210]">Street Address</label>
              <input
                placeholder="Enter Address"
                type="text"
                className="mt-1.5 w-full rounded-xl border border-[#e8e3dc] px-4 py-3 text-sm outline-none transition focus:border-[#F58220] focus:ring-2 focus:ring-[#F58220]/15"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>
            <div>
              <label className="text-[13px] font-medium text-[#1a1210]">City</label>
              <input
                placeholder="City"
                type="text"
                className="mt-1.5 w-full rounded-xl border border-[#e8e3dc] px-4 py-3 text-sm outline-none transition focus:border-[#F58220] focus:ring-2 focus:ring-[#F58220]/15"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            </div>
            <div>
              <label className="text-[13px] font-medium text-[#1a1210]">State</label>
              <input
                placeholder="State"
                type="text"
                className="mt-1.5 w-full rounded-xl border border-[#e8e3dc] px-4 py-3 text-sm outline-none transition focus:border-[#F58220] focus:ring-2 focus:ring-[#F58220]/15"
                value={state}
                onChange={(e) => setState(e.target.value)}
              />
            </div>
          </div>

          {/* Gender */}
          <div>
            <label className="text-[13px] font-medium text-[#1a1210]">Gender</label>
            <select
              id="gender"
              name="gender"
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#e8e3dc] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#F58220] focus:ring-2 focus:ring-[#F58220]/15"
            >
              <option value="">Select gender</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="mt-2 w-full rounded-xl bg-[#F58220] py-3.5 text-[14px] font-semibold text-white transition hover:bg-[#e05f00] disabled:opacity-60"
          >
            {loading ? "Updating..." : "UPDATE PROFILE"}
          </button>
        </form>
      </div>
    </div>
  );
}
