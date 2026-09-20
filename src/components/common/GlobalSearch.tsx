import { useMemo, useState } from "react";
import { Autocomplete, TextField, Box, Typography, InputAdornment } from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import { useNavigate } from "react-router-dom";
import { useShoppingData } from "../../contexts/DataContext";
import { useAuth } from "../../contexts/AuthContext";
import { formatCurrency } from "../../lib/currency";

interface SearchHit {
  tripId: string;
  label: string;
  secondary: string;
  matchedOn: string;
}

export default function GlobalSearch() {
  const { trips } = useShoppingData();
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [inputValue, setInputValue] = useState("");

  const hits: SearchHit[] = useMemo(() => {
    const q = inputValue.trim().toLowerCase();
    if (q.length < 2) return [];
    const results: SearchHit[] = [];
    for (const trip of trips) {
      const fields: [string, string][] = [
        ["title", trip.title || ""],
        ["store", trip.storeName || ""],
        ["notes", trip.notes || ""],
      ];
      let matched = fields.find(([, v]) => v.toLowerCase().includes(q))?.[0];
      if (!matched) {
        const item = trip.items.find(
          (it) => it.itemName.toLowerCase().includes(q) || it.category.toLowerCase().includes(q)
        );
        if (item) matched = `item: ${item.itemName}`;
      }
      if (matched) {
        results.push({
          tripId: trip.id,
          label: `${trip.title} — ${trip.storeName}`,
          secondary: `${trip.shoppingDate} · ${formatCurrency(trip.grandTotal, profile?.currency)} · matched "${matched}"`,
          matchedOn: matched,
        });
      }
      if (results.length >= 8) break;
    }
    return results;
  }, [inputValue, trips, profile?.currency]);

  return (
    <Autocomplete
      freeSolo
      options={hits}
      filterOptions={(x) => x}
      getOptionLabel={(opt) => (typeof opt === "string" ? opt : opt.label)}
      inputValue={inputValue}
      onInputChange={(_, val) => setInputValue(val)}
      onChange={(_, val) => {
        if (val && typeof val !== "string") {
          navigate(`/history/${val.tripId}`);
          setInputValue("");
        }
      }}
      renderOption={(props, option) => {
        if (typeof option === "string") return null;
        const { key, ...rest } = props as { key: React.Key } & typeof props;
        return (
          <Box component="li" key={key} {...rest}>
            <Box>
              <Typography variant="body2">{option.label}</Typography>
              <Typography variant="caption" color="text.secondary">
                {option.secondary}
              </Typography>
            </Box>
          </Box>
        );
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          size="small"
          placeholder="Search items, stores, trips…"
          slotProps={{
            input: {
              ...params.InputProps,
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />
      )}
    />
  );
}
