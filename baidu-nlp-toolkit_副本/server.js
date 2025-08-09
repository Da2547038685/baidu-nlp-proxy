// server.js
const express = require('express');
const path = require('path');
const cors = require('cors');

// 路由：鉴权代理（你已经有 routes/auth.js 了）
const authRouter = require('./routes/auth');

const app = express();

// 基础设置
app.disable('x-powered-by');
app.use(cors()); // 开发阶段开放所有来源，生产可按需收紧
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// 静态资源（一定放在路由前）
app.use(express.static(path.join(__dirname, 'public')));

// 模板引擎
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// 健康检查
app.get('/healthz', (req, res) => res.status(200).send('ok'));

// 鉴权代理路由（/auth/token）
app.use('/auth', authRouter);

// 页面路由
app.get('/',            (req, res) => res.render('login'));        // 登录页（输入 API/Secret Key）
app.get('/index',       (req, res) => res.render('index'));        // 主页面（功能总览）

// 已实现：分词页
app.get('/tokenization',(req, res) => res.render('tokenization'));

// 你新增的 9 个功能页
app.get('/similarity',   (req, res) => res.render('similarity'));   // 短文本相似度
app.get('/lexer',        (req, res) => res.render('lexer'));        // 词法分析
app.get('/sentiment',    (req, res) => res.render('sentiment'));    // 情感倾向分析
app.get('/keywords',     (req, res) => res.render('keywords'));     // 文章标签（关键词）
app.get('/topic',        (req, res) => res.render('topic'));        // 文章分类
app.get('/ecnet',        (req, res) => res.render('ecnet'));        // 文本纠错
app.get('/emotion',      (req, res) => res.render('emotion'));      // 对话情绪识别
app.get('/news_summary', (req, res) => res.render('news_summary')); // 新闻摘要
app.get('/address',      (req, res) => res.render('address'));      // 地址识别

// 404
app.use((req, res, next) => {
  res.status(404);
  // 如果你有 views/404.ejs，也可以用：res.render('404', { url: req.originalUrl });
  res.send(`404 Not Found: ${req.originalUrl}`);
});

// 统一错误处理
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.stack || err);
  // 简单区分：接口返回 JSON，页面返回纯文本
  if (req.path.startsWith('/auth') || req.headers.accept?.includes('application/json')) {
    return res.status(500).json({ error: 'Internal Server Error' });
  }
  res.status(500).send('Internal Server Error');
});

// 启动
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running: http://localhost:${PORT}`);
});
