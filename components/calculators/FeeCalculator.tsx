'use client';

import { useEffect, useMemo, useState } from 'react';
import { Link } from '@/i18n/navigation';
import {
  DEFAULT_FEE_INPUTS,
  EBAY_CATEGORIES,
  ETSY_FEES_CHECKED,
  FEES_CHECKED,
  PLATFORM_META,
  type EbayCategoryId,
  type FeeInputs,
  type PlatformId,
  type PlatformResult,
  comparePlatforms,
  priceToKeep,
} from '@/lib/calculators/fees';
import { clampMoney, formatGbp, formatGbpWhole, formatPercent } from '@/lib/calculators/money';
import { projectYear } from '@/lib/calculators/project';
import { CURRENT_TAX_YEAR, getTaxYear, type Region } from '@/lib/calculators/tax';
import { NumberField, Segmented, SelectField, Switch, hatch } from './controls';
import { BarSeg, Collapse, EASE, heroSize, useTween } from './motion';
import { MobileAnswerBar, useAnswerBar } from './MobileAnswerBar';
import { useFlipList } from './use-flip';
import { TAX_PREFILL_KEY } from './TaxCalculator';

// Query string keys for a shared result. Only item figures go in the URL;
// the yearly section asks for income, which never does.
const PARAMS: { key: string; field: keyof FeeInputs; kind: 'money' | 'bool' | 'cat' | 'rate' }[] = [
  { key: 'price', field: 'price', kind: 'money' },
  { key: 'cost', field: 'itemCost', kind: 'money' },
  { key: 'postage', field: 'postage', kind: 'money' },
  { key: 'buyerpays', field: 'buyerPaysPostage', kind: 'bool' },
  { key: 'packaging', field: 'packaging', kind: 'money' },
  { key: 'category', field: 'ebayCategory', kind: 'cat' },
  { key: 'vat', field: 'vatRegistered', kind: 'bool' },
  { key: 'boosted', field: 'depopBoosted', kind: 'bool' },
  { key: 'adrate', field: 'ebayAdRate', kind: 'rate' },
  { key: 'offsite', field: 'etsyOffsiteAd', kind: 'bool' },
];

function readParams(search: string): Partial<FeeInputs> {
  const q = new URLSearchParams(search);
  const out: Record<string, unknown> = {};
  for (const p of PARAMS) {
    const raw = q.get(p.key);
    if (raw === null) continue;
    if (p.kind === 'bool') out[p.field] = raw === '1';
    else if (p.kind === 'cat') {
      if (EBAY_CATEGORIES.some((c) => c.id === raw)) out[p.field] = raw;
    } else {
      if (raw.trim() === '') continue;
      const n = Number(raw);
      if (Number.isFinite(n) && n >= 0) out[p.field] = p.kind === 'rate' ? Math.min(n, 100) / 100 : clampMoney(n);
    }
  }
  return out as Partial<FeeInputs>;
}

function shareUrl(inputs: FeeInputs): string {
  const q = new URLSearchParams();
  for (const p of PARAMS) {
    const v = inputs[p.field];
    if (v === DEFAULT_FEE_INPUTS[p.field]) continue;
    if (p.kind === 'bool') q.set(p.key, v ? '1' : '0');
    else if (p.kind === 'rate') q.set(p.key, String(+((v as number) * 100).toFixed(2)));
    else q.set(p.key, String(v));
  }
  const s = q.toString();
  return `${window.location.origin}${window.location.pathname}${s ? `?${s}` : ''}`;
}

const KEEP_PHRASE: Record<PlatformId, string> = {
  vinted: 'On Vinted',
  depop: 'On Depop',
  'ebay-private': 'As a private eBay seller',
  'ebay-business': 'As a business eBay seller',
  etsy: 'On Etsy',
};

function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}

