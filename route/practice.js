// route/practice.js
const express = require('express');
const router = express.Router();
const db = require('../utils/database');

/**
 * 1. 获取题目（第一题/随机一题）
 * GET /api/questions
 * 参数: unitId, mode (sequence/random)
 */
router.get('/questions', async (req, res) => {
  const { unitId, mode = 'sequence' } = req.query;
  
  // 参数验证
  if (!unitId) {
    return res.status(400).json({
      code: 400,
      message: 'unitId不能为空'
    });
  }

  try {
    // 获取该单元的总题数
    const [[{ total_count }]] = await db.query(
      'SELECT COUNT(*) as total_count FROM questions WHERE unit_id = ?',
      [unitId]
    );

    if (total_count === 0) {
      return res.json({
        code: 200,
        data: {
          id: null,
          content: '',
          options: {},
          total_count: 0,
          current_index: 0
        }
      });
    }

    let question;
    
    if (mode === 'random') {
      // 随机模式：随机返回一题
      const [questions] = await db.query(
        'SELECT * FROM questions WHERE unit_id = ? ORDER BY RAND() LIMIT 1',
        [unitId]
      );
      question = questions[0];
    } else {
      // 顺序模式：返回第一题（按ID升序）
      const [questions] = await db.query(
        'SELECT * FROM questions WHERE unit_id = ? ORDER BY id ASC LIMIT 1',
        [unitId]
      );
      question = questions[0];
    }

    // 获取当前题目的索引位置
    const [[{ index_position }]] = await db.query(
      'SELECT COUNT(*) as index_position FROM questions WHERE unit_id = ? AND id <= ?',
      [unitId, question.id]
    );

    // 格式化返回数据
    res.json({
      code: 200,
      data: {
        id: question.id,
        content: question.content,
        options: {
          A: question.option_a,
          B: question.option_b,
          C: question.option_c,
          D: question.option_d
        },
        total_count: total_count,
        current_index: index_position
      }
    });

  } catch (error) {
    console.error('获取题目失败:', error);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
});

/**
 * 2. 提交答案验证
 * POST /api/questions/validate
 * 请求体: { questionId, selectedOption }
 */
router.post('/questions/validate', async (req, res) => {
  const { questionId, selectedOption } = req.body;

  // 参数验证
  if (!questionId || !selectedOption) {
    return res.status(400).json({
      code: 400,
      message: 'questionId和selectedOption不能为空'
    });
  }

  // 验证选项格式（A-D）
  if (!['A', 'B', 'C', 'D'].includes(selectedOption)) {
    return res.status(400).json({
      code: 400,
      message: 'selectedOption必须是A、B、C、D中的一个'
    });
  }

  try {
    // 查询题目正确答案
    const [questions] = await db.query(
      'SELECT correct_answer FROM questions WHERE id = ?',
      [questionId]
    );

    if (questions.length === 0) {
      return res.status(404).json({
        code: 404,
        message: '题目不存在'
      });
    }

    const correctAnswer = questions[0].correct_answer;
    const isCorrect = selectedOption === correctAnswer;

    if (isCorrect) {
      res.json({
        code: 200,
        isCorrect: true,
        message: '回答正确'
      });
    } else {
      res.json({
        code: 200,
        isCorrect: false,
        message: `错误，正确答案是${correctAnswer}`
      });
    }

  } catch (error) {
    console.error('验证答案失败:', error);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
});

/**
 * 3. 获取下一题
 * GET /api/questions/next
 * 参数: unitId, currentId, mode (sequence/random)
 */
router.get('/questions/next', async (req, res) => {
  const { unitId, currentId, mode = 'sequence' } = req.query;

  // 参数验证
  if (!unitId || !currentId) {
    return res.status(400).json({
      code: 400,
      message: 'unitId和currentId不能为空'
    });
  }

  try {
    // 获取该单元的总题数
    const [[{ total_count }]] = await db.query(
      'SELECT COUNT(*) as total_count FROM questions WHERE unit_id = ?',
      [unitId]
    );

    let nextQuestion = null;

    if (mode === 'random') {
      // 随机模式：从未做过的题中随机返回
      // 注意：这里简化处理，假设未做过的题就是ID大于currentId的题
      // 实际项目中可能需要记录用户答题历史
      const [questions] = await db.query(
        'SELECT * FROM questions WHERE unit_id = ? AND id > ? ORDER BY RAND() LIMIT 1',
        [unitId, currentId]
      );
      nextQuestion = questions[0];
    } else {
      // 顺序模式：返回currentId的下一题
      const [questions] = await db.query(
        'SELECT * FROM questions WHERE unit_id = ? AND id > ? ORDER BY id ASC LIMIT 1',
        [unitId, currentId]
      );
      nextQuestion = questions[0];
    }

    // 如果没有下一题
    if (!nextQuestion) {
      return res.json({
        code: 200,
        data: null,
        isFinished: true
      });
    }

    // 获取下一题的索引位置
    const [[{ index_position }]] = await db.query(
      'SELECT COUNT(*) as index_position FROM questions WHERE unit_id = ? AND id <= ?',
      [unitId, nextQuestion.id]
    );

    // 有下一题，返回题目信息
    res.json({
      code: 200,
      data: {
        id: nextQuestion.id,
        content: nextQuestion.content,
        options: {
          A: nextQuestion.option_a,
          B: nextQuestion.option_b,
          C: nextQuestion.option_c,
          D: nextQuestion.option_d
        },
        total_count: total_count,
        current_index: index_position
      },
      isFinished: false
    });

  } catch (error) {
    console.error('获取下一题失败:', error);
    res.status(500).json({
      code: 500,
      message: '服务器错误'
    });
  }
});

module.exports = router;