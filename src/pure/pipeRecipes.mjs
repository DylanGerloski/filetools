// Ready-made pipes for the Pipes page, each with sample data it really runs
// on. The build prints the result of every one, and a test runs them all.

const MARCH = `name,email,city,amount
Ada Berg,ada@example.com,Oslo,40.00
Bo Ricci,bo@example.com,Rome,15.50
Cy Novak,cy@example.com,Prague,22.00
Dee Okoro,dee@example.com,Oslo,9.90
`;
const APRIL = `email,name,city,amount,source
ADA@example.com ,Ada Berg,Oslo,40.00,referral
eli@example.com,Eli Sato,Kyoto,31.25,search
bo@example.com,Bo Ricci,Rome,12.00,search
fay@example.com,Fay Holm,Oslo,18.10,referral
`;
const ORDERS = JSON.stringify({
  status: 'ok',
  data: {
    orders: [
      { id: 'A-1009', customer: { name: 'Ada Berg', country: 'NO' }, total: 40, paid: true },
      { id: 'A-1010', customer: { name: 'Bo Ricci', country: 'IT' }, total: 27.5, paid: false },
      { id: 'A-1011', customer: { name: 'Eli Sato', country: 'JP' }, total: 31.25, paid: true },
    ],
  },
}, null, 2);
const LOG = `2026-03-02 08:14:07 INFO server started on port 8080
2026-03-02 08:15:22 ERROR timeout calling payments
2026-03-02 08:15:40 WARN slow query, 2.1 s
2026-03-02 08:16:03 ERROR timeout calling payments
2026-03-02 08:20:19 ERROR disk full on /var/log
2026-03-02 08:21:55 INFO retry succeeded
2026-03-02 08:29:48 ERROR timeout calling payments
`;

/** @type {Record<string, {name:string, type:string, text:string}[]>} */
export const SAMPLES = {
  signups: [{ name: 'march.csv', type: 'text/csv', text: MARCH }, { name: 'april.csv', type: 'text/csv', text: APRIL }],
  orders: [{ name: 'orders.json', type: 'application/json', text: ORDERS }],
  log: [{ name: 'server.log', type: 'text/plain', text: LOG }],
};

/** What the page shows before anybody has touched it. */
export const FIRST = { sample: 'signups', line: 'merge | dedupe --by email | sort --by city | to-xlsx' };

export const RECIPES = [
  {
    title: 'Merge monthly CSV exports and remove the repeats',
    sample: 'signups',
    line: 'merge | dedupe --by email | sort --by name | to-xlsx',
    why: 'Every export has some of the same people in it, and the columns are never in the same order. This lines the columns up by name, keeps one row per email and hands back an Excel file.',
  },
  {
    title: 'Find duplicate values in a CSV column',
    sample: 'signups',
    line: 'merge | trim | case lower --in email | count --by email | filter --in count --above 1',
    why: 'Before you delete duplicates it helps to see them. This lists every value that turns up more than once, and how many times.',
  },
  {
    title: 'Add up a column for each city, customer or month',
    sample: 'signups',
    line: 'merge | sum amount --by city | sort --by amount --desc',
    why: 'The job people open a pivot table for. Change the two column names and it works on your own file.',
  },
  {
    title: 'Turn an API response into a spreadsheet',
    sample: 'orders',
    line: 'pick data.orders | columns id,customer.name,total,paid | to-xlsx',
    why: 'The list you want usually sits inside an envelope. pick opens it, and nested fields become columns such as customer.name.',
  },
  {
    title: 'Split one CSV into a file for each value',
    sample: 'signups',
    line: 'merge | split --by city',
    why: 'One file per customer, per region or per shop, each with the header row, in one zip.',
  },
  {
    title: 'Count the errors in a log file',
    sample: 'log',
    line: 'filter ERROR | replace "^.* ERROR " "" --regex | count',
    why: 'Keeps the error lines, cuts off the timestamps so that repeats match, and counts them, worst first.',
  },
  {
    title: 'Make database rows out of a spreadsheet',
    sample: 'signups',
    line: 'merge | trim | case lower --in email | dedupe --by email | columns name,email,city | to-sql --table users --for postgres',
    why: 'Cleans the list first, so two copies of the same person in the file do not trip over your unique index.',
  },
  {
    title: 'Put a CSV in a README',
    sample: 'signups',
    line: 'merge | columns name,city,amount | head 3 | to-markdown',
    why: 'GitHub, Notion and most wikis draw this as a table.',
  },
];
