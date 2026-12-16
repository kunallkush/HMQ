import React, { useState } from "react";
import { ArrowRight, Lock, Mail } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { AuthLayout } from "@/components/AuthLayout";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { CommonInput } from "@/components/ui";
import { COMMON_UI } from "@/theme/tokens";

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const toast = useToast();
  const [email, setEmail] = useState("admin@hmqshoes.com");
  const [password, setPassword] = useState("Admin@12345");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      toast.success("Welcome to HMQ Shoes Venture ERP");
      navigate("/");
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Invalid credentials");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="HMQ"
      subtitle="Sign in to access Sole Manufacturing, Raw Material Ledger, Floor Job Cards, and Dispatch."
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <CommonInput
          label="Work Email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          leftIcon={<Mail size={15} />}
          placeholder="admin@hmqshoes.com"
        />
        <CommonInput
          label="Password"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          leftIcon={<Lock size={15} />}
          placeholder="••••••••"
        />
        <button type="submit" disabled={submitting} className={`${COMMON_UI.pillBtnPrimary} w-full py-3 mt-1`}>
          <span>{submitting ? "Signing in..." : "Sign in to Factory ERP"}</span>
          <ArrowRight size={15} />
        </button>
      </form>
    </AuthLayout>
  );
};
