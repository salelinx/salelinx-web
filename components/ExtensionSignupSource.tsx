'use client';

import { useEffect } from 'react';
import { createBrowserClient } from '@/lib/supabase/client';
import { storedSignupSource } from '@/lib/signup-source';

// A site visit from before an extension or app signup is the truer first touch; later ones (the confirmation link) are not.
export function ExtensionSignupSource() {
  useEffect(() => {
    const stored = storedSignupSource();
    if (!stored) return;
    const supabase = createBrowserClient();
    supabase.auth.getSession().then(({ data }) => {
      const current = data.session?.user.user_metadata?.signup_source;
      if (!['extension', 'app'].includes(current?.landing) || !(stored.at < current.at)) return;
      supabase.auth.updateUser({ data: { signup_source: stored } }).catch(() => {});
    });
  }, []);
  return null;
}
