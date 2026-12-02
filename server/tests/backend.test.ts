import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createDatabase } from '../db/database';
import { createApiApp } from '../../server';
import { hashPassword, verifyPassword, evaluateAnswerMatch } from '../auth/security';

async function startTestServer() {
  const db = createDatabase(':memory:');
  const app = createApiApp(db);
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  const baseUrl = `http://127.0.0.1:${port}`;
  return { db, server, baseUrl };
}

async function apiReq(
  baseUrl: string,
  method: string,
  path: string,
  body?: unknown,
  token?: string
) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json();
  return { status: res.status, data };
}

test('password hashing uses salted scrypt and verifies securely', () => {
  const hash1 = hashPassword('StrongPass123');
  const hash2 = hashPassword('StrongPass123');
  assert.notEqual(hash1, hash2);
  assert.equal(verifyPassword('StrongPass123', hash1), true);
  assert.equal(verifyPassword('WrongPass', hash1), false);
});

test('exam auto-grading evaluator handles mcq, numeric fractions, Persian digits, and descriptive items', () => {
  assert.equal(evaluateAnswerMatch('mcq', 'گزینه الف', 'گزینه الف'), true);
  assert.equal(evaluateAnswerMatch('mcq', 'گزینه ب', 'گزینه الف'), false);
  assert.equal(evaluateAnswerMatch('numeric', '1/2', '0.5'), true);
  assert.equal(evaluateAnswerMatch('numeric', '۰.۵', '0.5'), true);
  assert.equal(evaluateAnswerMatch('descriptive', 'راه‌حل تشریحی', 'پاسخ معیار'), null);
});

test('favicon.ico returns 200 and /api/export-source.zip streams a valid, secret-free PKZIP archive', async () => {
  const { db, server, baseUrl } = await startTestServer();
  try {
    const fav = await fetch(`${baseUrl}/favicon.ico`);
    assert.equal(fav.status, 200);

    const zipRes = await fetch(`${baseUrl}/api/export-source.zip`);
    assert.equal(zipRes.status, 200);
    const buf = Buffer.from(await zipRes.arrayBuffer());
    assert.ok(buf.length > 1000, 'Expected non-empty ZIP archive');
    // Check PKZIP local file header signature: PK\x03\x04
    assert.equal(buf[0], 0x50);
    assert.equal(buf[1], 0x4b);
    assert.equal(buf[2], 0x03);
    assert.equal(buf[3], 0x04);

    // Ensure sensitive files and generated artifacts are never bundled
    const asLatin1 = buf.toString('latin1');
    assert.equal(asLatin1.includes('borhan.sqlite'), false);
    assert.equal(asLatin1.includes('node_modules/'), false);
    assert.equal(asLatin1.includes('package.json'), true);
    assert.equal(asLatin1.includes('README.md'), true);

    const cfg = await apiReq(baseUrl, 'GET', '/api/config');
    assert.equal(cfg.status, 200);
    assert.equal(cfg.data.sourceDownloadEnabled, true);
  } finally {
    server.close();
    db.close();
  }
});

