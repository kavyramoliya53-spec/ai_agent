import { AppError, fetchJson } from '../utils/http.js';

export default {
  name: 'currency',
  label: 'Currency Converter',
  icon: 'ArrowLeftRight',
  description: 'Convert money between currencies using published exchange rates.',
  parameters: '{"amount": number, "from": "3-letter currency code", "to": "3-letter currency code"}',
  provider: () => 'ExchangeRate-API',
  validate: ({ amount, from, to } = {}) => {
    const value = Number(amount);
    const source = String(from || '').toUpperCase();
    const target = String(to || '').toUpperCase();
    if (!Number.isFinite(value) || value < 0 || value > 1e15) throw new AppError('Please give a valid amount.', 400);
    if (!/^[A-Z]{3}$/.test(source) || !/^[A-Z]{3}$/.test(target)) {
      throw new AppError('Please give both currencies, for example "100 USD to INR".', 400);
    }
    return { amount: value, from: source, to: target };
  },
  execute: async ({ amount, from, to }) => {
    const data = await fetchJson(`https://open.er-api.com/v6/latest/${from}`, { label: 'Exchange-rate service' });
    if (data.result !== 'success') throw new AppError(`Unsupported currency "${from}".`, 400);
    const rate = data.rates?.[to];
    if (!rate) throw new AppError(`Unsupported currency "${to}".`, 400);
    return {
      amount, from, to, rate,
      converted: Number((amount * rate).toFixed(2)),
      ratesUpdated: data.time_last_update_utc,
      source: 'ExchangeRate-API (exchangerate-api.com), updated daily',
    };
  },
  describe: (r) =>
    `${r.amount.toLocaleString('en-US')} ${r.from} = ${r.converted.toLocaleString('en-US')} ${r.to} (1 ${r.from} = ${r.rate} ${r.to}; rates updated ${r.ratesUpdated}).`,
};
