# 测试与发布

[English](../validation-and-release.md) · 简体中文
## 可复现验证

```text
npm test
npm run build
npm start
```

| 合成测试 | 预期结果 |
| --- | --- |
| 招聘与推断线索 | 招聘案例覆盖 2/5。资助案例覆盖 2/3，获资助事实和招聘假设分开 |
| 输入完整性 | 缺失来源、非法日期、悬空引用、未经确认的真实缺口被拒绝 |
| 四类草稿 | 仅接受通过复核的声明，声明文本和来源与快照一致。调查假设不进入候选人声明 |
| 潜在能力复核 | 待复核证据 `ev-03` 从 v1 的声明中排除，两层复核完成后出现在 v2，v1 内容不变 |
| 更新与版本 | 更改证据范围或要求后失效的映射待审，旧版本保留。新增材料中篡改的声明被拒绝 |
| 写入与并发 | CLI 提案和 UI 写入使用相同的验证和修订号。过期修订与已占用的锁被拒绝 |
| 双向材料 | 中译英和英译中的草稿都引用原始证据。缺少核实译文时给出独立提示 |
| 双语一致性 | 两种界面下岗位 ID、覆盖率、复核步骤一致。可分别设置报告语言、材料语言和招聘市场 |
| 发布包 | 明确允许静态站点、双语词库和合成案例。额外输出或标记为私人的案例使构建失败 |

浏览器复测可以从公开页切换两个岗位并打开五类证据。随后从本地工作台选择 **Thermal Systems Engineer**，依次创建 v1、确认 **Lead structured root-cause investigations**、创建 v2、重载文件并复查两个版本。可进一步记录反馈并将状态改为 **Interview**，再检查 Pipeline。私人资料只能在用户自己授权的下一轮试用中验证。

本版已在 Windows Chromium 走通上述版本、反馈与进度流程，并下载 CV Markdown。另用浏览器新建合成证据、机会、资金来源和要求，确认逐项映射后生成 Supporting Statement。桌面与窄屏视图均使用合成数据检查。

双语交付通过 14 项自动化检查。Chromium 验证了跨页语言偏好、窄屏布局、从中文来源生成英文报告、两个方向的申请草稿、Markdown 下载、译文修改后重新复核以及历史版本保留。

## GitHub Pages

1. 把这个独立项目的源码提交到独立 GitHub 仓库，在 **Settings → Pages → Build and deployment** 选择 **GitHub Actions**。变更前先确认仓库历史和待提交文件都只含产品代码与合成案例。
2. 推送到 `main` 后，[工作流](../../.github/workflows/pages.yml) 在 Node 22 运行测试、写入仓库链接并上传 `dist/`。合并请求运行测试与构建。部署使用 GitHub Pages 的环境与权限配置。
3. 部署后核对 Pages 地址和 GitHub 入口，切换两条合成案例，确认发布站无工作台页面或私人 API。部署配置参见 [GitHub Pages 官方指南](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。

手动预构建可用 `npm run build -- --repo owner/repository`。在更改公开站内容时，发布前应同时检查构建清单和案例内容。合成模式标记可以防止误传一份标记为私人的文件，真实材料的匿名性需要人工确认。
