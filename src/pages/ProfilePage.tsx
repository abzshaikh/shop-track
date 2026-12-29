import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Alert, Avatar, Box, Button, Card, FormControlLabel, MenuItem, Switch, TextField, Typography } from "@mui/material";
import LogoutIcon from "@mui/icons-material/LogoutOutlined";
import { useNavigate } from "react-router-dom";
import type { ReactNode } from "react";
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from "firebase/auth";
import { useAuth } from "../contexts/AuthContext";
import { CURRENCIES, type Currency } from "../types";
import { getFriendlyErrorMessage } from "../lib/errors";
import { useToast } from "../contexts/ToastContext";
import { useThemeMode } from "../contexts/ThemeModeContext";
import { passwordRule } from "./auth/passwordRule";
import BusyButton from "../components/common/BusyButton";
import PageHeader from "../components/common/PageHeader";
import PasswordField from "../components/common/PasswordField";

const profileSchema = z.object({
  firstName: z.string().trim().min(1, "Enter your first name."),
  lastName: z.string().trim().min(1, "Enter your last name."),
  currency: z.string(),
  defaultTaxPercentage: z.coerce.number({ invalid_type_error: "Enter a number from 0 to 100." }).min(0, "Enter a number from 0 to 100.").max(100, "Enter a number from 0 to 100."),
  avatarUrl: z.string().trim().url("Enter a full link starting with https://").or(z.literal("")).optional(),
});
type ProfileValues = z.infer<typeof profileSchema>;

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: passwordRule,
    confirmPassword: z.string().min(1, "Type the new password again."),
  })
  .refine((d) => d.newPassword === d.confirmPassword, { message: "The two new passwords are different. Type the same one in both.", path: ["confirmPassword"] });
type PasswordValues = z.infer<typeof passwordSchema>;

function Section({ id, title, description, children }: { id: string; title: string; description: string; children: ReactNode }) {
  return (
    <Box component="section" aria-labelledby={id} sx={{ display: "grid", gap: { xs: 2, md: 4 }, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 4fr) minmax(0, 8fr)" } }}>
      <Box>
        <Typography id={id} variant="h2">
          {title}
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1, maxWidth: "40ch" }}>
          {description}
        </Typography>
      </Box>
      <Card sx={{ p: { xs: 2, sm: 3 } }}>{children}</Card>
    </Box>
  );
}

