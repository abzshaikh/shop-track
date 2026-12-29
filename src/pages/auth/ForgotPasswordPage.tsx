import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link as RouterLink } from "react-router-dom";
import { Alert, Box, Link, TextField } from "@mui/material";
import AuthLayout from "./AuthLayout";
import BusyButton from "../../components/common/BusyButton";
import { useAuth } from "../../contexts/AuthContext";
import { getFriendlyErrorMessage } from "../../lib/errors";

const schema = z.object({
  email: z.string().trim().min(1, "Enter your email address.").email("Enter an email like name@example.com."),
});
type FormValues = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const { resetPassword } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), mode: "onTouched", defaultValues: { email: "" } });

  const onSubmit = async (values: FormValues) => {
    setError(null);
    try {
      await resetPassword(values.email);
      setSent(true);
    } catch (e) {
      setError(getFriendlyErrorMessage(e, "We couldn't send the email. Check your connection and try again."));
    }
  };

  return (
    <AuthLayout title="Reset your password" subtitle="We'll email you a link to choose a new one.">
      {sent ? (
        <Box sx={{ display: "grid", gap: 2 }}>
          <Alert severity="success">
            If that email has an account, a reset link is on its way. Check your inbox and spam folder.
          </Alert>
          <Link component={RouterLink} to="/login" sx={{ py: 1.25, textAlign: "center" }}>
            Go back to log in
          </Link>
        </Box>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <Box sx={{ display: "grid", gap: 2 }}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField
              label="Email"
            required
            placeholder="name@example.com"
              type="email"
              fullWidth
              autoComplete="email"
              {...register("email")}
              error={!!errors.email}
              helperText={errors.email?.message}
            />
            <BusyButton type="submit" size="large" busy={isSubmitting} busyLabel="Sending…">
            Send reset link
          </BusyButton>
            <Link component={RouterLink} to="/login" sx={{ py: 1.25, textAlign: "center" }}>
              Go back to log in
            </Link>
          </Box>
        </form>
      )}
    </AuthLayout>
  );
}
