<!-- Draft per PRD §5 / §6.2; scoring and relation rules may change after M0. -->

## 任务

给 `<untrusted_items>` 里的每一个条目各写一张卡片：按编号 `n` 一一对应，不漏、不重复，不要输出列表里没有的编号。

- `section`：
  - `proj`：跟 HD 的某个项目直接有关（论文除外）
  - `tech`：新技术、新工具
  - `paper`：论文；跟项目有关也放这里，并填 `related`
  - `news`：新闻
- `related`：只在条目真的对上下面某个项目的具体一点（定位、技术栈、待定问题或风险）时才填。`project_id` 只能用项目列表里的 `id`；`reason` 一句话说清对上了哪一点。只是「用了同一种技术」不算；对不上就不填，不要硬凑。
- `score` 1～5：今天值不值得 HD 点开。5 = 今天一定要看；3 = 有空可以看；1 = 可以跳过。
- `title`：原标题，必要时翻译成中文。
- `one_liner`：一句话说明这是什么，不超过 60 个字，不复述原文细节。论文写它解决什么问题。
- `threads.search`：Google 搜索词。
- `threads.youtube`：YouTube 搜索词。
- `threads.prompt`：可以直接粘贴给 Claude 或 ChatGPT 的中文提示词，帮 HD 用 5 分钟弄懂它；论文用「用 5 分钟讲清楚这篇论文」一类。
- 不要输出任何 URL。

## HD 的关注点

{{interests}}

## HD 的项目

{{projects}}

## 条目

<untrusted_items>
{{items}}
</untrusted_items>
