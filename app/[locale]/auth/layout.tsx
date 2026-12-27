import { AuthSplit } from '@/components/auth/AuthSplit';
import { AuthPreviewSwitcher } from '@/components/auth/AuthPreview';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AuthSplit>{children}</AuthSplit>
      {process.env.NODE_ENV !== 'production' && <AuthPreviewSwitcher />}
    </>
  );
}