export function FeeCalculator({ focus }: { focus?: PlatformId[] }) {
  const [inputs, setInputs] = useState<FeeInputs>(DEFAULT_FEE_INPUTS);
  const [open, setOpen] = useState<PlatformId | null>(focus?.[0] ?? null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [perMonth, setPerMonth] = useState(20);
  const [otherIncome, setOtherIncome] = useState(28_000);
  const [region, setRegion] = useState<Region>('ruk');

  // A shared link carries the item in its query string. Read it once after
  // hydration so the static page and the first client render agree.
  useEffect(() => {
    const fromUrl = readParams(window.location.search);
    if (Object.keys(fromUrl).length === 0) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from the URL after hydration
    setInputs((prev) => ({ ...prev, ...fromUrl }));
  }, []);

  const set = <K extends keyof FeeInputs>(key: K, value: FeeInputs[K]) =>
    setInputs((prev) => ({ ...prev, [key]: value }));

  const results = useMemo(() => comparePlatforms(inputs), [inputs]);
  const flipRef = useFlipList(results.map((r) => r.id));
  const best = results[0];
  const focused = focus?.map((id) => results.find((r) => r.id === id)!).filter(Boolean) ?? [];
  const lead = focused[0] ?? best;
  const tied = results.filter((r) => r.keep === best.keep);
  const scale = Math.max(...results.map((r) => inputs.price + r.buyerFee.amount), 0.01);
  const year = getTaxYear(CURRENT_TAX_YEAR);
  // A year of selling the same thing is reselling, and eBay requires resellers
  // to sell as a business, so the projection never uses private eBay fees.
  const yearSale =
    lead.id === 'ebay-private' ? results.find((r) => r.id === 'ebay-business')! : lead;
  const projection = projectYear(yearSale, inputs, { perMonth, otherIncome, region, year: CURRENT_TAX_YEAR });

  const heroTarget = inputs.price > 0 ? lead.keep : 0;
  const heroShown = useTween(heroTarget);

  const showsDepop = focus?.includes('depop');
  const showsEbay = focus?.some((id) => id.startsWith('ebay'));

  // Phones: keep the answer on screen while the inputs are being edited.
  const { panelRef, answerRef, show: showBar } = useAnswerBar();

  const headline =
    inputs.price <= 0
      ? 'Enter a price to compare'
      : focused.length > 0
        ? `${KEEP_PHRASE[lead.id]} you keep`
        : tied.length > 1
          ? `You keep the most on ${joinNames(tied.map((r) => PLATFORM_META[r.id].short))}`
          : `You keep the most on ${best.name}`;

  const ebayOptions = (
    <>
      <SelectField
        label="eBay category (business sellers)"
        value={inputs.ebayCategory}
        options={EBAY_CATEGORIES.map((c) => ({ value: c.id, label: c.option }))}
        onChange={(v) => set('ebayCategory', v as EbayCategoryId)}
      />
      <Switch
        label="I'm VAT registered"
        hint="You reclaim the VAT eBay and Etsy add to their fees."
        checked={inputs.vatRegistered}
        onChange={(v) => set('vatRegistered', v)}
      />
      <NumberField
        label="eBay Promoted Listings ad rate"
        hint="Charged only if the sale came through the ad. 0 if you don't promote."
        prefix=""
        suffix="%"
        value={+(inputs.ebayAdRate * 100).toFixed(2)}
        max={100}
        onChange={(v) => set('ebayAdRate', v / 100)}
      />
    </>
  );
  const depopOptions = (
    <Switch
      label="Sold through a Depop boost"
      hint="Adds Depop's 12% boosting fee."
      checked={inputs.depopBoosted}
      onChange={(v) => set('depopBoosted', v)}
    />
  );

  return (
    <div ref={panelRef}>
      <div className="overflow-clip rounded-[1.75rem] border border-zinc-200 bg-white shadow-[0_1px_0_rgba(0,0,0,0.02),0_30px_60px_-30px_rgba(24,24,27,0.18)]">
        <div className="grid lg:grid-cols-[minmax(0,22.5rem)_minmax(0,1fr)]">
          <div className="border-b border-zinc-200 bg-zinc-50/60 lg:border-e lg:border-b-0">
            <form
              onSubmit={(e) => e.preventDefault()}
              className="space-y-6 p-6 sm:p-8 lg:sticky lg:top-16 lg:max-h-[calc(100dvh-4rem)] lg:overflow-y-auto lg:[scrollbar-width:thin]"
            >
              <h2 className="text-base font-semibold tracking-tight">Your item</h2>
              <NumberField
                label="Sale price"
                hint="What you list it for"
                size="lg"
                value={inputs.price}
                onChange={(v) => set('price', v)}
              />
              <div className="grid grid-cols-2 gap-4">
                <NumberField
                  label="You paid"
                  hint="£0 if you owned it"
                  value={inputs.itemCost}
                  onChange={(v) => set('itemCost', v)}
                />
                <NumberField
                  label="Packaging"
                  hint="Bag, tape, tissue"
                  value={inputs.packaging}
                  onChange={(v) => set('packaging', v)}
                />
              </div>
              <div className="space-y-3">
                <NumberField label="Postage label" value={inputs.postage} onChange={(v) => set('postage', v)} />
                <Segmented
                  legend="Who pays postage"
                  name="postage-payer"
                  value={inputs.buyerPaysPostage ? 'buyer' : 'me'}
                  options={[
                    { value: 'buyer', label: 'The buyer' },
                    { value: 'me', label: 'Me (free postage)' },
                  ]}
                  onChange={(v) => set('buyerPaysPostage', v === 'buyer')}
                />
              </div>
              {showsDepop ? depopOptions : null}
              {showsEbay ? ebayOptions : null}
              <div className="border-t border-zinc-200 pt-5">
                <button
                  type="button"
                  aria-expanded={moreOpen}
                  aria-controls="fee-more-options"
                  onClick={() => setMoreOpen((o) => !o)}
                  className="-my-2 flex w-full items-center justify-between rounded-lg py-2 text-sm font-medium text-zinc-700 hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
                >
                  {showsEbay || showsDepop ? 'Other platform options' : 'Platform options'}
                  <svg
                    aria-hidden
                    viewBox="0 0 16 16"
                    className={`h-4 w-4 text-zinc-400 transition-transform duration-300 motion-reduce:transition-none ${moreOpen ? 'rotate-180' : ''}`}
                  >
                    <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                <Collapse open={moreOpen} id="fee-more-options">
                  <div className="space-y-5 pt-5">
                    {showsEbay ? null : ebayOptions}
                    {showsDepop ? null : depopOptions}
                    <Switch
                      label="Sold through an Etsy Offsite Ad"
                      hint="Adds Etsy's 15% Offsite Ads fee."
                      checked={inputs.etsyOffsiteAd}
                      onChange={(v) => set('etsyOffsiteAd', v)}
                    />
                  </div>
                </Collapse>
              </div>
            </form>
          </div>

          <section aria-label="Results" className="min-w-0 p-6 sm:p-8">
            <p className="sr-only" aria-live="polite" aria-atomic="true">
              {inputs.price > 0 ? `${headline} ${formatGbp(lead.keep)}, ${formatGbp(lead.profit)} profit.` : headline}
            </p>
            <div>
              <p className="text-[0.9375rem] text-zinc-500">{headline}</p>
              <p
                ref={answerRef}
                aria-hidden
                className={`mt-1 leading-none font-semibold tracking-[-0.045em] tabular-nums transition-[font-size] duration-300 ${heroSize(formatGbp(heroTarget))}`}
              >
                {formatGbp(heroShown)}
              </p>
              {inputs.price > 0 ? (
                <p className="mt-3 text-[0.9375rem] text-zinc-600">
                  {lead.profit >= 0 ? (
                    <>
                      <span className="font-medium text-zinc-950">{formatGbp(lead.profit)} profit</span>{' '}
                      {inputs.itemCost + inputs.packaging > 0
                        ? `after the ${formatGbp(inputs.itemCost + inputs.packaging)} you spent`
                        : 'with nothing spent on it'}
                      {lead.margin !== null ? `, a ${formatPercent(lead.margin)} margin.` : '.'}
                    </>
                  ) : (
                    <span className="font-medium text-zinc-950">
                      A loss of {formatGbp(-lead.profit)} once your costs come off.
                    </span>
                  )}
                </p>
              ) : null}
              {focused[1] && inputs.price > 0 ? (
                <p className="mt-1 text-[0.9375rem] text-zinc-600">
                  As an {focused[1].name.replace('eBay, ', 'eBay ')}, you keep{' '}
                  <span className="font-medium text-zinc-950">{formatGbp(focused[1].keep)}</span>.
                </p>
              ) : null}
            </div>

            <div className="mt-9 flex items-baseline justify-between gap-4">
              <h3 className="text-sm font-semibold">
                The same {inputs.price > 0 ? formatGbp(inputs.price) : ''} sale on each platform
              </h3>
              <span className="shrink-0 text-xs text-zinc-500">You keep</span>
            </div>
            <ol className="mt-2 border-t border-zinc-200">
              {results.map((r) => (
                <li key={r.id} ref={flipRef(r.id)} className="relative border-b border-zinc-200 bg-white">
                  <PlatformRow
                    result={r}
                    inputs={inputs}
                    scale={scale}
                    open={open === r.id}
                    focused={!!focus?.includes(r.id)}
                    onToggle={() => setOpen((o) => (o === r.id ? null : r.id))}
                  />
                  <Collapse open={open === r.id} id={`receipt-${r.id}`}>
                    <Receipt result={r} inputs={inputs} best={best} />
                  </Collapse>
                </li>
              ))}
            </ol>
            <Legend showPostage={!inputs.buyerPaysPostage} />

            {inputs.price > 0 ? (
              <div className="mt-9 rounded-2xl border border-zinc-200 p-5 sm:p-6">
                <h3 className="text-sm font-semibold">Over a tax year</h3>
                <p className="mt-1 text-[0.8125rem] text-zinc-500">
                  Sell this on {PLATFORM_META[yearSale.id].short} every month and see what HMRC would want,{' '}
                  {year.short}.
                  {yearSale.id !== lead.id ? ' Resellers sell on eBay as a business, so this uses business fees.' : ''}
                </p>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <NumberField
                    label="Sales a month"
                    prefix=""
                    whole
                    value={perMonth}
                    max={100_000}
                    onChange={setPerMonth}
                  />
                  <NumberField
                    label="Other income a year"
                    hint={undefined}
                    whole
                    value={otherIncome}
                    onChange={setOtherIncome}
                  />
                </div>
                <div className="mt-4">
                  <Segmented
                    legend="Where you live"
                    name="fee-region"
                    value={region}
                    options={[
                      { value: 'ruk', label: 'England, Wales or NI' },
                      { value: 'scotland', label: 'Scotland' },
                    ]}
                    onChange={setRegion}
                  />
                </div>
                <YearSummary projection={projection} perMonth={perMonth} platform={PLATFORM_META[yearSale.id].short} otherIncome={otherIncome} region={region} />
              </div>
            ) : null}
          </section>
        </div>
        <div className="flex flex-col gap-3 border-t border-zinc-200 px-6 py-4 text-[0.8125rem] text-zinc-500 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>
            Fees checked {FEES_CHECKED} (Etsy {ETSY_FEES_CHECKED}) against each platform’s own fee page. No
            sign-up. What you type stays in your browser unless you copy a link to share it.
          </p>
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(shareUrl(inputs));
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              } catch {
                setCopied(false);
              }
            }}
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-zinc-200 px-4 py-2 font-medium text-zinc-800 transition-colors hover:border-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 sm:self-auto"
          >
            <svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5">
              <path
                d={copied ? 'M3 8.5l3 3 7-7' : 'M6.5 9.5l3-3M7 4.5l1-1a2.5 2.5 0 013.5 3.5l-1 1M9 11.5l-1 1A2.5 2.5 0 014.5 9l1-1'}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span aria-live="polite">{copied ? 'Link copied' : 'Copy link to this item'}</span>
          </button>
        </div>
      </div>

      <MobileAnswerBar
        show={showBar && inputs.price > 0}
        label={`You keep on ${PLATFORM_META[lead.id].short}`}
        figure={formatGbp(heroShown)}
        answerRef={answerRef}
      />
    </div>
  );
}

