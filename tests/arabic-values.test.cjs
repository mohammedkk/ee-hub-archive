// A value inside Arabic text is wrapped so that "3.5 V" is not shown as "V 3.5".
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const s = fs.readFileSync(path.join(__dirname, '../assets/sitenav.js'), 'utf8'), a = s.indexOf('  const NUM ='), b = s.indexOf('  window.EE_BIDI');
const f = new Function(s.slice(a, b) + ';return isolate')(), show = t => f(t).replace(/\u2066/g, '⟦').replace(/\u2069/g, '⟧');
const T = {
  'نحو 3.5 Vp-p عند 1 MHz، وتبقى m ≈ 0.49 لأن': 'نحو ⟦3.5 Vp-p⟧ عند ⟦1 MHz⟧، وتبقى m ≈ 0.49 لأن',
  '8000 × 8 = 64000 بت': '⟦8000 × 8 = 64000⟧ بت', '−2 V': '⟦−2 V⟧', 'الناتج −5 فقط': 'الناتج ⟦−5⟧ فقط', '1 MHz، 2 kHz': '⟦1 MHz⟧، ⟦2 kHz⟧',
  '2^8 = 256 مستوى': '⟦2^8 = 256⟧ مستوى', '(1500 − 1440) ÷ 1500 = 0.04.': '⟦(1500 − 1440) ÷ 1500 = 0.04⟧.', '10 × 3/(2 + 3) = 6 V.': '⟦10 × 3/(2 + 3) = 6 V⟧.', 'المدى (0.5 ms).': 'المدى (⟦0.5 ms⟧).', 'الطور -180° هنا': 'الطور ⟦-180°⟧ هنا', 'يساوي √3 V هنا': 'يساوي ⟦√3 V⟧ هنا',
  'الجهد = 5 V': 'الجهد = ⟦5 V⟧', '220/22 V. كم': '⟦220/22 V⟧. كم'
};
test('values, equations and signed numbers are wrapped', () => { for (const k in T) assert.strictEqual(show(k), T[k]); });
test('dates, times, phones, lists, plain numbers and Latin formulas are left alone', () => {
  for (const k of ['2026-12-28', 'التجربة (12) و(3)', 'الأرض (0–1023) هنا', '07:30', '+964 770 123', '1, 2, 3', 'من 10 – 20', 'رقم 5 طلاب', 'مؤقت 555 في', 'f = 3 V', 'قِس Vmin = 1 V ثم', 'صفحة 1/20', 'CH-5 x', '50% من', '25,000,000 نبضة', '100 م']) assert.strictEqual(show(k), k);
});
test('wrapping twice changes nothing', () => { for (const k in T) assert.strictEqual(f(f(k)), f(k)); });
