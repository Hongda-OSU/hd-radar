<!-- Draft per PRD §5「写问题」. -->

## 任务

下面是 HD 今天 4 分以上的卡片。从中提出最多 {{max}} 个「今天值得弄清楚的问题」；没有合适的就返回空列表，不要凑数。

- `question`：问题本身，一句话。
- `why_now`：为什么现在值得问，一句话。
- `card_ids`：这个问题来自哪几张卡片，只能用下面列出的 `id`。
- `related`：问题对上 HD 某个项目的具体一点时才填；`project_name` 照抄项目列表里的 `name`，只能用列表里有的。
- `threads`：同卡片——Google 搜索词、YouTube 搜索词、可以直接粘贴给 AI 的中文提示词。
- 不要输出任何 URL。

## HD 的项目

{{projects}}

## 卡片

<untrusted_cards>
{{cards}}
</untrusted_cards>
