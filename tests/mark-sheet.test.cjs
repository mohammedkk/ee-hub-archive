// «كشف درجاتي» holds the marks of paper tests beside the exams held in the app: a student with a paper mark alone never reads «no marks».
const test = require('node:test'), A = require('node:assert'), fs = require('node:fs'), s = fs.readFileSync('exam/me.js', 'utf8');
test('paper marks, app exams and absences are rows of one sheet', () => {
  A.match(s, /SH\.pa = q\.docs\.map/); A.match(s, /SH\.ex = q\.docs\.map/); A.match(s, /\(SH\.pa \|\| \[\]\), \.\.\.SH\.ab/);
  A.match(s, /if \(q\.empty\) \{ SH\.ex = \[\];[^}]*sheet\(\)/, 'no app exam: the sheet is still drawn');
  A.match(s, /id="me-paper"/, 'the bell opens this place'); });