function PlatformRow({
  result: r,
  inputs,
  scale,
  open,
  focused,
  onToggle,
}: {
  result: PlatformResult;
  inputs: FeeInputs;
  scale: number;
  open: boolean;
  focused: boolean;
  onToggle: () => void;
}) {
  const meta = PLATFORM_META[r.id];
  const pct = (n: number) => Math.max(0, (n / scale) * 100);
  const price = inputs.price;
  const room = Math.max(0, price - r.totalFees - r.postageYouPay);
  const costs = Math.min(inputs.itemCost + inputs.packaging, room);
  const profit = Math.max(0, room - costs);
  const fees = Math.min(r.totalFees, price);
  const postage = Math.min(r.postageYouPay, Math.max(0, price - fees));
  const buyerFee = r.buyerFee.amount;

  return (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={`receipt-${r.id}`}
      aria-label={`${meta.name}: you keep ${formatGbp(r.keep)}. ${open ? 'Hide' : 'Show'} the breakdown`}
      onClick={onToggle}
      className={`grid w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2.5 px-1 py-4 text-start transition-colors hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zinc-900 sm:grid-cols-[9.5rem_minmax(0,1fr)_minmax(5.75rem,auto)] ${
        open ? 'bg-zinc-50/70' : ''
      }`}
    >
      <span className="flex min-w-0 items-center gap-2.5">
        <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: meta.color }} />
        <span className={`truncate text-[0.9375rem] ${focused ? 'font-semibold' : 'font-medium'}`}>
          {meta.short}
        </span>
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          className={`h-3.5 w-3.5 shrink-0 text-zinc-400 transition-transform duration-300 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
        >
          <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span aria-hidden className="relative col-span-2 row-start-2 block h-3 sm:col-span-1 sm:row-start-auto">
        <span className="absolute inset-y-0 start-0 flex w-full">
          <BarSeg width={pct(profit)} style={{ background: meta.color }} />
          <BarSeg width={pct(costs)} style={{ background: '#d4d4d8' }} />
          <BarSeg width={pct(postage)} dashed />
          <BarSeg width={pct(fees)} style={hatch(meta.color, 70)} />
          <BarSeg width={pct(buyerFee)} style={hatch(meta.color, 40)} />
        </span>
        <span
          className="absolute -top-1.5 -bottom-1.5 w-[2px] rounded-full bg-zinc-900 shadow-[0_0_0_1.5px_white] transition-[inset-inline-start,opacity] duration-500 motion-reduce:transition-none"
          style={{
            insetInlineStart: `calc(${pct(price)}% - 2px)`,
            opacity: price > 0 ? 1 : 0,
            transitionTimingFunction: EASE,
          }}
        />
      </span>
      <span className="text-end text-[0.9375rem] font-semibold tabular-nums">{formatGbp(r.keep)}</span>
    </button>
  );
}

function Legend({ showPostage }: { showPostage: boolean }) {
  const swatch = 'inline-block h-2.5 w-4 rounded-[3px]';
  return (
    <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-zinc-500">
      <li className="flex items-center gap-2">
        <span aria-hidden className={swatch} style={{ background: 'linear-gradient(90deg,#09B1BA 0 33%,#FF2300 33% 66%,#0064D2 66%)' }} />
        Your profit
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden className={`${swatch} bg-zinc-300`} />
        Your costs back
      </li>
      {showPostage ? (
        <li className="flex items-center gap-2">
          <span aria-hidden className={`${swatch} border border-dashed border-zinc-400`} />
          Postage you pay
        </li>
      ) : null}
      <li className="flex items-center gap-2">
        <span aria-hidden className={swatch} style={hatch('#52525b', 60)} />
        Fees, the platform&rsquo;s money
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden className="inline-block h-3.5 w-[2px] rounded-full bg-zinc-900" />
        Your price. Fees past it are paid by the buyer
      </li>
    </ul>
  );
}

function Line({
  label,
  detail,
  amount,
  sign,
  strong,
}: {
  label: string;
  detail?: string;
  amount: number;
  sign?: '+' | '-';
  strong?: boolean;
}) {
  return (
    <div className={`flex items-baseline justify-between gap-6 py-1.5 ${strong ? 'border-t border-zinc-200 pt-2.5' : ''}`}>
      <dt className={strong ? 'font-semibold text-zinc-950' : 'text-zinc-700'}>
        {label}
        {detail ? <span className="block text-xs text-zinc-500">{detail}</span> : null}
      </dt>
      <dd className={`shrink-0 tabular-nums ${strong ? 'font-semibold text-zinc-950' : 'text-zinc-700'}`}>
        {sign === '-' ? '− ' : sign === '+' ? '+ ' : ''}
        {formatGbp(amount)}
      </dd>
    </div>
  );
}

function Receipt({ result: r, inputs, best }: { result: PlatformResult; inputs: FeeInputs; best: PlatformResult }) {
  const meta = PLATFORM_META[r.id];
  const buyerPostage = inputs.buyerPaysPostage || r.id === 'vinted';
  const match = best.keep > r.keep && inputs.price > 0 ? priceToKeep(r.id, best.keep, inputs) : null;
  const fee = r.buyerFee;
  const feeDetail =
    fee.kind === 'estimate' && fee.low !== undefined && fee.high !== undefined
      ? `Estimate. Vinted's range on this price is ${formatGbp(fee.low)} to ${formatGbp(fee.high)}`
      : fee.kind === 'upTo'
        ? 'The most Depop charges; often less'
        : undefined;

  return (
    <div className="px-1 pb-6 sm:ps-[10.5rem]">
      <div className="grid gap-x-10 gap-y-6 text-sm md:grid-cols-2">
        <div>
          <p className="mb-1 text-xs font-medium text-zinc-500">What the buyer pays</p>
          <dl>
          <Line label="Your price" amount={inputs.price} />
          {fee.kind !== 'none' ? <Line label={fee.label.replace(', paid by the buyer', '')} detail={feeDetail} amount={fee.amount} sign="+" /> : null}
          {buyerPostage && inputs.postage > 0 ? <Line label="Postage" amount={inputs.postage} sign="+" /> : null}
          <Line label="Buyer pays" amount={r.buyerPays} strong />
          </dl>
        </div>
        <div>
          <p className="mb-1 text-xs font-medium text-zinc-500">What you take home</p>
          <dl>
          <Line label="Your price" amount={inputs.price} />
          {r.sellerFees.length === 0 ? (
            <Line label={`No ${meta.short} seller fees`} amount={0} />
          ) : (
            r.sellerFees.map((f) => <Line key={f.label} label={f.label} detail={f.detail} amount={f.amount} sign="-" />)
          )}
          {r.postageYouPay > 0 ? <Line label="Postage you pay" amount={r.postageYouPay} sign="-" /> : null}
          <Line label="You keep" amount={r.keep} strong />
          {inputs.itemCost > 0 ? <Line label="What you paid" amount={inputs.itemCost} sign="-" /> : null}
          {inputs.packaging > 0 ? <Line label="Packaging" amount={inputs.packaging} sign="-" /> : null}
          {inputs.itemCost + inputs.packaging > 0 ? <Line label="Profit" amount={r.profit} strong /> : null}
          </dl>
        </div>
      </div>
      {match !== null ? (
        <p className="mt-5 rounded-xl bg-zinc-100/80 px-4 py-3 text-sm text-zinc-700">
          To keep {formatGbp(best.keep)} here, as you would on {PLATFORM_META[best.id].short}, list it at{' '}
          <span className="font-semibold text-zinc-950 tabular-nums">{formatGbp(match)}</span>.
        </p>
      ) : null}
      {inputs.buyerPaysPostage && inputs.postage > 0 && r.id !== 'vinted' ? (
        <p className="mt-3 text-[0.8125rem] text-zinc-500">
          The buyer&apos;s {formatGbp(inputs.postage)} postage pays for your label, so it nets out of what you keep.
        </p>
      ) : null}
      {r.notes.map((n) => (
        <p key={n} className="mt-3 text-[0.8125rem] text-zinc-500">
          {n}
        </p>
      ))}
      <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[0.8125rem]">
        <a href={meta.feePage} target="_blank" rel="noopener noreferrer" className="text-zinc-600 underline decoration-zinc-300 underline-offset-4 hover:text-zinc-950 hover:decoration-zinc-500">
          {meta.short.replace(/ (private|business)$/, '')}&rsquo;s fee page
        </a>
        {meta.guide ? (
          <Link href={meta.guide} className="text-zinc-600 underline decoration-zinc-300 underline-offset-4 hover:text-zinc-950 hover:decoration-zinc-500">
            Our guide to {meta.short.replace(/ (private|business)$/, '')} fees
          </Link>
        ) : null}
      </p>
    </div>
  );
}

