// Build-time help text for every tool page: how-to steps and FAQs (also emitted as HowTo and FAQPage JSON-LD).
// Written by hand (no AI in CI). Rates quoted here come from lib/finance/rules.ts and lib/finance/extra.ts.
import type { ToolSeoContent } from './seo';

function seo(
  howToTitle: string,
  enter: string,
  read: string,
  compare: string,
  faqs: readonly [string, string][],
): ToolSeoContent {
  return {
    howToTitle,
    steps: [
      { title: 'Enter your numbers', text: enter },
      { title: 'Read the result', text: read },
      { title: 'Compare options', text: compare },
    ],
    faqs: faqs.map(([question, answer]) => ({ question, answer })),
  };
}

export const TOOL_CONTENT: Readonly<Record<string, ToolSeoContent>> = {
  'income-tax': seo(
    'How to work out your income tax for tax year 2026-27',
    'Type your gross yearly income, tick the box if you are salaried, pick your age group and add your old regime deductions.',
    'The page shows the tax in the new regime and the old regime side by side, with rebate, surcharge and 4% cess.',
    'Change the deductions to see when the old regime starts to save tax.',
    [
      [
        'Is salary up to Rs 12.75 lakh tax-free in the new regime?',
        'Yes for TY 2026-27. The Rs 75,000 standard deduction brings Rs 12.75 lakh down to Rs 12 lakh of taxable income, and the rebate makes tax on Rs 12 lakh nil. Income just above that gets marginal relief.',
      ],
      [
        'Which regime is the default?',
        'The new regime is the default under the Income-tax Act, 2025. You can choose the old regime when you file, if it gives you lower tax.',
      ],
      [
        'Does this include capital gains?',
        'No. Gains taxed at special rates, such as listed equity gains, are left out. Use the capital gains calculator for those.',
      ],
    ],
  ),
  'salary-in-hand': seo(
    'How to convert CTC to monthly in-hand salary',
    'Enter your yearly CTC, the basic pay share, how PF is worked out, professional tax and your tax regime.',
    'The page shows your monthly and yearly in-hand pay and a line-by-line breakdown from CTC to take-home.',
    'Switch the regime or the PF option to see how much each one changes your take-home pay.',
    [
      [
        'Why is my in-hand salary lower than CTC divided by 12?',
        'CTC includes the employer PF share and often gratuity, which you do not get each month. Your own PF, professional tax and income tax are then taken out of the gross salary.',
      ],
      [
        'What is the PF wage ceiling?',
        'PF is compulsory on basic pay up to Rs 15,000 a month. Many employers cap PF at 12% of Rs 15,000, which is Rs 1,800 a month. Some pay PF on the full basic.',
      ],
    ],
  ),
  hra: seo(
    'How to calculate HRA exemption',
    'Enter your yearly basic plus DA, the HRA you receive, the rent you pay and whether you live in a metro.',
    'The exempt HRA is the smallest of three limits. The page shows all three and the taxable part.',
    'Try a different rent to see where the exemption stops growing.',
    [
      ['Can I claim HRA in the new regime?', 'No. HRA exemption is available only in the old regime.'],
      [
        'Which cities count as metros?',
        'For the 50% limit this tool uses Delhi, Mumbai, Kolkata, Chennai, Bengaluru, Hyderabad, Pune and Ahmedabad, as listed in the Income-tax Rules 2026. Other cities use 40%.',
      ],
    ],
  ),
  'capital-gains': seo(
    'How to calculate capital gains tax in India',
    'Pick what you sold, then enter the cost, the sale value, how many months you held it and your slab rate.',
    'The page tells you whether the gain is short-term or long-term, the rate, the exemption used and the total tax with cess.',
    'Change the months held to see the effect of crossing the 12-month or 24-month line.',
    [
      [
        'What are the equity capital gains rates?',
        'For listed shares and equity funds with STT paid, short-term gains are taxed at 20% and long-term gains (held more than 12 months) at 12.5% above a yearly exemption of Rs 1,25,000.',
      ],
      [
        'How are debt fund gains taxed?',
        'Units of debt mutual funds bought on or after 1 April 2023 are taxed at your slab rate however long you hold them.',
      ],
    ],
  ),
  gratuity: seo(
    'How to calculate gratuity',
    'Enter your last monthly basic plus DA, the years and months of service, and whether the Gratuity Act covers your employer.',
    'The page shows the gratuity amount and how much of it is tax-free.',
    'Add a few months of service to see when the years counted round up.',
    [
      [
        'What is the gratuity formula?',
        'If the Gratuity Act covers you: last basic plus DA x 15 / 26 x years of service, where more than 6 months counts as a full year.',
      ],
      [
        'How much gratuity is tax-free?',
        'For private sector employees up to Rs 20 lakh is tax-free. For government employees it is fully tax-free.',
      ],
    ],
  ),
  gst: seo(
    'How to add or remove GST',
    'Enter an amount, pick the GST rate and choose whether to add GST or take it out of a total.',
    'The page shows the base amount, the GST, the total and the CGST, SGST and IGST split.',
    'Switch the rate to compare the 5%, 18% and 40% slabs.',
    [
      [
        'What are the main GST rates now?',
        'Since 22 September 2025 the main slabs are 5%, 18% and a 40% rate for a short list of de-merit goods, plus special rates such as 0.25% and 3%.',
      ],
      [
        'When is IGST charged instead of CGST and SGST?',
        'IGST applies when the supplier and the buyer are in different states. Within one state the tax is split equally into CGST and SGST.',
      ],
    ],
  ),
  sip: seo(
    'How to calculate SIP returns',
    'Enter the monthly amount, the yearly return you expect, the number of years and an inflation rate.',
    'The page shows what you invest, the estimated value at the end and that value in today’s money.',
    'Try a lower return to see a cautious case, and open the year-by-year table.',
    [
      [
        'Is the SIP return guaranteed?',
        'No. Mutual fund returns go up and down. The calculator assumes one steady yearly return so you can plan, not predict.',
      ],
      [
        'Why show the value in today’s money?',
        'Prices rise over time. Dividing by inflation shows what the future amount would buy today.',
      ],
    ],
  ),
  'step-up-sip': seo(
    'How to calculate a step-up SIP',
    'Enter the starting monthly amount, the yearly step-up, the expected return and the number of years.',
    'The page shows the total invested, the final value and the monthly SIP in the last year.',
    'Compare a 0% step-up with 10% to see the effect of raising your SIP each year.',
    [
      [
        'What is a step-up SIP?',
        'A SIP where the monthly amount rises by a fixed percentage every year, often in line with salary growth.',
      ],
      [
        'When does the step-up apply?',
        'In this calculator the amount rises at the start of each new year of the SIP.',
      ],
    ],
  ),
  lumpsum: seo(
    'How to calculate lumpsum investment returns',
    'Enter the amount, the expected yearly return, the number of years and inflation.',
    'The page shows the future value, the gain and the value in today’s money.',
    'Compare it with the SIP calculator to see investing all at once against monthly.',
    [
      ['What formula is used?', 'Future value = amount x (1 + yearly return) to the power of years.'],
      [
        'Does it include tax?',
        'No. Gains may be taxed when you sell. Use the capital gains calculator for that.',
      ],
    ],
  ),
  swp: seo(
    'How to plan a systematic withdrawal plan (SWP)',
    'Enter the starting corpus, the monthly withdrawal, the expected return and the number of years.',
    'The page shows how long the money lasts, the total withdrawn and the balance left.',
    'Lower the withdrawal until the corpus lasts as long as you need.',
    [
      [
        'How is the balance worked out?',
        'Each month the balance earns one month of return and the withdrawal is taken out, until the money runs out or the period ends.',
      ],
      [
        'Is SWP income taxed?',
        'Each withdrawal is a sale of units, so only the gain part is taxed under the capital gains rules.',
      ],
    ],
  ),
  cagr: seo(
    'How to calculate CAGR',
    'Enter the start value, the end value and the number of years between them.',
    'The page shows the compound annual growth rate and the absolute return.',
    'Use XIRR instead when money went in or out at different dates.',
    [
      [
        'What is CAGR?',
        'The steady yearly growth rate that takes the start value to the end value over the period.',
      ],
      [
        'What is the difference between CAGR and absolute return?',
        'Absolute return is the total change in percent. CAGR spreads that change over the years with compounding.',
      ],
    ],
  ),
  xirr: seo(
    'How to calculate XIRR for SIPs and irregular investments',
    'Write one cash flow per line: the date, a comma and the amount. Money you put in is negative; the current value is positive.',
    'The page shows the annual return, the same way Excel XIRR works, and the total invested and gained.',
    'Add or remove lines to test different exit dates.',
    [
      [
        'Why use XIRR instead of CAGR?',
        'XIRR handles many payments on different dates, such as SIP instalments. CAGR only handles one start and one end value.',
      ],
      [
        'Which amounts are negative?',
        'Money you invest is negative. Money you get back, or the value today, is positive.',
      ],
    ],
  ),
  fire: seo(
    'How to work out your FIRE age',
    'Enter your yearly expenses, age, current investments, monthly investment, expected return, inflation and withdrawal rate.',
    'The page shows the age when your investments could cover your inflated expenses, and the FIRE number.',
    'Raise the monthly investment or lower the withdrawal rate to see how the date moves.',
    [
      [
        'What is the FIRE number?',
        'Yearly expenses divided by the safe withdrawal rate. At 3.5%, Rs 6 lakh of expenses needs about Rs 1.71 crore.',
      ],
      [
        'Why not use the 4% rule?',
        'The 4% rule comes from US data. Higher inflation in India leads many planners to use 3% to 3.5%.',
      ],
    ],
  ),
  'inflation-goal': seo(
    'How to plan a goal with inflation',
    'Enter what the goal costs today, the years to the goal, inflation, the expected return and any savings set aside.',
    'The page shows the future cost and the monthly SIP or lumpsum you need today.',
    'Try a higher inflation rate for goals like education, where costs often rise faster.',
    [
      [
        'Why does the goal cost more in future?',
        'Prices rise each year. A Rs 20 lakh goal at 6% inflation costs about Rs 35.8 lakh in 10 years.',
      ],
      ['Is the existing saving counted?', 'Yes. It grows at the expected return and reduces the shortfall.'],
    ],
  ),
  fd: seo(
    'How to calculate FD maturity',
    'Enter the deposit, the interest rate, the period in months and the compounding frequency.',
    'The page shows the interest earned, the maturity value and the effective yearly yield.',
    'Compare quarterly and monthly compounding at the same rate.',
    [
      [
        'How do most Indian banks compound FDs?',
        'Most banks compound interest every quarter on cumulative FDs.',
      ],
      [
        'Is FD interest taxed?',
        'Yes, at your slab rate. Banks may deduct TDS when interest crosses the threshold.',
      ],
    ],
  ),
  rd: seo(
    'How to calculate RD maturity',
    'Enter the monthly deposit, the interest rate and the number of months.',
    'The page shows the total deposited, the interest and the maturity value.',
    'Compare with a SIP at a market return to see the difference.',
    [
      [
        'What rate does the default use?',
        'The Post Office 5-year RD rate for Q3 FY 2026-27, 6.7%. Bank RD rates differ.',
      ],
      [
        'How is RD interest compounded?',
        'Quarterly, which is the common rule for Indian banks and the Post Office.',
      ],
    ],
  ),
  ppf: seo(
    'How to calculate PPF maturity',
    'Enter the yearly deposit, the period (15 years or more) and the interest rate.',
    'The page shows the total deposited, the interest and the maturity value, year by year.',
    'Extend the period in 5-year blocks to see the effect of staying invested.',
    [
      [
        'What is the PPF rate now?',
        '7.1% a year for Q3 FY 2026-27. The government reviews it every quarter.',
      ],
      [
        'How much can I deposit?',
        'From Rs 500 to Rs 1,50,000 a year. Depositing by 5 April earns interest for the whole year.',
      ],
    ],
  ),
  epf: seo(
    'How to estimate your EPF corpus',
    'Enter your monthly basic plus DA, age, retirement age, contribution, salary growth and current balance.',
    'The page shows the corpus at retirement, with the employer share going to EPS removed.',
    'Change the salary growth to see how much it drives the final corpus.',
    [
      ['What is the EPF interest rate?', '8.25% for FY 2025-26, as recommended by the EPFO board.'],
      [
        'Why is part of the employer share missing?',
        'Of the employer’s 12%, 8.33% goes to the pension scheme (EPS), capped at Rs 1,250 a month on the Rs 15,000 wage ceiling.',
      ],
    ],
  ),
  nps: seo(
    'How to estimate your NPS pension',
    'Enter your monthly contribution, age, exit age, expected return, annuity share and annuity rate.',
    'The page shows the corpus, the lump sum you can take and the estimated monthly pension.',
    'Change the annuity share to compare a bigger lump sum with a bigger pension.',
    [
      [
        'How much of NPS must buy an annuity?',
        'The tool uses at least 40% at normal exit, as in the PFRDA rules it is based on. Check the current PFRDA exit rules before you plan.',
      ],
      [
        'Is the pension amount fixed?',
        'It depends on annuity rates at the time you buy. The calculator uses the rate you enter.',
      ],
    ],
  ),
  ssy: seo(
    'How to calculate Sukanya Samriddhi maturity',
    'Enter the yearly deposit, the girl’s age when the account opens, the opening year and the rate.',
    'The page shows the maturity amount after 21 years and the interest earned.',
    'Compare yearly deposits to plan for education or marriage costs.',
    [
      ['How long do I deposit?', 'For 15 years. The account matures 21 years after it opens.'],
      ['What is the SSY rate?', '8.2% a year for Q3 FY 2026-27.'],
    ],
  ),
  nsc: seo(
    'How to calculate NSC maturity',
    'Enter the amount you invest and the interest rate.',
    'The page shows the maturity value after 5 years and the interest for each year.',
    'Compare it with a 5-year FD at your bank’s rate.',
    [
      [
        'What is the NSC rate?',
        '7.7% a year for Q3 FY 2026-27, fixed for the full 5 years from the day you buy.',
      ],
      [
        'Is NSC interest taxed?',
        'Yes, at your slab rate. In the old regime the reinvested interest of the first four years can count as a fresh deduction.',
      ],
    ],
  ),
  'home-loan-emi': seo(
    'How to calculate home loan EMI',
    'Enter the loan amount, interest rate, tenure and an optional part prepayment.',
    'The page shows the EMI, total interest and, with a prepayment, the interest and months saved.',
    'Compare keeping the EMI with lowering it after a prepayment.',
    [
      [
        'Is it better to cut the tenure or the EMI after a prepayment?',
        'Keeping the EMI and cutting the tenure usually saves more interest. Lowering the EMI eases the monthly budget.',
      ],
      [
        'What formula is used?',
        'EMI = P x r x (1 + r)^n / ((1 + r)^n - 1), with r the monthly rate and n the months.',
      ],
    ],
  ),
  'car-loan-emi': seo(
    'How to calculate car loan EMI',
    'Enter the loan amount, interest rate, tenure and an optional prepayment.',
    'The page shows the EMI, the total interest and the year-by-year repayment.',
    'Try a shorter tenure to see how much interest it saves.',
    [
      [
        'Do car loans allow prepayment?',
        'Many do, sometimes with a fee. Check your loan agreement before you prepay.',
      ],
      [
        'Is the rate reducing balance?',
        'Yes. The calculator uses the reducing-balance method that banks use for EMIs.',
      ],
    ],
  ),
  'personal-loan-emi': seo(
    'How to calculate personal loan EMI',
    'Enter the loan amount, interest rate, tenure and an optional prepayment.',
    'The page shows the EMI, the total interest and the repayment schedule.',
    'Compare two rates to see the real cost of a higher-interest offer.',
    [
      [
        'Why is the total interest so high?',
        'Personal loans are unsecured, so rates are higher. Even a few points of difference add up over the tenure.',
      ],
      ['Does the EMI include processing fees?', 'No. Add fees and GST separately when you compare offers.'],
    ],
  ),
  tds: seo(
    'How to work out the monthly TDS on your salary',
    'Enter your gross yearly salary, the regime you chose with your employer, your age, old regime deductions, the salary months left and any TDS already deducted.',
    'The page shows the monthly TDS for the rest of the year, the tax for the whole year and the tax still to be deducted.',
    'Switch the regime to see how the monthly deduction changes.',
    [
      [
        'How does my employer work out TDS on salary?',
        'The employer estimates your tax for the whole financial year from your salary and declarations, then deducts it evenly from each month’s salary.',
      ],
      [
        'Why did my TDS go up late in the year?',
        'A bonus, a raise or missing investment proofs raise the tax for the year. The extra tax is spread over fewer months, so each month’s TDS rises.',
      ],
      [
        'Is TDS my final tax?',
        'No. TDS is tax paid in advance. Your final tax is settled when you file your return, and any excess is refunded.',
      ],
    ],
  ),
  'leave-encashment': seo(
    'How to calculate tax on leave encashment',
    'Enter the amount received, your average monthly salary, the unused earned leave, the years of service and whether you are a government employee.',
    'The page shows the tax-free and the taxable part, and the four limits the exemption is based on.',
    'Change the leave days or the salary to see which limit decides the tax-free amount.',
    [
      [
        'How much leave encashment is tax-free?',
        'For a non-government employee at retirement or on leaving a job, the smallest of four amounts: the amount received, the cash value of unused leave (at most 30 days a year), 10 months of average salary and Rs 25 lakh.',
      ],
      [
        'Is leave encashment tax-free in the new regime?',
        'Yes. The Income Tax Department lists this exemption among the benefits allowed in the new regime too.',
      ],
      [
        'Is leave encashed while I am still working taxable?',
        'Yes. Leave you encash while still in service is fully taxable as salary.',
      ],
    ],
  ),
  'compound-interest': seo(
    'How to calculate compound interest',
    'Enter the amount, the yearly interest rate, the number of years and how often interest is added.',
    'The page shows the maturity value, the interest earned, the effective yearly yield and a year-by-year table.',
    'Change how often interest is added to see how much more monthly compounding earns than yearly.',
    [
      [
        'What is the compound interest formula?',
        'A = P x (1 + r / n)^(n x t): P is the amount, r the yearly rate, n how often interest is added each year and t the years.',
      ],
      [
        'What is the effective yearly yield?',
        'The yearly rate you really earn once interest on interest is counted. At 7.5% added every quarter it is about 7.71%.',
      ],
    ],
  ),
  'savings-goal': seo(
    'How to plan a savings goal',
    'Enter the target amount, what you have saved already, what you can save each month and the interest rate.',
    'The page shows how long it takes to reach the goal, how much you put in and the interest earned.',
    'Raise the monthly saving to see how many months it cuts.',
    [
      [
        'Which interest rate should I use?',
        'Use the rate of the place where you keep the money, such as a recurring deposit or a savings account. Use 0 to ignore interest.',
      ],
      [
        'How is the time worked out?',
        'Month by month: the balance earns one month of interest, then the monthly saving is added, until the balance reaches the target.',
      ],
    ],
  ),
  'loan-eligibility': seo(
    'How to check your loan eligibility',
    'Enter your net monthly income, the EMIs you already pay, the FOIR the lender allows, the rate, the tenure and the property value for a home loan.',
    'The page shows the loan you may get, the largest EMI that fits your income and the RBI loan-to-value limit.',
    'Try a longer tenure or a co-applicant’s income to see how the amount grows.',
    [
      [
        'What is FOIR?',
        'The fixed obligation to income ratio: the share of your monthly income that all your EMIs together may take. Many lenders allow 40% to 60%.',
      ],
      [
        'How much of the property value can a home loan cover?',
        'RBI limits: up to 90% for loans up to Rs 30 lakh, 80% from Rs 30 lakh to Rs 75 lakh and 75% above Rs 75 lakh.',
      ],
    ],
  ),
  'loan-comparison': seo(
    'How to compare two loan offers',
    'Enter the amount, the interest rate, the tenure and the fees for loan A and loan B.',
    'The page shows the EMI, total interest and total cost of each loan, and which one costs less.',
    'Compare a lower rate with a higher fee against a higher rate with no fee.',
    [
      [
        'Is the loan with the lower EMI always cheaper?',
        'No. A longer tenure lowers the EMI but adds interest. Compare the total cost, not only the EMI.',
      ],
      [
        'Should I include the processing fee?',
        'Yes. Add the processing fee, GST on it and other one-time charges, because they are part of the cost.',
      ],
    ],
  ),
  'prepayment-impact': seo(
    'How to see the effect of prepaying a loan',
    'Enter the loan still owed, the rate, the tenure left, a one-time prepayment and any extra amount you can prepay each year.',
    'The page compares no prepayment, keeping the EMI to end sooner, and keeping the end date with a lower EMI.',
    'Add a small yearly prepayment to see how much interest it saves over the loan.',
    [
      [
        'Should I lower the EMI or the tenure after a prepayment?',
        'Keeping the EMI and shortening the loan saves more interest. Lowering the EMI eases your monthly budget. The table shows both.',
      ],
      [
        'Is there a charge for prepaying a home loan?',
        'Under RBI rules from 1 January 2026, banks and NBFCs cannot charge for prepaying a floating rate loan taken by an individual for a non-business purpose. Fixed rate and business loans may have a charge.',
      ],
    ],
  ),
  'net-worth': seo(
    'How to track your net worth privately',
    'Add each holding with its quantity, cost and current price, and each loan with the amount you still owe.',
    'The page shows your net worth, gains, allocation by asset type and holdings that are too concentrated.',
    'Export the data as a file to keep a backup, and import it on another device.',
    [
      [
        'Where is my data stored?',
        'Only in this browser’s local storage. Nothing is uploaded. Export a file if you want a backup.',
      ],
      [
        'How is net worth calculated?',
        'The current value of everything you own minus the amount you still owe on all loans and cards.',
      ],
    ],
  ),
  'wealth-projection': seo(
    'How to project your wealth with ranges',
    'Enter your starting amount, monthly investment, expected return, volatility and the number of years.',
    'The chart shows a steady case and a range from 1,000 simulated market paths: a bad case, a middle case and a good case.',
    'Raise the volatility to see how much wider the range becomes.',
    [
      [
        'What does the range mean?',
        'In 10% of the simulated paths the value ended below the low line, and in 10% above the high line. It is a model, not a forecast.',
      ],
      [
        'Is the simulation the same every time?',
        'Yes. It uses a fixed random seed, so the same inputs give the same result.',
      ],
    ],
  ),
  'risk-profile': seo(
    'How to find your risk profile',
    'Answer each question about your time horizon, income, emergency fund and how you react to losses.',
    'The page gives a score from 0 to 100 and a profile, with what that profile usually means.',
    'Change one answer to see which factor moves your profile the most.',
    [
      [
        'Is this investment advice?',
        'No. It is an educational self-check. A SEBI-registered adviser can assess your full situation.',
      ],
      ['Are my answers saved?', 'No. They stay on this page and are gone when you leave.'],
    ],
  ),
  glossary: seo(
    'How to use the money glossary',
    'Type a word such as XIRR, rebate or annuity in the search box.',
    'Each term has a short plain-English meaning and a link to the related calculator.',
    'Open the calculator to see the term in action with your own numbers.',
    [
      [
        'Who writes these definitions?',
        'They are written by hand for this site and checked against official sources.',
      ],
      ['Can I suggest a term?', 'Yes. Open an issue on the GitHub repository linked in the footer.'],
    ],
  ),
};
