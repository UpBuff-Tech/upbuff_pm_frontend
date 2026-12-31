/**
 * Leave Policy (side menu → Policy): the company's Leave Policy document, version 1.0, word for
 * word, across the full page width and in the green of the original document. When HR issues a new version, change the text here.
 */
/* eslint-disable react/jsx-key -- table cells are written as plain arrays; PolicyTable adds the keys */
import ProtectedContent from '../../components/protectedContent/ProtectedContent';
import './leavePolicyPage.css';

const ENTITLEMENTS = [
  { amount: '6', unit: 'days', name: 'Casual Leave', target: 'casual-leave' },
  { amount: '4', unit: 'days', name: 'Sick Leave', target: 'sick-leave' },
  { amount: '14', unit: 'days', name: 'Earned Leave', target: 'earned-leave' },
  { amount: '26', unit: 'weeks', name: 'Maternity Leave', target: 'maternity-leave' },
  { amount: '6', unit: 'days', name: 'Holidays', target: 'holidays' },
];

const EL_CREDITS = [
  ['January', 1, 1], ['February', 1, 2], ['March', 1, 3], ['April', 1, 4], ['May', 1, 5], ['June', 2, 7],
  ['July', 1, 8], ['August', 1, 9], ['September', 1, 10], ['October', 1, 11], ['November', 1, 12], ['December', 2, 14],
];

const lossOfPay = <a href="#without-approval">Loss of Pay</a>;

/** One part of the policy: number, title, short intro, then its content. */
function Section({ id, number, title, intro, children }) {
  return (
    <section className="pol-card" id={id}>
      <header className="pol-head">
        <h2>{number && <span className="pol-number">{number}.</span>}{title}</h2>
        <p>{intro}</p>
      </header>
      {children}
    </section>
  );
}

/**
 * A policy table. `boldFirst` makes the first column the row's heading; `centered` centres the
 * other columns (figures); `total` is an optional highlighted last row.
 */
function PolicyTable({ columns, rows, widths, boldFirst = true, centered = false, total }) {
  const renderRow = (cells, key, className) => (
    <tr key={key} className={className}>
      {cells.map((cell, i) => (i === 0 && boldFirst
        ? <th scope="row" key={i}>{cell}</th>
        : <td key={i}>{cell}</td>))}
    </tr>
  );
  return (
    <div className="pol-table-wrap">
      <table className={'pol-table' + (centered ? ' centered' : '')}>
        <colgroup>{widths.map((width, i) => <col key={i} style={{ width: width + '%' }} />)}</colgroup>
        <thead><tr>{columns.map((column) => <th scope="col" key={column}>{column}</th>)}</tr></thead>
        <tbody>
          {rows.map((cells, i) => renderRow(cells, i))}
          {total && renderRow(total, 'total', 'pol-total')}
        </tbody>
      </table>
    </div>
  );
}

function Callout({ title, warning, children }) {
  return <div className={'pol-callout' + (warning ? ' warning' : '')}><strong>{title}</strong> {children}</div>;
}

/** Text shown on separate lines inside a table cell. */
function Lines({ children }) {
  return children.map((line, i) => <div key={i}>{line}</div>);
}