test('mastery-gated lesson progress, adaptive placement attempts, and difficulty-stratified analytics persist cleanly', async () => {
  const { db, server, baseUrl } = await startTestServer();
  try {
    const stu = await apiReq(baseUrl, 'POST', '/api/auth/register', {
      fullName: 'امیرحسین رضایی',
      email: 'amir9@borhan.edu',
      password: 'password123',
      role: 'student',
      gradeLevel: 'پایه نهم',
    });
    assert.equal(stu.status, 201);
    const token = stu.data.token;

    // Mark section read («خوندم») then mastered after checkpoint quiz
    const p1 = await apiReq(
      baseUrl,
      'POST',
      '/api/education/lesson-progress',
      { lessonId: 'g9-ch1', sectionId: 'g9-ch1-s1', completed: true, totalSections: 2 },
      token
    );
    assert.equal(p1.status, 200);
    assert.deepEqual(p1.data.completedSections, ['g9-ch1-s1']);
    assert.deepEqual(p1.data.masteredSections, []);

    const p2 = await apiReq(
      baseUrl,
      'POST',
      '/api/education/lesson-progress',
      { lessonId: 'g9-ch1', sectionId: 'g9-ch1-s1', completed: true, mastered: true, totalSections: 2 },
      token
    );
    assert.equal(p2.status, 200);
    assert.deepEqual(p2.data.masteredSections, ['g9-ch1-s1']);

    // Record difficulty-stratified practice attempts
    await apiReq(
      baseUrl,
      'POST',
      '/api/education/practice-attempts',
      {
        topic: 'اتحادها و تجزیه',
        difficulty: 'advanced',
        questionText: '25² - 15² = ?',
        expectedAnswer: '400',
        studentAnswer: '400',
        isCorrect: true,
      },
      token
    );

    // Record Adaptive Placement Exam attempt
    const pl = await apiReq(
      baseUrl,
      'POST',
      '/api/education/placement-attempts',
      {
        targetGrade: 'پایه نهم',
        sourceGrade: 'پایه هشتم',
        scoreOutOf20: 16.5,
        percent: 83,
        abilityTheta: 0.9,
        difficultyBreakdown: {
          easy: { correct: 3, total: 4, percent: 75 },
          medium: { correct: 4, total: 4, percent: 100 },
          hard: { correct: 3, total: 4, percent: 75 },
        },
        prerequisiteMap: [
          {
            sourceChapter: 'فصل ۱ هشتم',
            sourceTitle: 'عددهای صحیح و گویا',
            correct: 2,
            total: 2,
            percent: 100,
            status: 'strong',
            targetGradeChapters: ['فصل ۲ نهم: عددهای حقیقی'],
            connectionReason: 'پیش‌نیاز مستقیم عددهای حقیقی و گویا',
          },
        ],
        diagnostics: [],
      },
      token
    );
    assert.equal(pl.status, 201);
    assert.equal(pl.data.saved, true);

    const an = await apiReq(baseUrl, 'GET', '/api/education/student-analytics', undefined, token);
    assert.equal(an.status, 200);
    assert.equal(an.data.masteredSectionsCount, 1);
    assert.equal(an.data.placementHistory.length, 1);
    assert.equal(an.data.placementHistory[0].scoreOutOf20, 16.5);
    assert.equal(an.data.practiceByDifficulty.length, 1);
    assert.equal(an.data.practiceByDifficulty[0].difficulty, 'advanced');
  } finally {
    server.close();
    db.close();
  }
});


