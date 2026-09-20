import { Box, Button, Typography } from "@mui/material";
import Stack from "../components/common/Stack";
import { Link as RouterLink } from "react-router-dom";
import { Reveal } from "../components/common/Motion";

export default function NotFoundPage() {
  return (
    <Box sx={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", p: 3 }}>
      <Reveal>
        <Stack spacing={2} alignItems="center" textAlign="center">
          <Typography
            variant="h1"
            fontWeight={800}
            sx={{
              fontSize: { xs: "4.5rem", sm: "6rem" },
              backgroundImage: (t) => `linear-gradient(135deg, ${t.palette.primary.main}, ${t.palette.secondary.main})`,
              backgroundClip: "text",
              WebkitBackgroundClip: "text",
              color: "transparent",
            }}
          >
            404
          </Typography>
          <Typography variant="h6" fontWeight={700}>
            Page not found
          </Typography>
          <Typography color="text.secondary">The page you're looking for doesn't exist.</Typography>
          <Button component={RouterLink} to="/" variant="contained" size="large" sx={{ mt: 1 }}>
            Back to Dashboard
          </Button>
        </Stack>
      </Reveal>
    </Box>
  );
}
