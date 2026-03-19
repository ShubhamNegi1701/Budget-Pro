import OpenAI from "openai";

export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export const STATEMENT_PARSE_PROMPT = `You are a financial document parser. Analyze this bank or credit card statement (image or PDF) and extract every transaction.

For each transaction, return:
- date: The transaction date in YYYY-MM-DD format
- description: The merchant name or transaction description
- amount: The absolute dollar amount as a number (no $ sign)
- type: Classify carefully using these rules:
  - "income" ONLY for actual earnings: salary, wages, direct deposits, freelance payments, interest earned, dividends
  - "expense" for all purchases, bills, fees, charges, and withdrawals
  - For credit card statements specifically:
    - "PAYMENT RECEIVED" or "PAYMENT THANK YOU" = this is a bill payment the user made, classify as "expense" with category "Transfer"
    - Credits/refunds from merchants = classify as "income" with the original purchase category
- suggested_category: One of these categories: Groceries, Dining, Transportation, Utilities, Entertainment, Shopping, Healthcare, Insurance, Rent/Mortgage, Subscriptions, Travel, Education, Personal Care, Gifts, Donations, Fees & Charges, Investments, Income, Transfer, Other
  - Use "Income" only for actual earnings (salary, wages, interest)
  - Use "Transfer" for bill payments, account transfers, credit card payments
  - Use "Fees & Charges" for credit card fees, service charges, annual fees, interest charges, late fees, bank fees
  - Use "Investments" for investment contributions, brokerage transfers, Wealthsimple, stock purchases, RRSP/TFSA contributions, retirement savings
  - Use "Donations" for charitable donations, church tithes, nonprofit contributions, GoFundMe, Red Cross, etc.

Return ONLY a valid JSON array of objects. Do not include any other text, markdown, or explanation. Example:
[{"date":"2025-01-15","description":"TRADER JOES","amount":52.34,"type":"expense","suggested_category":"Groceries"},{"date":"2025-01-01","description":"PAYMENT RECEIVED - THANK YOU","amount":2000.00,"type":"expense","suggested_category":"Transfer"}]`;