test('end-to-end Middle-School registration validation, RBAC, multi-class enrollment, upgraded exams, and school admin', async () => {
  const { db, server, baseUrl } = await startTestServer();
  try {
    // 0. Student registration MUST reject missing or high-school grades
    const badStu = await apiReq(baseUrl, 'POST', '/api/auth/register', {
      fullName: 'دانش‌آموز بدون پایه',
      email: 'nograde@borhan.edu',
      password: 'password123',
      role: 'student',
      gradeLevel: 'پایه یازدهم',
    });
    assert.equal(badStu.status, 400);

    // 1. Register Teacher 1, Teacher 2, Middle-School Student (پایه هشتم), and School Admin
    const t1 = await apiReq(baseUrl, 'POST', '/api/auth/register', {
      fullName: 'استاد کریمی',
      email: 'teacher1@borhan.edu',
      password: 'password123',
      role: 'teacher',
    });
    assert.equal(t1.status, 201);

    const t2 = await apiReq(baseUrl, 'POST', '/api/auth/register', {
      fullName: 'استاد نادری',
      email: 'teacher2@borhan.edu',
      password: 'password123',
      role: 'teacher',
    });
    assert.equal(t2.status, 201);

    const stu = await apiReq(baseUrl, 'POST', '/api/auth/register', {
      fullName: 'سارا محمدی',
      email: 'student@borhan.edu',
      password: 'password123',
      role: 'student',
      gradeLevel: 'پایه هشتم',
    });
    assert.equal(stu.status, 201);
    assert.equal(stu.data.user.grade_level, 'پایه هشتم');

    const adm = await apiReq(baseUrl, 'POST', '/api/auth/register', {
      fullName: 'دکتر رضایی',
      email: 'admin@borhan.edu',
      password: 'password123',
      role: 'admin',
    });
    assert.equal(adm.status, 201);

    // 2. RBAC check: Student cannot create class
    const forbiddenCls = await apiReq(
      baseUrl,
      'POST',
      '/api/classes',
      { title: 'کلاس غیرمجاز' },
      stu.data.token
    );
    assert.equal(forbiddenCls.status, 403);

    // 3. School Admin creates a middle school and adds Teacher 1
    const sch = await apiReq(
      baseUrl,
      'POST',
      '/api/schools',
      { name: 'دبیرستان دوره اول علامه طباطبایی', city: 'تهران', educationLevel: 'متوسطه اول' },
      adm.data.token
    );
    assert.equal(sch.status, 201);
    const schoolId = sch.data.school.id;

    const addT1 = await apiReq(
      baseUrl,
      'POST',
      `/api/schools/${schoolId}/members`,
      { email: 'teacher1@borhan.edu', department: 'گروه ریاضی متوسطه اول' },
      adm.data.token
    );
    assert.equal(addT1.status, 201);

    // 4. Teacher 1 and Teacher 2 create classes
    const c1 = await apiReq(
      baseUrl,
      'POST',
      '/api/classes',
      { title: 'ریاضی هشتم - الف', subject: 'ریاضی هشتم', gradeLevel: 'پایه هشتم', schoolId },
      t1.data.token
    );
    assert.equal(c1.status, 201);

    const c2 = await apiReq(
      baseUrl,
      'POST',
      '/api/classes',
      { title: 'هندسه و فیثاغورس هشتم', subject: 'هندسه', gradeLevel: 'پایه هشتم' },
      t2.data.token
    );
    assert.equal(c2.status, 201);

    // 5. Student enrolls in BOTH classes belonging to DIFFERENT teachers
    const j1 = await apiReq(
      baseUrl,
      'POST',
      '/api/classes/join',
      { inviteCode: c1.data.class.invite_code },
      stu.data.token
    );
    assert.equal(j1.status, 201);

    const j2 = await apiReq(
      baseUrl,
      'POST',
      '/api/classes/join',
      { inviteCode: c2.data.class.invite_code },
      stu.data.token
    );
    assert.equal(j2.status, 201);

    const stuClasses = await apiReq(baseUrl, 'GET', '/api/classes', undefined, stu.data.token);
    assert.equal(stuClasses.data.classes.length, 2);

    // 6. Teacher 1 creates an upgraded Middle-School exam with gradeLevel, difficulty, showSolutions
    const ex = await apiReq(
      baseUrl,
      'POST',
      '/api/exams',
      {
        title: 'آزمون فصل فیثاغورس هشتم',
        classId: c1.data.class.id,
        gradeLevel: 'پایه هشتم',
        difficulty: 'متوسط',
        showSolutions: true,
        durationMinutes: 30,
      },
      t1.data.token
    );
    assert.equal(ex.status, 201);
    assert.equal(ex.data.exam.grade_level, 'پایه هشتم');
    assert.equal(ex.data.exam.difficulty, 'متوسط');
    const examId = ex.data.exam.id;

    const addQ = await apiReq(
      baseUrl,
      'POST',
      `/api/exams/${examId}/questions`,
      {
        questions: [
          {
            question_type: 'mcq',
            prompt: 'وتر مثلث قائم‌الزاویه با اضلاع ۳ و ۴ کدام است؟',
            options: ['5', '6', '7', '8'],
            correct_answer: '5',
            points: 2,
          },
          {
            question_type: 'numeric',
            prompt: 'در معادله 3x - 6 = 0 مقدار x چقدر است؟',
            correct_answer: '2',
            points: 3,
          },
          {
            question_type: 'descriptive',
            prompt: 'قضیه فیثاغورس را بیان کنید.',
            correct_answer: 'مربع وتر برابر مجموع مربع‌های دو ضلع قائمه است.',
            points: 5,
          },
        ],
      },
      t1.data.token
    );
    assert.equal(addQ.status, 201);
    assert.equal(addQ.data.addedCount, 3);

    const pub = await apiReq(
      baseUrl,
      'PATCH',
      `/api/exams/${examId}/publish`,
      { isPublished: true },
      t1.data.token
    );
    assert.equal(pub.status, 200);

    // 7. Student fetches exam (answer keys hidden before submission)
    const stuExamView = await apiReq(baseUrl, 'GET', `/api/exams/${examId}`, undefined, stu.data.token);
    assert.equal(stuExamView.status, 200);
    assert.equal(stuExamView.data.questions[0].correct_answer, undefined);

    const [q1, q2, q3] = stuExamView.data.questions;

    // 8. Student submits exam
    const sub = await apiReq(
      baseUrl,
      'POST',
      `/api/exams/${examId}/submit`,
      {
        answers: {
          [q1.id]: '5',
          [q2.id]: '۲',
          [q3.id]: 'در هر مثلث قائم‌الزاویه a² + b² = c² است.',
        },
      },
      stu.data.token
    );
    assert.equal(sub.status, 201);
    assert.equal(sub.data.submission.auto_score, 5);
    assert.equal(sub.data.submission.status, 'submitted');

    // 9. Cross-teacher authorization guard
    const crossGrade = await apiReq(
      baseUrl,
      'PATCH',
      `/api/exams/submissions/${sub.data.submission.id}/grade`,
      { questionGrades: [{ questionId: q3.id, awardedPoints: 5 }] },
      t2.data.token
    );
    assert.equal(crossGrade.status, 403);

    // 10. Teacher 1 grades descriptive question
    const grade = await apiReq(
      baseUrl,
      'PATCH',
      `/api/exams/submissions/${sub.data.submission.id}/grade`,
      {
        teacherFeedback: 'تحلیل مفهومی عالی بود.',
        questionGrades: [{ questionId: q3.id, awardedPoints: 4.5, feedback: 'دقیق و کامل' }],
      },
      t1.data.token
    );
    assert.equal(grade.status, 200);
    assert.equal(grade.data.submission.status, 'graded');

    // 11. School Admin sees real aggregated report
    const schOverview = await apiReq(
      baseUrl,
      'GET',
      `/api/schools/${schoolId}/overview`,
      undefined,
      adm.data.token
    );
    assert.equal(schOverview.status, 200);
    assert.equal(schOverview.data.classes.length, 1);
    assert.equal(schOverview.data.reports.total_exams, 1);
    assert.equal(schOverview.data.reports.total_submissions, 1);
    assert.ok(Math.abs(schOverview.data.reports.avg_exam_percentage - 95) < 0.01);
  } finally {
    server.close();
    db.close();
  }
});

