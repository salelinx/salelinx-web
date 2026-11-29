'use client';

import { useEffect, useMemo, useState, type RefObject } from 'react';
import { Link } from '@/i18n/navigation';
import { formatGbp, formatGbpWhole, formatPercent } from '@/lib/calculators/money';
import {
  DEFAULT_TAX_INPUTS,
  TAX_CHECKED,
  TAX_SOURCES,
  TAX_YEARS,
  type Region,
  type TaxInputs,
  type TaxResult,
  type TaxYearId,
  calculateTax,
} from '@/lib/calculators/tax';
import { NumberField, Segmented, hatch } from './controls';
import { BarSeg, Collapse, heroSize, useTween } from './motion';
import { MobileAnswerBar, useAnswerBar } from './MobileAnswerBar';

// The fee calculator's "See the full tax breakdown" link leaves its yearly
// figures here. sessionStorage rather than the URL, because one of them is
// the person's income.
export const TAX_PREFILL_KEY = 'slx-tax-prefill';

const INK = '#18181b';

export function TaxCalculator() {
  const [inputs, setInputs] = useState<TaxInputs>(DEFAULT_TAX_INPUTS);

  useEffect(() => {
    let raw: string | null = null;
    try {
      raw = sessionStorage.getItem(TAX_PREFILL_KEY);
      sessionStorage.removeItem(TAX_PREFILL_KEY);
    } catch {
      return;
    }
    if (!raw) return;
    try {
      const v = JSON.parse(raw) as Partial<Record<'sales' | 'costs' | 'otherIncome' | 'at', number>> & {
        region?: Region;
      };
      // Only a hand-off from a click moments ago; never stale figures from earlier.
      if (typeof v.at !== 'number' || Date.now() - v.at > 10 * 60 * 1000) return;
      const num = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : undefined);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hand-off from the fee calculator after hydration
      setInputs((prev) => ({
        ...prev,
        selling: 'trading',
        sales: num(v.sales) ?? prev.sales,
        costs: num(v.costs) ?? prev.costs,
        otherIncome: num(v.otherIncome) ?? prev.otherIncome,
        region: v.region === 'scotland' ? 'scotland' : 'ruk',
      }));
    } catch {
      // Ignore a malformed hand-off.
    }
  }, []);

  const set = <K extends keyof TaxInputs>(key: K, value: TaxInputs[K]) =>
    setInputs((prev) => ({ ...prev, [key]: value }));

  const result = useMemo(() => calculateTax(inputs), [inputs]);
  const nextYear = useMemo(
    () => (inputs.year === '2026-27' ? calculateTax({ ...inputs, year: '2027-28' }) : null),
    [inputs],
  );
  const year = result.year;
  const { panelRef, answerRef, show: showBar } = useAnswerBar();
  const barFigure = useTween(result.status === 'taxable' ? result.total : 0);

  return (
    <div ref={panelRef}>
      <div className="overflow-clip rounded-[1.75rem] border border-zinc-200 bg-white shadow-[0_1px_0_rgba(0,0,0,0.02),0_30px_60px_-30px_rgba(24,24,27,0.18)]">
        <div className="grid lg:grid-cols-[minmax(0,22.5rem)_minmax(0,1fr)]">
          <div className="border-b border-zinc-200 bg-zinc-50/60 lg:border-e lg:border-b-0">
            <form
              onSubmit={(e) => e.preventDefault()}
              className="space-y-6 p-6 sm:p-8 lg:sticky lg:top-16 lg:max-h-[calc(100dvh-4rem)] lg:overflow-y-auto lg:[scrollbar-width:thin]"
            >
              <h2 className="text-base font-semibold tracking-tight">Your selling</h2>
              <Segmented
                legend="What do you sell?"
                name="selling"
                value={inputs.selling}
                options={[
                  { value: 'trading', label: 'Things I buy or make to sell' },
                  { value: 'own', label: 'My own unwanted things' },
                ]}
                onChange={(v) => set('selling', v)}
              />
              <Segmented
                legend="Tax year"
                hint="Tax years run from 6 April to 5 April."
                name="tax-year"
                value={inputs.year}
                options={TAX_YEARS.map((y) => ({
                  value: y.id as TaxYearId,
                  label: y.id.replace('-', '/'),
                }))}
                onChange={(v) => set('year', v)}
              />
              <Collapse open={inputs.selling === 'trading'}>
                <div className="space-y-6">
                  <NumberField
                    label="Sales in the tax year"
                    hint="Everything buyers paid you, on every platform, before fees or costs"
                    size="lg"
                    whole
                    value={inputs.sales}
                    onChange={(v) => set('sales', v)}
                  />
                  <NumberField
                    label="Costs"
                    hint="Stock, postage, packaging and platform fees"
                    whole
                    value={inputs.costs}
                    onChange={(v) => set('costs', v)}
                  />
                  <NumberField
                    label="Other income before tax"
                    hint="Salary or pension for the year. £0 if reselling is all you do"
                    whole
                    value={inputs.otherIncome}
                    onChange={(v) => set('otherIncome', v)}
                  />
                  <Segmented
                    legend="Where you live"
                    name="region"
                    value={inputs.region}
                    options={[
                      { value: 'ruk', label: 'England, Wales or NI' },
                      { value: 'scotland', label: 'Scotland' },
                    ]}
                    onChange={(v) => set('region', v)}
                  />
                </div>
              </Collapse>
            </form>
          </div>

          <section aria-label="Results" className="min-w-0 p-6 sm:p-8">
            <Answer result={result} inputs={inputs} figureRef={answerRef} />
            {result.status === 'taxable' ? (
              <div key="taxable" className="slx-enter">
                <ProfitBar result={result} />
                <Breakdown result={result} inputs={inputs} />
                <Timeline result={result} />
                <Notes result={result} nextYear={nextYear} otherIncome={inputs.otherIncome} region={inputs.region} />
              </div>
            ) : result.status === 'loss' ? (
              <div key="loss" className="slx-enter">
                <Timeline result={result} />
              </div>
            ) : null}
          </section>
        </div>
        <div className="border-t border-zinc-200 px-6 py-4 text-[0.8125rem] leading-relaxed text-zinc-500 sm:px-8">
          <p>
            An estimate, not tax advice. Rates for {year.short} checked {TAX_CHECKED} against{' '}
            <a href={TAX_SOURCES.incomeTax} target="_blank" rel="noopener noreferrer" className="underline decoration-zinc-300 underline-offset-4 hover:text-zinc-900">
              GOV.UK
            </a>
            . It assumes your other income is taxed through PAYE with a standard tax code, and leaves out
            Student Loan repayments, pension contributions, Marriage Allowance and savings income. Nothing you
            type leaves your browser.
          </p>
        </div>
      </div>
      <MobileAnswerBar
        show={showBar && inputs.selling === 'trading'}
        label={result.status === 'taxable' ? `Set aside for ${year.short}` : 'Tax to pay'}
        figure={formatGbp(barFigure)}
        answerRef={answerRef}
      />
    </div>
  );
}