export default function LeavePolicy() {
  return (
    <div className="container-fluid flex-grow-1 container-p-y">
      <ProtectedContent>
      <article className="pol">
        <header className="pol-cover">
          <div className="pol-cover-text">
            <div className="pol-cover-top">
              <span>Employee policy</span>
              <span>For all employees</span>
            </div>
            <h1>Leave Policy</h1>
            <p className="pol-tagline">Your leave and holidays, explained</p>
            <p className="pol-summary">How many days you get, when you need approval, and what happens to the days you don’t use.</p>
            <div className="pol-meta">
              <strong>Effective from 1 January 2027</strong>
              <span>Version 1.0 | December 2026</span>
              <a href="https://www.upbuff.com" target="_blank" rel="noopener noreferrer">www.upbuff.com</a>
            </div>
          </div>
          <div className="pol-tiles">
            {ENTITLEMENTS.map(({ amount, unit, name, target }) => (
              <a className="pol-tile" href={'#' + target} key={target}>
                <span className="pol-amount"><b>{amount}</b> {unit}</span>
                <span className="pol-tile-name">{name}</span>
              </a>
            ))}
          </div>
        </header>

        <Section id="at-a-glance" title="Your leave at a glance"
          intro="UpBuff gives you four kinds of paid leave, plus 6 company holidays a year.">
          <p>This policy is effective from <strong>1 January 2027</strong>.</p>
          <PolicyTable columns={['Type', 'How much', 'The main rules']} widths={[25, 25, 50]} rows={[
            [<a href="#casual-leave">1. Casual Leave (CL)</a>, '6 days a year',
              <Lines>{['1 or 2 days: inform management.', '3 days or more: get management approval.', 'Unused CLs lapse at the end of the year.']}</Lines>],
            [<a href="#sick-leave">2. Sick Leave (SL)</a>, '4 days a year',
              <Lines>{['For days when you are unwell.', 'Unused SLs lapse at the end of the year.']}</Lines>],
            [<a href="#earned-leave">3. Earned Leave (EL)</a>, '14 days a year',
              <Lines>{['Always needs management approval.', 'Up to 6 unused ELs carry forward. The rest are encashed. ELs never lapse.']}</Lines>],
            [<a href="#maternity-leave">4. Maternity Leave</a>, '26 weeks',
              <Lines>{['Needs a doctor’s certificate.', 'Can’t be clubbed with any other paid leave.']}</Lines>],
            [<a href="#holidays">5. Holidays</a>, '6 days a year', 'Dates may change with each year’s calendar.'],
          ]} />
          <Callout title="Get approval first" warning>
            If a leave needs management approval and you take it without approval, those days are {lossOfPay}.
          </Callout>

          <h3>Words used in this policy</h3>
          <PolicyTable columns={['Word', 'What it means']} widths={[25, 75]} rows={[
            ['Year', 'The calendar year, from 1 January to 31 December.'],
            ['Lapse', 'Unused days are lost. You can’t use them later and you aren’t paid for them.'],
            ['Carry forward', 'Unused days move into the next year, so you can still take them.'],
            ['Encash', 'The company pays you for unused days. For each EL, you get one day’s Basic salary.'],
            ['Basic salary', 'The Basic part of your pay only, without allowances.'],
            ['Loss of Pay', 'You aren’t paid for the days you were away.'],
            ['Club', 'To join two kinds of leave together to make one longer break.'],
          ]} />
          <Callout title="About the examples">
            The people and amounts in this document are made up, to show how each rule works.
          </Callout>
        </Section>

        <Section id="casual-leave" number="1" title="Casual Leave (CL)"
          intro="For short breaks, such as a family function or a personal errand. You get 6 CLs each calendar year.">
          <h3>Do you need approval?</h3>
          <p>It depends on how many days you want to take.</p>
          <PolicyTable columns={['How many days', 'What to do']} widths={[34, 66]} rows={[
            ['1 or 2 days', 'Inform management. You don’t need approval.'],
            ['3 days or more', <Lines>{['Get management approval before you take the leave.', <>Without approval, the days are {lossOfPay}.</>]}</Lines>],
          ]} />
          <h3>What happens to unused CLs?</h3>
          <p>Use your CLs within the calendar year. Any that are left on 31 December <strong>lapse</strong>: they can’t be carried forward to the next year.</p>
          <h3>Examples</h3>
          <PolicyTable boldFirst={false} columns={['Situation', 'What happens']} widths={[50, 50]} rows={[
            ['Asha wants Friday off for a family function.', 'This is 1 day, so Asha informs management.'],
            ['Vikram wants 3 days off to move house.', 'This is 3 days, so Vikram needs management approval first.'],
            ['Kabir has used 4 of 6 CLs by 31 December.', 'The other 2 CLs lapse. Kabir starts the new year with 6 CLs, not 8.'],
          ]} />
        </Section>

        <Section id="sick-leave" number="2" title="Sick Leave (SL)"
          intro="For days when you are unwell and can’t work. You get 4 SLs each calendar year.">
          <h3>What happens to unused SLs?</h3>
          <p>Any SLs that are left on 31 December <strong>lapse</strong>: they can’t be carried forward to the next year.</p>
          <h3>Examples</h3>
          <PolicyTable boldFirst={false} columns={['Situation', 'What happens']} widths={[50, 50]} rows={[
            ['Asha has a fever and is away for 2 days.', 'Asha uses 2 SLs and has 2 left for the rest of the year.'],
            ['Kabir has used 1 of 4 SLs by 31 December.', 'The other 3 SLs lapse. Kabir starts the new year with 4 SLs, not 7.'],
          ]} />
          <Callout title="Before you use an SL">
            Ask HR how to report a sick day, and whether you need a doctor’s certificate.
          </Callout>
        </Section>

        <Section id="earned-leave" number="3" title="Earned Leave (EL)"
          intro="For longer or planned time off, such as a family trip. You get 14 ELs each year, credited month by month.">
          <h3>When are ELs credited?</h3>
          <p>You get <strong>1 EL every month</strong>, except in <strong>June and December</strong>, when you get <strong>2</strong>.</p>
          <PolicyTable centered columns={['Month', 'ELs credited', 'Credited so far this year']} widths={[40, 30, 30]}
            rows={EL_CREDITS.map(([month, credited, soFar]) => [month, credited > 1 ? <strong>{credited}</strong> : credited, soFar])}
            total={['Total for the year', <strong>14</strong>, '']} />
          <h3>How do you take an EL?</h3>
          <p>Every EL needs <strong>management approval</strong>, even for a single day. Wait for the approval before you book tickets or confirm your plans. ELs taken without approval are {lossOfPay}.</p>
          <Callout title="Example">
            Arjun wants to take 4 ELs for a family trip. Arjun asks management first, and books the tickets once the leave is approved.
          </Callout>

          <h3 id="unused-els">What happens to unused ELs?</h3>
          <p>ELs never lapse. At the end of the year, the ELs you haven’t used are handled in this order:</p>
          <div className="pol-steps">
            <div>
              <h4>First, up to 6 carry forward</h4>
              <p>They move into the next year, and you can take them then.</p>
            </div>
            <div>
              <h4>The rest are encashed</h4>
              <p>You are paid for them automatically. <strong>1 EL = 1 day’s Basic salary.</strong></p>
            </div>
          </div>
          <p>This table shows how it works if one day of your Basic salary is ₹1,000.</p>
          <PolicyTable centered columns={['Unused on 31 December', 'Carried forward', 'Encashed', 'You are paid']} widths={[31, 23, 21, 25]} rows={[
            ['4 ELs', '4', '0', '₹0'],
            ['6 ELs', '6', '0', '₹0'],
            ['10 ELs', '6', '4', '₹4,000'],
            ['14 ELs', '6', '8', '₹8,000'],
          ]} />
          <h3>Example: Neha’s ELs over a year</h3>
          <p>One day of Neha’s Basic salary is ₹1,000.</p>
          <PolicyTable columns={['What happens', 'Result']} widths={[57, 43]} rows={[
            ['Credited from January to December 2027', '14'],
            ['Taken during 2027', '5'],
            ['Unused on 31 December 2027', '14 − 5 = 9'],
            ['Carried forward to 2028', '6'],
            ['Encashed', '9 − 6 = 3'],
            ['Paid to Neha', '3 × ₹1,000 = ₹3,000'],
          ]} />
          <p>In 2028, Neha has the 6 ELs carried forward, plus the 14 new ELs credited during the year. That makes 20 in all. The same limit applies again on 31 December 2028: at most 6 unused ELs carry forward, and the rest are encashed.</p>
        </Section>

        <Section id="maternity-leave" number="4" title="Maternity Leave" intro="26 weeks of paid leave when you have a baby.">
          <ul>
            <li><strong>It is paid leave</strong> for the full 26 weeks.</li>
            <li><strong>You need a doctor’s certificate</strong> to get Maternity Leave.</li>
            <li><strong>It can’t be clubbed with any other paid leave.</strong> You can’t add CLs, SLs or ELs to make the break longer.</li>
          </ul>
          <Callout title="Example">
            Meera has 5 ELs left when Maternity Leave starts. Meera can’t add them to the 26 weeks. The ELs aren’t lost, because <a href="#unused-els">ELs never lapse</a>.
          </Callout>
        </Section>

        <Section id="holidays" number="5" title="Holidays" intro="6 company holidays every year.">
          <p>The number stays at 6, but <strong>the dates may change</strong> from one calendar year to the next. Some festivals fall on a different date each year, and those holidays move with them.</p>
          <Callout title="Example">
            A festival that falls in October one year can fall in November the next. Check the dates for the current year with HR before you plan around a holiday.
          </Callout>
        </Section>

        <Section id="without-approval" number="6" title="Leave without approval"
          intro="Leave that needs management approval, but is taken without it, is Loss of Pay.">
          <p>Some leave needs management approval <strong>before</strong> you take it. If you take it without that approval, you <strong>aren’t paid</strong> for those days. This applies whether you didn’t ask, or you asked and it wasn’t approved.</p>
          <PolicyTable columns={['Leave', 'Approval needed first?', 'If taken without approval']} widths={[44, 28, 28]} rows={[
            ['Casual Leave, 1 or 2 days', 'No, but inform management', 'Doesn’t apply'],
            ['Casual Leave, 3 days or more', 'Yes', <strong>Loss of Pay</strong>],
            ['Earned Leave, any number of days', 'Yes', <strong>Loss of Pay</strong>],
          ]} />
          <Callout title="Example">
            Vikram takes 3 CLs to move house without getting approval first. All 3 days are Loss of Pay, so Vikram isn’t paid for them.
          </Callout>
        </Section>

        <Section id="ask-hr" title="Still unclear? Ask HR"
          intro="If a rule isn’t clear, or your situation isn’t covered here, contact HR before you take the leave.">
          <p>For example, ask HR if:</p>
          <ul>
            <li>you join or leave the company part-way through the year</li>
            <li>you want to take half a day</li>
            <li>you have an emergency and can’t get approval in time</li>
            <li>you need to report a sick day, or you are still unwell after using all your SLs</li>
            <li>a weekend falls inside your CL, SL or EL, or a holiday falls inside any leave</li>
            <li>you want to know how one day of your Basic salary is worked out</li>
            <li>you need to know when and where to give a doctor’s certificate</li>
          </ul>
        </Section>
      </article>
      </ProtectedContent>
    </div>
  );
}
