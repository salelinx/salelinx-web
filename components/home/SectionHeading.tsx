import { Reveal } from '@/components/Reveal';

export const CONTAINER = 'mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-14';

export function SectionHeading({ title, body }: { title: string; body?: string }) {
  return (
    <Reveal className="mx-auto max-w-4xl pb-8 text-center text-ink sm:pb-12">
      <h2 className="text-balance text-[2rem] font-[650] leading-[1.05] tracking-[-0.03em] sm:text-[2.75rem] lg:text-[3.25rem] rtl:tracking-normal">
        {title}
      </h2>
      {body && (
        <p className="mx-auto mt-4 max-w-2xl text-balance text-[1.0625rem] leading-normal text-muted sm:text-xl">
          {body}
        </p>
      )}
    </Reveal>
  );
}
