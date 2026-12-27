import { Icon } from '@/components/Icon';

export function InstallPinCallout() {
  return (
    <div className="my-6 grid gap-4 rounded-2xl bg-cream p-5 sm:grid-cols-[auto_1fr] sm:items-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-white text-ink/80">
        <Icon name="puzzle" className="h-8 w-8" />
      </div>
      <div>
        <div className="text-sm font-[650]">
          Pin the extension
        </div>
        <p className="mt-2 text-sm leading-relaxed text-ink/80">
          Click the puzzle icon at the top right of Chrome, find SaleLinx in the
          list, and click the pin icon next to it. The SaleLinx icon will stay
          visible in your toolbar, so signing in and checking your plan is one
          click away.
        </p>
      </div>
    </div>
  );
}
