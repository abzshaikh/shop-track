import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link as RouterLink, useLocation, useNavigate } from "react-router-dom";
import { Alert, Box, Checkbox, FormControlLabel, Link, TextField } from "@mui/material";
import AuthLayout from "./AuthLayout";
import PasswordField from "../../components/common/PasswordField";
import BusyButton from "../../components/common/BusyButton";
import { useAuth } from "../../contexts/AuthContext";
import { getFriendlyErrorMessage } from "../../lib/errors";

const schema = z.object({
  email: z.string().trim().min(1, "Enter your email address.").email("Enter an email like name@example.com."),
  password: z.string().min(1, "Enter your password."),
  remember: z.boolean(),
});
type FormValues = z.infer<typeof schema>;

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema), mode: "onTouched",
    defaultValues: { email: "", password: "", remember: true },
  });

  const onSubmit = async (values: FormValues) => {
    setError(null);
    try {
      await login(values.email, values.password, values.remember);
      const from = (location.state as { from?: { pathname: string } })?.from?.pathname || "/";
      navigate(from, { replace: true });
    } catch (e) {
      setError(getFriendlyErrorMessage(e, "We couldn't log you in. Check your connection and try again."));
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to see your bills and add today's shopping.">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Box sx={{ display: "grid", gap: 2 }}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField
            label="Email"
            required
            placeholder="name@example.com"
            type="email"
            autoComplete="email"
            fullWidth
            {...register("email")}
            error={!!errors.email}
            helperText={errors.email?.message}
          />
          <PasswordField
            label="Password"
            required
            autoComplete="current-password"
            fullWidth
            {...register("password")}
            error={!!errors.password}
            helperText={errors.password?.message}
          />
          <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: 2 }}>
            <FormControlLabel control={<Checkbox defaultChecked {...register("remember")} />} label="Keep me logged in" />
            <Link component={RouterLink} to="/forgot-password" sx={{ py: 1.25 }}>
              Reset password
            </Link>
          </Box>
          <BusyButton type="submit" size="large" busy={isSubmitting} busyLabel="Logging in…">
            Log in
          </BusyButton>
          <Link component={RouterLink} to="/register" sx={{ py: 1.25, textAlign: "center" }}>
            Create an account
          </Link>
        </Box>
      </form>
    </AuthLayout>
  );
}
