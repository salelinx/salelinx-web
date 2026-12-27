import { AuthPreviewSwitcher } from '@/components/auth/AuthPreview';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      {process.env.NODE_ENV !== 'production' && <AuthPreviewSwitcher />}
    </>
  );
}
