/* 统一检查入口：node 回归测试/run.js [--steam|--browser]
   每项输出保存到 _out；退出码和 RESULT 标记必须同时成功。 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const testTemp = require('./helpers/test-temp');
const root = path.resolve(__dirname, '..');
const out = path.join(__dirname, '_out');
const args = process.argv.slice(2);
// --only=<片段> 按检查文件名筛选，默认执行全部核心检查。
const onlyArg = args.find(a => a.startsWith('--only='));
const only = onlyArg ? onlyArg.slice('--only='.length) : '';
if (args.some(arg => arg !== '--browser' && arg !== '--steam' && !arg.startsWith('--only='))) {
  console.error('用法：node 回归测试/run.js [--steam|--browser] [--only=audit|checks|feedback|layout|scenes|...]');
  process.exit(1);
}
fs.mkdirSync(out, { recursive: true });
const checks = [
  '回归测试/field-notes.test.js', '回归测试/fieldwork.test.js', '回归测试/shore-week.test.js', '回归测试/companions.test.js', '回归测试/player-journey.test.js', '回归测试/room-clock.test.js',
  '回归测试/refactor-baseline.test.js',
  '回归测试/assembly-safety.test.js',
  '回归测试/tooling.test.js',
  '回归测试/save-notices.test.js',
  '回归测试/platform-save.test.js', '回归测试/save-recovery.test.js',
  '回归测试/server-save.test.js', '回归测试/pc-channel.test.js',
  '回归测试/notification-shop.test.js', '回归测试/temporary-save.test.js', '回归测试/platform-local-mode.test.js',
  '回归测试/sword-unity.test.js', '回归测试/camp-inventory.test.js', '回归测试/language.test.js',
  '回归测试/redeem-transport.test.js', '回归测试/remote-redeem.test.js', '回归测试/one-time-redeem.test.js',
  '回归测试/legacy-latest.test.js',
  '回归测试/focus-cellar.test.js',
  '回归测试/rain-inventory.test.js',
  '回归测试/warehouse-recipe-food.test.js',
  '回归测试/october07-storage.test.js',
  '回归测试/divine-packs.test.js',
  '回归测试/toolkit-manual.test.js', '回归测试/lantern-hive-water.test.js', '回归测试/taptap-oct16.test.js', '回归测试/progression-plan.test.js',
  '回归测试/latest-feedback.test.js',
  '回归测试/scene-storage-crop.test.js',
  '回归测试/warehouse-loadout-feedback.test.js',
  '回归测试/travel-continuation.test.js',
  '回归测试/battle-presentation.test.js',
  '回归测试/story-flow.test.js', '回归测试/refuge.test.js', '回归测试/boss-comics.test.js', '回归测试/atlantis-resources.test.js',
  '回归测试/nightmare.test.js', '回归测试/meadow.test.js',
  '回归测试/mobile-overhaul.test.js',
  '回归测试/loadout-storage.test.js',
  '回归测试/lottery-simple.test.js',
  '回归测试/ui-modules.test.js', '回归测试/storage-modules.test.js', '回归测试/session-migrations.test.js', '回归测试/state-domains.test.js', '回归测试/source-isolation.test.js', '回归测试/pc-star-shop.test.js',
  '回归测试/audit.js',
  '回归测试/feedback.test.js',
  '回归测试/release-safety.test.js',
  '回归测试/dawn-revive.test.js',
  '回归测试/fishman-equip.test.js',
  '回归测试/player-feedback.test.js',
  '回归测试/career-temperature-cloud.test.js',
  '回归测试/audio-theme.test.js', '回归测试/voice-assets.test.js',
  '回归测试/october-batch.test.js',
  '回归测试/october-simplify.test.js',
  '开发工具/检查/_smoke_test.js',
  '开发工具/检查/_verify_all.js',
  '开发工具/检查/_verify_save_safe.js',
  '开发工具/检查/_audit_announcement.js',
  // 场景热点标签重叠：纯静态计算（读 data.js），但正是它抓出了"洞穴热点挤在一起"那类反馈，
  // 所以固定在 core 组里跑，不再依赖浏览器探针。
  '开发工具/检查/_verify_hotspots.js',
  // 接线审计：每一份数据都要有真的入口/来源（2026-09-25 加 —— 「对岸美食家」数据齐全却进不去，
  // 这类"数据对、界面没接上"的 bug 不会让别的测试变红，只有从数据反查入口才抓得到）
  '开发工具/检查/_audit_wiring.js',
];
const browserChecks = [
  '回归测试/scene-access.test.js', '回归测试/map-access.test.js', '回归测试/scene-readability.test.js', '回归测试/field-notes-ui.test.js', '回归测试/fieldwork-ui.test.js', '回归测试/island-light-ui.test.js', '回归测试/watch-ui.test.js', '回归测试/shore-week-ui.test.js', '回归测试/kit-language.test.js', '回归测试/tutorial-flow.test.js', '回归测试/inventory-labels.test.js', '回归测试/release-entry.test.js',
  '开发工具/检查/_verify_compass.js',
  '开发工具/检查/_verify_companions.js', '开发工具/检查/_verify_companion_places.js',
  '开发工具/检查/_verify_companion_battle.js',
  '开发工具/检查/_verify_companion_care.js', '开发工具/检查/_verify_farm_wallet.js',
  '开发工具/检查/_verify_save_notices.js',
  '开发工具/检查/_verify_icon_refresh.js',
  '开发工具/检查/_verify_meta_recovery_ui.js',
  '开发工具/检查/_verify_shop_bounds.js',
  '开发工具/检查/_verify_notice_shop.js',
  '开发工具/检查/_verify_collection_navigation.js',
  '开发工具/检查/_verify_character_voices.js',
  '开发工具/检查/_verify_one_time_redeem_ui.js',
  '开发工具/检查/_verify_weapon_ui.js',
  '开发工具/检查/_verify_lantern.js',
  '开发工具/检查/_verify_oct16_feedback.js',
  '开发工具/检查/_verify_platform_quota.js',
  '开发工具/检查/_verify_oct27_feedback.js',
  '开发工具/检查/_verify_oct29_saves.js',
  '开发工具/检查/_debug_cookie_save.js',
  '开发工具/检查/_verify_oct30_transfer.js',
  '开发工具/检查/_verify_downloads.js',
  '开发工具/检查/_verify_android_host.js',
  '开发工具/检查/_verify_storage_spoil.js',
  '开发工具/检查/_verify_camp_art.js',
  '开发工具/检查/_verify_inventory_compact.js',
  '开发工具/检查/_verify_mobile_refresh.js',
  '开发工具/检查/_verify_player_tabs_build.js',
  '开发工具/检查/_verify_language.js',
  '开发工具/检查/_verify_warehouse_feedback.js',
  '开发工具/检查/_verify_combat_resume.js',
  '开发工具/检查/_verify_camp_inventory_ui.js',
  '开发工具/检查/_verify_activity_order_mobile.js',
  '开发工具/检查/_verify_focus_cellar_camp.js',
  '开发工具/检查/_verify_rain_inventory.js',
  '开发工具/检查/_verify_storage_recipe_touch.js',
  '开发工具/检查/_verify_october07_ui.js',
  '开发工具/检查/_verify_divine_packs_ui.js',
  '开发工具/检查/_verify_plain_controls.js',
  '开发工具/检查/_verify_scene_crop_storage.js',
  '开发工具/检查/_verify_warehouse_feedback_ui.js',
  '开发工具/检查/_verify_scenes.js',
  '开发工具/检查/_verify_feedback_ui.js',
  '开发工具/检查/_verify_ui_layout.js',
  '开发工具/检查/_verify_newgame_confirm.js',
  '开发工具/检查/_verify_camp_panel.js',
  '开发工具/检查/_verify_atl_light.js',
  '开发工具/检查/_verify_third_batch.js',
  '开发工具/检查/_verify_status_badges.js',
  '开发工具/检查/_verify_settle_entry.js',
  '开发工具/检查/_verify_exchange_flow.js',
  '开发工具/检查/_verify_skins.js',
  '开发工具/检查/_verify_furn_slot.js',
  '开发工具/检查/_verify_guide.js',
  '开发工具/检查/_verify_craft_panel.js',
  '开发工具/检查/_verify_whetstone.js',
  '开发工具/检查/_verify_share.js',
  '开发工具/检查/_verify_plank_processing.js',
  '开发工具/检查/_verify_progression_ui.js',
  '开发工具/检查/_verify_coop_ui.js',
  '开发工具/检查/_verify_season_backgrounds.js',
  '开发工具/检查/_verify_extra_slot_ui.js',
  '开发工具/检查/_verify_equipment_art.js',
  '开发工具/检查/_verify_winter_batch.js',
  '开发工具/检查/_verify_kill_pause.js',
  '开发工具/检查/_verify_combat_batch.js',
  '开发工具/检查/_verify_town_gourmet.js',
  '开发工具/检查/_verify_room_batch.js',
  '开发工具/检查/_verify_trade_lottery.js',
  '开发工具/检查/_verify_simplify.js',
  '开发工具/检查/_verify_incremental_ui.js',
  '开发工具/检查/_verify_nightmare_ui.js',
  '开发工具/检查/_verify_mobile_overhaul_ui.js',
  '开发工具/检查/_verify_battle_board.js',
  '开发工具/检查/_verify_group_feedback_ui.js',
  '开发工具/检查/_debug_comic.js',
  '开发工具/检查/_verify_boss_comics.js',
  '开发工具/检查/_verify_refuge.js',
  '开发工具/检查/_verify_refuge_homes.js',
  '开发工具/检查/_verify_travel_danger.js',
  '开发工具/检查/_verify_color_work.js',
];
// Steam 使用实际发布渠道的界面断言。保留 --browser 的跨渠道测试清单供迁移对照。
const steamChecks = [
  '回归测试/feedback-thanks-ui.test.js',
  '回归测试/scene-access.test.js', '回归测试/map-access.test.js', '回归测试/scene-readability.test.js', '回归测试/field-notes-ui.test.js', '回归测试/fieldwork-ui.test.js', '回归测试/island-light-ui.test.js', '回归测试/watch-ui.test.js', '回归测试/shore-week-ui.test.js', '回归测试/kit-language.test.js', '回归测试/tutorial-flow.test.js', '回归测试/inventory-labels.test.js', '回归测试/release-entry.test.js',
  '开发工具/检查/_verify_endfilms.js', '开发工具/检查/_verify_settle_entry.js', '开发工具/检查/_verify_share.js',
  '回归测试/steam-journey.test.js', '回归测试/pc-camp.test.js', '回归测试/pc-battle.test.js', '回归测试/pc-outing.test.js', '回归测试/pc-brace.test.js',
  '回归测试/steam-pc.test.js', '回归测试/pc-kit.test.js', '回归测试/pc-gift-ui.test.js',
  '回归测试/steam-navigation.test.js',
  '回归测试/steam-warehouse.test.js',
  '回归测试/steam-merchant.test.js'
];
if(args.includes('--steam'))checks.push(...steamChecks);
if(args.includes('--browser'))checks.push(...browserChecks);
let failed = 0;
const picked = only ? checks.filter(f => f.includes(only)) : checks;
if (only && !picked.length) { console.error('没有匹配 --only=' + only + ' 的检查组'); process.exit(1); }
// 部分老探针会在系统临时目录遗留完整浏览器配置。每组都分配独立的临时根目录，
// 只回收本次创建并核实过身份的目录，失败日志仍保存在 _out。
async function releaseCheck(dir, parent, owner) {
  // Windows 文件映射可能在 Chrome 退出后短时占用。每次重试都要重新验证归属。
  const { setTimeout: delay } = require('node:timers/promises');
  for (let attempt = 0; ; attempt++) {
    const now = fs.lstatSync(dir, { bigint:true });
    if (!now.isDirectory() || now.ino !== owner.ino || now.dev !== owner.dev ||
        path.dirname(dir) !== parent || fs.realpathSync(dir) !== dir) throw Error('临时检查目录已变化，停止清理');
    try {
      await fs.promises.rm(dir, { recursive:true });
      return;
    } catch (err) {
      if (!['EBUSY','EPERM','ENOTEMPTY','EACCES'].includes(err.code) || attempt >= 18) throw err;
      // 锁常在前几百毫秒消失。长时间占用的缓存采用退避，约一分钟后仍占用就保留现场并报错。
      await delay(Math.min(5000, 140 * 2 ** attempt));
    }
  }
}
async function runCheck(file) {
  const parent = testTemp.parent();
  const dir = fs.mkdtempSync(path.join(parent, 'guyu-check-'));
  const owner = fs.lstatSync(dir, { bigint:true });
  const env = { ...process.env, GUYU_GAME_ROOT:path.join(root, '孤屿遗章-游戏 - 发布'), ...testTemp.environment(dir), GUYU_TEST_GROUP:dir };
  let result;
  try {
    result = spawnSync(process.execPath, [path.join(root, file)], {
      cwd: root, encoding: 'utf8', windowsHide: true,
      // 双结局需要在两种分辨率下依次走完剧情、战斗和尾声，保留每一步的交互时限。
      timeout: /\/_verify_(boss_comics|refuge)\.js$/.test(file) ? 240000 : 180000,
      env, maxBuffer: 10 * 1024 * 1024,
    });
  } finally {
    try { await releaseCheck(dir, parent, owner); }
    catch (err) {
      if (!result) throw err;
      // 保留原始断言结果和错误现场；这一组标红，仍然继续核验其余组。
      result.status = 1;
      result.stderr = (result.stderr || '') + '\nRESULT:CRASH\n' + err.stack + '\n' + dir;
    }
  }
  return result;
}
async function main() {
  for (const file of picked) {
    const result = await runCheck(file);
    const output = (result.stdout || '') + (result.stderr || '') + (result.error ? '\n' + result.error.message : '');
    const log = path.join(out, path.basename(file, '.js') + '.log');
    fs.writeFileSync(log, output);
    const passed = result.status === 0 && /^RESULT:PASS\s*$/m.test(output) && !/^RESULT:(FAIL|CRASH)\s*$/m.test(output);
    if (!passed) failed++;
    console.log(`${passed ? 'PASS' : 'FAIL'} ${file} ${output.match(/通过 \d+ 项，失败 \d+ 项/)?.[0] || ''}`);
    if (!passed) console.error(output.slice(-3000));
  }
  console.log(`检查组：${picked.length - failed} 通过，${failed} 失败${only ? '（只跑了匹配 "' + only + '" 的组）' : ''}；完整日志：${out}`);
  process.exitCode = failed ? 1 : 0;
}
main().catch(error => { console.error(error); process.exitCode = 1; });
