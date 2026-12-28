import { useState } from "react";
import { Alert, Button, Container, Stack, TextField, Typography } from "@mui/material";

const WRONG = ["auth/invalid-credential", "auth/user-not-found", "auth/wrong-password", "auth/invalid-email"];

export default function Login({ store }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await store.signIn(form.get("email").trim(), form.get("password"));
    } catch (e) {
      setError(WRONG.includes(e.code) ? "Email or password is wrong." : "Could not log in. Check the internet and try again.");
      setBusy(false);
    }
  }

  return (
    <Container maxWidth="xs" sx={{ py: 8 }}>
      <Stack component="form" spacing={2.5} onSubmit={submit}>
        <div>
          <Typography variant="h1">Godown 255</Typography>
          <Typography color="text.secondary">Kasai Mohallah · Stock register</Typography>
        </div>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField name="email" type="email" label="Email" autoComplete="username" required />
        <TextField name="password" type="password" label="Password" autoComplete="current-password" required />
        <Button type="submit" variant="contained" size="large" loading={busy}>Log in</Button>
      </Stack>
    </Container>
  );
}