function Answer({
  result: r,
  inputs,
  figureRef,
}: {
  result: TaxResult;
  inputs: TaxInputs;
  figureRef: RefObject<HTMLParagraphElement | null>;
}) {
  const year = r.year;
  const shown = useTween(r.status === 'taxable' ? r.total : 0);
  const allowance = formatGbpWhole(year.tradingAllowance);
  let label: string;
  let figure: string;
  let body: React.ReactNode;

  switch (r.status) {
    case 'own-things':
      label = 'Selling your own things';
      figure = formatGbp(0);
      body = (
        <>
          Selling things you owned and used yourself is not trading, so there is usually no tax and nothing
          to tell HMRC, however many you sell. The exception is a single item or set sold for more than
          £6,000, where{' '}
          <a href="https://www.gov.uk/capital-gains-tax-personal-possessions" target="_blank" rel="noopener noreferrer" className="underline decoration-zinc-300 underline-offset-4 hover:text-zinc-950">
            Capital Gains Tax
          </a>{' '}
          can apply. Platforms may still report your sales; see{' '}
          <Link href="/blog/does-vinted-report-to-hmrc" className="underline decoration-zinc-300 underline-offset-4 hover:text-zinc-950">
            what the 30 sales rule means
          </Link>
          .
        </>
      );
      break;
    case 'under-allowance':
      label = 'Nothing to pay or tell HMRC';
      figure = formatGbp(0);
      body = (
        <>
          {formatGbpWhole(inputs.sales)} of sales is within the {allowance} trading allowance for {year.short}
          {year.allowanceInLaw ? '' : ' (announced, not yet law)'}. The allowance counts sales before costs,
          so keep an eye on the total, not the profit.
          {inputs.costs > inputs.sales
            ? ' Your costs are more than your sales: you could still register to claim the loss against future profits.'
            : ''}
        </>
      );
      break;
    case 'loss':
      label = 'No tax to pay';
      figure = formatGbp(0);
      body = (
        <>
          {inputs.costs > inputs.sales
            ? 'Your costs are more than your sales, so there is no profit to tax, and the loss can reduce future tax.'
            : 'Your costs match your sales, so there is no profit to tax.'}{' '}
          Sales are over the {allowance} allowance, so you still register and file a return.
        </>
      );
      break;
    default:
      if (r.total <= 0) {
        label = 'No tax to pay';
        figure = formatGbp(0);
        body = (
          <>
            Your {formatGbpWhole(r.taxableProfit)} of taxable profit fits inside your{' '}
            {formatGbpWhole(year.personalAllowance)} Personal Allowance, and National Insurance only starts on profit over{' '}
            {formatGbpWhole(year.class4.lower)}. Sales are over the {allowance} allowance, so you still register and file a
            return.
          </>
        );
        break;
      }
      label = `Set aside for ${year.short}`;
      figure = formatGbp(r.total);
      body = (
        <>
          <span className="font-medium text-zinc-950">{formatPercent(r.shareOfProfit)} of your {formatGbpWhole(r.profit)} profit</span>
          , about {formatGbp(r.total / 12)} a month.{' '}
          {r.class4 > 0
            ? `Income Tax ${formatGbp(r.incomeTax)} plus National Insurance ${formatGbp(r.class4)}.`
            : `All Income Tax: National Insurance only starts on profit over ${formatGbpWhole(year.class4.lower)}.`}
        </>
      );
  }

  return (
    <div>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {label}: {figure}.
      </p>
      <p className="text-[0.9375rem] text-zinc-500">{label}</p>
      <p
        ref={figureRef}
        aria-hidden
        className={`mt-1 leading-none font-semibold tracking-[-0.045em] tabular-nums transition-[font-size] duration-300 ${heroSize(figure)}`}
      >
        {formatGbp(shown)}
      </p>
      <p className="mt-3 max-w-xl text-[0.9375rem] leading-relaxed text-zinc-600">{body}</p>
    </div>
  );
}

