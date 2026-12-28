// Answers used when no AI key is configured. Matching is by keyword; anything else gets a pointer to the guides.
const ANSWERS = [
  [/nisab|threshold|minimum/i, 'Nisab is the minimum net wealth before Zakat is due: 87.48 g of gold (7.5 tola) or 612.36 g of silver (52.5 tola). Silver gives the lower figure, so more people pay when it is used. The calculator shows both at current or estimated prices.'],
  [/jewel|ornament|gold|silver/i, 'Gold and silver held as savings or for trade are zakatable by weight. Scholars differ on jewellery in regular personal use: the Hanafi school counts it, while others exempt it. Ask a scholar you trust which applies to you.'],
  [/business|stock|inventory|trade|shop/i, 'Goods held for sale are counted at their current selling value, along with business cash and money customers owe that you expect to receive. Buildings, machinery and vehicles used to run the business are not counted.'],
  [/debt|loan|instalment|installment|liabilit/i, 'Debts and bills due now are deducted before comparing with nisab. For long-term loans many scholars deduct only the instalments due within the year. Confirm with a scholar.'],
  [/who|receive|eligib|categor|recipient/i, 'The Quran (9:60) names eight groups: the poor, the needy, those who collect Zakat, those whose hearts are to be reconciled, freeing captives, people in debt, in the way of Allah, and the stranded traveller. You cannot give Zakat to your parents, children or spouse.'],
  [/when|hawl|year|date|due/i, 'Zakat falls due once your wealth has stayed at or above nisab for one lunar year (hawl), about 354 days. Many people pick a fixed date such as in Ramadan and calculate every year on it.'],
  [/how much|rate|percent|calculat|2\.5/i, 'The rate is 2.5% of net zakatable wealth: cash, bank balances, gold, silver, trade goods, investments and money owed to you, less debts due now. Use the calculator for your own figures.'],
  [/pledge|donat|pay|give/i, 'Here you record a pledge: what you intend to give and for which cause. No payment is taken on this site. An administrator marks it as received once the money reaches them, and you can follow it from there.'],
  [/apply|application|help|assist|need/i, 'Create an account, open "Requests for help" and fill in the form. You can attach documents up to 2 MB each. A reviewer reads it and you can follow its status and answer questions there.'],
];
export const guideAnswer = (question) =>
  ANSWERS.find(([re]) => re.test(question))?.[1]
  || 'I can answer common questions about nisab, what counts as zakatable wealth, who may receive Zakat, when it is due, and how pledges and requests work here. For your own circumstances, please ask a qualified scholar.';
