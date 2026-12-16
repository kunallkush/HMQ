import React, { useState } from "react";
import { ArrowRight, Lock, Mail, Phone, User } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { AuthLayout } from "@/components/AuthLayout";
import { CommonInput } from "@/components/ui";
import { COMMON_UI } from "@/theme/tokens";

type FormFields = {
  fullName: string;
  email: string;
  phoneNumber: string;
  password: string;
  confirmPassword: string;
};

export const RegisterPage: React.FC = () => {
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState<FormFields>({
    fullName: "",
    email: "",
    phoneNumber: "",
    password: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState<Partial<Record<keyof FormFields, string>>>({});
  const [loading, setLoading] = useState(false);

  const handleChange = (field: keyof FormFields, value: string) => {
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
    const newErrors: Partial<Record<keyof FormFields, string>> = {};
    if (!form.fullName.trim()) newErrors.fullName = "Full name is required.";
    else if (form.fullName.trim().length < 2) newErrors.fullName = "Full name must be at least 2 characters.";
    if (!form.email.trim()) newErrors.email = "Email address is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) newErrors.email = "Please enter a valid email address.";
    if (form.phoneNumber.trim() && !/^[0-9+\s-]{8,15}$/.test(form.phoneNumber.trim())) newErrors.phoneNumber = "Enter a valid mobile number (8–15 digits).";
    if (!form.password) newErrors.password = "Password is required.";
    else if (form.password.length < 6) newErrors.password = "Password must be at least 6 characters.";
    if (!form.confirmPassword) newErrors.confirmPassword = "Confirm password is required.";
    else if (form.password !== form.confirmPassword) newErrors.confirmPassword = "Passwords do not match.";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await api.post("/auth/register", {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phoneNumber: form.phoneNumber.trim() || undefined,
        password: form.password,
      });
      toast.success("Account registered successfully! Please sign in.");
      navigate("/login");
    } catch (err: any) {
      const serverMsg = err.response?.data?.message;
      if (err.response?.status === 404) {
        toast.info("Self-registration is disabled. Ask Admin/Owner to add you via Employees & Access.");
      } else if (serverMsg?.toLowerCase().includes("email")) {
        setErrors((prev) => ({ ...prev, email: serverMsg }));
      } else {
        toast.error(serverMsg || "Registration failed.");
      }
    } finally {
      setLoading(false);
    }
  };

  const pwdStrength = getPasswordStrength(form.password);

  return (
    <AuthLayout
      title="Create ERP Account"
      subtitle="Register a new operator profile for HMQ Shoes Venture ERP"
      footer={
        <span>
          Already have an account?{" "}
          <Link to="/login" className="font-bold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline">
            Sign In
          </Link>
        </span>
      }
    >
      <form onSubmit={handleSubmit} noValidate autoComplete="off" className="flex flex-col gap-3.5">
        <CommonInput
          label="Full Name"
          required
          value={form.fullName}
          onChange={(e) => handleChange("fullName", e.target.value)}
          placeholder="Enter full name"
          leftIcon={<User size={15} />}
          error={errors.fullName}
        />
        <CommonInput
          label="Email Address"
          required
          type="email"
          value={form.email}
          onChange={(e) => handleChange("email", e.target.value)}
          placeholder="operator@hmqshoes.com"
          leftIcon={<Mail size={15} />}
          error={errors.email}
        />
        <CommonInput
          label="Mobile Number"
          value={form.phoneNumber}
          onChange={(e) => handleChange("phoneNumber", e.target.value)}
          placeholder="e.g. 9876543210"
          leftIcon={<Phone size={15} />}
          error={errors.phoneNumber}
        />
        <div>
          <CommonInput
            label="Password"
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
          label="Confirm Password"
          required
          type="password"
          value={form.confirmPassword}
          onChange={(e) => handleChange("confirmPassword", e.target.value)}
          placeholder="Re-enter password"
          leftIcon={<Lock size={15} />}
          error={errors.confirmPassword}
        />
        <button type="submit" disabled={loading} className={`${COMMON_UI.pillBtnPrimary} w-full py-3 text-sm mt-2`}>
          <span>{loading ? "Submitting..." : "Create Account"}</span>
          <ArrowRight size={16} />
        </button>
      </form>
    </AuthLayout>
  );
};
