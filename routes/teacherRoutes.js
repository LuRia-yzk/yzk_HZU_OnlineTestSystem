// routes/teacherRoutes.js
const express = require('express');
const router = express.Router();
const db = require('../utils/database');
const { authenticateToken, authorizeRole } = require('../middleware/auth');

// 所有教师接口都需要认证且角色为 teacher 或 admin
router.use(authenticateToken);
router.use(authorizeRole(['teacher', 'admin']));

/**
 * GET /api/teacher/classes
 * 获取所有班级名称列表（去重）
 */
router.get('/classes', async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT DISTINCT class_name FROM users WHERE class_name IS NOT NULL AND class_name != ""'
        );
        const classes = rows.map(row => row.class_name);
        res.json({ code: 200, classes });
    } catch (err) {
        console.error(err);
        res.status(500).json({ code: 500, message: '服务器错误' });
    }
});

/**
 * GET /api/teacher/classes/:className/stats
 * 获取指定班级的总做题数、平均正确率及学生排名
 */
router.get('/classes/:className/stats', async (req, res) => {
    const className = req.params.className;
    try {
        // 1. 获取班级所有学生
        const [students] = await db.query(
            'SELECT id, student_id, student_name FROM users WHERE class_name = ? AND role = "student"',
            [className]
        );
        if (students.length === 0) {
            return res.json({
                code: 200,
                totalProblems: 0,
                avgAccuracy: 0,
                students: []
            });
        }

        // 2. 统计每个学生的做题总数和正确数
        const studentIds = students.map(s => s.id);
        const placeholders = studentIds.map(() => '?').join(',');
        const [stats] = await db.query(
            `SELECT 
                user_id,
                COUNT(*) AS total,
                SUM(is_correct) AS correct
             FROM submissions 
             WHERE user_id IN (${placeholders})
             GROUP BY user_id`,
            studentIds
        );

        // 将统计结果映射到每个学生
        const studentMap = new Map(stats.map(s => [s.user_id, s]));
        const studentList = students.map(s => {
            const stat = studentMap.get(s.id) || { total: 0, correct: 0 };
            const accuracy = stat.total > 0 ? (stat.correct / stat.total) : 0;
            return {
                id: s.id,
                student_id: s.student_id,
                student_name: s.student_name,
                total: stat.total,
                correct: stat.correct,
                accuracy: accuracy
            };
        });

        // 按正确率降序排序
        studentList.sort((a, b) => b.accuracy - a.accuracy);

        // 3. 计算班级总做题数和平均正确率
        const totalProblems = studentList.reduce((sum, s) => sum + s.total, 0);
        const totalCorrect = studentList.reduce((sum, s) => sum + s.correct, 0);
        const avgAccuracy = totalProblems > 0 ? totalCorrect / totalProblems : 0;

        res.json({
            code: 200,
            totalProblems,
            avgAccuracy,
            students: studentList
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ code: 500, message: '服务器错误' });
    }
});

/**
 * GET /api/teacher/students/:studentId/units
 * 获取学生的单元（题目分类）统计，并按与班级平均80%比较着色
 * 前端需传入班级平均正确率 classAvg 作为查询参数
 */
router.get('/students/:studentId/units', async (req, res) => {
    const studentId = req.params.studentId;
    const classAvg = parseFloat(req.query.classAvg) || 0.5; // 默认0.5

    try {
        // 获取该学生的所有提交记录，按题目分类（category）分组
        const [submissions] = await db.query(
            `SELECT 
                p.category,
                COUNT(*) AS total,
                SUM(s.is_correct) AS correct
             FROM submissions s
             JOIN problems p ON s.problem_id = p.id
             WHERE s.user_id = ?
             GROUP BY p.category`,
            [studentId]
        );

        const units = submissions.map(item => {
            const accuracy = item.total > 0 ? item.correct / item.total : 0;
            let color = 'black';
            if (accuracy < classAvg * 0.8) {
                color = 'red';
            } else if (accuracy > classAvg) {
                color = 'green';
            }
            return {
                category: item.category || '未分类',
                total: item.total,
                correct: item.correct,
                accuracy: accuracy,
                color: color
            };
        });

        res.json({ code: 200, units });
    } catch (err) {
        console.error(err);
        res.status(500).json({ code: 500, message: '服务器错误' });
    }
});

module.exports = router;