function ProfitBar({ result: r }: { result: TaxResult }) {
  const scale = Math.max(r.profit, r.total, 1);
  const keep = Math.max(0, r.profit - r.total);
  const pct = (n: number) => (n / scale) * 100;
  return (
    <div className="mt-8">
      <div aria-hidden className="flex h-3 w-full">
        <BarSeg width={pct(keep)} style={{ background: INK }} />
        <BarSeg width={pct(r.incomeTax)} style={hatch(INK, 75)} />
        <BarSeg width={pct(r.class4)} style={hatch(INK, 35)} />
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-zinc-500">
        <li className="flex items-center gap-2">
          <span aria-hidden className="inline-block h-2.5 w-4 rounded-[3px]" style={{ background: INK }} />
          You keep {formatGbp(keep)}
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="inline-block h-2.5 w-4 rounded-[3px]" style={hatch(INK, 75)} />
          Income Tax {formatGbp(r.incomeTax)}
        </li>
        {r.class4 > 0 ? (
          <li className="flex items-center gap-2">
            <span aria-hidden className="inline-block h-2.5 w-4 rounded-[3px]" style={hatch(INK, 35)} />
            National Insurance {formatGbp(r.class4)}
          </li>
        ) : null}
      </ul>
    </div>
  );
}

function Row({
  label,
  detail,
  amount,
  sign,
  strong,
  indent,
}: {
  label: string;
  detail?: string;
  amount: number;
  sign?: '-';
  strong?: boolean;
  indent?: boolean;
}) {
  return (
    <div className={`flex items-baseline justify-between gap-6 py-1.5 ${strong ? 'border-t border-zinc-200 pt-2.5' : ''} ${indent ? 'ps-4' : ''}`}>
      <dt className={strong ? 'font-semibold text-zinc-950' : 'text-zinc-700'}>
        {label}
        {detail ? <span className="block text-xs text-zinc-500">{detail}</span> : null}
      </dt>
      <dd className={`shrink-0 tabular-nums ${strong ? 'font-semibold text-zinc-950' : 'text-zinc-700'}`}>
        {sign ? '− ' : ''}
        {formatGbp(amount)}
      </dd>
    </div>
  );
}