test('Question Bank RBAC (public vs teachers_only, Admin 403, add-to-exam) and Classroom Hub (videos, messages, validated file upload)', async () => {
  const { db, server, baseUrl } = await startTestServer();
  const fs = await import('node:fs');
  const path = await import('node:path');
  try {
    // Register Teacher 1, Teacher 2, Student 1 (enrolled), Student 2 (not enrolled), and School Admin
    const t1 = await apiReq(baseUrl, 'POST', '/api/auth/register', {
      fullName: 'دبیر یک',
      email: 'qb-t1@borhan.edu',
      password: 'password123',
      role: 'teacher',
    });
    const t2 = await apiReq(baseUrl, 'POST', '/api/auth/register', {
      fullName: 'دبیر دو',
      email: 'qb-t2@borhan.edu',
      password: 'password123',
      role: 'teacher',
    });
    const s1 = await apiReq(baseUrl, 'POST', '/api/auth/register', {
      fullName: 'دانش‌آموز یک',
      email: 'qb-s1@borhan.edu',
      password: 'password123',
      role: 'student',
      gradeLevel: 'پایه هشتم',
    });
    const s2 = await apiReq(baseUrl, 'POST', '/api/auth/register', {
      fullName: 'دانش‌آموز دو',
      email: 'qb-s2@borhan.edu',
      password: 'password123',
      role: 'student',
      gradeLevel: 'پایه هشتم',
    });
    const adm = await apiReq(baseUrl, 'POST', '/api/auth/register', {
      fullName: 'مدیر مدرسه',
      email: 'qb-adm@borhan.edu',
      password: 'password123',
      role: 'admin',
    });

    // 1. Teacher 1 creates 1 public question + 1 teachers_only question
    const qbCreate = await apiReq(
      baseUrl,
      'POST',
      '/api/question-bank',
      {
        questions: [
          {
            gradeLevel: 'پایه هشتم',
            chapterTopic: 'فصل ۶: مثلث و فیثاغورس',
            difficulty: 'متوسط',
            questionType: 'mcq',
            prompt: 'وتر مثلث قائم‌الزاویه ۶ و ۸ چند است؟',
            options: ['10', '12', '14', '9'],
            correctAnswer: '10',
            solutionExplanation: '6² + 8² = 100 ⇒ c = 10',
            points: 2,
            visibility: 'public',
          },
          {
            gradeLevel: 'پایه هشتم',
            chapterTopic: 'فصل ۶: مثلث و فیثاغورس',
            difficulty: 'سخت',
            questionType: 'numeric',
            prompt: 'سؤال محرمانه امتحانی: وتر مثلث ۹ و ۱۲ چقدر است؟',
            correctAnswer: '15',
            solutionExplanation: '9² + 12² = 225 ⇒ c = 15',
            points: 3,
            visibility: 'teachers_only',
          },
        ],
      },
      t1.data.token
    );
    assert.equal(qbCreate.status, 201);
    assert.equal(qbCreate.data.count, 2);

    // 2. Teacher 2 sees all 72 seeded unified questions + BOTH public and teachers_only questions (74 total)
    const t2Bank = await apiReq(baseUrl, 'GET', '/api/question-bank', undefined, t2.data.token);
    assert.equal(t2Bank.status, 200);
    assert.equal(t2Bank.data.questions.length, 74);

    // 3. Student sees 72 seeded public questions + 1 teacher public question (73 total; teachers_only strictly hidden in SQL!)
    const s1Bank = await apiReq(baseUrl, 'GET', '/api/question-bank', undefined, s1.data.token);
    assert.equal(s1Bank.status, 200);
    assert.equal(s1Bank.data.questions.length, 73);
    assert.ok(
      s1Bank.data.questions.every((q: { visibility: string }) => q.visibility === 'public'),
      'Students must never see teachers_only questions'
    );

    // 4. School Admin is strictly blocked (403) from Question Bank!
    const admBank = await apiReq(baseUrl, 'GET', '/api/question-bank', undefined, adm.data.token);
    assert.equal(admBank.status, 403);

    // 5. Teacher 2 adds BOTH bank questions directly into their own exam
    const ex = await apiReq(
      baseUrl,
      'POST',
      '/api/exams',
      { title: 'آزمون از بانک سؤال', gradeLevel: 'پایه هشتم', topic: 'فیثاغورس' },
      t2.data.token
    );
    assert.equal(ex.status, 201);
    const bankIds = qbCreate.data.questions.map((q: { id: string }) => q.id);
    const added = await apiReq(
      baseUrl,
      'POST',
      '/api/question-bank/add-to-exam',
      { examId: ex.data.exam.id, questionIds: bankIds },
      t2.data.token
    );
    assert.equal(added.status, 201);
    assert.equal(added.data.addedCount, 2);

    // 6. Classroom Hub: Create class, enroll Student 1
    const cls = await apiReq(
      baseUrl,
      'POST',
      '/api/classes',
      { title: 'کلاس ۸۰۱', subject: 'ریاضی هشتم', gradeLevel: 'پایه هشتم' },
      t1.data.token
    );
    const classId = cls.data.class.id;
    await apiReq(baseUrl, 'POST', '/api/classes/join', { inviteCode: cls.data.class.invite_code }, s1.data.token);

    // 7. Classroom Videos: reject javascript: & unknown hosts; accept Aparat & YouTube
    const badVid1 = await apiReq(
      baseUrl,
      'POST',
      `/api/classes/${classId}/videos`,
      { title: 'بدافزار', videoUrl: 'javascript:alert(1)' },
      t1.data.token
    );
    assert.equal(badVid1.status, 400);

    const badVid2 = await apiReq(
      baseUrl,
      'POST',
      `/api/classes/${classId}/videos`,
      { title: 'سایت نامعتبر', videoUrl: 'https://evil.example.com/watch?v=123' },
      t1.data.token
    );
    assert.equal(badVid2.status, 400);

    const aparatVid = await apiReq(
      baseUrl,
      'POST',
      `/api/classes/${classId}/videos`,
      { title: 'تدریس فیثاغورس آپارات', videoUrl: 'https://www.aparat.com/v/AbC123' },
      t1.data.token
    );
    assert.equal(aparatVid.status, 201);
    assert.equal(aparatVid.data.video.platform, 'aparat');
    assert.ok(aparatVid.data.video.embed_url.startsWith('https://www.aparat.com/video/video/embed/videohash/AbC123'));

    const ytVid = await apiReq(
      baseUrl,
      'POST',
      `/api/classes/${classId}/videos`,
      { title: 'تدریس فیثاغورس یوتیوب', videoUrl: 'https://youtu.be/dQw4w9WgXcQ' },
      t1.data.token
    );
    assert.equal(ytVid.status, 201);
    assert.equal(ytVid.data.video.platform, 'youtube');
    assert.equal(ytVid.data.video.embed_url, 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');

    // 8. Class Messages: Teacher 1 and Student 1 both post, Student 2 (not enrolled) gets 403
    const m1 = await apiReq(baseUrl, 'POST', `/api/classes/${classId}/messages`, { body: 'سلام بچه‌ها، تمرین صفحه ۴۵ را حل کنید.' }, t1.data.token);
    assert.equal(m1.status, 201);
    const m2 = await apiReq(baseUrl, 'POST', `/api/classes/${classId}/messages`, { body: 'چشم استاد، تا فردا ارسال می‌کنیم.' }, s1.data.token);
    assert.equal(m2.status, 201);
    const m3 = await apiReq(baseUrl, 'POST', `/api/classes/${classId}/messages`, { body: 'ورود غیرمجاز' }, s2.data.token);
    assert.equal(m3.status, 403);

    // 9. Assignment File Upload (base64 TXT) + Authenticated Download + RBAC guard
    const asg = await apiReq(
      baseUrl,
      'POST',
      `/api/classes/${classId}/assignments`,
      { title: 'تمرین فیثاغورس', instructions: 'پاسخ را ارسال کنید', maxPoints: 20 },
      t1.data.token
    );
    const sampleText = Buffer.from('Solution: c = sqrt(6^2 + 8^2) = 10', 'utf8').toString('base64');
    const badMimeSub = await apiReq(
      baseUrl,
      'POST',
      `/api/classes/assignments/${asg.data.assignment.id}/submit`,
      {
        content: 'فایل غیرمجاز',
        attachment: { fileName: 'evil.html', mimeType: 'text/html', base64Data: sampleText },
      },
      s1.data.token
    );
    assert.equal(badMimeSub.status, 400);

    const goodSub = await apiReq(
      baseUrl,
      'POST',
      `/api/classes/assignments/${asg.data.assignment.id}/submit`,
      {
        content: 'پاسخ تمرین پیوست شد',
        attachment: { fileName: 'pythagoras-homework.txt', mimeType: 'text/plain', base64Data: sampleText },
      },
      s1.data.token
    );
    assert.equal(goodSub.status, 201);
    const subId = goodSub.data.id;

    // Teacher 1 downloads attachment -> 200
    const dlTeacher = await fetch(`${baseUrl}/api/classes/assignment-submissions/${subId}/attachment`, {
      headers: { Authorization: `Bearer ${t1.data.token}` },
    });
    assert.equal(dlTeacher.status, 200);
    const dlBody = await dlTeacher.text();
    assert.ok(dlBody.includes('c = sqrt(6^2 + 8^2) = 10'));

    // Unrelated Student 2 tries to download -> 403
    const dlOther = await fetch(`${baseUrl}/api/classes/assignment-submissions/${subId}/attachment`, {
      headers: { Authorization: `Bearer ${s2.data.token}` },
    });
    assert.equal(dlOther.status, 403);

    // Clean up uploaded test file from disk
    const storedRow = db.queryOne<{ attachment_path: string }>(
      'SELECT attachment_path FROM assignment_submissions WHERE id = ?',
      [subId]
    );
    if (storedRow?.attachment_path) {
      const fpath = path.resolve(process.cwd(), 'data', 'uploads', path.basename(storedRow.attachment_path));
      if (fs.existsSync(fpath)) fs.unlinkSync(fpath);
    }
  } finally {
    server.close();
    db.close();
  }
});

test('POST /api/ai/public-support validates empty input and returns helpful Persian guidance', async () => {
  const { db, server, baseUrl } = await startTestServer();
  try {
    const emptyRes = await apiReq(baseUrl, 'POST', '/api/ai/public-support', { message: ' ' });
    assert.equal(emptyRes.status, 400);

    const validRes = await apiReq(baseUrl, 'POST', '/api/ai/public-support', {
      message: 'آزمون‌ساز دانش‌آموز چه امکاناتی دارد؟',
    });
    assert.equal(validRes.status, 200);
    assert.equal(typeof validRes.data.reply, 'string');
    assert.ok(validRes.data.reply.includes('آزمون‌ساز'), 'Expected Exam Builder-specific guidance');
  } finally {
    server.close();
    db.close();
  }
});

test('AI status endpoint, School Admin PATCH/DELETE endpoints, and Question Bank search/q query alias work cleanly', async () => {
  const { db, server, baseUrl } = await startTestServer();
  try {
    // 1. Unauthenticated /api/ai/status is rejected with 401
    const unauthStatus = await apiReq(baseUrl, 'GET', '/api/ai/status');
    assert.equal(unauthStatus.status, 401);

    // 2. School Admin PATCH school + POST/DELETE announcement + enriched class overview
    const adm = await apiReq(baseUrl, 'POST', '/api/auth/register', {
      fullName: 'مدیر آزمایشی',
      email: 'adm-patch@borhan.edu',
      password: 'password123',
      role: 'admin',
    });

    // Authenticated GET /api/ai/status returns structured status without leaking secrets
    const statusRes = await apiReq(baseUrl, 'GET', '/api/ai/status', undefined, adm.data.token);
    assert.equal(statusRes.status, 200);
    assert.equal(typeof statusRes.data.configured, 'boolean');
    assert.equal(statusRes.data.model, 'gemini-4-hydrogen');
    const sch = await apiReq(
      baseUrl,
      'POST',
      '/api/schools',
      { name: 'مدرسه اولیه', city: 'شیراز', educationLevel: 'متوسطه اول' },
      adm.data.token
    );
    const schoolId = sch.data.school.id;

    const patched = await apiReq(
      baseUrl,
      'PATCH',
      `/api/schools/${schoolId}`,
      { name: 'دبیرستان دوره اول برهان', city: 'اصفهان', description: 'دپارتمان ریاضی' },
      adm.data.token
    );
    assert.equal(patched.status, 200);
    assert.equal(patched.data.school.name, 'دبیرستان دوره اول برهان');
    assert.equal(patched.data.school.city, 'اصفهان');

    const ann = await apiReq(
      baseUrl,
      'POST',
      `/api/schools/${schoolId}/announcements`,
      { title: 'اطلاعیه آزمایشی', body: 'برنامه امتحانات میان‌ترم منتشر شد.', targetRole: 'all' },
      adm.data.token
    );
    assert.equal(ann.status, 201);
    const annId = ann.data.announcement.id;

    const delAnn = await apiReq(
      baseUrl,
      'DELETE',
      `/api/schools/${schoolId}/announcements/${annId}`,
      undefined,
      adm.data.token
    );
    assert.equal(delAnn.status, 200);
    assert.equal(delAnn.data.deleted, true);

    const ov = await apiReq(baseUrl, 'GET', `/api/schools/${schoolId}/overview`, undefined, adm.data.token);
    assert.equal(ov.status, 200);
    assert.equal(ov.data.announcements.length, 0);

    // 3. Question bank accepts both ?q= and ?search=
    const t = await apiReq(baseUrl, 'POST', '/api/auth/register', {
      fullName: 'دبیر جستجو',
      email: 'qb-search@borhan.edu',
      password: 'password123',
      role: 'teacher',
    });
    const createdQ = await apiReq(
      baseUrl,
      'POST',
      '/api/question-bank',
      {
        gradeLevel: 'پایه نهم',
        chapterTopic: 'فصل ۵: عبارت‌های جبری',
        difficulty: 'متوسط',
        questionType: 'mcq',
        prompt: 'تجزیه اتحاد مزدوج عبارت ویژه x² - 49 کدام است؟',
        options: ['(x-7)(x+7)', '(x-7)²', '(x+7)²', 'x(x-49)'],
        correctAnswer: '(x-7)(x+7)',
        visibility: 'public',
      },
      t.data.token
    );
    assert.equal(createdQ.status, 201);
    const createdId = createdQ.data.questions[0].id;

    const byQ = await apiReq(
      baseUrl,
      'GET',
      `/api/question-bank?q=${encodeURIComponent('مزدوج')}`,
      undefined,
      t.data.token
    );
    assert.equal(byQ.status, 200);
    assert.ok(byQ.data.questions.length >= 1);
    assert.ok(byQ.data.questions.some((q: { id: string }) => q.id === createdId));

    const bySearch = await apiReq(
      baseUrl,
      'GET',
      `/api/question-bank?search=${encodeURIComponent('مزدوج')}`,
      undefined,
      t.data.token
    );
    assert.equal(bySearch.status, 200);
    assert.equal(bySearch.data.questions.length, byQ.data.questions.length);
  } finally {
    server.close();
    db.close();
  }
});

test('Student Exam Builder auto-generates missing questions via AI and immediately persists them into unified question_bank, plus AI attachment MIME validation', async () => {
  const { db, server, baseUrl } = await startTestServer();
  const { registerLLMProvider } = await import('../ai/provider');
  const prevProviderEnv = process.env.AI_PROVIDER;

  try {
    const stu = await apiReq(baseUrl, 'POST', '/api/auth/register', {
      fullName: 'مهدی کریمی',
      email: 'exambuilder-stu@borhan.edu',
      password: 'password123',
      role: 'student',
      gradeLevel: 'پایه نهم',
    });
    assert.equal(stu.status, 201);
    const token = stu.data.token;

    // 1. Invalid MIME attachment on /api/ai/student/chat must be rejected with 400
    const badAttach = await apiReq(
      baseUrl,
      'POST',
      '/api/ai/student/chat',
      {
        message: 'این فایل را بررسی کن',
        attachments: [
          {
            fileName: 'malware.exe',
            mimeType: 'application/x-msdownload',
            base64Data: Buffer.from('MZ').toString('base64'),
          },
        ],
      },
      token
    );
    assert.equal(badAttach.status, 400);

    // 2. Register deterministic test LLM provider to test auto-AI shortfall generation + unified SQLite persistence
    registerLLMProvider({
      name: 'test-deterministic',
      defaultModel: 'test-model',
      isConfigured: () => true,
      generateChat: async () => ({ text: 'پاسخ آزمایشی', provider: 'test-deterministic', model: 'test-model' }),
      generateLessonPlan: async () => ({
        lesson: { title: 't', summary: 's', content: 'c' },
        provider: 'test-deterministic',
        model: 'test-model',
      }),
      generateExamQuestions: async (params) => ({
        provider: 'test-deterministic',
        model: 'test-model',
        questions: Array.from({ length: params.count }, (_, idx) => ({
          question_type: params.questionTypes[0] || 'descriptive',
          prompt: `سؤال خودکار هوش مصنوعی #${idx + 1} درباره ${params.topic} (${params.gradeLevel})`,
          options: params.questionTypes[0] === 'mcq' ? ['الف', 'ب', 'ج', 'د'] : [],
          correct_answer: params.questionTypes[0] === 'mcq' ? 'الف' : 'پاسخ معیار گام‌به‌گام',
          points: 2,
          solution_explanation: 'توضیح تشریحی کامل مطابق کتاب درسی',
        })),
      }),
    });
    process.env.AI_PROVIDER = 'test-deterministic';

    const uniqueTopic = 'تالس و تشابه مثلث‌های ویژه آزمایشی';
    const buildRes = await apiReq(
      baseUrl,
      'POST',
      '/api/question-bank/build-student-exam',
      {
        gradeLevel: 'پایه نهم',
        topic: uniqueTopic,
        difficulty: 'سخت',
        questionType: 'descriptive',
        count: 4,
      },
      token
    );
    assert.equal(buildRes.status, 200);
    assert.equal(buildRes.data.questions.length, 4);
    assert.equal(buildRes.data.aiGeneratedCount, 4);
    assert.equal(buildRes.data.savedToBankCount, 4);

    // 3. Immediately verify the newly AI-generated questions are now stored in the ONE unified question_bank!
    const bankCheck = await apiReq(
      baseUrl,
      'GET',
      `/api/question-bank?gradeLevel=${encodeURIComponent('پایه نهم')}&q=${encodeURIComponent(uniqueTopic)}`,
      undefined,
      token
    );
    assert.equal(bankCheck.status, 200);
    assert.equal(bankCheck.data.questions.length, 4);

    // 4. Calling build-student-exam again with the exact same filters should now pull all 4 directly from bank (0 AI needed!)
    const buildRes2 = await apiReq(
      baseUrl,
      'POST',
      '/api/question-bank/build-student-exam',
      {
        gradeLevel: 'پایه نهم',
        topic: uniqueTopic,
        difficulty: 'سخت',
        questionType: 'descriptive',
        count: 4,
      },
      token
    );
    assert.equal(buildRes2.status, 200);
    assert.equal(buildRes2.data.questions.length, 4);
    assert.equal(buildRes2.data.existingCount, 4);
    assert.equal(buildRes2.data.aiGeneratedCount, 0);
  } finally {
    if (prevProviderEnv === undefined) {
      delete process.env.AI_PROVIDER;
    } else {
      process.env.AI_PROVIDER = prevProviderEnv;
    }
    server.close();
    db.close();
  }
});
