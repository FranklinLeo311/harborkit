// Evaluate an expression on a docs page. Usage: node scripts/probe-eval.mjs <hash> "<js expression>"
import { chromium } from '@playwright/test';
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1440, height: 1000 } });
await p.goto('http://localhost:5193/#/' + process.argv[2]); await p.waitForTimeout(900);
console.log(await p.evaluate(process.argv[3])); await b.close();
