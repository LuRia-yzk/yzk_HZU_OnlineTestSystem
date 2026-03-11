// server.js
const express = require('express');
const app = express();
const PORT = 3000;

// 中间件：解析JSON格式的请求体
app.use(express.json());
const authRoutes = require('./routes/authRoutes');
app.use('/api/auth', authRoutes);//接口

app.use(express.static('public'));
const practiceRoutes = require('./route/practice');
app.use('/api', practiceRoutes); 

const teacherRoutes = require('./routes/teacherRoutes');
app.use('/api/teacher', teacherRoutes); // 教师端接口

// 定义一个简单的路由
app.get('/', (req, res) => {
  res.send('欢迎来到刷题平台！');
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
});

// 用户相关的路由
app.get('/api/users', (req, res) => {
  res.json({
    message: '获取用户列表',
    users: []
  });
});

// 注册路由
app.post('/api/register', (req, res) => {
  console.log('收到注册请求:', req.body);
  res.json({
    message: '注册成功',
    user: req.body
  });
});

// 登录路由
//app.post('/api/login', (req, res) => {
//  const { username, password } = req.body;
  
  // 简单的验证
//  if (!username || !password) {
//    return res.status(400).json({
//      error: '用户名和密码不能为空'
//    });
//  }
  
//  res.json({
//    message: '登录成功',
//    username: username,
//    token: 'fake-jwt-token-123'  // 暂时用假token
//  });
//});

// 题目相关的路由

// 获取题目列表
app.get('/api/problems', (req, res) => {
  const problems = [
    {
      id: 1,
      title: '题目1',
      difficulty: '简单',
      description: 'ABCD'
    },
    {
      id: 2,
      title: '题目2',
      difficulty: '中等',
      description: 'ABCD'
    }
  ];
  
  res.json({
    message: '获取题目列表成功',
    problems: problems
  });
});

// 获取单个题目
app.get('/api/problems/:id', (req, res) => {
  const id = parseInt(req.params.id);
  
  const problem = {
    id: id,
    title: `题目 ${id}`,
    difficulty: '简单',
    description: `这是题目 ${id} 的详细描述...`,
    content: `function problem${id}() {\n  // 在这里写你的代码\n}`,
    testCases: [
      { input: '[1,2,3]', output: '6' }
    ]
  };
  
  res.json({
    message: '获取题目成功',
    problem: problem
  });
});

