# 字段工坊 · Caption Workshop

独立原创的离线字幕分段工具。需求线索：[Cinetic Issue #25](https://github.com/Leonxlnx/cinetic/issues/25)，用户实际遇到无空格文本分组困难。这不是 Cinetic 插件，也不复制其实现；原项目已有修复讨论。

## 使用
下载 `index.html`，用现代浏览器打开。载入示例或输入文本，设置语言、最大字符数、估算阅读速度，点击生成。可逐段编辑、播放预览、导出 TXT/SRT/JSON。不会上传文本，不依赖外部 API。

## 测试
运行 `node core-test.cjs`（建议 Node 18+）。本轮 Node 24 模拟 DOM 测试通过：五组多语言和 emoji 文本分段、字符保留、文本编辑、导出内容、时间连续性、输入边界、播放开关和清空。真实浏览器端到端测试未完成：本地测试环境缺少 Chromium 可执行文件。

## 限制
字幕时长为估算，不能替代音频对齐。字数按 grapheme cluster 估算，手动编辑后长度可能超过初始限制。暂未部署 GitHub Pages，下载 HTML 即可尝试运行。商业可行性未验证。
