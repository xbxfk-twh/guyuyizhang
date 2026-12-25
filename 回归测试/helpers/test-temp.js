/* 仅供开发检查使用。不给系统或日常浏览器修改环境变量。 */
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

function parent() {
  const drive = process.platform === 'win32' && fs.existsSync('E:/');
  const choice = process.env.GUYU_TEST_ROOT || (drive ? 'E:/GuyuBrowserTests' : os.tmpdir());
  if (!path.isAbsolute(choice)) throw Error('GUYU_TEST_ROOT 需要绝对路径');
  const dir = path.resolve(choice);
  fs.mkdirSync(dir, { recursive: true });
  const info = fs.lstatSync(dir);
  if (!info.isDirectory() || info.isSymbolicLink() || path.relative(dir, fs.realpathSync(dir)))
    throw Error('测试临时目录不应通过链接重定向');
  fs.accessSync(dir, fs.constants.W_OK);
  return fs.realpathSync(dir);
}

function environment(dir) {
  return { GUYU_TEST_ROOT: dir, TMP: dir, TEMP: dir, TMPDIR: dir };
}

// 旧的独立脚本直接启动 Chrome。经 run.js 启动时复用外层隔离目录和清理逻辑。
function enterProbe() {
  const base = parent();
  if (process.env.GUYU_TEST_GROUP === base) return;
  const dir = fs.mkdtempSync(path.join(base, 'guyu-probe-'));
  const owner = fs.lstatSync(dir, { bigint:true });
  Object.assign(process.env, environment(dir), { GUYU_TEST_GROUP:dir });
  process.once('exit', () => {
    if (!fs.existsSync(dir)) return;
    const now = fs.lstatSync(dir, { bigint:true });
    if (!now.isDirectory() || now.isSymbolicLink() || owner.dev !== now.dev || owner.ino !== now.ino ||
        path.dirname(dir) !== base || fs.realpathSync(dir) !== dir) {
      console.error('临时目录已变化，保留现场', dir);
      process.exitCode = 1;
      return;
    }
    try { fs.rmSync(dir, { recursive:true, maxRetries:8, retryDelay:200 }); }
    catch (err) { console.error('浏览器临时文件未释放', dir, err.code); process.exitCode = 1; }
  });
}

module.exports = { parent, environment, enterProbe };
