import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link as RouterLink } from "react-router-dom";
import { Alert, Button, Link, TextField } from "@mui/material";
import Stack from "../../components/common/Stack";
import AuthLayout from "./AuthLayout";
import { useAuth } from "../../contexts/AuthContext";
import { getFriendlyErrorMessage } from "../../lib/errors";

const schema = z.object({
  email: z.string().min(1, "Email is required").email("Enter a valid email address"),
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
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { email: "" } });

  const onSubmit = async (values: FormValues) => {
    setError(null);
    try {
      await resetPassword(values.email);
      setSent(true);
    } catch (e) {
      setError(getFriendlyErrorMessage(e, "Unable to send reset email."));
    }
  };

  return (
    <AuthLayout title="Reset your password" subtitle="We'll email you a link to reset your password">
      {sent ? (
        <Stack spacing={2}>
          <Alert severity="success">
            If an account exists for that email, a password reset link is on its way. Check your inbox.
          </Alert>
          <Link component={RouterLink} to="/login" variant="body2" textAlign="center">
            Back to login
          </Link>
        </Stack>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <Stack spacing={2}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField
              label="Email"
              type="email"
              fullWidth
              autoComplete="email"
              {...register("email")}
              error={!!errors.email}
              helperText={errors.email?.message}
            />
            <Button type="submit" variant="contained" size="large" disabled={isSubmitting}>
              {isSubmitting ? "Sending…" : "Send Reset Link"}
            </Button>
            <Link component={RouterLink} to="/login" variant="body2" textAlign="center">
              Back to login
            </Link>
          </Stack>
        </form>
      )}
    </AuthLayout>
  );
}
