-- Unused since trials moved to Stripe Checkout, and it let any signed-in user start a card-free trial.
revoke execute on function public.start_trial() from public, anon, authenticated;
