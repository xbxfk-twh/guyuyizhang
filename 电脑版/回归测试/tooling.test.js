/* 验证测试入口不会把断言失败、崩溃或缺失结果标记误报为成功。 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { spawnSync } = require('node:child_process');
const audit = fs.readFileSync(path.join(__dirname, 'audit.js'), 'utf8');
for (const [checks, expected] of [
  ['const FAIL = 0;', 0], ['const FAIL = 1;', 1], ['throw Error("fixture crash");', 1],
]) {
  const proc = { exitCode: 0 };
  vm.runInNewContext(audit, {
    __dirname, process: proc, console: { log() {} },
    require: name => name === 'fs' ? {
      readFileSync: file => file.endsWith('checks.js') ? checks : '',
    } : name === './helpers/runtime.js' ? { engineSource: () => '' } : require(name),
  });
  assert.equal(proc.exitCode, expected);
}
// 独立临时目录模拟检查输出，不触碰真实游戏和测试文件。
const parent = require('./helpers/test-temp').parent();
const temp = fs.mkdtempSync(path.join(parent, 'guyu-tooling-'));
try {
  const regression = path.join(temp, '回归测试');
  fs.mkdirSync(path.join(regression, 'helpers'), { recursive: true });
  fs.copyFileSync(require.resolve('./helpers/test-temp'), path.join(regression, 'helpers/test-temp.js'));
  fs.copyFileSync(path.join(__dirname, 'run.js'), path.join(regression, 'run.js'));
  const outside = fs.mkdtempSync(path.join(temp, 'guyu-check-'));
  for (const [script, expected] of [
    ['console.log("RESULT:PASS");', 0],
    ['console.log("RESULT:FAIL");', 1],
    ['console.log("RESULT:PASS"); process.exitCode = 1;', 1],
    ['console.log("没有结果标记");', 1],
  ]) {
    const leaveProfile = `const p=require('node:path'),f=require('node:fs'),d=require('node:os').tmpdir();
      require('node:assert/strict').equal(p.dirname(f.realpathSync(d)),f.realpathSync(${JSON.stringify(temp)}));
      f.mkdtempSync(p.join(d,'guyu-mobile-'));
      f.writeFileSync(p.join(__dirname,'probe-dir.txt'),d);`;
    fs.writeFileSync(path.join(regression, 'audit.js'), leaveProfile + script);
    const result = spawnSync(process.execPath, [path.join(regression, 'run.js'), '--only=audit.js'], {
      encoding:'utf8', windowsHide:true, env:{ ...process.env, GUYU_TEST_ROOT:temp, TMPDIR:temp, TEMP:temp, TMP:temp }
    });
    assert.equal(result.status, expected, result.stdout + result.stderr);
    const marker=path.join(regression,'probe-dir.txt');
    assert.ok(!fs.existsSync(fs.readFileSync(marker,'utf8')) && fs.existsSync(outside), '应仅清理本次检查目录');
    fs.unlinkSync(marker);
  }
  const preload = path.join(temp, 'busy.cjs');
  fs.writeFileSync(preload, 'const fs=require("node:fs"), rm=fs.promises.rm; let hits=0;'+
    'fs.promises.rm=async (...args)=>{console.log("CLEANUP "+ ++hits);'+
    'if(hits===1)throw Object.assign(Error("busy"),{code:"EPERM"});return rm(...args);};');
  fs.writeFileSync(path.join(regression,'audit.js'),'console.log("RESULT:PASS");');
  const retried=spawnSync(process.execPath,['-r',preload,path.join(regression,'run.js'),'--only=audit.js'],{
    encoding:'utf8',windowsHide:true,timeout:15000,env:{ ...process.env,GUYU_TEST_ROOT:temp, TMPDIR:temp,TEMP:temp,TMP:temp }
  });
  assert.equal(retried.status,0,retried.stderr);
  assert.match(retried.stdout,/CLEANUP 1\s+CLEANUP 2/);
  assert.deepEqual(fs.readdirSync(temp).filter(n=>n.startsWith('guyu-check-')),[path.basename(outside)]);
  fs.appendFileSync(preload,'fs.promises.rm=async()=>{throw Error("simulated failure")};');
  const failedCleanup=spawnSync(process.execPath,['-r',preload,path.join(regression,'run.js'),'--only=audit.js'],{
    encoding:'utf8',windowsHide:true,timeout:15000,env:{ ...process.env,GUYU_TEST_ROOT:temp, TMPDIR:temp,TEMP:temp,TMP:temp }
  });
  assert.equal(failedCleanup.status,1);
  assert.match(fs.readFileSync(path.join(regression,'_out','audit.log'),'utf8'),/RESULT:PASS[\s\S]*RESULT:CRASH[\s\S]*simulated failure/);
  // 无需安装 Chrome。启动失败要保留原错误、清理本次配置，并留下同前缀的其他实例。
  const sibling = fs.mkdtempSync(path.join(temp, 'guyu-refactor-'));
  const helper = require.resolve('./helpers/browser');
  const check = `require('node:assert/strict').rejects(require(${JSON.stringify(helper)}).openBrowser(), {code:'ENOENT'})
    .then(() => console.log('ENOENT'), e => { console.error(e); process.exitCode = 1; });`;
  const failed = spawnSync(process.execPath, ['-e', check], {
    encoding: 'utf8', windowsHide: true, timeout: 15000,
    env: { ...process.env, GUYU_TEST_ROOT:temp, TMPDIR:temp, TEMP: temp, TMP: temp, CHROME_PATH: path.join(temp, 'missing-chrome') },
  });
  assert.equal(failed.status, 0, failed.stderr);
  assert.equal(failed.stdout.trim(), 'ENOENT');
  assert.deepEqual(fs.readdirSync(temp).filter(name => name.startsWith('guyu-refactor-')), [path.basename(sibling)]);
} finally {
  // temp 由 mkdtempSync 在本次指定的目录创建，绝不使用用户提供的删除路径。
  assert.equal(path.dirname(temp), parent);
  fs.rmSync(temp, { recursive: true, force: true });
}
console.log('通过 19 项，失败 0 项\nRESULT:PASS');
