import { useEffect } from "react";
import { Box, Button } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import EmptyState from "../components/common/EmptyState";
import { Receipt } from "../components/common/Receipt";

export default function NotFoundPage() {
  useEffect(() => {
    document.title = "Page not found | ShopTrack";
  }, []);
  return (
    <Box component="main" sx={{ minHeight: "100vh", boxSizing: "border-box", display: "grid", placeItems: "center", p: 2 }}>
      <Receipt sx={{ width: "100%", maxWidth: 480 }}>
        <EmptyState
          isPageTitle
          title="This page isn't here"
          description="The link may be old or mistyped. Your trips and lists are safe on the dashboard."
          action={
            <Button component={RouterLink} to="/" variant="contained">
              Go to dashboard
            </Button>
          }
        />
      </Receipt>
    </Box>
  );
}
