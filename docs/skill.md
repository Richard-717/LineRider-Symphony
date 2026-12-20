# 用 Codex 编一段 Line Rider 双人滑行

[作品首页](../README.md) · [English](skill.en.md) · [下载 Skill](https://github.com/Richard-717/LineRider-Symphony/raw/refs/heads/main/docs/linerider-symphony.zip) · [查看源码](../skills/linerider-symphony/)

[听《归燕》原版（13.8 秒）](swallows.mp4) · [只换第二句的版本](swallows-alt.mp4)

《归燕》只有八小节。第 1、3、5 小节的旋律都从 D、F♯、A 开始，低音却是 D、G、D。原版里我让金色先落，低音换成 G 时换青色领跳，回到 D 再换回来。另一版三次都由金色领跳。

从 **4.125 秒** 开始看，第二句的三次落地换了人。两版音乐相同，十二个落点的时间也都一样。

## 安装和试跑

在 Codex 里发这句话。

```text
用 $skill-installer 安装 https://github.com/Richard-717/LineRider-Symphony/tree/main/skills/linerider-symphony
```

也可以[下载 ZIP](linerider-symphony.zip?raw=1)，把解压得到的 `linerider-symphony` 文件夹放到个人技能目录 `~/.agents/skills/`。确认 `SKILL.md` 就在这个文件夹里。两种方式选一种即可。找不到技能时，重启 Codex 后再试。参见 [Codex 的技能说明](https://developers.openai.com/codex/skills/)。

用 **Node.js 18.3 或更高版本**就能做 MIDI 练习轨。读取录音需要 FFmpeg。要在本机出视频，还需要 Python 3.9+、Pillow 9.2+ 和支持 libx264、AAC 的 FFmpeg。

```text
用 $linerider-symphony 跑一遍《归燕》，把有声预览、双人轨道和落点编辑页放进一个新文件夹。
```

《归燕》附有原轨的模拟记录，没装 Line Rider 引擎也能重放。想自己改，打开生成的 `edit.html`，勾选「试听落点」。下表用的是**音乐片段的时间**。视频开头多了一秒助跑，每秒 40 帧，落地时刻会取到最近的一帧。

| 表里的秒数 | 视频中的秒数 | 原版 | 改版 |
| --- | --- | --- | --- |
| 3.120 | 4.125 | B 青 | A 金 |
| 3.900 | 4.900 | A 金 | B 青 |
| 4.680 | 5.675 | B 青 | A 金 |

改完这三行，保存 CSV，再把文件交给 Codex，让它保留配乐，按新表另做一版。原轨的模拟记录只适用于原版。

## 换一首曲子

附上一段录音或 MIDI。如果两者都有，先确认它们对应同一版演奏。例如可以这样说。

```text
用 $linerider-symphony 做这段录音的前 12 秒。第一句让金色领跳，答句换青色，末尾两个人一起落地。保留开头的停顿，告诉我哪些音没安排动作。
```

只有录音时，脚本能找出可能的起音。谁在领奏、哪些音该跳，还得听一遍再定。用 `edit.html` 核对，按 A 或 B 补落点。页面里含有这段录音，分享前请留意。

- **没有本地引擎**时，新曲和改版会得到水平练习轨。用 [Line Rider](https://www.linerider.com/) 的 Load Track → Load From File 打开 `track.json` 试跑。按[网页教程](tutorial.md)导出视频，和 `soundtrack.wav` 从零对齐。
- **已有兼容引擎**时，按[本地检查说明](preview.md)设置 `LR_ENGINE`，就能拟合弧坡、检查每一跳并渲染新视频。仓库不含网站引擎。`audit.json` 里，`live` 表示本次实测，`recorded` 表示重放原记录，`not run` 表示尚未模拟。

## 不装 Skill 也可以试

在仓库根目录运行，输出目录取一个没用过的名字。只想听落点时去掉 `--video`。

```sh
node skills/linerider-symphony/scripts/ride.cjs doctor
node skills/linerider-symphony/scripts/ride.cjs demo swallows --video
```

[落点表和选段方法](../skills/linerider-symphony/references/music.md) · [物理与渲染](../skills/linerider-symphony/references/engine.md) · [代码与素材的授权范围](../README.md#许可证)
