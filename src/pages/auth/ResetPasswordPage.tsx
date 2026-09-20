import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link as RouterLink, useSearchParams } from "react-router-dom";
import { Alert, Button, Link, TextField } from "@mui/material";
import Stack from "../../components/common/Stack";
import { confirmPasswordReset, verifyPasswordResetCode } from "firebase/auth";
import { auth } from "../../firebase/config";
import AuthLayout from "./AuthLayout";
import { getFriendlyErrorMessage } from "../../lib/errors";

const schema = z
  .object({
    password: z
      .string()
      .min(6, "Password must be at least 6 characters")
      .regex(/[A-Za-z]/, "Password must include a letter")
      .regex(/[0-9]/, "Password must include a number"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });
type FormValues = z.infer<typeof schema>;

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const oobCode = searchParams.get("oobCode");
  const [status, setStatus] = useState<"checking" | "valid" | "invalid" | "done">("checking");
  const [email, setEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { password: "", confirmPassword: "" } });

  useEffect(() => {
    if (!oobCode) {
      setStatus("invalid");
      return;
    }
    verifyPasswordResetCode(auth, oobCode)
      .then((em) => {
        setEmail(em);
        setStatus("valid");
      })
      .catch(() => setStatus("invalid"));
  }, [oobCode]);

  const onSubmit = async (values: FormValues) => {
    if (!oobCode) return;
    setError(null);
    try {
      await confirmPasswordReset(auth, oobCode, values.password);
      setStatus("done");
    } catch (e) {
      setError(getFriendlyErrorMessage(e, "Unable to reset your password."));
    }
  };

  if (status === "checking") {
    return <AuthLayout title="Verifying link…">{null}</AuthLayout>;
  }

  if (status === "invalid") {
    return (
      <AuthLayout title="Link expired or invalid">
        <Stack spacing={2}>
          <Alert severity="error">This password reset link is invalid or has expired.</Alert>
          <Link component={RouterLink} to="/forgot-password" variant="body2" textAlign="center">
            Request a new link
          </Link>
        </Stack>
      </AuthLayout>
    );
  }

  if (status === "done") {
    return (
      <AuthLayout title="Password updated">
        <Stack spacing={2}>
          <Alert severity="success">Your password has been reset. You can now log in.</Alert>
          <Link component={RouterLink} to="/login" variant="body2" textAlign="center">
            Go to login
          </Link>
        </Stack>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Set a new password" subtitle={email ? `Resetting password for ${email}` : undefined}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack spacing={2}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField
            label="New password"
            type="password"
            fullWidth
            {...register("password")}
            error={!!errors.password}
            helperText={errors.password?.message}
          />
          <TextField
            label="Confirm new password"
            type="password"
            fullWidth
            {...register("confirmPassword")}
            error={!!errors.confirmPassword}
            helperText={errors.confirmPassword?.message}
          />
          <Button type="submit" variant="contained" size="large" disabled={isSubmitting}>
            {isSubmitting ? "Updating…" : "Update Password"}
          </Button>
        </Stack>
      </form>
    </AuthLayout>
  );
}