export default function ProfilePage() {
  const { user, profile, saveProfile, logout } = useAuth();
  const { mode, toggleMode } = useThemeMode();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [profileError, setProfileError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const profileForm = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    mode: "onTouched",
    values: {
      firstName: profile?.firstName || "",
      lastName: profile?.lastName || "",
      currency: profile?.currency || "INR",
      defaultTaxPercentage: profile?.defaultTaxPercentage ?? 0,
      avatarUrl: profile?.avatarUrl || "",
    },
  });

  const passwordForm = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    mode: "onTouched",
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  const onSaveProfile = async (values: ProfileValues) => {
    setProfileError(null);
    try {
      await saveProfile({
        firstName: values.firstName,
        lastName: values.lastName,
        currency: values.currency as Currency,
        defaultTaxPercentage: values.defaultTaxPercentage,
        avatarUrl: values.avatarUrl,
      });
      showToast("Changes saved");
    } catch (e) {
      setProfileError(getFriendlyErrorMessage(e, "We couldn't save your changes. Check your connection and try again."));
    }
  };

  const onChangePassword = async (values: PasswordValues) => {
    setPasswordError(null);
    try {
      if (!user?.email) {
        setPasswordError("This account signs in without a password, so there isn't one to change here.");
        return;
      }
      const cred = EmailAuthProvider.credential(user.email, values.currentPassword);
      await reauthenticateWithCredential(user, cred);
      await updatePassword(user, values.newPassword);
      passwordForm.reset();
      showToast("Password updated");
    } catch (e) {
      const wrong = ["auth/wrong-password", "auth/invalid-credential"].includes((e as { code?: string })?.code ?? "");
      if (wrong) {
        passwordForm.setError("currentPassword", { message: "That isn't your current password. Try it again." }, { shouldFocus: true });
        return;
      }
      setPasswordError(getFriendlyErrorMessage(e, "We couldn't change your password, so the old one still works. Check your connection and try again."));
    }
  };

  const initials = ((profile?.firstName?.[0] || "") + (profile?.lastName?.[0] || "")).toUpperCase() || "U";
  const avatarUrl = profileForm.watch("avatarUrl");

  const { errors, isSubmitting } = profileForm.formState;
  const pwErrors = passwordForm.formState.errors;
  const twoUp = { display: "grid", gap: 2, alignItems: "start", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" }, "& > .full": { gridColumn: "1 / -1" } };

  return (
    <>
      <PageHeader
        title="Profile"
        overlap={false}
        description="Your details, currency and password."
        action={
          <Button variant="outlined" startIcon={<LogoutIcon />} onClick={async () => { await logout(); navigate("/login"); }}>
            Log out
          </Button>
        }
      />

      <Box sx={{ display: "grid", gap: { xs: 5, md: 6 } }}>
        <Section id="details" title="Your details" description="Currency and tax are used on every new bill.">
          <form onSubmit={profileForm.handleSubmit(onSaveProfile)} noValidate>
            <Box sx={twoUp}>
              {profileError && <Alert className="full" severity="error">{profileError}</Alert>}
              <TextField label="First name" required autoComplete="given-name" {...profileForm.register("firstName")} error={!!errors.firstName} helperText={errors.firstName?.message} />
              <TextField label="Last name" required autoComplete="family-name" {...profileForm.register("lastName")} error={!!errors.lastName} helperText={errors.lastName?.message} />
              <TextField className="full" label="Email" value={profile?.email || ""} disabled helperText="You sign in with this email, so it can't be changed." />
              {/* MUI selects need a controlled value; register() alone leaves the box looking empty. */}
              <Controller
                name="currency"
                control={profileForm.control}
                render={({ field: { ref, ...field } }) => (
                  <TextField label="Currency" select inputRef={ref} {...field} value={field.value ?? "INR"}>
                    {CURRENCIES.map((c) => (
                      <MenuItem key={c.code} value={c.code}>
                        {c.label} ({c.symbol})
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
              <TextField
                label="Default tax (%)"
                type="number"
                slotProps={{ htmlInput: { step: "0.01", min: 0, max: 100, inputMode: "decimal" } }}
                {...profileForm.register("defaultTaxPercentage")}
                error={!!errors.defaultTaxPercentage}
                helperText={errors.defaultTaxPercentage?.message}
              />
              <Box className="full" sx={{ display: "flex", alignItems: "flex-start", gap: 2 }}>
                <Avatar src={avatarUrl || undefined} sx={{ width: 48, height: 48, mt: "25px", bgcolor: "primary.main", color: "primary.contrastText", fontWeight: 500 }}>
                  {initials}
                </Avatar>
                <TextField label="Photo link (optional)" type="url" fullWidth {...profileForm.register("avatarUrl")} placeholder="https://example.com/me.jpg" error={!!errors.avatarUrl} helperText={errors.avatarUrl?.message} />
              </Box>
            </Box>
            <BusyButton type="submit" busy={isSubmitting} busyLabel="Saving…" sx={{ mt: 3 }}>
              Save changes
            </BusyButton>
          </form>
        </Section>

        <Section id="appearance" title="Appearance" description="Saved on this device.">
          <FormControlLabel control={<Switch checked={mode === "dark"} onChange={toggleMode} />} label="Use dark theme" sx={{ minHeight: 44 }} />
        </Section>

        <Section id="password" title="Password" description="At least 6 characters, with a letter and a number.">
          <form onSubmit={passwordForm.handleSubmit(onChangePassword)} noValidate>
            <Box sx={{ display: "grid", gap: 2, maxWidth: 400 }}>
              {passwordError && <Alert severity="error">{passwordError}</Alert>}
              <input type="email" autoComplete="username" value={profile?.email || ""} readOnly hidden />
              <PasswordField label="Current password" required autoComplete="current-password" {...passwordForm.register("currentPassword")} error={!!pwErrors.currentPassword} helperText={pwErrors.currentPassword?.message} />
              <PasswordField label="New password" required autoComplete="new-password" {...passwordForm.register("newPassword")} error={!!pwErrors.newPassword} helperText={pwErrors.newPassword?.message} />
              <PasswordField label="New password again" required autoComplete="new-password" {...passwordForm.register("confirmPassword")} error={!!pwErrors.confirmPassword} helperText={pwErrors.confirmPassword?.message} />
            </Box>
            <BusyButton type="submit" variant="outlined" busy={passwordForm.formState.isSubmitting} busyLabel="Changing…" sx={{ mt: 3 }}>
              Change password
            </BusyButton>
          </form>
        </Section>
      </Box>
    </>
  );
}