function Breakdown({ result: r, inputs }: { result: TaxResult; inputs: TaxInputs }) {
  const year = r.year;
  const sliced = r.slices.reduce((s, b) => s + b.amount, 0);
  const taxFree = Math.max(0, r.taxableProfit + r.allowanceLost - sliced);
  const { lower, upper } = year.class4;
  const mainBase = Math.max(0, Math.min(r.taxableProfit, upper) - lower);
  const addBase = Math.max(0, r.taxableProfit - upper);

  return (
    <div className="mt-9 grid gap-x-10 gap-y-7 text-sm md:grid-cols-2">
      <div>
        <h3 className="mb-1 text-xs font-medium text-zinc-500">Taxable profit</h3>
        <dl>
          <Row label="Sales" amount={inputs.sales} />
          {r.deduction === 'allowance' ? (
            <Row label="Trading allowance" detail="Claimed instead of your costs" amount={r.deductionAmount} sign="-" />
          ) : (
            <Row label="Costs" detail="Claimed instead of the trading allowance" amount={r.deductionAmount} sign="-" />
          )}
          <Row label="Taxable profit" amount={r.taxableProfit} strong />
        </dl>
      </div>
      <div>
        <h3 className="mb-1 text-xs font-medium text-zinc-500">
          Income Tax{inputs.region === 'scotland' ? ', Scottish rates' : ''}
        </h3>
        <dl>
          {taxFree > 0.5 ? (
            <Row label="Personal Allowance, 0%" detail={`On ${formatGbpWhole(taxFree)}`} amount={0} />
          ) : null}
          {r.slices.map((s) => (
            <Row
              key={s.name}
              label={`${s.name}, ${formatPercent(s.rate, 0)}`}
              detail={`On ${formatGbpWhole(s.amount)}`}
              amount={s.tax}
            />
          ))}
          <Row label="Income Tax" amount={r.incomeTax} strong />
        </dl>
        {r.allowanceLost > 0 ? (
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">
            Includes {formatGbpWhole(r.allowanceLost)} of Personal Allowance lost, because your income is over{' '}
            {formatGbpWhole(year.taperFrom)}.
          </p>
        ) : null}
      </div>
      <div>
        <h3 className="mb-1 text-xs font-medium text-zinc-500">Class 4 National Insurance</h3>
        <dl>
          {r.class4 === 0 ? (
            <Row label="Nothing to pay" detail={`Profit is under ${formatGbpWhole(lower)}`} amount={0} />
          ) : (
            <>
              <Row label="Main rate, 6%" detail={`On ${formatGbpWhole(mainBase)}, profit from ${formatGbpWhole(lower)} to ${formatGbpWhole(upper)}`} amount={r.class4Main} />
              {addBase > 0 ? <Row label="Additional rate, 2%" detail={`On ${formatGbpWhole(addBase)} above ${formatGbpWhole(upper)}`} amount={r.class4Additional} /> : null}
            </>
          )}
          <Row label="National Insurance" amount={r.class4} strong />
        </dl>
      </div>
      <div>
        <h3 className="mb-1 text-xs font-medium text-zinc-500">Total for {year.short}</h3>
        <dl>
          <Row label="Income Tax" amount={r.incomeTax} />
          <Row label="National Insurance" amount={r.class4} />
          <Row label="Set aside" amount={r.total} strong />
        </dl>
      </div>
    </div>
  );
}

