import { useEffect, useRef, useState } from "react";
import { Camera, KeyRound, Save, Trash2, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import {
  authApi,
  extractErrorMessage,
  uploadApi,
} from "../services/api";
import { resolveAssetUrl } from "../utils/formatters";

export default function ProfilePage() {
  const { user, setUser, refreshProfile } = useAuth();
  const { showToast } = useToast();
  const fileInputRef = useRef(null);

  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [monthlyBudget, setMonthlyBudget] = useState(
    String(user?.monthlyBudget ?? 0),
  );
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setEmail(user.email || "");
      setMonthlyBudget(String(user.monthlyBudget ?? 0));
    }
  }, [user]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await authApi.updateProfile({
        name: name.trim(),
        email: email.trim(),
        currency: "USD",
        monthlyBudget: Number(monthlyBudget) || 0,
      });
      setUser(res.user);
      showToast("Profile settings saved");
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to update profile"), "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      showToast("New passwords do not match", "error");
      return;
    }
    if (newPassword.length < 6) {
      showToast("New password must be at least 6 characters", "error");
      return;
    }

    setSavingPassword(true);
    try {
      await authApi.changePassword({ currentPassword, newPassword });
      showToast("Password changed successfully");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to change password"), "error");
    } finally {
      setSavingPassword(false);
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showToast("Please select an image file", "error");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast("Image must be smaller than 2MB", "error");
      return;
    }

    setUploadingPhoto(true);
    try {
      await uploadApi.uploadProfilePicture(file);
      await refreshProfile();
      showToast("Profile picture updated");
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to upload photo"), "error");
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleRemovePhoto = async () => {
    setUploadingPhoto(true);
    try {
      await uploadApi.removeProfilePicture();
      await refreshProfile();
      showToast("Profile picture removed");
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to remove photo"), "error");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const avatarUrl = resolveAssetUrl(user?.profilePicture);
  const initials = (user?.name || "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-oliveink">
          Profile &amp; Settings
        </h2>
        <p className="mt-1 text-sm text-oliveink/65">
          Manage your account information, monthly spending target, and security
        </p>
      </div>

      {/* Avatar Card */}
      <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-oliveborder bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={user?.name}
              className="h-20 w-20 rounded-full object-cover ring-4 ring-limeglow"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-oliveink text-xl font-bold text-limeglow ring-4 ring-limeglow/70">
              {initials}
            </div>
          )}
          <div>
            <h3 className="text-lg font-bold text-oliveink">{user?.name}</h3>
            <p className="text-sm text-oliveink/65">{user?.email}</p>
            <span className="mt-1 inline-block rounded-full border border-oliveink/15 bg-limeglow px-2.5 py-0.5 text-xs font-semibold capitalize text-oliveink">
              {user?.role} account
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploadingPhoto}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-oliveborder bg-white px-4 py-2 text-sm font-semibold text-oliveink hover:bg-limeglow disabled:opacity-50"
          >
            <Camera className="h-4 w-4" />
            {uploadingPhoto ? "Uploading..." : "Upload Photo"}
          </button>
          {user?.profilePicture && (
            <button
              type="button"
              disabled={uploadingPhoto}
              onClick={handleRemovePhoto}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
              Remove
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Account Details */}
        <form
          onSubmit={handleProfileSave}
          className="space-y-4 rounded-2xl border border-oliveborder bg-white p-6 shadow-sm"
        >
          <div className="flex items-center gap-2 border-b border-oliveborder pb-3">
            <User className="h-5 w-5 text-oliveink" />
            <h3 className="text-base font-bold text-oliveink">Account Preferences</h3>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-oliveink">
              Full Name
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-oliveborder bg-white px-3.5 py-2.5 text-sm text-oliveink outline-none focus:border-oliveink focus:ring-2 focus:ring-limeglow"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-oliveink">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-oliveborder bg-white px-3.5 py-2.5 text-sm text-oliveink outline-none focus:border-oliveink focus:ring-2 focus:ring-limeglow"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-oliveink">
              Monthly Spending Target ($)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={monthlyBudget}
              onChange={(e) => setMonthlyBudget(e.target.value)}
              className="w-full rounded-xl border border-oliveborder bg-white px-3.5 py-2.5 text-sm text-oliveink outline-none focus:border-oliveink focus:ring-2 focus:ring-limeglow"
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 rounded-xl bg-oliveink px-5 py-2.5 text-sm font-semibold text-limeglow shadow-sm hover:bg-oliveink/90 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {savingProfile ? "Saving..." : "Save Changes"}
          </button>
        </form>

        {/* Password Change */}
        <form
          onSubmit={handlePasswordChange}
          className="space-y-4 rounded-2xl border border-oliveborder bg-white p-6 shadow-sm"
        >
          <div className="flex items-center gap-2 border-b border-oliveborder pb-3">
            <KeyRound className="h-5 w-5 text-oliveink" />
            <h3 className="text-base font-bold text-oliveink">Change Password</h3>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-oliveink">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-xl border border-oliveborder bg-white px-3.5 py-2.5 text-sm text-oliveink outline-none focus:border-oliveink focus:ring-2 focus:ring-limeglow"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-oliveink">
              New Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border border-oliveborder bg-white px-3.5 py-2.5 text-sm text-oliveink outline-none focus:border-oliveink focus:ring-2 focus:ring-limeglow"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-oliveink">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-xl border border-oliveborder bg-white px-3.5 py-2.5 text-sm text-oliveink outline-none focus:border-oliveink focus:ring-2 focus:ring-limeglow"
            />
          </div>

          <button
            type="submit"
            disabled={savingPassword}
            className="inline-flex items-center gap-2 rounded-xl border border-oliveink/20 bg-limeglow px-5 py-2.5 text-sm font-semibold text-oliveink shadow-sm hover:bg-limeglow/80 disabled:opacity-50"
          >
            <KeyRound className="h-4 w-4" />
            {savingPassword ? "Updating..." : "Update Password"}
          </button>
        </form>
      </div>
    </div>
  );
}
