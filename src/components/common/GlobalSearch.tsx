import { useEffect, useMemo, useRef, useState } from "react";
import { Autocomplete, Box, InputAdornment, TextField, Typography, useMediaQuery, type Theme } from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import { format, parseISO } from "date-fns";
import { useNavigate } from "react-router-dom";
import { useShoppingData } from "../../contexts/DataContext";
import { useAuth } from "../../contexts/AuthContext";
import { formatCurrency } from "../../lib/currency";
import { TABULAR } from "../../contexts/ThemeModeContext";
import { Kbd } from "./IconAction";

interface SearchHit {
  tripId: string;
  label: string;
  secondary: string;
  amount: string;
}

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

export default function GlobalSearch() {
  const { trips } = useShoppingData();
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [inputValue, setInputValue] = useState("");
  const [open, setOpen] = useState(false);
  const isPhone = useMediaQuery((t: Theme) => t.breakpoints.down("sm"));
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const query = inputValue.trim().toLowerCase();
  const hits: SearchHit[] = useMemo(() => {
    if (query.length < 2) return [];
    const results: SearchHit[] = [];
    for (const trip of trips) {
      const inTrip = [trip.title, trip.storeName, trip.notes].some((v) => (v || "").toLowerCase().includes(query));
      const item = inTrip ? undefined : trip.items.find((it) => it.itemName.toLowerCase().includes(query) || it.category.toLowerCase().includes(query));
      if (!inTrip && !item) continue;
      const date = format(parseISO(trip.shoppingDate), "d MMM yyyy");
      results.push({
        tripId: trip.id,
        label: `${trip.title} at ${trip.storeName}`,
        secondary: item ? `${date}, includes ${item.itemName}` : date,
        amount: formatCurrency(trip.grandTotal, profile?.currency),
      });
      if (results.length >= 8) break;
    }
    return results;
  }, [query, trips, profile?.currency]);

  return (
    <Autocomplete
      options={hits}
      value={null}
      blurOnSelect
      clearOnBlur={false}
      open={open && query.length >= 2}
      onOpen={() => setOpen(true)}
      onClose={() => setOpen(false)}
      noOptionsText="No trips match. Try a shop, an item or a category."
      filterOptions={(x) => x}
      getOptionLabel={(opt) => opt.label}
      getOptionKey={(opt) => opt.tripId}
      inputValue={inputValue}
      onInputChange={(_, val, reason) => reason !== "reset" && setInputValue(val)}
      onChange={(_, val) => {
        if (val) {
          navigate(`/history/${val.tripId}`);
          setInputValue("");
        }
      }}
      popupIcon={null}
      sx={{ "& .MuiAutocomplete-inputRoot": { pr: inputValue ? undefined : "8px !important", "& .MuiOutlinedInput-notchedOutline": { borderColor: "borderStrong" } } }}
      renderOption={(props, option) => {
        const { key, ...rest } = props as { key: React.Key } & typeof props;
        return (
          <Box component="li" key={key} {...rest} sx={{ gap: 2, justifyContent: "space-between !important" }}>
            <Box sx={{ minWidth: 0 }}>
              <Typography noWrap>{option.label}</Typography>
              <Typography variant="body2" color="text.secondary" noWrap>
                {option.secondary}
              </Typography>
            </Box>
            <Typography sx={{ flexShrink: 0, ...TABULAR }}>{option.amount}</Typography>
          </Box>
        );
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          inputRef={inputRef}
          placeholder={isPhone ? "Search trips" : undefined}
          slotProps={{
            htmlInput: { ...params.inputProps, "aria-label": "Search all trips" },
            input: {
              ...params.InputProps,
              startAdornment: (
                <InputAdornment position="start" sx={{ gap: 1, mr: 1 }}>
                  <SearchIcon sx={{ fontSize: 20, ml: 0.5 }} />
                  <Typography component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
                    Search all trips
                  </Typography>
                </InputAdornment>
              ),
              endAdornment: inputValue ? (
                params.InputProps.endAdornment
              ) : (
                <Box aria-hidden sx={{ display: { xs: "none", lg: "block" }, color: "text.secondary" }}>
                  <Kbd>{isMac ? "⌘K" : "Ctrl K"}</Kbd>
                </Box>
              ),
            },
          }}
        />
      )}
    />
  );
}
