import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Alert, Avatar, Box, Button, Card, CardContent, Divider, MenuItem, TextField, Typography } from "@mui/material";
import Stack from "../components/common/Stack";
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from "firebase/auth";
import { useAuth } from "../contexts/AuthContext";
import { CURRENCIES, type Currency } from "../types";
import { getFriendlyErrorMessage } from "../lib/errors";
import { useToast } from "../contexts/ToastContext";
import { PageHeader, Reveal } from "../components/common/Motion";

const profileSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  currency: z.string(),
  defaultTaxPercentage: z.coerce.number().min(0, "Cannot be negative").max(100, "Cannot exceed 100%"),
  avatarUrl: z.string().optional(),
});
type ProfileValues = z.infer<typeof profileSchema>;

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(6, "Password must be at least 6 characters")
      .regex(/[A-Za-z]/, "Must include a letter")
      .regex(/[0-9]/, "Must include a number"),
    confirmPassword: z.string().min(1, "Please confirm your new password"),
  })
  .refine((d) => d.newPassword === d.confirmPassword, { message: "Passwords do not match", path: ["confirmPassword"] });
type PasswordValues = z.infer<typeof passwordSchema>;

export default function ProfilePage() {
  const { user, profile, saveProfile } = useAuth();
  const { showToast } = useToast();
  const [profileError, setProfileError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const profileForm = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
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
      showToast("Profile updated");
    } catch (e) {
      setProfileError(getFriendlyErrorMessage(e, "Unable to update profile."));
    }
  };

  const onChangePassword = async (values: PasswordValues) => {
    setPasswordError(null);
    try {
      if (!user?.email) throw new Error("No email on this account.");
      const cred = EmailAuthProvider.credential(user.email, values.currentPassword);
      await reauthenticateWithCredential(user, cred);
      await updatePassword(user, values.newPassword);
      passwordForm.reset();
      showToast("Password updated");
    } catch (e) {
      setPasswordError(getFriendlyErrorMessage(e, "Unable to update password."));
    }
  };

  const initials = ((profile?.firstName?.[0] || "") + (profile?.lastName?.[0] || "")).toUpperCase() || "U";
  const avatarUrl = profileForm.watch("avatarUrl");

  return (
    <Box sx={{ maxWidth: 720, mx: "auto" }}>
      <PageHeader title="Profile & Settings" />

      <Reveal delay={0.05}>
      <Card variant="outlined" sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>
            Personal Information
          </Typography>
          <form onSubmit={profileForm.handleSubmit(onSaveProfile)} noValidate>
            <Stack spacing={2}>
              {profileError && <Alert severity="error">{profileError}</Alert>}
              <Stack direction="row" spacing={2} alignItems="center">
                <Avatar src={avatarUrl || undefined} sx={{ width: 64, height: 64, bgcolor: "primary.main" }}>
                  {initials}
                </Avatar>
                <TextField
                  label="Avatar image URL (optional)"
                  fullWidth
                  {...profileForm.register("avatarUrl")}
                  placeholder="https://example.com/avatar.jpg"
                />
              </Stack>
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <TextField
                  label="First name"
                  fullWidth
                  {...profileForm.register("firstName")}
                  error={!!profileForm.formState.errors.firstName}
                  helperText={profileForm.formState.errors.firstName?.message}
                />
                <TextField
                  label="Last name"
                  fullWidth
                  {...profileForm.register("lastName")}
                  error={!!profileForm.formState.errors.lastName}
                  helperText={profileForm.formState.errors.lastName?.message}
                />
              </Stack>
              <TextField label="Email" fullWidth value={profile?.email || ""} disabled helperText="Email cannot be changed" />
              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                {/* MUI selects need a controlled value; register() alone leaves the box looking empty. */}
                <Controller
                  name="currency"
                  control={profileForm.control}
                  render={({ field: { ref, ...field } }) => (
                    <TextField label="Currency" select fullWidth inputRef={ref} {...field} value={field.value ?? "INR"}>
                      {CURRENCIES.map((c) => (
                        <MenuItem key={c.code} value={c.code}>
                          {c.symbol} {c.code} — {c.label}
                        </MenuItem>
                      ))}
                    </TextField>
                  )}
                />
                <TextField
                  label="Default tax percentage"
                  type="number"
                  fullWidth
                  slotProps={{ htmlInput: { step: "0.01", min: 0, max: 100 } }}
                  {...profileForm.register("defaultTaxPercentage")}
                  error={!!profileForm.formState.errors.defaultTaxPercentage}
                  helperText={profileForm.formState.errors.defaultTaxPercentage?.message}
                />
              </Stack>
              <Box>
                <Button type="submit" variant="contained" disabled={profileForm.formState.isSubmitting}>
                  Save Changes
                </Button>
              </Box>
            </Stack>
          </form>
        </CardContent>
      </Card>
      </Reveal>

      <Reveal delay={0.1}>
      <Card variant="outlined">
        <CardContent>
          <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 2 }}>
            Change Password
          </Typography>
          <form onSubmit={passwordForm.handleSubmit(onChangePassword)} noValidate>
            <Stack spacing={2}>
              {passwordError && <Alert severity="error">{passwordError}</Alert>}
              <TextField
                label="Current password"
                type="password"
                {...passwordForm.register("currentPassword")}
                error={!!passwordForm.formState.errors.currentPassword}
                helperText={passwordForm.formState.errors.currentPassword?.message}
              />
              <Divider />
              <TextField
                label="New password"
                type="password"
                {...passwordForm.register("newPassword")}
                error={!!passwordForm.formState.errors.newPassword}
                helperText={passwordForm.formState.errors.newPassword?.message}
              />
              <TextField
                label="Confirm new password"
                type="password"
                {...passwordForm.register("confirmPassword")}
                error={!!passwordForm.formState.errors.confirmPassword}
                helperText={passwordForm.formState.errors.confirmPassword?.message}
              />
              <Box>
                <Button type="submit" variant="outlined" disabled={passwordForm.formState.isSubmitting}>
                  Update Password
                </Button>
              </Box>
            </Stack>
          </form>
        </CardContent>
      </Card>
      </Reveal>
    </Box>
  );
}
