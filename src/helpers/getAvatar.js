import defaultProfile from "../assets/images/profilePicture.png";
import maleAvatar from "../assets/icons/dashboardIIcons/gendermale.webp";
import femaleAvatar from "../assets/icons/dashboardIIcons/genderfemale.jpg";

/**
 * Returns the correct avatar image based on gender and optional profile photo.
 * @param {string} gender - "male" | "female" (case-insensitive)
 * @param {string} [profilePhoto] - URL of an uploaded profile photo (takes priority)
 * @returns {string} image src
 */
export function getAvatar(gender, profilePhoto) {
  if (profilePhoto) return profilePhoto;
  const g = (gender || "").toLowerCase();
  if (g === "male") return maleAvatar;
  if (g === "female") return femaleAvatar;
  return defaultProfile;
}

