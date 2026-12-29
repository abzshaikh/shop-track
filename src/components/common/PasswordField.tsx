import { useState } from "react";
import { InputAdornment, TextField, type TextFieldProps } from "@mui/material";
import VisibilityIcon from "@mui/icons-material/VisibilityOutlined";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOffOutlined";
import IconAction from "./IconAction";

export default function PasswordField(props: TextFieldProps) {
  const [visible, setVisible] = useState(false);
  return (
    <TextField
      fullWidth
      {...props}
      type={visible ? "text" : "password"}
      slotProps={{
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <IconAction label={visible ? "Hide password" : "Show password"} icon={visible ? VisibilityOffIcon : VisibilityIcon} onClick={() => setVisible((v) => !v)} sx={{ mr: -1 }} />
            </InputAdornment>
          ),
        },
      }}
    />
  );
}
