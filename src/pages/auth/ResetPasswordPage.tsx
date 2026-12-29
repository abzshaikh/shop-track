import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link as RouterLink, useSearchParams } from "react-router-dom";
import { Alert, Box, Button, LinearProgress } from "@mui/material";
import { confirmPasswordReset, verifyPasswordResetCode } from "firebase/auth";
import { auth } from "../../firebase/config";
import AuthLayout from "./AuthLayout";
import { passwordRule } from "./passwordRule";
import BusyButton from "../../components/common/BusyButton";
import PasswordField from "../../components/common/PasswordField";
import { getFriendlyErrorMessage } from "../../lib/errors";

const schema = z
  .object({
    password: passwordRule,
    confirmPassword: z.string().min(1, "Type the password again."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "The two passwords are different. Type the same one in both.",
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
  } = useForm<FormValues>({ resolver: zodResolver(schema), mode: "onTouched", defaultValues: { password: "", confirmPassword: "" } });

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
      setError(getFriendlyErrorMessage(e, "We couldn't change your password. Check your connection and try again."));
    }
  };

  if (status === "checking") {
    return (
      <AuthLayout title="Checking your link">
        <LinearProgress className="loader-delay" aria-label="Checking your link" />
      </AuthLayout>
    );
  }

  if (status === "invalid") {
    return (
      <AuthLayout title="This link has expired" subtitle="Reset links work once and only for a short time. Ask for a new one and use the latest email.">
        <Button component={RouterLink} to="/forgot-password" variant="contained" size="large" fullWidth>
          Send a new link
        </Button>
      </AuthLayout>
    );
  }

  if (status === "done") {
    return (
      <AuthLayout title="Password changed" subtitle="Use your new password from now on.">
        <Button component={RouterLink} to="/login" variant="contained" size="large" fullWidth>
          Log in
        </Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Choose a new password" subtitle={email ? `For ${email}` : undefined}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Box sx={{ display: "grid", gap: 2 }}>
          {error && <Alert severity="error">{error}</Alert>}
          <PasswordField
            label="New password"
            required
            autoComplete="new-password"
            {...register("password")}
            error={!!errors.password}
            helperText={errors.password?.message ?? "At least 6 characters, with a letter and a number."}
          />
          <PasswordField
            label="New password again"
            required
            autoComplete="new-password"
            {...register("confirmPassword")}
            error={!!errors.confirmPassword}
            helperText={errors.confirmPassword?.message}
          />
          <BusyButton type="submit" size="large" busy={isSubmitting} busyLabel="Changing…">
            Change password
          </BusyButton>
        </Box>
      </form>
    </AuthLayout>
  );
}