function YearSummary({
  projection: p,
  perMonth,
  platform,
  otherIncome,
  region,
}: {
  projection: ReturnType<typeof projectYear>;
  perMonth: number;
  platform: string;
  otherIncome: number;
  region: Region;
}) {
  const t = p.tax;
  const year = t.year;
  const handOff = (e: React.MouseEvent) => {
    // A new-tab click would leave the figures behind in this tab for a later,
    // unrelated visit to pick up; only a plain click hands them over.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    try {
      sessionStorage.setItem(
        TAX_PREFILL_KEY,
        JSON.stringify({ sales: p.sales, costs: p.costs, otherIncome, region, at: Date.now() }),
      );
    } catch {
      // Private mode can refuse storage; the tax page then opens with defaults.
    }
  };

  let body: React.ReactNode;
  if (perMonth <= 0) {
    body = <>Add how many you sell a month to see the year.</>;
  } else if (t.status === 'under-allowance') {
    body = (
      <>
        That comes to <strong className="font-semibold text-zinc-950">{formatGbpWhole(p.sales)}</strong> of
        sales, under the {formatGbpWhole(year.tradingAllowance)} trading allowance. No tax,
        and nothing to tell HMRC.
      </>
    );
  } else if (p.profit <= 0) {
    body = (
      <>
        That comes to {formatGbpWhole(p.sales)} of sales and{' '}
        {p.profit < 0 ? `a ${formatGbpWhole(-p.profit)} loss` : 'no profit'}, so no tax. You are over the{' '}
        {formatGbpWhole(year.tradingAllowance)} allowance, so you still register for Self Assessment by{' '}
        {year.registerBy}.
      </>
    );
  } else if (t.total <= 0) {
    body = (
      <>
        That comes to {formatGbpWhole(p.sales)} of sales and {formatGbpWhole(p.profit)} profit. No tax on that,
        but you are over the {formatGbpWhole(year.tradingAllowance)} allowance, so you
        register for Self Assessment by {year.registerBy}.
      </>
    );
  } else {
    body = (
      <>
        That comes to {formatGbpWhole(p.sales)} of sales and {formatGbpWhole(p.profit)} profit. Set aside about{' '}
        <strong className="font-semibold text-zinc-950">{formatGbp(t.total)}</strong> for tax, or{' '}
        <strong className="font-semibold text-zinc-950">{formatGbp(p.perSale)} from each sale</strong>.
      </>
    );
  }

  return (
    <div className="mt-5 border-t border-zinc-200 pt-4">
      <p className="text-[0.9375rem] leading-relaxed text-zinc-600">
        {perMonth > 0 ? <>{perMonth} a month on {platform}. </> : null}
        {body}
      </p>
      <Link
        href="/tools/reseller-tax-calculator"
        onClick={handOff}
        className="mt-1.5 inline-flex items-center gap-1.5 py-1.5 text-sm font-medium text-zinc-950 underline decoration-zinc-300 underline-offset-4 hover:decoration-zinc-900"
      >
        See the full tax breakdown
      </Link>
    </div>
  );
}