function Timeline({ result: r }: { result: TaxResult }) {
  const year = r.year;
  const poa = r.paymentsOnAccount;
  const steps: { date: string; text: React.ReactNode }[] = [
    {
      date: year.registerBy,
      text: (
        <>
          <a href={TAX_SOURCES.register} target="_blank" rel="noopener noreferrer" className="underline decoration-zinc-300 underline-offset-4 hover:text-zinc-950">
            Register for Self Assessment
          </a>{' '}
          if you have not before.
        </>
      ),
    },
    {
      date: year.fileAndPayBy,
      text: poa.due ? (
        <>
          File online and pay <span className="font-medium text-zinc-950 tabular-nums">{formatGbp(poa.firstBill)}</span>:
          the {formatGbp(r.total)} bill plus a first{' '}
          <a href={TAX_SOURCES.paymentsOnAccount} target="_blank" rel="noopener noreferrer" className="underline decoration-zinc-300 underline-offset-4 hover:text-zinc-950">
            payment on account
          </a>{' '}
          of {formatGbp(poa.each)} towards next year.
        </>
      ) : (
        <>
          File online and pay{' '}
          {r.total > 0 ? <span className="font-medium text-zinc-950 tabular-nums">{formatGbp(r.total)}</span> : 'anything owed'}.
        </>
      ),
    },
  ];
  if (poa.due) {
    steps.push({
      date: year.secondPaymentOnAccount,
      text: <>Pay the second payment on account, {formatGbp(poa.each)}.</>,
    });
  }

  return (
    <div className="mt-9">
      <h3 className="text-sm font-semibold">What to do and when</h3>
      <ol className="mt-3 border-t border-zinc-200">
        {steps.map((s) => (
          <li key={s.date} className="grid gap-1 border-b border-zinc-200 py-3 text-sm sm:grid-cols-[9.5rem_1fr] sm:gap-4">
            <span className="font-medium text-zinc-950 tabular-nums">{s.date}</span>
            <span className="text-zinc-600">{s.text}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Notes({
  result: r,
  nextYear,
  otherIncome,
  region,
}: {
  result: TaxResult;
  nextYear: TaxResult | null;
  otherIncome: number;
  region: Region;
}) {
  const year = r.year;
  const notes: React.ReactNode[] = [];

  if (r.deductionSaving > 0) {
    notes.push(
      r.deduction === 'allowance' ? (
        <>Claiming the {formatGbpWhole(year.tradingAllowance)} trading allowance instead of your costs saves you {formatGbp(r.deductionSaving)}. You can only claim one.</>
      ) : (
        <>Claiming your costs instead of the {formatGbpWhole(year.tradingAllowance)} trading allowance saves you {formatGbp(r.deductionSaving)}. You can only claim one, so keep the receipts.</>
      ),
    );
  }
  if (nextYear && nextYear.total < r.total) {
    notes.push(
      <>
        From 6 April 2027 the trading allowance is due to rise to £3,000. The same figures in 2027/28 would cost{' '}
        {formatGbp(nextYear.total)}, {formatGbp(r.total - nextYear.total)} less
        {nextYear.status === 'under-allowance' ? ', with nothing to tell HMRC' : ''}.
      </>,
    );
  }
  if (!year.allowanceInLaw) {
    notes.push(<>The £3,000 allowance for {year.short} was announced at Budget 2026 and still has to pass into law.</>);
  }
  if (year.scottishProvisional && region === 'scotland') {
    notes.push(<>Scotland has not set its {year.short} bands yet, so Scottish figures use 2026/27 rates.</>);
  }
  // Someone with a job already gets National Insurance credits through PAYE,
  // so the voluntary Class 2 point only matters with little other income.
  if (r.belowSmallProfits && otherIncome < year.personalAllowance) {
    notes.push(
      <>
        If reselling is your main work, profit under {formatGbpWhole(year.smallProfitsThreshold)} does not earn National
        Insurance credits on its own. You can pay voluntary Class 2 at {formatGbp(year.class2Weekly)} a week to protect your
        State Pension.
      </>,
    );
  }
  if (r.mtdFrom) {
    notes.push(
      <>
        Sales this size bring you into{' '}
        <a href={TAX_SOURCES.mtd} target="_blank" rel="noopener noreferrer" className="underline decoration-zinc-300 underline-offset-4 hover:text-zinc-950">
          Making Tax Digital
        </a>{' '}
        from {r.mtdFrom}: digital records and quarterly updates.
      </>,
    );
  }
  if (r.overVatThreshold) {
    notes.push(<>Over £90,000 of sales in 12 months means registering for VAT. Second-hand stock can use the VAT margin scheme.</>);
  }
  notes.push(
    <>
      Vinted, Depop and eBay each report you to HMRC at 30 sales or about £1,700 in a calendar year. A report is not a tax
      bill: what you owe depends on whether you are trading and on your profit.
    </>,
  );

  return (
    <div className="mt-9">
      <h3 className="text-sm font-semibold">Worth knowing</h3>
      <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-zinc-600">
        {notes.map((n, i) => (
          <li key={i} className="relative ps-4 before:absolute before:start-0 before:top-[0.6em] before:h-1 before:w-1 before:rounded-full before:bg-zinc-400">
            {n}
          </li>
        ))}
      </ul>
    </div>
  );
}
