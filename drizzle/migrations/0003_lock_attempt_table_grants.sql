REVOKE ALL ON public.workspace_gate_attempts FROM anon, authenticated;
GRANT ALL ON public.workspace_gate_attempts TO service_role;