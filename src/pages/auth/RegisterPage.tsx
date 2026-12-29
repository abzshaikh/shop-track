import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import { Alert, Box, Link, TextField } from "@mui/material";
import { passwordRule } from "./passwordRule";
import AuthLayout from "./AuthLayout";
import PasswordField from "../../components/common/PasswordField";
import BusyButton from "../../components/common/BusyButton";
import { useAuth } from "../../contexts/AuthContext";
import { getFriendlyErrorMessage } from "../../lib/errors";

const schema = z
  .object({
    firstName: z.string().trim().min(1, "Enter your first name."),
    lastName: z.string().trim().min(1, "Enter your last name."),
    email: z.string().trim().min(1, "Enter your email address.").email("Enter an email like name@example.com."),
    password: passwordRule,
    confirmPassword: z.string().min(1, "Type the password again."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "The two passwords are different. Type the same one in both.",
    path: ["confirmPassword"],
  });
type FormValues = z.infer<typeof schema>;

export default function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema), mode: "onTouched",
    defaultValues: { firstName: "", lastName: "", email: "", password: "", confirmPassword: "" },
  });

  const onSubmit = async (values: FormValues) => {
    setError(null);
    try {
      await registerUser(values.firstName, values.lastName, values.email, values.password);
      navigate("/", { replace: true });
    } catch (e) {
      setError(getFriendlyErrorMessage(e, "We couldn't create your account. Check your connection and try again."));
    }
  };

  return (
    <AuthLayout title="Create your account" subtitle="Keep every bill in one place and see what each month costs.">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Box sx={{ display: "grid", gap: 2 }}>
          {error && <Alert severity="error">{error}</Alert>}
          <Box sx={{ display: "grid", gap: 2, alignItems: "start", gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
            <TextField
              label="First name"
              required
              autoComplete="given-name"
              fullWidth
              {...register("firstName")}
              error={!!errors.firstName}
              helperText={errors.firstName?.message}
            />
            <TextField
              label="Last name"
              required
              autoComplete="family-name"
              fullWidth
              {...register("lastName")}
              error={!!errors.lastName}
              helperText={errors.lastName?.message}
            />
          </Box>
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
            autoComplete="new-password"
            fullWidth
            {...register("password")}
            error={!!errors.password}
            helperText={errors.password?.message ?? "At least 6 characters, with a letter and a number."}
          />
          <TextField
            label="Password again"
            type="password"
            autoComplete="new-password"
            fullWidth
            {...register("confirmPassword")}
            error={!!errors.confirmPassword}
            helperText={errors.confirmPassword?.message}
          />
          <BusyButton type="submit" size="large" busy={isSubmitting} busyLabel="Creating account…">
            Create account
          </BusyButton>
          <Link component={RouterLink} to="/login" sx={{ py: 1.25, textAlign: "center" }}>
            Log in instead
          </Link>
        </Box>
      </form>
    </AuthLayout>
  );
}
