import React, { useState } from "react";
import { ArrowLeft, KeyRound, Lock } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { authService } from "@/services/auth.service";
import { useToast } from "@/context/ToastContext";
import { AuthLayout } from "@/components/AuthLayout";
import { CommonInput } from "@/components/ui";
import { COMMON_UI } from "@/theme/tokens";

type ResetFields = {
  token: string;
  password: string;
  confirmPassword: string;
};

export const ResetPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState<ResetFields>({
    token: searchParams.get("token") || "",
    password: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState<Partial<Record<keyof ResetFields, string>>>({});
  const [loading, setLoading] = useState(false);

  const handleChange = (field: keyof ResetFields, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const getPasswordStrength = (pwd: string) => {
    let score = 0;
    if (pwd.length >= 6) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;
    return score;
  };

  const validate = () => {
    const newErrors: Partial<Record<keyof ResetFields, string>> = {};
    if (!form.token.trim()) newErrors.token = "Reset token is required.";
    else if (form.token.trim().length < 16) newErrors.token = "Invalid reset token format.";
    if (!form.password) newErrors.password = "New password is required.";
    else if (form.password.length < 6) newErrors.password = "Password must be at least 6 characters.";
    if (!form.confirmPassword) newErrors.confirmPassword = "Please confirm your new password.";
    else if (form.password !== form.confirmPassword) newErrors.confirmPassword = "Passwords do not match.";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await authService.resetPassword(form.token.trim(), form.password);
      toast.success("Password reset completed! Please sign in with your new password.");
      navigate("/login", { replace: true });
    } catch (err: any) {
      const msg = err.response?.data?.message || "Reset token is invalid or expired";
      if (msg.toLowerCase().includes("token")) setErrors((prev) => ({ ...prev, token: msg }));
      else toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const pwdStrength = getPasswordStrength(form.password);

  return (
    <AuthLayout
      title="Reset Password"
      subtitle="Paste the reset token from your email and choose a new password"
      footer={
        <div className="flex items-center justify-center gap-4">
          <Link to="/forgot-password" className="font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline">
            Resend Token
          </Link>
          <span className="text-[var(--border-color)]">•</span>
          <Link to="/login" className="inline-flex items-center gap-1.5 font-bold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline">
            <ArrowLeft size={14} />
            <span>Back to Sign In</span>
          </Link>
        </div>
      }
    >
      <form onSubmit={handleSubmit} noValidate autoComplete="off" className="flex flex-col gap-4">
        <CommonInput
          label="Email Reset Token"
          required
          value={form.token}
          onChange={(e) => handleChange("token", e.target.value)}
          placeholder="Paste token from email..."
          leftIcon={<KeyRound size={15} />}
          error={errors.token}
          className="font-mono text-xs"
        />

        <div>
          <CommonInput
            label="New Password"
            required
            type="password"
            value={form.password}
            onChange={(e) => handleChange("password", e.target.value)}
            placeholder="Minimum 6 characters"
            leftIcon={<Lock size={15} />}
            error={errors.password}
          />
          {form.password && (
            <div className="grid grid-cols-4 gap-1.5 mt-2">
              {[1, 2, 3, 4].map((lvl) => (
                <div key={lvl} className={`h-1 rounded-full transition-all ${pwdStrength >= lvl ? "bg-[#2563EB]" : "bg-[var(--border-color)]"}`} />
              ))}
            </div>
          )}
        </div>

        <CommonInput
          label="Confirm New Password"
          required
          type="password"
          value={form.confirmPassword}
          onChange={(e) => handleChange("confirmPassword", e.target.value)}
          placeholder="Re-enter new password"
          leftIcon={<Lock size={15} />}
          error={errors.confirmPassword}
        />

        <button type="submit" disabled={loading} className={`${COMMON_UI.pillBtnPrimary} w-full py-3 text-sm mt-1`}>
          <span>{loading ? "Resetting..." : "Update Password"}</span>
        </button>
      </form>
    </AuthLayout>
  );
};
