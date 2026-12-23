// The club's hours and address stand in site.ts alone; the texts name them in braces.
import { site } from './site';

const facts: Record<string, string> = {
  opens: site.opens,
  closes: site.closes,
  late: site.late,
  street: site.street.replace(/^ул\. /, '').replace(/ (?=\d)/, '\u00a0'),
};
export const told = (words: string) => words.replace(/\{(\w+)\}/g, (all, name: string) => facts[name] ?? all);
