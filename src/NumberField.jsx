import { TextField } from "@mui/material";

/** Number box that opens the number keypad and accepts digits only. */
export default function NumberField({ value, onChange, decimal = false, ...props }) {
  const clean = (text) => {
    if (!decimal) return text.replace(/\D/g, "").slice(0, 7);
    const [whole, ...rest] = text.replace(",", ".").replace(/[^\d.]/g, "").split(".");
    return rest.length ? `${whole}.${rest.join("").slice(0, 3)}` : whole.slice(0, 7);
  };
  return (
    <TextField
      {...props}
      value={value}
      onChange={(event) => onChange(clean(event.target.value))}
      slotProps={{ htmlInput: { inputMode: decimal ? "decimal" : "numeric", autoComplete: "off" } }}
    />
  );
}
