import calculator from './calculator.js';
import weather from './weather.js';
import webSearch from './webSearch.js';
import dateTime from './dateTime.js';
import currency from './currency.js';

// To add a new tool: create a file like the ones above and add it to this list.
export const tools = [calculator, weather, webSearch, dateTime, currency];

export const getTool = (name) => tools.find((tool) => tool.name === name);
